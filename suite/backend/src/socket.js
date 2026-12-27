import {active} from './sessions.js';
import {User} from "./modules/shared/models/User.js";
import { Server } from "socket.io";
import { env } from "./config/env.js";
import { verifyAccessToken } from "./modules/shared/services/auth.service.js";

function parseAllowedOrigins() {
  if (!env.isProduction && env.corsOrigin === "*") return true;
  return env.corsOrigin
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function initSocket(httpServer, app) {
  const origins = parseAllowedOrigins();
  const io = new Server(httpServer, {
    allowRequest(req, done) {
      const origin = req.headers.origin;
      done(null, !origin || origins === true || origins.includes(origin));
    },
    cors: {
      origin: origins,
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 30000,
    transports: ["websocket", "polling"],
  });

  app.set("io", io);

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake?.auth?.token;
      if (!token) return next(new Error("Missing token"));

      socket.data.user = verifyAccessToken(token);
      const u=await User.findById(socket.data.user.sub);if(!u||!await active(socket.data.user)||(u.sessionVersion||0)!==(socket.data.user.sv||0))throw Error("Sessione terminata");
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    const u = socket.data.user;
    console.log("[socket] connected:", u?.email);

    if (u?.sub) {
      socket.join('sid:'+u.sid);socket.join(`user:${u.sub}`);
    }

    if (u?.role === "admin") {
      socket.join("admins");
    }

    socket.on("joinProject", (projectKey) => {
      const allowed = u?.allowedProjects || [];
      const ok = u?.role === "admin" || allowed.includes(projectKey);

      if (!ok) {
        socket.emit("errorMsg", {
          message: "Not allowed for project",
          projectKey,
        });
        return;
      }

      socket.join(`project:${projectKey}`);
      socket.emit("joinedProject", { projectKey });
    });

    socket.on("leaveProject", (projectKey) => {
      socket.leave(`project:${projectKey}`);
      socket.emit("leftProject", { projectKey });
    });

    socket.on("ping", () => {
      socket.emit("pong", { t: Date.now() });
    });

    socket.on("disconnect", (reason) => {
      console.log("[socket] disconnected:", u?.email, reason);
    });
  });

  return io;
}
