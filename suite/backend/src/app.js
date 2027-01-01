import wellbeing from './wellbeing.js';
import profile from './profile.js';
import googleCalendar from './google-calendar.js';
import {books,tools} from './modules/projects/organizer.js';
import santa from './modules/projects/regali/santa.js';
import mongoose from 'mongoose';
import tombola from './modules/projects/tombola/routes/tombola.routes.js';
import family from './family.js';
import {pulse} from './pulse.js';
import {gifts,music,kitchen,travel} from "./modules/projects/extras.js";
import {devices} from "./delivery.js";
import scores,{scoreboard} from './modules/projects/segnapunti.js';
import notesRouter from "./modules/projects/appunti.js";
import path from "node:path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import { env } from "./config/env.js";
import authRoutes from "./modules/shared/routes/auth.routes.js";
import adminRoutes from "./modules/shared/routes/admin.routes.js";
import { requireAuth, requireProjectAccess } from "./middleware/auth.js";
import { requireProjectAutoRole } from "./middleware/project-permissions.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { apiLimiter, authLimiter } from "./middleware/rate-limit.js";
import { sanitizeInput } from "./middleware/sanitize.js";
import frigoRoutes from "./modules/projects/frigo/routes/frigo.routes.js";
import regaliRoutes from "./modules/projects/regali/routes/regali.routes.js";
import pingpongRouter from "./modules/projects/pingpong/routes/pingpong.routes.js";
import speseRoutes from "./modules/projects/spese/routes/spese.routes.js";
import valigiaRouter from './modules/projects/valigia/routes/valigia.routes.js';
import sanremoRoutes from './modules/projects/sanremo/routes/sanremo.routes.js';
import sanremoAdvancedRoutes from './modules/projects/sanremo/routes/sanremo-advanced.routes.js';
import notificationsRouter from './modules/shared/notifications/notifications.routes.js';
import chatRouter from './modules/shared/chat/chat.routes.js';
import accessRequestsRouter from './modules/shared/routes/access-requests.routes.js';
import pingpongAdvancedRouter from './modules/projects/pingpong/routes/pingpong-advanced.routes.js';
import speseAdvancedRouter from './modules/projects/spese/routes/spese-advanced.routes.js';
import frigoAdvancedRouter from './modules/projects/frigo/routes/frigo-advanced.routes.js';
import regaliAdvancedRouter from './modules/projects/regali/routes/regali-advanced.routes.js';
import sanremoSocialRouter from './modules/projects/sanremo/routes/sanremo-social.routes.js';
import preferencesRouter from './modules/shared/preferences/preferences.routes.js';
import activityRouter from './modules/shared/activity/activity.routes.js';
import globalSearchRouter from './modules/shared/search/global-search.routes.js';
import backupRouter from './modules/shared/backup/backup.routes.js';
import adminDashboardRouter from './modules/shared/routes/admin-dashboard.routes.js';
import importRouter from './modules/shared/import/import.routes.js';
import assistantRouter from './modules/shared/assistant/assistant.routes.js';
import friendsRouter from './modules/shared/friends/friends.routes.js';
import smartDashboardRouter from './modules/shared/dashboard/smart-dashboard.routes.js';
import calendarRouter from './modules/shared/calendar/calendar.routes.js';
import trashRouter from './modules/shared/trash/trash.routes.js';



import { gameRouter } from "./game/index.js";

export function buildApp() {
  const app = express();
  if (env.isProduction && process.env.RENDER_EXTERNAL_URL) app.set("trust proxy", 1);

  app.use(helmet());
  app.use(["/api", "/health"], (_req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });
  if (env.nodeEnv !== "test") {
    app.use(morgan("dev",{skip:req=>req.path==="/login"||req.path.startsWith("/api/tabellone/")}));
  }
  app.use(express.json({ limit: "1mb" }));
  app.use(sanitizeInput);
  app.use("/api", apiLimiter);
  app.use(cookieParser());

  const allowedOrigins = env.corsOrigin
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean);
  const allowAllCors = allowedOrigins.includes("*") && !env.isProduction;

  app.use(
      cors({
        origin(origin, callback) {
          if (!origin || allowAllCors || allowedOrigins.includes(origin)) {
            return callback(null, true);
          }

          return callback(new Error(`CORS blocked for origin: ${origin}`));
        },
        credentials: true,
      })
  );

  // Liveness stays independent of database readiness.
  app.get('/api/status', async (_req, res) => {
    let database = false;
    try {
      if (mongoose.connection.readyState === 1) {
        const reply = await mongoose.connection.db.command({ping:1}, {timeoutMS:3000});
        database = reply.ok === 1;
      }
    } catch { /* Do not expose connection details. */ }
    res.status(database ? 200 : 503).json({server:true, database});
  });

  app.get("/health", (req, res) => res.json({ ok: true }));

  app.get("/api/projects", (req, res) => res.json({ projects: env.projectKeys }));

  app.set("gameRouter", gameRouter());
  app.use("/api/gioco", app.get("gameRouter"));
  app.use("/api/tombola",tombola);
  app.use('/api/wellbeing',wellbeing);
  app.use('/api/profile',profile);
  app.use("/api/family",family);
  app.use("/api/pulse",pulse);
  app.use("/api/devices",devices);
  app.use("/api/auth", authLimiter, authRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/admin/dashboard", adminDashboardRouter);

  app.use('/api/notifications', notificationsRouter);
  app.use('/api/chat', chatRouter);
  app.use('/api/access-requests', accessRequestsRouter);
  app.use('/api/preferences', preferencesRouter);
  app.use('/api/activity', activityRouter);
  app.use('/api/search', globalSearchRouter);
  app.use('/api/backup', backupRouter);
  app.use('/api/import', importRouter);
  app.use('/api/assistant', assistantRouter);
  app.use('/api/friends', friendsRouter);
  app.use('/api/dashboard', smartDashboardRouter);
  app.use('/api/google-calendar',googleCalendar);
  app.use('/api/calendar', calendarRouter);
  app.use('/api/trash', trashRouter);

  app.use('/api/frigo/advanced', ...requireProjectAutoRole('frigo'), frigoAdvancedRouter);
  app.use('/api/regali/santa', ...requireProjectAutoRole('regali'), santa);
  app.use('/api/regali/advanced', ...requireProjectAutoRole('regali'), regaliAdvancedRouter);
  app.use('/api/pingpong/advanced', ...requireProjectAutoRole('pingpong'), pingpongAdvancedRouter);
  app.use('/api/spese/advanced', ...requireProjectAutoRole('spese'), speseAdvancedRouter);
  app.use('/api/sanremo/social', ...requireProjectAutoRole('sanremo'), sanremoSocialRouter);


  app.get("/api/:projectKey/ping", requireAuth, requireProjectAccess, (req, res) => {
    res.json({ ok: true, project: req.projectKey, user: req.user.email });
  });

  for(const [key,router] of Object.entries({regali:gifts,sanremo:music,frigo:kitchen,valigia:travel}))app.use("/api/"+key+"/extra",...requireProjectAutoRole(key),router);
  app.get('/api/tabellone/:token',scoreboard);
  for(const key of tools)app.use('/api/'+key,...requireProjectAutoRole(key),books);
  app.use("/api/segnapunti", ...requireProjectAutoRole("segnapunti"), scores);
  app.use("/api/appunti", ...requireProjectAutoRole("appunti"), notesRouter);
  app.use("/api/frigo", ...requireProjectAutoRole('frigo'), frigoRoutes);
  app.use("/api/regali", ...requireProjectAutoRole('regali'), regaliRoutes);
  app.use("/api/pingpong", ...requireProjectAutoRole('pingpong'), pingpongRouter);
  app.use("/api/spese", ...requireProjectAutoRole('spese'), speseRoutes);
  app.use("/api/sanremo/advanced", ...requireProjectAutoRole('sanremo'), sanremoAdvancedRoutes);
  app.use("/api/sanremo", ...requireProjectAutoRole('sanremo'), sanremoRoutes);
  app.use('/api/valigia', ...requireProjectAutoRole('valigia'), valigiaRouter);



  if (process.env.ALBI_WEB_DIR) {
    const web = path.resolve(process.env.ALBI_WEB_DIR);
    app.get("/nomi-cose-citta", (_req, res) => res.sendFile(path.join(web, "assets/ncc/index.html")));
    app.use(express.static(web, {index:false, redirect:false}));
    app.get(/^(?!\/api(?:\/|$)|\/socket\.io(?:\/|$))[^.]*$/, (req,res) => {
      res.set("Cache-Control", "no-cache");
      res.sendFile(path.join(web,"index.html"));
    });
  }
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
