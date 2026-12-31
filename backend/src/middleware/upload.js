import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import {
  publicUploadsDir,
  secureUploadsDir,
} from "../services/storageService.js";

fs.mkdirSync(publicUploadsDir, { recursive: true });
fs.mkdirSync(secureUploadsDir, { recursive: true });

const SECURE_FIELDS = new Set([
  "id_front_image",
  "id_back_image",
  "id_selfie_image",
]);

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const EXT_BY_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(
      null,
      SECURE_FIELDS.has(file.fieldname) ? secureUploadsDir : publicUploadsDir,
    );
  },
  filename: (req, file, cb) => {
    const ext = EXT_BY_MIME[file.mimetype] || ".bin";
    const random = crypto.randomBytes(10).toString("hex");
    cb(null, `${file.fieldname}-${Date.now()}-${random}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIMES.has(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error(
      "Unsupported file type. Upload JPEG, PNG, or WebP images only.",
    );
    err.statusCode = 400;
    cb(err, false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

const hasValidImageSignature = (filePath) => {
  const fd = fs.openSync(filePath, "r");
  try {
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    if (bytesRead < 12) return false;

    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng =
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a;
    const isWebp =
      buf.toString("ascii", 0, 4) === "RIFF" &&
      buf.toString("ascii", 8, 12) === "WEBP";

    return isJpeg || isPng || isWebp;
  } finally {
    fs.closeSync(fd);
  }
};

const collectUploadedFiles = (req) => {
  const collected = [];
  if (req.file) collected.push(req.file);
  if (Array.isArray(req.files)) {
    collected.push(...req.files);
  } else if (req.files && typeof req.files === "object") {
    for (const list of Object.values(req.files)) {
      if (Array.isArray(list)) collected.push(...list);
    }
  }
  return collected;
};

export const cleanupFiles = (files) => {
  for (const file of files) {
    if (file?.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
};

export const validateUploadedImages = (req, res, next) => {
  const files = collectUploadedFiles(req);
  if (files.length === 0) return next();

  for (const file of files) {
    if (!hasValidImageSignature(file.path)) {
      cleanupFiles(files);
      return res.status(400).json({
        message:
          "Uploaded file content does not match a valid JPEG, PNG, or WebP image.",
      });
    }
  }
  return next();
};
