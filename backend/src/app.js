import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { query } from "./db/pool.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { csrfProtection } from "./middleware/csrf.js";
import { AppError, errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { publicUploadsDir } from "./services/storageService.js";
import authRoutes from "./routes/auth.js";
import categoryRoute from "./routes/categoryRoute.js";
import providerProfileRoute from "./routes/providerProfile.js";
import providerRoutes from "./routes/providerRoutes.js";
import verificationRoutes from "./routes/verificationRoutes.js";
import userRoutes from "./routes/user.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import favoriteRoutes from "./routes/favoriteRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import geocodeRoutes from "./routes/geocodeRoutes.js";
import realtimeRoutes from "./routes/realtimeRoutes.js";
import triageRoutes from "./routes/triageRoutes.js";

export const createApp = () => {
  const app = express();

  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: [
            "'self'",
            "data:",
            "blob:",
            "https://tile.openstreetmap.org",
            "https://*.tile.openstreetmap.org",
            "https://server.arcgisonline.com",
            "https://*.basemaps.cartocdn.com",
          ],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          scriptSrc: ["'self'"],
          connectSrc: ["'self'", ...env.clientUrls],
        },
      },
    }),
  );

  app.use(
    compression({
      filter: (req, res) => {
        if (req.headers.accept === "text/event-stream") return false;
        return compression.filter(req, res);
      },
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (env.clientUrls.includes(origin)) return callback(null, true);
        return callback(new AppError(403, "Origin not allowed by CORS policy"));
      },
      credentials: true,
    }),
  );

  app.use(
    "/uploads",
    express.static(publicUploadsDir, {
      maxAge: env.isProduction ? "7d" : 0,
      etag: true,
    }),
  );

  app.get("/api/health", async (req, res) => {
    try {
      await query("SELECT 1");
      res.json({
        status: "ok",
        db: "connected",
        demoLoginEnabled: env.enableDemoLogin,
      });
    } catch {
      res.status(503).json({
        status: "degraded",
        db: "disconnected",
        demoLoginEnabled: env.enableDemoLogin,
      });
    }
  });

  app.use("/api", apiLimiter);
  app.use("/api", csrfProtection);

  app.use("/api/auth", authRoutes);
  app.use("/api/category", categoryRoute);
  app.use("/api/provider/profile", providerProfileRoute);
  app.use("/api/providers", providerRoutes);
  app.use("/api/verification", verificationRoutes);
  app.use("/api/user", userRoutes);
  app.use("/api/bookings", bookingRoutes);
  app.use("/api/reviews", reviewRoutes);
  app.use("/api/favorites", favoriteRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/geocode", geocodeRoutes);
  app.use("/api/realtime", realtimeRoutes);
  app.use("/api/triage", triageRoutes);

  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const spaDistDir = path.resolve(__dirname, "../public");
  const spaIndexFile = path.join(spaDistDir, "index.html");
  const serveSpa = fs.existsSync(spaIndexFile);

  if (serveSpa) {
    app.use(
      "/assets",
      express.static(path.join(spaDistDir, "assets"), {
        maxAge: "1y",
        immutable: true,
      }),
    );
    app.use(
      "/images",
      express.static(path.join(spaDistDir, "images"), {
        maxAge: "30d",
      }),
    );
    app.use(
      express.static(spaDistDir, {
        index: false,
        maxAge: "1h",
      }),
    );
    app.use((req, res, next) => {
      if (
        req.method !== "GET" ||
        req.path.startsWith("/api") ||
        req.path.startsWith("/uploads")
      ) {
        return next();
      }
      res.setHeader("Cache-Control", "no-cache");
      return res.sendFile(spaIndexFile);
    });
  } else {
    app.get("/", (req, res) => {
      res.json({ service: "MR TASKY API", version: "2.0.0", status: "running" });
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
