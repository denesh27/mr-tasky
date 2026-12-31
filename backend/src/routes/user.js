import express from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { query } from "../db/pool.js";
import { protect, setAuthCookie } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { strongPasswordSchema } from "./auth.js";

const router = express.Router();

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters.")
    .max(120, "Display name is too long."),
  phone_number: z
    .string()
    .trim()
    .max(30, "Phone number is too long.")
    .regex(
      /^$|^[0-9+\-\s()]{7,25}$/,
      "Enter a valid phone number (e.g. 012-345 6789).",
    )
    .optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: strongPasswordSchema,
});

router.put(
  "/profile",
  protect,
  validate(updateProfileSchema),
  async (req, res, next) => {
    try {
      const { name, phone_number } = req.body;
      const result =
        phone_number === undefined
          ? await query(
              `UPDATE users
               SET name = $1, updated_at = NOW()
               WHERE id = $2
               RETURNING id, name, email, role, verification_status, phone_number, avatar_url, created_at`,
              [name, req.user.id],
            )
          : await query(
              `UPDATE users
               SET name = $1, phone_number = $2, updated_at = NOW()
               WHERE id = $3
               RETURNING id, name, email, role, verification_status, phone_number, avatar_url, created_at`,
              [name, phone_number.trim() || null, req.user.id],
            );

      res.json({ user: result.rows[0] });
    } catch (err) {
      next(err);
    }
  },
);

router.put(
  "/change-password",
  protect,
  validate(changePasswordSchema),
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;

      if (currentPassword === newPassword) {
        return res.status(400).json({
          message: "New password cannot be the same as your current password.",
        });
      }

      const userRes = await query(
        "SELECT password FROM users WHERE id = $1",
        [req.user.id],
      );
      if (userRes.rows.length === 0) {
        return res.status(404).json({ message: "User account not found." });
      }

      const validPassword = await bcrypt.compare(
        currentPassword,
        userRes.rows[0].password,
      );
      if (!validPassword) {
        return res
          .status(401)
          .json({ message: "Current password is incorrect." });
      }

      const hashed = await bcrypt.hash(newPassword, 12);
      await query(
        "UPDATE users SET password = $1, updated_at = NOW() WHERE id = $2",
        [hashed, req.user.id],
      );

      res.json({ message: "Password updated successfully." });
    } catch (err) {
      next(err);
    }
  },
);

router.put("/become-provider", protect, async (req, res, next) => {
  try {
    if (req.user.role === "admin") {
      return res
        .status(400)
        .json({ message: "Administrator accounts cannot switch to provider." });
    }

    const result = await query(
      `UPDATE users
       SET role = 'provider', updated_at = NOW()
       WHERE id = $1
       RETURNING id, name, email, role, verification_status, phone_number, avatar_url, created_at`,
      [req.user.id],
    );

    const updatedUser = result.rows[0];
    setAuthCookie(res, updatedUser, false);
    res.json(updatedUser);
  } catch (err) {
    next(err);
  }
});

export default router;
