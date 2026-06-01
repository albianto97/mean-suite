export function errorHandler(err, req, res, next) {
  console.error(err);

  if (err?.name === "ZodError") {
    return res.status(400).json({ error: "Validation error", details: err.errors });
  }

  if (err?.status) {
    return res.status(err.status).json({ error: err.message || "Request error" });
  }

  return res.status(500).json({ error: "Server error" });
}
