const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const createApp = require('../app');

let mongod;
let server;
let baseUrl;

test.before(async () => {
  process.env.JWT_SECRET = 'video-e2e-test-secret-key-1234567890';
  process.env.CLIENT_URL = 'http://localhost:5173';
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}/api`;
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

test('videos API: storage status, group-only access control, likes, comments, path validation', async () => {
  // Signup Alice (creator), Bob (member), Eve (outsider)
  const alice = await api('/auth/signup', {
    method: 'POST',
    body: { name: 'Alice', email: 'alice.v@example.com', password: 'password123' },
  });
  const bob = await api('/auth/signup', {
    method: 'POST',
    body: { name: 'Bob', email: 'bob.v@example.com', password: 'password123' },
  });
  const eve = await api('/auth/signup', {
    method: 'POST',
    body: { name: 'Eve', email: 'eve.v@example.com', password: 'password123' },
  });

  // 1. Storage status reports unconfigured honestly
  const statusRes = await api('/videos/status', { token: alice.data.token });
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.data.configured, false);

  // 2. Create group as Alice and add Bob (Eve is NOT added)
  const grp = await api('/groups', {
    method: 'POST',
    token: alice.data.token,
    body: { name: 'Manali Trip', category: 'Trip' },
  });
  const groupId = grp.data.group._id;

  await api(`/groups/${groupId}/members`, {
    method: 'POST',
    token: alice.data.token,
    body: { email: 'bob.v@example.com' },
  });

  // 3. upload-url returns 503 with clear env setup message when Supabase isn't configured
  const uploadUrlRes = await api('/videos/upload-url', {
    method: 'POST',
    token: alice.data.token,
    body: {
      groupId,
      fileName: 'vlog.mp4',
      mimeType: 'video/mp4',
      sizeBytes: 1024000,
    },
  });
  assert.equal(uploadUrlRes.status, 503);
  assert.match(uploadUrlRes.data.message, /SUPABASE_URL/);

  // 4. Path injection rejected
  const badPath = await api('/videos', {
    method: 'POST',
    token: alice.data.token,
    body: {
      groupId,
      title: 'Sneaky Video',
      storagePath: 'groups/other-group/hack.mp4',
      mimeType: 'video/mp4',
      sizeBytes: 500000,
    },
  });
  assert.equal(badPath.status, 400);

  // 5. Alice creates a valid video metadata record
  const created = await api('/videos', {
    method: 'POST',
    token: alice.data.token,
    body: {
      groupId,
      title: 'Solang Valley Highlights',
      description: 'Best clips from day 2 of our trip',
      storagePath: `groups/${groupId}/12345-solang.mp4`,
      bucket: 'group-videos',
      mimeType: 'video/mp4',
      sizeBytes: 4200000,
      durationSec: 45,
    },
  });
  assert.equal(created.status, 201);
  const videoId = created.data.video._id;

  // 6. Group member Bob can list and watch the video
  const bobList = await api('/videos', { token: bob.data.token });
  assert.equal(bobList.status, 200);
  assert.equal(bobList.data.videos.length, 1);

  const bobWatch = await api(`/videos/${videoId}`, { token: bob.data.token });
  assert.equal(bobWatch.status, 200);
  assert.equal(bobWatch.data.video.title, 'Solang Valley Highlights');
  assert.equal(bobWatch.data.video.views, 1);
  assert.equal(bobWatch.data.video.canDelete, false);

  // 7. Outsider Eve CANNOT see, watch, like, comment, or delete
  const eveList = await api('/videos', { token: eve.data.token });
  assert.equal(eveList.status, 200);
  assert.equal(eveList.data.videos.length, 0);

  assert.equal((await api(`/videos?groupId=${groupId}`, { token: eve.data.token })).status, 403);
  assert.equal((await api(`/videos/${videoId}`, { token: eve.data.token })).status, 403);
  assert.equal((await api(`/videos/${videoId}/like`, { method: 'POST', token: eve.data.token })).status, 403);
  assert.equal(
    (
      await api(`/videos/${videoId}/comments`, {
        method: 'POST',
        token: eve.data.token,
        body: { text: 'Trying to sneak in' },
      })
    ).status,
    403
  );
  assert.equal((await api(`/videos/${videoId}`, { method: 'DELETE', token: eve.data.token })).status, 403);

  // 8. Bob likes and unlikes
  const like1 = await api(`/videos/${videoId}/like`, { method: 'POST', token: bob.data.token });
  assert.equal(like1.status, 200);
  assert.equal(like1.data.likedByMe, true);
  assert.equal(like1.data.likeCount, 1);

  const like2 = await api(`/videos/${videoId}/like`, { method: 'POST', token: bob.data.token });
  assert.equal(like2.data.likedByMe, false);
  assert.equal(like2.data.likeCount, 0);

  // 9. Bob comments and deletes his own comment
  const commentRes = await api(`/videos/${videoId}/comments`, {
    method: 'POST',
    token: bob.data.token,
    body: { text: 'Amazing footage!' },
  });
  assert.equal(commentRes.status, 201);
  assert.equal(commentRes.data.commentCount, 1);
  const commentId = commentRes.data.comment._id;

  // Bob cannot delete Alice's video
  assert.equal((await api(`/videos/${videoId}`, { method: 'DELETE', token: bob.data.token })).status, 403);

  // Bob can delete his own comment
  const delComment = await api(`/videos/${videoId}/comments/${commentId}`, {
    method: 'DELETE',
    token: bob.data.token,
  });
  assert.equal(delComment.status, 200);
  assert.equal(delComment.data.commentCount, 0);

  // 10. Uploader Alice can delete the video
  const delVideo = await api(`/videos/${videoId}`, { method: 'DELETE', token: alice.data.token });
  assert.equal(delVideo.status, 200);
});
