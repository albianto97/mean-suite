import dotenv from "dotenv";
dotenv.config();

function parseCsv(v) {
  return (v || "").split(",").map(s => s.trim()).filter(Boolean);
}

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";
const required = ["MONGO_URI", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
}
if (isProduction && (!process.env.CORS_ORIGIN || process.env.CORS_ORIGIN === "*")) {
  throw new Error("CORS_ORIGIN must be explicit in production");
}

export const env = {
  port: process.env.PORT || 8080,
  nodeEnv,
  isProduction,
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:4200",

  mongoUri: process.env.MONGO_URI,

  projectKeys: parseCsv(process.env.PROJECT_KEYS || "frigo,regali,spese,pingpong,valigia,sanremo,appunti,tombola,segnapunti,dividi,garage,casa,abbonamenti,ricette,serate,obiettivi,prestiti,fantagruppo,dadi,lista"),

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessTtl: process.env.ACCESS_TTL || "15m",
    refreshTtl: process.env.REFRESH_TTL || "30d",
  },
};
