import { env } from '../config/env.js';

export function requireProjectAccess(req, res, next) {
  const projectKey = req.params.projectKey || req.projectKey;

  if (!projectKey) {
    return res.status(400).json({ error: 'Missing projectKey' });
  }

  if (env.projectKeys.length && !env.projectKeys.includes(projectKey)) {
    return res.status(404).json({ error: 'Unknown projectKey' });
  }

  const allowed = req.user?.allowedProjects || [];
  if (req.user?.role !== 'admin' && !allowed.includes(projectKey)) {
    return res.status(403).json({ error: 'Not allowed for this project' });
  }

  req.projectKey = projectKey;
  req.projectRole = req.user?.role === 'admin'
    ? 'admin'
    : (req.user?.projectRoles?.[projectKey] || 'editor');
  next();
}

export function requireProjectRole(requiredRole = 'viewer') {
  const levels = { viewer: 1, editor: 2, manager: 3, admin: 4 };
  return (req, res, next) => {
    if (req.user?.role === 'admin') return next();
    const role = req.projectRole || 'viewer';
    if ((levels[role] || 0) < (levels[requiredRole] || 1)) {
      return res.status(403).json({ error: 'Insufficient project role' });
    }
    next();
  };
}
