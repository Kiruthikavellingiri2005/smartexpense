const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const createApp = require('../app');

let mongod;
let server;
let baseUrl;

test.before(async () => {
  process.env.JWT_SECRET = 'test-secret-key-for-automated-e2e-verification-12345';
  process.env.CLIENT_URL = 'http://localhost:5173';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('full end-to-end flow: auth, groups, expenses, simplification, UPI, settlements, analytics', async () => {
  // 1. Health check
  const health = await api('/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.success, true);

  // 2. Signup Alice
  const aliceSignup = await api('/auth/signup', {
    method: 'POST',
    body: {
      name: 'Alice Sharma',
      email: 'alice@company.com',
      password: 'password123',
      upiId: 'alice@okaxis',
    },
  });
  assert.equal(aliceSignup.status, 201);
  const aliceToken = aliceSignup.data.token;
  assert.ok(aliceToken);

  // 3. Signup Bob
  const bobSignup = await api('/auth/signup', {
    method: 'POST',
    body: {
      name: 'Bob Verma',
      email: 'bob@company.com',
      password: 'password123',
      upiId: 'bob@ybl',
    },
  });
  assert.equal(bobSignup.status, 201);
  const bobToken = bobSignup.data.token;

  // 4. Create Group as Alice
  const grpRes = await api('/groups', {
    method: 'POST',
    token: aliceToken,
    body: {
      name: 'Goa Offsite',
      description: 'Team trip expenses',
      category: 'Trip',
    },
  });
  assert.equal(grpRes.status, 201);
  const groupId = grpRes.data.group._id;
  const aliceMemberId = grpRes.data.group.members[0]._id;

  // 5. Add Bob (registered user) & Charlie (guest member)
  const addBob = await api(`/groups/${groupId}/members`, {
    method: 'POST',
    token: aliceToken,
    body: { email: 'bob@company.com' },
  });
  assert.equal(addBob.status, 201);
  const bobMemberId = addBob.data.member._id;

  const addCharlie = await api(`/groups/${groupId}/members`, {
    method: 'POST',
    token: aliceToken,
    body: { name: 'Charlie Rao', upiId: 'charlie@okicici' },
  });
  assert.equal(addCharlie.status, 201);
  const charlieMemberId = addCharlie.data.member._id;

  // 6. Add Equal expense (Alice pays 900 split 3 ways -> 300 each)
  const exp1 = await api('/expenses', {
    method: 'POST',
    token: aliceToken,
    body: {
      groupId,
      title: 'Airport Cab',
      amount: 900,
      category: 'Travel',
      date: new Date().toISOString(),
      paidByMemberId: aliceMemberId,
      splitType: 'equal',
      participants: [
        { memberId: aliceMemberId },
        { memberId: bobMemberId },
        { memberId: charlieMemberId },
      ],
    },
  });
  assert.equal(exp1.status, 201);

  // 7. Add Exact expense (Bob pays 600: Alice 100, Bob 200, Charlie 300)
  const exp2 = await api('/expenses', {
    method: 'POST',
    token: bobToken,
    body: {
      groupId,
      title: 'Seafood Dinner',
      amount: 600,
      category: 'Food',
      date: new Date().toISOString(),
      paidByMemberId: bobMemberId,
      splitType: 'exact',
      participants: [
        { memberId: aliceMemberId, amount: 100 },
        { memberId: bobMemberId, amount: 200 },
        { memberId: charlieMemberId, amount: 300 },
      ],
    },
  });
  assert.equal(exp2.status, 201);

  // 8. Verify Percentage validation rejects != 100%
  const badExp = await api('/expenses', {
    method: 'POST',
    token: aliceToken,
    body: {
      groupId,
      title: 'Bad Split',
      amount: 500,
      category: 'Other',
      paidByMemberId: aliceMemberId,
      splitType: 'percentage',
      participants: [
        { memberId: aliceMemberId, percentage: 50 },
        { memberId: bobMemberId, percentage: 20 },
      ],
    },
  });
  assert.equal(badExp.status, 400);

  // 9. Verify Dashboard for Alice
  // Total group expenses = 1500, Alice paid = 900, Alice share = 300 + 100 = 400 => net +500
  const dash = await api('/dashboard', { token: aliceToken });
  assert.equal(dash.status, 200);
  assert.equal(dash.data.stats.totalGroupExpenses, 1500);
  assert.equal(dash.data.stats.totalAmountPaid, 900);
  assert.equal(dash.data.stats.amountToReceive, 500);
  assert.equal(dash.data.stats.amountOwed, 0);

  // 10. Check Simplified Settlements & UPI link
  // Alice: +500, Bob: +100, Charlie: -600
  const details = await api(`/groups/${groupId}`, { token: bobToken });
  assert.equal(details.status, 200);
  assert.equal(details.data.simplifiedSettlements.length, 2);
  assert.equal(details.data.simplifiedSettlements[0].from.name, 'Charlie Rao');
  assert.equal(details.data.simplifiedSettlements[0].to.name, 'Alice Sharma');
  assert.equal(details.data.simplifiedSettlements[0].amount, 500);
  assert.ok(details.data.simplifiedSettlements[0].upiLink.startsWith('upi://pay?'));

  // 11. Edit expense 2 (update title & amount)
  const editExp = await api(`/expenses/${exp2.data.expense._id}`, {
    method: 'PUT',
    token: bobToken,
    body: {
      title: 'Team Seafood Dinner',
      amount: 600,
      splitType: 'exact',
      participants: [
        { memberId: aliceMemberId, amount: 100 },
        { memberId: bobMemberId, amount: 200 },
        { memberId: charlieMemberId, amount: 300 },
      ],
    },
  });
  assert.equal(editExp.status, 200);
  assert.equal(editExp.data.expense.title, 'Team Seafood Dinner');

  // 12. Record manual settlement Charlie -> Alice 500
  const settle = await api('/settlements', {
    method: 'POST',
    token: aliceToken,
    body: {
      groupId,
      fromMemberId: charlieMemberId,
      toMemberId: aliceMemberId,
      amount: 500,
      method: 'upi_manual',
      note: 'Confirmed in GPay',
    },
  });
  assert.equal(settle.status, 201);
  assert.equal(settle.data.settlement.verified, false);

  const afterDash = await api('/dashboard', { token: aliceToken });
  assert.equal(afterDash.data.stats.amountToReceive, 0);

  // 13. Check Analytics
  const analytics = await api('/analytics', { token: aliceToken });
  assert.equal(analytics.status, 200);
  assert.equal(analytics.data.summary.totalSpend, 1500);
  assert.equal(analytics.data.categoryBreakdown.length, 2);
});
