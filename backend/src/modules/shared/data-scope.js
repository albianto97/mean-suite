function requireUserId(userId) {
  if (!userId) throw new Error('userId is required to build a private data scope');
  return userId;
}

export function hasProjectAccess(user, projectKey) {
  return user?.role === 'admin' || (user?.allowedProjects || []).includes(projectKey);
}

export function frigoReadableScope(userId) {
  const id = requireUserId(userId);
  return {
    $or: [
      { owner: id },
      { createdBy: id },
      { 'sharedWith.userId': id },
    ],
  };
}

export function frigoWritableScope(userId) {
  const id = requireUserId(userId);
  return {
    $or: [
      { owner: id },
      { createdBy: id },
      { sharedWith: { $elemMatch: { userId: id, role: 'editor' } } },
    ],
  };
}

export function frigoOwnedScope(userId) {
  const id = requireUserId(userId);
  return { $or: [{ owner: id }, { createdBy: id }] };
}

export function speseOwnedScope(userId) {
  return { userId: requireUserId(userId) };
}

export function valigiaReadableScope(userId) {
  const id = requireUserId(userId);
  return { $or: [{ userId: id }, { 'sharedWith.userId': id }] };
}

export function valigiaOwnedScope(userId) {
  return { userId: requireUserId(userId) };
}

export function regaliVisibleEventsScope(userId, cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000)) {
  const id = requireUserId(userId);
  return { $or: [{ owner: id }, { createdBy: id }, { date: { $gte: cutoff } }] };
}

export function combineScopes(...scopes) {
  const active = scopes.filter((scope) => scope && Object.keys(scope).length);
  if (!active.length) return {};
  if (active.length === 1) return active[0];
  return { $and: active };
}
