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
    requireProjectRole,
} from "../../../../middleware/auth.js";

const requireProjectAdmin = requireProjectRole("admin");

const router = Router();

router.get("/", optionalAuth, listProduct);
router.get("/:id", optionalAuth, getProduct);

router.post("/", requireAuth, requireProjectAdmin, createProduct);
router.put("/:id", requireAuth, requireProjectAdmin, updateProduct);
router.delete("/:id", requireAuth, requireProjectAdmin, deleteProduct);
router.patch("/:id/quantity", requireAuth, requireProjectAdmin, updateQuantity);

export default router;