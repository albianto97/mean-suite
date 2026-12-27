export function notFoundHandler(req, res, _next) {
  res.status(404).json({
    error: "Risorsa non trovata",
    message: `La rotta ${req.method} ${req.originalUrl} non esiste.`,
    code: "NOT_FOUND",
  });
}

export function errorHandler(err, req, res, _next) {
  const status = err?.status || err?.statusCode || 500;

  if (err?.name === "ZodError") {
    return res.status(400).json({
      error: "Dati non validi",
      message: "Controlla i campi evidenziati e riprova.",
      code: "VALIDATION_ERROR",
      details: err.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  if (err?.name === "MulterError") {
    return res.status(400).json({
      error: "Upload non valido",
      message: err.code === "LIMIT_FILE_SIZE" ? "Il file supera il limite massimo consentito." : err.message,
      code: err.code || "UPLOAD_ERROR",
    });
  }

  if (status >= 500) {
    console.error(`[${new Date().toISOString()}]`, req.method, req.originalUrl, err);
  }

  return res.status(status).json({
    error: status >= 500 ? "Errore server" : err.message || "Richiesta non valida",
    message: status >= 500 ? "Si è verificato un errore imprevisto. Riprova più tardi." : err.message,
    code: err.code || (status >= 500 ? "SERVER_ERROR" : "REQUEST_ERROR"),
  });
}
