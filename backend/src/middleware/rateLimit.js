import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";

const noopMiddleware = (req, res, next) => next();

export const apiLimiter = env.isTest
  ? noopMiddleware
  : rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 400,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        message: "Too many requests. Please slow down and try again shortly.",
      },
    });

export const authLimiter = env.isTest
  ? noopMiddleware
  : rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 30,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        message:
          "Too many authentication attempts. Please wait 15 minutes before trying again.",
      },
    });
