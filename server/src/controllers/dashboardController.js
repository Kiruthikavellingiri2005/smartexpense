const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const {
  getUserGroups,
  findMemberForUser,
  hydrateMembers,
} = require('../utils/groupAccess');
const { calculateGroupBalances, simplifyDebts } = require('../utils/debtSimplifier');
const { toPaise, fromPaise } = require('../utils/splitCalculator');
const { buildUpiLink } = require('../utils/upi');

const getDashboardSummary = async (req, res, next) => {
  try {
    const groups = await getUserGroups(req.user);
    const groupIds = groups.map((g) => g._id);
    const groupMap = new Map(groups.map((g) => [g._id.toString(), g]));

    const [expenses, settlements] = await Promise.all([
      Expense.find({ groupId: { $in: groupIds } }).sort({ date: -1, createdAt: -1 }).lean(),
      Settlement.find({ groupId: { $in: groupIds } }).sort({ settledAt: -1 }).lean(),
    ]);

    const expensesByGroup = new Map();
    for (const exp of expenses) {
      const key = exp.groupId.toString();
      if (!expensesByGroup.has(key)) expensesByGroup.set(key, []);
      expensesByGroup.get(key).push(exp);
    }

    const settlementsByGroup = new Map();
    for (const s of settlements) {
      const key = s.groupId.toString();
      if (!settlementsByGroup.has(key)) settlementsByGroup.set(key, []);
      settlementsByGroup.get(key).push(s);
    }

    let totalGroupExpensesPaise = 0;
    let totalAmountPaidPaise = 0;
    let totalAmountOwedPaise = 0;
    let totalAmountToReceivePaise = 0;

    const pendingActions = [];

    for (const group of groups) {
      const key = group._id.toString();
      const groupExpenses = expensesByGroup.get(key) || [];
      const groupSettlements = settlementsByGroup.get(key) || [];

      totalGroupExpensesPaise += groupExpenses.reduce((acc, e) => acc + toPaise(e.amount), 0);

      const hydratedMembers = await hydrateMembers(group.members);
      const balances = calculateGroupBalances(hydratedMembers, groupExpenses, groupSettlements);
      const myMember = findMemberForUser(group, req.user);

      if (myMember) {
        const myId = myMember._id.toString();
        const myBalance = balances.find((b) => b.memberId === myId);
        if (myBalance) {
          totalAmountPaidPaise += toPaise(myBalance.totalPaid);
          if (myBalance.netPaise > 1) {
            totalAmountToReceivePaise += myBalance.netPaise;
          } else if (myBalance.netPaise < -1) {
            totalAmountOwedPaise += Math.abs(myBalance.netPaise);
          }
        }

        const simplified = simplifyDebts(balances);
        for (const txn of simplified) {
          if (txn.from.memberId === myId || txn.to.memberId === myId) {
            pendingActions.push({
              groupId: group._id,
              groupName: group.name,
              direction: txn.from.memberId === myId ? 'pay' : 'receive',
              ...txn,
              upiLink: buildUpiLink({
                upiId: txn.to.upiId,
                payeeName: txn.to.name,
                amount: txn.amount,
                note: `${group.name} settlement`,
              }),
            });
          }
        }
      }
    }

    const recentTransactions = expenses.slice(0, 8).map((e) => ({
      _id: e._id,
      groupId: e.groupId,
      groupName: groupMap.get(e.groupId.toString())?.name || 'Group',
      title: e.title,
      amount: e.amount,
      category: e.category,
      date: e.date,
      paidBy: e.paidBy,
      splitType: e.splitType,
      participantCount: e.splits.length,
    }));

    return res.status(200).json({
      success: true,
      stats: {
        totalGroupExpenses: fromPaise(totalGroupExpensesPaise),
        totalAmountPaid: fromPaise(totalAmountPaidPaise),
        amountOwed: fromPaise(totalAmountOwedPaise),
        amountToReceive: fromPaise(totalAmountToReceivePaise),
        netPosition: fromPaise(totalAmountToReceivePaise - totalAmountOwedPaise),
        groupCount: groups.length,
        expenseCount: expenses.length,
      },
      recentTransactions,
      pendingSettlements: pendingActions.slice(0, 6),
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = { getDashboardSummary };
