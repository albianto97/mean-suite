import { Router } from "express";
import { requireAuth, requireProjectAccess } from "../../../../middleware/auth.js";
import { requireProjectRole } from "../../../../middleware/auth.js";
import { listPlayers, me, publicProfile, ranking, updateMe } from "../controllers/player.controller.js";
import { createDoubleMatch, createSingleMatch, listMatches } from "../controllers/match.controller.js";
import { createTournament, getTournament, listTournaments, regenerateSchedule, startTournament, tournamentAdminOverview } from "../controllers/tournament.controller.js";
import { bestDoublePlayersRanking, doublePairsRanking, totalRanking } from "../controllers/ranking.controller.js";
const requireProjectAdmin = requireProjectRole('admin');

const router = Router();

router.use((req, res, next) => { req.projectKey = "pingpong"; next(); });
router.use(requireAuth, requireProjectAccess);

router.get("/players/me", me);
router.patch("/players/me", updateMe);
router.get("/players", listPlayers);
router.get("/players/ranking", ranking);
router.get("/players/:id", publicProfile);

router.get("/rankings/double-pairs", doublePairsRanking);
router.get("/rankings/best-double-players", bestDoublePlayersRanking);
router.get("/rankings/total", totalRanking);

router.get("/matches", listMatches);
router.post("/matches/single", createSingleMatch);
router.post("/matches/double", createDoubleMatch);

router.get("/tournaments", listTournaments);
router.get("/tournaments/admin/overview", requireProjectAdmin, tournamentAdminOverview);
router.get("/tournaments/:id", getTournament);
router.post("/tournaments", requireProjectAdmin, createTournament);
router.post("/tournaments/:id/start", requireProjectAdmin, startTournament);
router.post("/tournaments/:id/regenerate-schedule", requireProjectAdmin, regenerateSchedule);

export default router;
