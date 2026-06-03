const ALLOWED_MIME_TYPES = new Set([
  "text/csv",
  "application/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/json",
]);

const ALLOWED_EXTENSIONS = /\.(csv|xlsx|xls|json)$/i;

export function uploadFileFilter(_req, file, cb) {
  const hasValidMime = ALLOWED_MIME_TYPES.has(file.mimetype);
  const hasValidExt = ALLOWED_EXTENSIONS.test(file.originalname || "");
  if (hasValidMime || hasValidExt) return cb(null, true);
  cb(Object.assign(new Error("Formato file non consentito. Usa CSV, Excel o JSON."), { status: 400 }));
}

export const importUploadLimits = {
  fileSize: 3 * 1024 * 1024,
  files: 1,
};
