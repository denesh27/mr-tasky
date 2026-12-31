import express from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { query } from "../db/pool.js";
import { env } from "../config/env.js";
import {
  protect,
  setAuthCookie,
  clearAuthCookie,
} from "../middleware/auth.js";
import { issueCsrfToken } from "../middleware/csrf.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import {
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";
import { DEMO_ACCOUNTS } from "../db/seedDemo.js";

const router = express.Router();

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .regex(/[a-z]/, "Password must include at least one lowercase letter.")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
  .regex(/\d/, "Password must include at least one number.")
  .regex(/[\W_]/, "Password must include at least one symbol (e.g. !@#$%).");

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name is too long."),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address (e.g. name@example.com).")
    .transform((v) => v.toLowerCase()),
  password: strongPasswordSchema,
  role: z
    .enum(["user", "provider"], {
      errorMap: () => ({
        message: "Account type must be either Client or Service Provider.",
      }),
    })
    .default("user"),
});

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Enter your password."),
  rememberMe: z.union([z.boolean(), z.string()]).optional(),
});

const demoLoginSchema = z.object({
  role: z.enum(["user", "provider", "admin"], {
    errorMap: () => ({ message: "Choose user, provider, or admin demo role." }),
  }),
});

const forgotSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Enter a valid email address."),
});

const resetSchema = z.object({
  newPassword: strongPasswordSchema,
});

const fetchSafeUserWithProfile = async (userId) => {
  const res = await query(
    `SELECT
       u.id, u.name, u.email, u.role, u.verification_status,
       u.phone_number, u.avatar_url, u.created_at,
       p.profile_id, p.profile_image
     FROM users u
     LEFT JOIN provider_profiles p ON p.user_id = u.id
     WHERE u.id = $1`,
    [userId],
  );
  return res.rows[0] || null;
};

router.get("/csrf", (req, res) => {
  const csrfToken = issueCsrfToken(res);
  res.json({ csrfToken });
});

router.get("/me", protect, (req, res) => {
  res.json(req.user);
});

router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  async (req, res, next) => {
    try {
      const { name, email, password, role } = req.body;

      const existing = await query(
        "SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1",
        [email],
      );
      if (existing.rows.length > 0) {
        return res.status(409).json({
          message: "An account with this email address already exists.",
        });
      }

      const hashedPassword = await bcrypt.hash(password, 12);

      const inserted = await query(
        `INSERT INTO users (name, email, password, role, verification_status)
         VALUES ($1, $2, $3, $4, 'unverified')
         RETURNING id, name, email, role, verification_status, phone_number, avatar_url, created_at`,
        [name, email, hashedPassword, role],
      );

      const user = inserted.rows[0];
      setAuthCookie(res, user, false);
      const csrfToken = issueCsrfToken(res);

      return res.status(201).json({ user, csrfToken });
    } catch (err) {
      return next(err);
    }
  },
);

router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  async (req, res, next) => {
    try {
      const { email, password, rememberMe } = req.body;
      const userRes = await query(
        "SELECT id, password, role FROM users WHERE LOWER(email) = $1 LIMIT 1",
        [email],
      );

      if (userRes.rows.length === 0) {
        return res
          .status(401)
          .json({ message: "Incorrect email address or password." });
      }

      const candidate = userRes.rows[0];
      const isMatch = await bcrypt.compare(password, candidate.password);
      if (!isMatch) {
        return res
          .status(401)
          .json({ message: "Incorrect email address or password." });
      }

      const isRemembered =
        rememberMe === true || rememberMe === "true" || rememberMe === "on";
      const safeUser = await fetchSafeUserWithProfile(candidate.id);
      setAuthCookie(res, safeUser, isRemembered);
      const csrfToken = issueCsrfToken(res);

      return res.json({ user: safeUser, csrfToken });
    } catch (err) {
      return next(err);
    }
  },
);

router.post(
  "/demo-login",
  authLimiter,
  validate(demoLoginSchema),
  async (req, res, next) => {
    try {
      if (!env.enableDemoLogin) {
        return res
          .status(403)
          .json({ message: "Demo quick-login is disabled in this environment." });
      }

      const demoEmail = DEMO_ACCOUNTS[req.body.role];
      const userRes = await query(
        "SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1",
        [demoEmail],
      );

      if (userRes.rows.length === 0) {
        return res.status(404).json({
          message:
            "Demo showcase accounts are not seeded yet. Run npm run db:seed.",
        });
      }

      const safeUser = await fetchSafeUserWithProfile(userRes.rows[0].id);
      setAuthCookie(res, safeUser, false);
      const csrfToken = issueCsrfToken(res);

      return res.json({ user: safeUser, csrfToken });
    } catch (err) {
      return next(err);
    }
  },
);

router.post("/logout", (req, res) => {
  clearAuthCookie(res);
  res.json({ message: "Signed out successfully." });
});

router.post(
  "/forgot-password",
  authLimiter,
  validate(forgotSchema),
  forgotPassword,
);

router.post(
  "/reset-password/:token",
  authLimiter,
  validate(resetSchema),
  resetPassword,
);

export default router;
