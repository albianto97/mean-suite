import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import { env } from "./config/env.js";
import authRoutes from "./modules/shared/routes/auth.routes.js";
import adminRoutes from "./modules/shared/routes/admin.routes.js";
import { requireAuth, requireProjectAccess } from "./middleware/auth.js";
import { errorHandler } from "./middleware/error.js";
import frigoRoutes from "./modules/projects/frigo/routes/frigo.routes.js";
import regaliRoutes from "./modules/projects/regali/routes/regali.routes.js";
import pingpongRouter from "./modules/projects/pingpong/routes/pingpong.routes.js";
import speseRoutes from "./modules/projects/spese/routes/spese.routes.js";
import valigiaRouter from './modules/projects/valigia/routes/valigia.routes.js';
import sanremoRoutes from './modules/projects/sanremo/routes/sanremo.routes.js';
import sanremoAdvancedRoutes from './modules/projects/sanremo/routes/sanremo-advanced.routes.js';



export function buildApp() {
  const app = express();

  app.use(helmet());
  app.use(morgan("dev"));
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  const allowedOrigins = env.corsOrigin
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean);

  app.use(
      cors({
        origin(origin, callback) {
          if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
          }

          return callback(new Error(`CORS blocked for origin: ${origin}`));
        },
        credentials: true,
      })
  );

  app.get("/health", (req, res) => res.json({ ok: true }));

  app.get("/api/projects", (req, res) => res.json({ projects: env.projectKeys }));

  app.use("/api/auth", authRoutes);
  app.use("/api/admin", adminRoutes);


  app.get("/api/:projectKey/ping", requireAuth, requireProjectAccess, (req, res) => {
    res.json({ ok: true, project: req.projectKey, user: req.user.email });
  });

  app.use("/api/frigo", frigoRoutes);
  app.use("/api/regali", regaliRoutes);
  app.use("/api/pingpong", pingpongRouter);
  app.use("/api/spese", speseRoutes);
  app.use("/api/sanremo/advanced", sanremoAdvancedRoutes);
  app.use("/api/sanremo", sanremoRoutes);
  app.use('/api/valigia', valigiaRouter);



  app.use(errorHandler);
  return app;
}
