import { Server } from "socket.io";
import { env } from "./config/env.js";
import { verifyAccessToken } from "./modules/shared/services/auth.service.js";

export function initSocket(httpServer) {
    const io = new Server(httpServer, {
        cors: {
            origin: env.corsOrigin === "*" ? true : env.corsOrigin,
            credentials: true,
        },
    });

    // Auth middleware: token in handshake.auth.token
    io.use((socket, next) => {
        try {
            const token = socket.handshake?.auth?.token;
            if (!token) return next(new Error("Missing token"));
            const user = verifyAccessToken(token);
            socket.data.user = user;
            next();
        } catch {
            next(new Error("Invalid token"));
        }
    });

    io.on("connection", (socket) => {
        const u = socket.data.user;
        console.log("[socket] connected:", u?.email);

        socket.on("joinProject", (projectKey) => {
            const allowed = u?.allowedProjects || [];
            const ok = u?.role === "admin" || allowed.includes(projectKey);
            if (!ok) {
                socket.emit("errorMsg", { message: "Not allowed for project", projectKey });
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