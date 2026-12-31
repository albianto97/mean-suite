import rateLimit from "express-rate-limit";

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Troppe richieste. Riprova tra qualche minuto." },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === "test" && process.env.ALBI_BROWSER_TESTS === "1" ? 40 : 20,
  skip: req=>req.method==="GET"||["/refresh","/logout"].includes(req.path),
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Troppi tentativi di accesso. Riprova tra qualche minuto." },
});
