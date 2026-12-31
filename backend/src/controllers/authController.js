import crypto from "crypto";
import bcrypt from "bcrypt";
import { query } from "../db/pool.js";
import { env } from "../config/env.js";
import { sendPasswordResetEmail } from "../services/emailService.js";

const GENERIC_FORGOT_MESSAGE =
  "If an account with that email exists, a password reset link has been sent.";

export const hashResetToken = (rawToken) =>
  crypto.createHash("sha256").update(rawToken).digest("hex");

export const forgotPassword = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const userResult = await query(
      "SELECT id, email FROM users WHERE LOWER(email) = $1 LIMIT 1",
      [email],
    );

    if (userResult.rows.length === 0) {
      return res.status(200).json({ message: GENERIC_FORGOT_MESSAGE });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashResetToken(rawToken);

    await query(
      `UPDATE users
       SET reset_password_token = $1,
           reset_password_expires = NOW() + INTERVAL '1 hour',
           updated_at = NOW()
       WHERE id = $2`,
      [tokenHash, userResult.rows[0].id],
    );

    const resetUrl = `${env.frontendUrl}/reset-password/${rawToken}`;

    try {
      await sendPasswordResetEmail({ to: userResult.rows[0].email, resetUrl });
    } catch (mailErr) {
      console.error("Failed to dispatch password reset email:", mailErr.message);
    }

    return res.status(200).json({ message: GENERIC_FORGOT_MESSAGE });
  } catch (err) {
    return next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    if (!token || token.length < 32) {
      return res
        .status(400)
        .json({ message: "Reset link is invalid or has expired." });
    }

    const tokenHash = hashResetToken(token);
    const userResult = await query(
      `SELECT id, password
       FROM users
       WHERE reset_password_token = $1 AND reset_password_expires > NOW()
       LIMIT 1`,
      [tokenHash],
    );

    if (userResult.rows.length === 0) {
      return res
        .status(400)
        .json({ message: "Reset link is invalid or has expired." });
    }

    const isSame = await bcrypt.compare(newPassword, userResult.rows[0].password);
    if (isSame) {
      return res.status(400).json({
        message: "Choose a new password different from your current password.",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await query(
      `UPDATE users
       SET password = $1, reset_password_token = NULL, reset_password_expires = NULL, updated_at = NOW()
       WHERE id = $2`,
      [hashedPassword, userResult.rows[0].id],
    );

    return res.status(200).json({
      message: "Password updated successfully. You can now sign in.",
    });
  } catch (err) {
    return next(err);
  }
};
