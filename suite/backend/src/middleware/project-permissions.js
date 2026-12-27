import { requireAuth, requireProjectAccess, requireProjectRole } from './auth.js';

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function setProject(projectKey) {
  return (req, _res, next) => {
    req.projectKey = projectKey;
    next();
  };
}

export function requireProjectRead(projectKey) {
  return [setProject(projectKey), requireAuth, requireProjectAccess, requireProjectRole('viewer')];
}

export function requireProjectWrite(projectKey) {
  return [setProject(projectKey), requireAuth, requireProjectAccess, requireProjectRole('editor')];
}

export function requireProjectAdmin(projectKey) {
  return [setProject(projectKey), requireAuth, requireProjectAccess, requireProjectRole('admin')];
}

export function requireProjectAutoRole(projectKey) {
  return [
    setProject(projectKey),
    requireAuth,
    requireProjectAccess,
    (req, res, next) => {
      if (req.path.includes('/admin')) return requireProjectRole('admin')(req, res, next);
      if (WRITE_METHODS.has(req.method)) return requireProjectRole('editor')(req, res, next);
      return requireProjectRole('viewer')(req, res, next);
    },
  ];
}
