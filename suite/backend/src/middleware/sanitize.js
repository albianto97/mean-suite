const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function cleanString(value) {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/javascript:/gi, "")
    .trim();
}

function sanitizeValue(value) {
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value && typeof value === "object") {
    for (const key of Object.keys(value)) {
      if (DANGEROUS_KEYS.has(key) || key.startsWith("$")) {
        delete value[key];
      } else {
        value[key] = sanitizeValue(value[key]);
      }
    }
    return value;
  }
  if (typeof value === "string") return cleanString(value);
  return value;
}

export function sanitizeInput(req, _res, next) {
  // Express 5 espone `req.query` tramite un getter non riassegnabile.
  // Body, query e params sono oggetti: la sanitizzazione ricorsiva li aggiorna in place.
  if (req.body) sanitizeValue(req.body);
  if (req.query) sanitizeValue(req.query);
  if (req.params) sanitizeValue(req.params);
  next();
}
