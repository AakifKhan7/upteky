import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import multer from "multer";

const uploadDirectory = path.resolve("uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedMimeTypes = new Set([
  "video/mp4",
  "video/webm",
  "application/pdf",
  "text/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/png",
  "image/jpeg",
]);

const allowedExtensions = new Set([".mp4", ".webm", ".pdf", ".csv", ".xls", ".xlsx", ".png", ".jpg", ".jpeg"]);

const storage = multer.diskStorage({
  destination: uploadDirectory,
  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

const artifactUpload = multer({
  storage,
  limits: { fileSize: Number(process.env.ARTIFACT_MAX_BYTES || 25 * 1024 * 1024) },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const genericMimeWithKnownExtension = file.mimetype === "application/octet-stream" && allowedExtensions.has(extension);
    if (!allowedMimeTypes.has(file.mimetype) && !genericMimeWithKnownExtension) {
      const error = new Error("Unsupported artifact file type");
      error.statusCode = 400;
      error.isOperational = true;
      return callback(error);
    }
    callback(null, true);
  },
});

export { artifactUpload };
