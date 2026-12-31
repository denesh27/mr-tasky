import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { env } from "../config/env.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadRoot = process.env.UPLOAD_DATA_DIR
  ? path.resolve(process.env.UPLOAD_DATA_DIR)
  : path.resolve(__dirname, "../..");

export const publicUploadsDir = path.resolve(uploadRoot, "uploads");
export const secureUploadsDir = path.resolve(uploadRoot, "secure_uploads");

try {
  fs.mkdirSync(publicUploadsDir, { recursive: true });
  fs.mkdirSync(secureUploadsDir, { recursive: true });
} catch {
  // Handled by container entrypoint or test harness
}

export const storageService = {
  driver: env.storageDriver,

  getPublicUrl(filename) {
    if (!filename) return null;
    if (env.storageDriver === "s3" && env.s3.publicBaseUrl) {
      return `${env.s3.publicBaseUrl.replace(/\/+$/, "")}/${filename}`;
    }
    return `/uploads/${filename}`;
  },

  resolveSecureFile(filename) {
    if (
      !filename ||
      typeof filename !== "string" ||
      filename.includes("/") ||
      filename.includes("\\") ||
      filename.includes("..")
    ) {
      return null;
    }

    const baseName = path.basename(filename);
    const resolved = path.resolve(secureUploadsDir, baseName);
    if (!resolved.startsWith(secureUploadsDir + path.sep)) {
      return null;
    }

    return fs.existsSync(resolved) ? resolved : null;
  },

  deletePublicFile(publicPath) {
    if (!publicPath || typeof publicPath !== "string") return;
    if (!publicPath.startsWith("/uploads/")) return;
    const baseName = path.basename(publicPath);
    if (baseName.startsWith("demo-")) return;
    const target = path.resolve(publicUploadsDir, baseName);
    if (
      target.startsWith(publicUploadsDir + path.sep) &&
      fs.existsSync(target)
    ) {
      try {
        fs.unlinkSync(target);
      } catch {
        // Ignore cleanup errors
      }
    }
  },
};
