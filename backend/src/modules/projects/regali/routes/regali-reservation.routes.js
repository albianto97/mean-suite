import { Router } from "express";
import {
    addProduct,
    clearReservations,
    getMyReservations,
    removeProduct,
} from "../controllers/reservation.controller.js";
import { requireAuth } from "../../../../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/my", getMyReservations);
router.post("/add/:productId", addProduct);
router.delete("/remove/:productId", removeProduct);
router.delete("/clear", clearReservations);

export default router;