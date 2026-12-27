import { Router } from "express";
import regaliProductsRoutes from "./regali-product.routes.js";
import regaliReservationsRoutes from "./regali-reservations.routes.js";

import {
    requireAuth,
    requireProjectAccess,
} from "../../../../middleware/auth.js";

const router = Router();

router.use((req, res, next) => {
    req.projectKey = "regali";
    next();
});

router.use(requireAuth, requireProjectAccess);

router.use("/products", regaliProductsRoutes);
router.use("/reservations", regaliReservationsRoutes);

export default router;