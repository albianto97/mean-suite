import {active} from '../sessions.js';
import { verifyAccessToken } from "../modules/shared/services/auth.service.js";
import { User } from "../modules/shared/models/User.js";
export { requireProjectAccess, requireProjectRole } from "./project-access.js";

function serializeAuthUser(user, decoded = {}) {
  return {
    ...decoded,
    sub: String(user._id),
    email: user.email,
    role: user.role,
    allowedProjects: Array.isArray(user.allowedProjects) ? user.allowedProjects.map(String) : [],
    projectRoles: user.projectRoles instanceof Map ? Object.fromEntries(user.projectRoles) : (user.projectRoles || {}),
    mustChangePassword: Boolean(user.mustChangePassword),
  };
}

export async function requireAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Missing token" });
  }

  let decoded;
  try { decoded=verifyAccessToken(token); }
  catch { return res.status(401).json({error:'Invalid/expired token'}); }
  try {
    const user = await User.findById(decoded.sub).select("_id email role allowedProjects projectRoles mustChangePassword sessionVersion");
    if (!user || !await active(decoded) || (decoded.sv||0)!==(user.sessionVersion||0)) return res.status(401).json({ error: "User not found" });

    // I permessi vengono sempre riletti dal DB: così approvazioni/rimozioni progetto
    // diventano effettive subito anche se il JWT emesso prima contiene permessi vecchi.
    req.user = serializeAuthUser(user, decoded);
    return next();
  } catch {
    return res.status(503).json({error:"Sessione temporaneamente non verificabile"});
  }
}

export async function optionalAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub).select("_id email role allowedProjects projectRoles mustChangePassword sessionVersion");
    req.user = user && await active(decoded) && (decoded.sv||0)===(user.sessionVersion||0) ? serializeAuthUser(user, decoded) : null;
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
