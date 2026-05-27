import { Router } from "express";
import { requireAuth, requireProjectAccess } from "../../../../middleware/auth.js";
import { requireAdmin } from "../../../../middleware/admin.js";
import { listPlayers, me, publicProfile, ranking, updateMe } from "../controllers/player.controller.js";
import { createSingleMatch, listMatches } from "../controllers/match.controller.js";
import { createTournament, generateRoundRobin, getTournament, listTournaments } from "../controllers/tournament.controller.js";

const router = Router();

router.use((req, res, next) => {
  req.projectKey = "pingpong";
  next();
});

router.use(requireAuth, requireProjectAccess);

router.get("/players/me", me);
router.patch("/players/me", updateMe);
router.get("/players", listPlayers);
router.get("/players/ranking", ranking);
router.get("/players/:id", publicProfile);

router.get("/matches", listMatches);
router.post("/matches/single", createSingleMatch);

router.get("/tournaments", listTournaments);
router.get("/tournaments/:id", getTournament);
router.post("/tournaments", requireAdmin, createTournament);
router.post("/tournaments/:id/generate-round-robin", requireAdmin, generateRoundRobin);

export default router;
