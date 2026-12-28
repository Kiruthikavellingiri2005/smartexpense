const { toPaise, fromPaise } = require('./splitCalculator');

/**
 * Calculates individual net balances for every member in a group.
 * Positive balance => others owe this member (creditor / to receive).
 * Negative balance => this member owes others (debtor / owed).
 */
function calculateGroupBalances(members, expenses, settlements = []) {
  const map = new Map();

  for (const m of members) {
    const id = String(m._id);
    map.set(id, {
      memberId: id,
      userId: m.userId ? String(m.userId) : null,
      name: m.name,
      email: m.email || '',
      upiId: m.upiId || '',
      role: m.role || 'member',
      totalPaidPaise: 0,
      totalSharePaise: 0,
      settledOutPaise: 0,
      settledInPaise: 0,
      netPaise: 0,
    });
  }

  for (const exp of expenses) {
    const payerId = String(exp.paidBy.memberId);
    if (map.has(payerId)) {
      map.get(payerId).totalPaidPaise += toPaise(exp.amount);
    }

    for (const split of exp.splits) {
      const pid = String(split.memberId);
      if (map.has(pid)) {
        map.get(pid).totalSharePaise += toPaise(split.shareAmount);
      }
    }
  }

  for (const s of settlements) {
    const fromId = String(s.fromMember.memberId);
    const toId = String(s.toMember.memberId);
    const amtPaise = toPaise(s.amount);

    if (map.has(fromId)) {
      map.get(fromId).settledOutPaise += amtPaise;
    }
    if (map.has(toId)) {
      map.get(toId).settledInPaise += amtPaise;
    }
  }

  const balances = Array.from(map.values()).map((entry) => {
    // Paying an expense increases balance; owing a share decreases it.
    // Recording a settlement from A -> B increases A's balance and decreases B's balance.
    const netPaise =
      entry.totalPaidPaise -
      entry.totalSharePaise +
      entry.settledOutPaise -
      entry.settledInPaise;

    return {
      memberId: entry.memberId,
      userId: entry.userId,
      name: entry.name,
      email: entry.email,
      upiId: entry.upiId,
      role: entry.role,
      totalPaid: fromPaise(entry.totalPaidPaise),
      totalShare: fromPaise(entry.totalSharePaise),
      settledOut: fromPaise(entry.settledOutPaise),
      settledIn: fromPaise(entry.settledInPaise),
      netBalance: fromPaise(netPaise),
      netPaise,
    };
  });

  return balances;
}

/**
 * Greedy debt simplification algorithm.
 * Repeatedly matches the largest debtor with the largest creditor
 * to minimize the number of settlement transactions.
 */
function simplifyDebts(balances) {
  const creditors = [];
  const debtors = [];

  for (const b of balances) {
    const netPaise = typeof b.netPaise === 'number' ? b.netPaise : toPaise(b.netBalance);
    if (netPaise > 1) {
      creditors.push({
        memberId: b.memberId,
        userId: b.userId || null,
        name: b.name,
        email: b.email || '',
        upiId: b.upiId || '',
        amountPaise: netPaise,
      });
    } else if (netPaise < -1) {
      debtors.push({
        memberId: b.memberId,
        userId: b.userId || null,
        name: b.name,
        email: b.email || '',
        upiId: b.upiId || '',
        amountPaise: Math.abs(netPaise),
      });
    }
  }

  const transactions = [];

  while (creditors.length > 0 && debtors.length > 0) {
    creditors.sort((a, b) => b.amountPaise - a.amountPaise);
    debtors.sort((a, b) => b.amountPaise - a.amountPaise);

    const topCreditor = creditors[0];
    const topDebtor = debtors[0];
    const settlePaise = Math.min(topCreditor.amountPaise, topDebtor.amountPaise);

    if (settlePaise > 0) {
      transactions.push({
        from: {
          memberId: topDebtor.memberId,
          userId: topDebtor.userId,
          name: topDebtor.name,
          email: topDebtor.email,
        },
        to: {
          memberId: topCreditor.memberId,
          userId: topCreditor.userId,
          name: topCreditor.name,
          email: topCreditor.email,
          upiId: topCreditor.upiId,
        },
        amount: fromPaise(settlePaise),
      });
    }

    topCreditor.amountPaise -= settlePaise;
    topDebtor.amountPaise -= settlePaise;

    if (topCreditor.amountPaise <= 1) creditors.shift();
    if (topDebtor.amountPaise <= 1) debtors.shift();
  }

  return transactions;
}

module.exports = {
  calculateGroupBalances,
  simplifyDebts,
};
