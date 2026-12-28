const Group = require('../models/Group');
const User = require('../models/User');

/**
 * Finds all groups where the given user is creator, linked member, or matched by email.
 */
async function getUserGroups(user) {
  return Group.find({
    $or: [
      { createdBy: user._id },
      { 'members.userId': user._id },
      ...(user.email ? [{ 'members.email': user.email.toLowerCase() }] : []),
    ],
  }).sort({ updatedAt: -1 });
}

/**
 * Finds a single group and confirms the current user has access to it.
 */
async function findAccessibleGroup(groupId, user) {
  const group = await Group.findById(groupId);
  if (!group) {
    const err = new Error('Group not found.');
    err.statusCode = 404;
    throw err;
  }

  const userIdStr = user._id.toString();
  const userEmail = (user.email || '').toLowerCase();

  const isCreator = group.createdBy.toString() === userIdStr;
  const isMember = group.members.some(
    (m) =>
      (m.userId && m.userId.toString() === userIdStr) ||
      (userEmail && m.email && m.email.toLowerCase() === userEmail)
  );

  if (!isCreator && !isMember) {
    const err = new Error('You do not have permission to access this group.');
    err.statusCode = 403;
    throw err;
  }

  return group;
}

/**
 * Finds the member record corresponding to the authenticated user inside a group.
 */
function findMemberForUser(group, user) {
  const userIdStr = user._id.toString();
  const userEmail = (user.email || '').toLowerCase();
  return (
    group.members.find(
      (m) =>
        (m.userId && m.userId.toString() === userIdStr) ||
        (userEmail && m.email && m.email.toLowerCase() === userEmail)
    ) || null
  );
}

/**
 * Hydrates member UPI IDs from linked User documents so profile updates reflect immediately.
 */
async function hydrateMembers(members) {
  const userIds = members.filter((m) => m.userId).map((m) => m.userId);
  if (userIds.length === 0) return members.map((m) => m.toObject());

  const users = await User.find({ _id: { $in: userIds } }).select('name email upiId');
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));

  return members.map((m) => {
    const obj = typeof m.toObject === 'function' ? m.toObject() : { ...m };
    if (obj.userId && userMap.has(obj.userId.toString())) {
      const linked = userMap.get(obj.userId.toString());
      if (linked.upiId) {
        obj.upiId = linked.upiId;
      }
      if (!obj.email && linked.email) {
        obj.email = linked.email;
      }
    }
    return obj;
  });
}

module.exports = {
  getUserGroups,
  findAccessibleGroup,
  findMemberForUser,
  hydrateMembers,
};
