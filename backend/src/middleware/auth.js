import { verifyAccessToken } from "../modules/shared/services/auth.service.js";
import { env } from "../config/env.js";

export function requireAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Missing token" });
  }

  try {
    req.user = verifyAccessToken(token);
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid/expired token" });
  }
}

export function optionalAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    req.user = verifyAccessToken(token);
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }

  next();
}

export function requireProjectAccess(req, res, next) {
  const projectKey = req.params.projectKey || req.projectKey;

  if (!projectKey) {
    return res.status(400).json({ error: "Missing projectKey" });
  }

  // blocca chiavi non registrate
  if (env.projectKeys.length && !env.projectKeys.includes(projectKey)) {
    return res.status(404).json({ error: "Unknown projectKey" });
  }

  const allowed = req.user?.allowedProjects || [];

  if (req.user?.role !== "admin" && !allowed.includes(projectKey)) {
    return res.status(403).json({ error: "Not allowed for this project" });
  }

  req.projectKey = projectKey;
  req.projectRole = req.user?.role === "admin" ? "admin" : (req.user?.projectRoles?.[projectKey] || req.user?.projectRoles?.get?.(projectKey) || "editor");
  next();
}

export function requireProjectRole(requiredRole = "viewer") {
  const levels = { viewer: 1, editor: 2, manager: 3, admin: 4 };
  return (req, res, next) => {
    if (req.user?.role === "admin") return next();
    const role = req.projectRole || "viewer";
    if ((levels[role] || 0) < (levels[requiredRole] || 1)) return res.status(403).json({ error: "Insufficient project role" });
    next();
  };
}