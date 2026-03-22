import { Router } from "express";
import {
    addProduct,
    clearReservations,
    getMyReservations,
    removeProduct,
} from "../controllers/reservation.controller.js";

const router = Router();

router.get("/my", getMyReservations);
router.post("/add/:productId", addProduct);
router.delete("/remove/:productId", removeProduct);
router.delete("/clear", clearReservations);

export default router;