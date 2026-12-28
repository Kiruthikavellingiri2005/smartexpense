const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const {
  getUserGroups,
  findAccessibleGroup,
  hydrateMembers,
} = require('../utils/groupAccess');
const { calculateGroupBalances, simplifyDebts } = require('../utils/debtSimplifier');
const { buildUpiLink } = require('../utils/upi');

const getAllSettlements = async (req, res, next) => {
  try {
    const groups = await getUserGroups(req.user);
    const groupIds = groups.map((g) => g._id);

    const [expenses, settlements] = await Promise.all([
      Expense.find({ groupId: { $in: groupIds } }).lean(),
      Settlement.find({ groupId: { $in: groupIds } }).sort({ settledAt: -1 }).lean(),
    ]);

    const expensesByGroup = new Map();
    for (const e of expenses) {
      const key = e.groupId.toString();
      if (!expensesByGroup.has(key)) expensesByGroup.set(key, []);
      expensesByGroup.get(key).push(e);
    }

    const settlementsByGroup = new Map();
    for (const s of settlements) {
      const key = s.groupId.toString();
      if (!settlementsByGroup.has(key)) settlementsByGroup.set(key, []);
      settlementsByGroup.get(key).push(s);
    }

    const groupSettlementPlans = [];
    for (const group of groups) {
      const key = group._id.toString();
      const hydratedMembers = await hydrateMembers(group.members);
      const balances = calculateGroupBalances(
        hydratedMembers,
        expensesByGroup.get(key) || [],
        settlementsByGroup.get(key) || []
      );
      const transactions = simplifyDebts(balances).map((txn) => ({
        ...txn,
        upiLink: buildUpiLink({
          upiId: txn.to.upiId,
          payeeName: txn.to.name,
          amount: txn.amount,
          note: `${group.name} settlement`,
        }),
      }));

      groupSettlementPlans.push({
        groupId: group._id,
        groupName: group.name,
        category: group.category,
        memberCount: hydratedMembers.length,
        balances: balances.map(({ netPaise, ...rest }) => rest),
        transactions,
      });
    }

    const groupNameMap = new Map(groups.map((g) => [g._id.toString(), g.name]));
    const history = settlements.map((s) => ({
      ...s,
      groupName: groupNameMap.get(s.groupId.toString()) || 'Group',
    }));

    return res.status(200).json({
      success: true,
      verificationNotice:
        'Automatic UPI payment verification is not implemented. Record a settlement only after confirming the payment in your bank or UPI app.',
      plans: groupSettlementPlans,
      history,
    });
  } catch (err) {
    return next(err);
  }
};

const recordSettlement = async (req, res, next) => {
  try {
    const { groupId, fromMemberId, toMemberId, amount, method, note, settledAt } = req.body;

    if (String(fromMemberId) === String(toMemberId)) {
      return res.status(400).json({
        success: false,
        message: 'Payer and recipient must be different members.',
      });
    }

    const group = await findAccessibleGroup(groupId, req.user);
    const fromMember = group.members.id(fromMemberId);
    const toMember = group.members.id(toMemberId);

    if (!fromMember || !toMember) {
      return res.status(400).json({
        success: false,
        message: 'Both members must belong to this group.',
      });
    }

    const settlement = await Settlement.create({
      groupId: group._id,
      fromMember: {
        memberId: fromMember._id,
        memberName: fromMember.name,
      },
      toMember: {
        memberId: toMember._id,
        memberName: toMember.name,
      },
      amount: Number(Number(amount).toFixed(2)),
      method: method || 'upi_manual',
      note: String(note || '').trim(),
      verified: false,
      settledAt: settledAt ? new Date(settledAt) : new Date(),
      recordedBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Settlement recorded manually (payment is not automatically verified).',
      settlement,
    });
  } catch (err) {
    return next(err);
  }
};

const deleteSettlement = async (req, res, next) => {
  try {
    const existing = await Settlement.findById(req.params.settlementId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Settlement record not found.',
      });
    }

    await findAccessibleGroup(existing.groupId, req.user);
    await Settlement.findByIdAndDelete(existing._id);

    return res.status(200).json({
      success: true,
      message: 'Settlement record removed.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getAllSettlements,
  recordSettlement,
  deleteSettlement,
};
