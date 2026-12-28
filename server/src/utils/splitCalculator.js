const toPaise = (amount) => Math.round(Number(amount) * 100);
const fromPaise = (paise) => Number((paise / 100).toFixed(2));

/**
 * Computes validated split shares that sum EXACTLY to `amount`.
 * Works in integer paise to prevent floating-point drift.
 */
function calculateSplits({ amount, splitType, participants, memberMap }) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    const err = new Error('Expense amount must be a positive number.');
    err.statusCode = 400;
    throw err;
  }

  if (!Array.isArray(participants) || participants.length === 0) {
    const err = new Error('Please select at least one participant.');
    err.statusCode = 400;
    throw err;
  }

  const seenIds = new Set();
  for (const p of participants) {
    const id = String(p.memberId || '').trim();
    if (!id || !memberMap.has(id)) {
      const err = new Error('Every participant must belong to this group.');
      err.statusCode = 400;
      throw err;
    }
    if (seenIds.has(id)) {
      const err = new Error('Duplicate participant detected in split.');
      err.statusCode = 400;
      throw err;
    }
    seenIds.add(id);
  }

  const totalPaise = toPaise(numericAmount);
  if (totalPaise <= 0) {
    const err = new Error('Expense amount must be at least 0.01.');
    err.statusCode = 400;
    throw err;
  }

  if (splitType === 'equal') {
    const count = participants.length;
    const basePaise = Math.floor(totalPaise / count);
    let remainder = totalPaise - basePaise * count;

    return participants.map((p) => {
      const id = String(p.memberId);
      const member = memberMap.get(id);
      const extra = remainder > 0 ? 1 : 0;
      remainder -= extra;
      return {
        memberId: member._id,
        memberName: member.name,
        shareAmount: fromPaise(basePaise + extra),
        percentage: null,
      };
    });
  }

  if (splitType === 'exact') {
    let sumPaise = 0;
    const computed = participants.map((p) => {
      const id = String(p.memberId);
      const member = memberMap.get(id);
      const share = Number(p.amount);
      if (!Number.isFinite(share) || share < 0) {
        const err = new Error(`Invalid exact amount for ${member.name}.`);
        err.statusCode = 400;
        throw err;
      }
      const sharePaise = toPaise(share);
      sumPaise += sharePaise;
      return {
        memberId: member._id,
        memberName: member.name,
        shareAmount: fromPaise(sharePaise),
        percentage: null,
      };
    });

    if (Math.abs(sumPaise - totalPaise) > 1) {
      const err = new Error(
        `Exact split amounts (₹${fromPaise(sumPaise).toFixed(2)}) must add up to the total expense (₹${fromPaise(totalPaise).toFixed(2)}).`
      );
      err.statusCode = 400;
      throw err;
    }

    // Reconcile at most 1 paisa rounding variance on the first positive share
    const diff = totalPaise - sumPaise;
    if (diff !== 0) {
      const idx = computed.findIndex((s) => toPaise(s.shareAmount) + diff >= 0);
      if (idx >= 0) {
        computed[idx].shareAmount = fromPaise(toPaise(computed[idx].shareAmount) + diff);
      }
    }

    return computed;
  }

  if (splitType === 'percentage') {
    let percentSum = 0;
    const rawItems = participants.map((p) => {
      const id = String(p.memberId);
      const member = memberMap.get(id);
      const pct = Number(p.percentage);
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        const err = new Error(`Invalid percentage for ${member.name}. Must be between 0 and 100.`);
        err.statusCode = 400;
        throw err;
      }
      percentSum += pct;
      const exactPaise = (totalPaise * pct) / 100;
      const floored = Math.floor(exactPaise);
      return {
        memberId: member._id,
        memberName: member.name,
        percentage: Number(pct.toFixed(2)),
        floored,
        fraction: exactPaise - floored,
      };
    });

    if (Math.abs(percentSum - 100) > 0.05) {
      const err = new Error(
        `Split percentages (${percentSum.toFixed(2)}%) must add up to 100%.`
      );
      err.statusCode = 400;
      throw err;
    }

    const allocatedPaise = rawItems.reduce((acc, item) => acc + item.floored, 0);
    let remainder = totalPaise - allocatedPaise;

    // Largest remainder method for fair rounding
    const order = rawItems
      .map((item, idx) => ({ idx, fraction: item.fraction }))
      .sort((a, b) => b.fraction - a.fraction);

    for (let i = 0; i < order.length && remainder > 0; i += 1) {
      rawItems[order[i].idx].floored += 1;
      remainder -= 1;
    }

    return rawItems.map((item) => ({
      memberId: item.memberId,
      memberName: item.memberName,
      shareAmount: fromPaise(item.floored),
      percentage: item.percentage,
    }));
  }

  const err = new Error('Invalid split type. Use equal, exact, or percentage.');
  err.statusCode = 400;
  throw err;
}

module.exports = {
  calculateSplits,
  toPaise,
  fromPaise,
};
