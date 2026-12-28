export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Admin only" });
  }
  next();
}

import rateLimit from 'express-rate-limit';
import { User } from '../modules/shared/models/User.js';

// Run after requireAuth and requireAdmin. Never reuse proof across mutations.
export const confirmAdmin = [
  rateLimit({
    windowMs: 5 * 60_000, limit: 8, skipSuccessfulRequests: true,
    keyGenerator: req => req.user.sub,
    message: { error: 'Troppi tentativi. Riprova tra cinque minuti.' },
  }),
  async (req, res, next) => {
    const password = req.body?.adminPassword;
    if (req.body) delete req.body.adminPassword;
    if (typeof password !== 'string' || !password || password.length > 1024)
      return res.status(403).json({error: 'Inserisci la tua password amministratore.'});
    const actor = await User.findOne({_id: req.user.sub, role:'admin'}).select('passwordHash');
    if (!actor || !await actor.verifyPassword(password))
      return res.status(403).json({error:'Password amministratore errata. Nessuna modifica effettuata.'});
    next();
  }
];
