const Expense = require('../models/Expense');
const { findAccessibleGroup, getUserGroups } = require('../utils/groupAccess');
const { calculateSplits } = require('../utils/splitCalculator');

const createExpense = async (req, res, next) => {
  try {
    const { groupId, title, amount, category, date, notes, paidByMemberId, splitType, participants } =
      req.body;

    const group = await findAccessibleGroup(groupId, req.user);
    const memberMap = new Map(group.members.map((m) => [m._id.toString(), m]));

    const payer = memberMap.get(String(paidByMemberId));
    if (!payer) {
      return res.status(400).json({
        success: false,
        message: 'Selected payer does not belong to this group.',
      });
    }

    const computedSplits = calculateSplits({
      amount,
      splitType,
      participants,
      memberMap,
    });

    const expense = await Expense.create({
      groupId: group._id,
      title: String(title).trim(),
      amount: Number(Number(amount).toFixed(2)),
      category: category || 'Other',
      date: date ? new Date(date) : new Date(),
      notes: String(notes || '').trim(),
      paidBy: {
        memberId: payer._id,
        memberName: payer.name,
      },
      splitType,
      splits: computedSplits,
      createdBy: req.user._id,
    });

    group.updatedAt = new Date();
    await group.save();

    return res.status(201).json({
      success: true,
      message: 'Expense added successfully.',
      expense,
    });
  } catch (err) {
    return next(err);
  }
};

const listExpenses = async (req, res, next) => {
  try {
    const { groupId, category, search } = req.query;
    const accessibleGroups = await getUserGroups(req.user);
    const groupMap = new Map(accessibleGroups.map((g) => [g._id.toString(), g.name]));

    let targetGroupIds = accessibleGroups.map((g) => g._id);
    if (groupId && groupId !== 'all') {
      if (!groupMap.has(String(groupId))) {
        return res.status(403).json({
          success: false,
          message: 'You do not have access to this group.',
        });
      }
      targetGroupIds = [groupId];
    }

    const query = { groupId: { $in: targetGroupIds } };
    if (category && category !== 'all') {
      query.category = category;
    }
    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.title = { $regex: escaped, $options: 'i' };
    }

    const expenses = await Expense.find(query).sort({ date: -1, createdAt: -1 }).lean();
    const enriched = expenses.map((e) => ({
      ...e,
      groupName: groupMap.get(e.groupId.toString()) || 'Group',
    }));

    return res.status(200).json({
      success: true,
      expenses: enriched,
    });
  } catch (err) {
    return next(err);
  }
};

const updateExpense = async (req, res, next) => {
  try {
    const existing = await Expense.findById(req.params.expenseId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Expense not found.',
      });
    }

    const group = await findAccessibleGroup(existing.groupId, req.user);
    const memberMap = new Map(group.members.map((m) => [m._id.toString(), m]));

    const title = req.body.title !== undefined ? String(req.body.title).trim() : existing.title;
    const amount = req.body.amount !== undefined ? Number(req.body.amount) : existing.amount;
    const category = req.body.category || existing.category;
    const date = req.body.date ? new Date(req.body.date) : existing.date;
    const notes = req.body.notes !== undefined ? String(req.body.notes).trim() : existing.notes;
    const splitType = req.body.splitType || existing.splitType;
    const paidByMemberId = req.body.paidByMemberId || existing.paidBy.memberId.toString();

    const payer = memberMap.get(String(paidByMemberId));
    if (!payer) {
      return res.status(400).json({
        success: false,
        message: 'Selected payer does not belong to this group.',
      });
    }

    const participants =
      req.body.participants ||
      existing.splits.map((s) => ({
        memberId: s.memberId.toString(),
        amount: s.shareAmount,
        percentage: s.percentage,
      }));

    const computedSplits = calculateSplits({
      amount,
      splitType,
      participants,
      memberMap,
    });

    existing.title = title;
    existing.amount = Number(Number(amount).toFixed(2));
    existing.category = category;
    existing.date = date;
    existing.notes = notes;
    existing.paidBy = {
      memberId: payer._id,
      memberName: payer.name,
    };
    existing.splitType = splitType;
    existing.splits = computedSplits;

    await existing.save();
    group.updatedAt = new Date();
    await group.save();

    return res.status(200).json({
      success: true,
      message: 'Expense updated successfully.',
      expense: existing,
    });
  } catch (err) {
    return next(err);
  }
};

const deleteExpense = async (req, res, next) => {
  try {
    const existing = await Expense.findById(req.params.expenseId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Expense not found.',
      });
    }

    await findAccessibleGroup(existing.groupId, req.user);
    await Expense.findByIdAndDelete(existing._id);

    return res.status(200).json({
      success: true,
      message: 'Expense deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createExpense,
  listExpenses,
  updateExpense,
  deleteExpense,
};
