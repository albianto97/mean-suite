import { Router } from "express";
import {
    createProduct,
    deleteProduct,
    getProduct,
    listProduct,
    updateProduct,
    updateQuantity,
} from "../controllers/product.controller.js";
import {
    optionalAuth,
    requireAuth,
    requireAdmin,
} from "../../../../middleware/auth.js";

const router = Router();

router.get("/", optionalAuth, listProduct);
router.get("/:id", optionalAuth, getProduct);

router.post("/", requireAuth, requireAdmin, createProduct);
router.put("/:id", requireAuth, requireAdmin, updateProduct);
router.delete("/:id", requireAuth, requireAdmin, deleteProduct);
router.patch("/:id/quantity", requireAuth, requireAdmin, updateQuantity);

export default router;