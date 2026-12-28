const Expense = require('../models/Expense');
const { EXPENSE_CATEGORIES } = require('../models/Expense');
const { getUserGroups } = require('../utils/groupAccess');
const { toPaise, fromPaise } = require('../utils/splitCalculator');

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const getAnalytics = async (req, res, next) => {
  try {
    const { groupId, months = 6 } = req.query;
    const monthCount = Math.min(Math.max(Number(months) || 6, 3), 12);

    const groups = await getUserGroups(req.user);
    const groupMap = new Map(groups.map((g) => [g._id.toString(), g.name]));
    let targetGroupIds = groups.map((g) => g._id);

    if (groupId && groupId !== 'all') {
      if (!groupMap.has(String(groupId))) {
        return res.status(403).json({
          success: false,
          message: 'You do not have access to this group.',
        });
      }
      targetGroupIds = [groupId];
    }

    const expenses = await Expense.find({ groupId: { $in: targetGroupIds } }).lean();

    // Prepare rolling monthly buckets
    const now = new Date();
    const monthlyBuckets = [];
    const monthlyMap = new Map();

    for (let i = monthCount - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = {
        key,
        label: `${MONTH_LABELS[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
        totalPaise: 0,
        count: 0,
      };
      monthlyBuckets.push(bucket);
      monthlyMap.set(key, bucket);
    }

    const categoryPaiseMap = new Map(EXPENSE_CATEGORIES.map((c) => [c, 0]));
    const groupPaiseMap = new Map();
    let totalSpendPaise = 0;

    for (const exp of expenses) {
      const amtPaise = toPaise(exp.amount);
      totalSpendPaise += amtPaise;

      const d = new Date(exp.date);
      const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyMap.has(mKey)) {
        const b = monthlyMap.get(mKey);
        b.totalPaise += amtPaise;
        b.count += 1;
      }

      const cat = exp.category || 'Other';
      categoryPaiseMap.set(cat, (categoryPaiseMap.get(cat) || 0) + amtPaise);

      const gId = exp.groupId.toString();
      groupPaiseMap.set(gId, (groupPaiseMap.get(gId) || 0) + amtPaise);
    }

    const monthlyBreakdown = monthlyBuckets.map((b) => ({
      month: b.label,
      key: b.key,
      total: fromPaise(b.totalPaise),
      count: b.count,
    }));

    const categoryBreakdown = Array.from(categoryPaiseMap.entries())
      .map(([category, paise]) => ({
        category,
        total: fromPaise(paise),
        percentage:
          totalSpendPaise > 0 ? Number(((paise / totalSpendPaise) * 100).toFixed(1)) : 0,
      }))
      .filter((item) => item.total > 0)
      .sort((a, b) => b.total - a.total);

    const groupBreakdown = Array.from(groupPaiseMap.entries())
      .map(([id, paise]) => ({
        groupId: id,
        groupName: groupMap.get(id) || 'Group',
        total: fromPaise(paise),
      }))
      .sort((a, b) => b.total - a.total);

    const topCategory = categoryBreakdown[0] || null;
    const activeMonths = monthlyBreakdown.filter((m) => m.total > 0).length;
    const avgMonthlySpend = activeMonths > 0
      ? fromPaise(
          Math.round(
            monthlyBuckets.reduce((acc, b) => acc + b.totalPaise, 0) / activeMonths
          )
        )
      : 0;

    return res.status(200).json({
      success: true,
      summary: {
        totalSpend: fromPaise(totalSpendPaise),
        expenseCount: expenses.length,
        avgMonthlySpend,
        topCategory: topCategory ? topCategory.category : 'None',
        topCategoryAmount: topCategory ? topCategory.total : 0,
      },
      monthlyBreakdown,
      categoryBreakdown,
      groupBreakdown,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = { getAnalytics };
