const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateSplits } = require('../utils/splitCalculator');
const { calculateGroupBalances, simplifyDebts } = require('../utils/debtSimplifier');
const { buildUpiLink, isValidUpiId } = require('../utils/upi');

const members = [
  { _id: 'm1', userId: 'u1', name: 'Alice', email: 'alice@example.com', upiId: 'alice@okaxis' },
  { _id: 'm2', userId: 'u2', name: 'Bob', email: 'bob@example.com', upiId: 'bob@ybl' },
  { _id: 'm3', userId: null, name: 'Charlie', email: 'charlie@example.com', upiId: '' },
];
const memberMap = new Map(members.map((m) => [m._id, m]));

test('equal split handles rounding remainder so shares sum exactly to total', () => {
  const splits = calculateSplits({
    amount: 100,
    splitType: 'equal',
    participants: [{ memberId: 'm1' }, { memberId: 'm2' }, { memberId: 'm3' }],
    memberMap,
  });

  assert.equal(splits.length, 3);
  const sum = Number(splits.reduce((acc, s) => acc + s.shareAmount, 0).toFixed(2));
  assert.equal(sum, 100);
  assert.equal(splits[0].shareAmount, 33.34);
  assert.equal(splits[1].shareAmount, 33.33);
  assert.equal(splits[2].shareAmount, 33.33);
});

test('exact split validates total and rejects mismatch', () => {
  const ok = calculateSplits({
    amount: 500,
    splitType: 'exact',
    participants: [
      { memberId: 'm1', amount: 200 },
      { memberId: 'm2', amount: 180.5 },
      { memberId: 'm3', amount: 119.5 },
    ],
    memberMap,
  });
  assert.equal(ok.reduce((acc, s) => acc + s.shareAmount, 0), 500);

  assert.throws(() => {
    calculateSplits({
      amount: 500,
      splitType: 'exact',
      participants: [
        { memberId: 'm1', amount: 200 },
        { memberId: 'm2', amount: 200 },
      ],
      memberMap,
    });
  }, /must add up/);
});

test('percentage split distributes using largest remainder and sums to total', () => {
  const splits = calculateSplits({
    amount: 1000,
    splitType: 'percentage',
    participants: [
      { memberId: 'm1', percentage: 50 },
      { memberId: 'm2', percentage: 30 },
      { memberId: 'm3', percentage: 20 },
    ],
    memberMap,
  });
  assert.deepEqual(
    splits.map((s) => s.shareAmount),
    [500, 300, 200]
  );

  assert.throws(() => {
    calculateSplits({
      amount: 1000,
      splitType: 'percentage',
      participants: [
        { memberId: 'm1', percentage: 40 },
        { memberId: 'm2', percentage: 40 },
      ],
      memberMap,
    });
  }, /100%/);
});

test('greedy debt simplification minimizes transactions and balances settle to zero', () => {
  const expenses = [
    {
      amount: 900,
      paidBy: { memberId: 'm1', memberName: 'Alice' },
      splits: [
        { memberId: 'm1', memberName: 'Alice', shareAmount: 300 },
        { memberId: 'm2', memberName: 'Bob', shareAmount: 300 },
        { memberId: 'm3', memberName: 'Charlie', shareAmount: 300 },
      ],
    },
    {
      amount: 600,
      paidBy: { memberId: 'm2', memberName: 'Bob' },
      splits: [
        { memberId: 'm1', memberName: 'Alice', shareAmount: 200 },
        { memberId: 'm2', memberName: 'Bob', shareAmount: 200 },
        { memberId: 'm3', memberName: 'Charlie', shareAmount: 200 },
      ],
    },
  ];

  // Net: Alice +400, Bob +100, Charlie -500
  const balances = calculateGroupBalances(members, expenses, []);
  const txns = simplifyDebts(balances);

  assert.equal(txns.length, 2);
  assert.equal(txns[0].from.name, 'Charlie');
  assert.equal(txns[0].to.name, 'Alice');
  assert.equal(txns[0].amount, 400);
  assert.equal(txns[1].from.name, 'Charlie');
  assert.equal(txns[1].to.name, 'Bob');
  assert.equal(txns[1].amount, 100);

  // After recording Charlie -> Alice 400, only Charlie -> Bob 100 remains
  const afterBalances = calculateGroupBalances(members, expenses, [
    {
      fromMember: { memberId: 'm3', memberName: 'Charlie' },
      toMember: { memberId: 'm1', memberName: 'Alice' },
      amount: 400,
    },
  ]);
  const remaining = simplifyDebts(afterBalances);
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].amount, 100);
});

test('UPI link builder validates UPI ID and generates valid URI', () => {
  assert.equal(isValidUpiId('alice@okaxis'), true);
  assert.equal(isValidUpiId('invalid-upi'), false);

  const link = buildUpiLink({
    upiId: 'alice@okaxis',
    payeeName: 'Alice',
    amount: 450.5,
    note: 'Goa Trip',
  });
  assert.ok(link.startsWith('upi://pay?'));
  assert.ok(link.includes('pa=alice%40okaxis'));
  assert.ok(link.includes('am=450.50'));
  assert.ok(link.includes('cu=INR'));

  assert.equal(buildUpiLink({ upiId: '', payeeName: 'Charlie', amount: 100 }), null);
});
