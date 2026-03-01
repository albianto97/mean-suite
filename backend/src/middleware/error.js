export function errorHandler(err, req, res, next) {
  console.error(err);

  if (err?.name === "ZodError") {
    return res.status(400).json({ error: "Validation error", details: err.errors });
  }

  return res.status(500).json({ error: "Server error" });
}
