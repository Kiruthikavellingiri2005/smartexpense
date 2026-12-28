const Group = require('../models/Group');
const User = require('../models/User');
const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const {
  getUserGroups,
  findAccessibleGroup,
  findMemberForUser,
  hydrateMembers,
} = require('../utils/groupAccess');
const { calculateGroupBalances, simplifyDebts } = require('../utils/debtSimplifier');
const { isValidUpiId, buildUpiLink } = require('../utils/upi');
const { fromPaise, toPaise } = require('../utils/splitCalculator');

const createGroup = async (req, res, next) => {
  try {
    const { name, description, category } = req.body;

    const group = await Group.create({
      name: String(name).trim(),
      description: String(description || '').trim(),
      category: category || 'Friends',
      currency: 'INR',
      createdBy: req.user._id,
      members: [
        {
          userId: req.user._id,
          name: req.user.name,
          email: req.user.email,
          upiId: req.user.upiId || '',
          role: 'admin',
        },
      ],
    });

    return res.status(201).json({
      success: true,
      message: 'Group created successfully.',
      group,
    });
  } catch (err) {
    return next(err);
  }
};

const listGroups = async (req, res, next) => {
  try {
    const groups = await getUserGroups(req.user);
    const groupIds = groups.map((g) => g._id);

    const [expenses, settlements] = await Promise.all([
      Expense.find({ groupId: { $in: groupIds } }).lean(),
      Settlement.find({ groupId: { $in: groupIds } }).lean(),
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

    const enriched = groups.map((group) => {
      const key = group._id.toString();
      const groupExpenses = expensesByGroup.get(key) || [];
      const groupSettlements = settlementsByGroup.get(key) || [];
      const balances = calculateGroupBalances(group.members, groupExpenses, groupSettlements);
      const myMember = findMemberForUser(group, req.user);
      const myBalanceEntry = myMember
        ? balances.find((b) => b.memberId === myMember._id.toString())
        : null;
      const totalSpendPaise = groupExpenses.reduce((acc, e) => acc + toPaise(e.amount), 0);

      return {
        _id: group._id,
        name: group.name,
        description: group.description,
        category: group.category,
        currency: group.currency,
        createdBy: group.createdBy,
        memberCount: group.members.length,
        members: group.members,
        expenseCount: groupExpenses.length,
        totalSpent: fromPaise(totalSpendPaise),
        myBalance: myBalanceEntry ? myBalanceEntry.netBalance : 0,
        createdAt: group.createdAt,
        updatedAt: group.updatedAt,
      };
    });

    return res.status(200).json({
      success: true,
      groups: enriched,
    });
  } catch (err) {
    return next(err);
  }
};

const getGroupDetails = async (req, res, next) => {
  try {
    const group = await findAccessibleGroup(req.params.groupId, req.user);
    const [hydratedMembers, expenses, settlements] = await Promise.all([
      hydrateMembers(group.members),
      Expense.find({ groupId: group._id }).sort({ date: -1, createdAt: -1 }).lean(),
      Settlement.find({ groupId: group._id }).sort({ settledAt: -1, createdAt: -1 }).lean(),
    ]);

    const balances = calculateGroupBalances(hydratedMembers, expenses, settlements);
    const simplified = simplifyDebts(balances).map((txn) => ({
      ...txn,
      upiLink: buildUpiLink({
        upiId: txn.to.upiId,
        payeeName: txn.to.name,
        amount: txn.amount,
        note: `${group.name} settlement`,
      }),
    }));

    const totalSpent = fromPaise(expenses.reduce((acc, e) => acc + toPaise(e.amount), 0));
    const myMember = findMemberForUser(group, req.user);
    const myBalanceEntry = myMember
      ? balances.find((b) => b.memberId === myMember._id.toString())
      : null;

    return res.status(200).json({
      success: true,
      group: {
        _id: group._id,
        name: group.name,
        description: group.description,
        category: group.category,
        currency: group.currency,
        createdBy: group.createdBy,
        members: hydratedMembers,
        createdAt: group.createdAt,
        updatedAt: group.updatedAt,
      },
      summary: {
        totalSpent,
        expenseCount: expenses.length,
        settlementCount: settlements.length,
        myMemberId: myMember ? myMember._id.toString() : null,
        myBalance: myBalanceEntry ? myBalanceEntry.netBalance : 0,
      },
      balances: balances.map(({ netPaise, ...rest }) => rest),
      simplifiedSettlements: simplified,
      expenses,
      settlements,
    });
  } catch (err) {
    return next(err);
  }
};

const updateGroup = async (req, res, next) => {
  try {
    const group = await findAccessibleGroup(req.params.groupId, req.user);
    const { name, description, category } = req.body;

    if (name !== undefined) group.name = String(name).trim();
    if (description !== undefined) group.description = String(description).trim();
    if (category !== undefined) group.category = category;

    await group.save();

    return res.status(200).json({
      success: true,
      message: 'Group updated successfully.',
      group,
    });
  } catch (err) {
    return next(err);
  }
};

const deleteGroup = async (req, res, next) => {
  try {
    const group = await findAccessibleGroup(req.params.groupId, req.user);
    if (group.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the group creator can delete this group.',
      });
    }

    await Promise.all([
      Expense.deleteMany({ groupId: group._id }),
      Settlement.deleteMany({ groupId: group._id }),
      Group.findByIdAndDelete(group._id),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Group and its expenses were deleted.',
    });
  } catch (err) {
    return next(err);
  }
};

const addMember = async (req, res, next) => {
  try {
    const group = await findAccessibleGroup(req.params.groupId, req.user);
    const { name, email, upiId } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const cleanUpi = String(upiId || '').trim();

    if (!isValidUpiId(cleanUpi)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid UPI ID format. Example: name@okaxis',
      });
    }

    if (normalizedEmail) {
      const duplicateEmail = group.members.some(
        (m) => m.email && m.email.toLowerCase() === normalizedEmail
      );
      if (duplicateEmail) {
        return res.status(409).json({
          success: false,
          message: 'A member with this email is already in the group.',
        });
      }
    }

    let linkedUser = null;
    if (normalizedEmail) {
      linkedUser = await User.findOne({ email: normalizedEmail });
    }

    const memberName = String(name || (linkedUser ? linkedUser.name : '')).trim();
    if (!memberName) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a member name (or an email of a registered user).',
      });
    }

    group.members.push({
      userId: linkedUser ? linkedUser._id : null,
      name: memberName,
      email: normalizedEmail,
      upiId: cleanUpi || (linkedUser ? linkedUser.upiId || '' : ''),
      role: 'member',
    });

    await group.save();

    const added = group.members[group.members.length - 1];
    return res.status(201).json({
      success: true,
      message: linkedUser
        ? `${memberName} (registered user) added to the group.`
        : `${memberName} added to the group.`,
      member: added,
      group,
    });
  } catch (err) {
    return next(err);
  }
};

const updateMember = async (req, res, next) => {
  try {
    const group = await findAccessibleGroup(req.params.groupId, req.user);
    const member = group.members.id(req.params.memberId);
    if (!member) {
      return res.status(404).json({
        success: false,
        message: 'Member not found in this group.',
      });
    }

    const { name, email, upiId } = req.body;
    if (upiId !== undefined && !isValidUpiId(upiId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid UPI ID format. Example: name@ybl',
      });
    }

    if (name !== undefined) member.name = String(name).trim();
    if (email !== undefined) member.email = String(email).trim().toLowerCase();
    if (upiId !== undefined) member.upiId = String(upiId).trim();

    await group.save();

    return res.status(200).json({
      success: true,
      message: 'Member details updated.',
      member,
    });
  } catch (err) {
    return next(err);
  }
};

const removeMember = async (req, res, next) => {
  try {
    const group = await findAccessibleGroup(req.params.groupId, req.user);
    const member = group.members.id(req.params.memberId);
    if (!member) {
      return res.status(404).json({
        success: false,
        message: 'Member not found in this group.',
      });
    }

    if (member.role === 'admin' && member.userId && member.userId.toString() === group.createdBy.toString()) {
      return res.status(400).json({
        success: false,
        message: 'The group creator cannot be removed.',
      });
    }

    const involvedInExpense = await Expense.exists({
      groupId: group._id,
      $or: [{ 'paidBy.memberId': member._id }, { 'splits.memberId': member._id }],
    });

    if (involvedInExpense) {
      return res.status(400).json({
        success: false,
        message: 'Cannot remove a member who is part of existing expenses.',
      });
    }

    member.deleteOne();
    await group.save();

    return res.status(200).json({
      success: true,
      message: 'Member removed from group.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createGroup,
  listGroups,
  getGroupDetails,
  updateGroup,
  deleteGroup,
  addMember,
  updateMember,
  removeMember,
};
