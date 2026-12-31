import { env } from "../config/env.js";

export class AppError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export const notFoundHandler = (req, res) => {
  res.status(404).json({
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
};

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let details = err.details;

  if (err.name === "MulterError") {
    statusCode = 400;
    if (err.code === "LIMIT_FILE_SIZE") {
      message = "Uploaded file is too large. Maximum size is 5 MB per image.";
    } else if (err.code === "LIMIT_FILE_COUNT") {
      message = "Too many files uploaded at once.";
    } else {
      message = err.message || "File upload failed.";
    }
  } else if (err.code === "23505") {
    statusCode = 409;
    message = "A conflicting record already exists.";
  } else if (err.code === "23503") {
    statusCode = 400;
    message = "Referenced record does not exist.";
  } else if (err.code === "22P02" || err.code === "22007" || err.code === "22008") {
    statusCode = 400;
    message = "Invalid identifier or date format.";
  }

  if (statusCode >= 500 && !env.isTest) {
    console.error("[API Error]", err);
  }

  const payload = { message };
  if (details) payload.details = details;
  if (!env.isProduction && statusCode >= 500) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
};
