import dotenv from "dotenv";
dotenv.config();

function parseCsv(v) {
  return (v || "").split(",").map(s => s.trim()).filter(Boolean);
}

export const env = {
  port: process.env.PORT || 8080,
  nodeEnv: process.env.NODE_ENV || "development",
  corsOrigin: process.env.CORS_ORIGIN || "*",

  mongoUri: process.env.MONGO_URI,

  projectKeys: parseCsv(process.env.PROJECT_KEYS),

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessTtl: process.env.ACCESS_TTL || "15m",
    refreshTtl: process.env.REFRESH_TTL || "30d",
  },
};
