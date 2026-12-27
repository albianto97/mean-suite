import { Router } from "express";
import {
    addProduct,
    clearReservations,
    getMyReservations,
    removeProduct,
    markPurchased,
} from "../controllers/reservation.controller.js";

const router = Router();

router.get("/my", getMyReservations);
router.post("/add/:productId", addProduct);
router.delete("/remove/:productId", removeProduct);
router.patch("/purchase/:productId", markPurchased);
router.delete("/clear", clearReservations);

export default router;