import express from "express";
import { z } from "zod";
import { query, withTransaction } from "../db/pool.js";
import { protect, authorize } from "../middleware/auth.js";
import {
  upload,
  validateUploadedImages,
  cleanupFiles,
} from "../middleware/upload.js";
import { storageService } from "../services/storageService.js";
import { createNotification } from "../services/notificationService.js";
import { validate } from "../middleware/validate.js";
import { AppError } from "../middleware/errorHandler.js";

const router = express.Router();

const verificationUploads = upload.fields([
  { name: "id_front_image", maxCount: 1 },
  { name: "id_back_image", maxCount: 1 },
  { name: "id_selfie_image", maxCount: 1 },
  { name: "experience_photos", maxCount: 5 },
]);

const decideSchema = z.object({
  status: z.enum(["approved", "rejected"], {
    errorMap: () => ({ message: "Decision status must be approved or rejected." }),
  }),
  admin_remarks: z.string().trim().max(1000).optional().default(""),
});

router.get(
  "/status",
  protect,
  authorize("provider"),
  async (req, res, next) => {
    try {
      const result = await query(
        `SELECT
           u.verification_status,
           latest.verification_id,
           latest.full_name,
           latest.status AS latest_submission_status,
           latest.admin_remarks,
           latest.submitted_at,
           latest.reviewed_at
         FROM users u
         LEFT JOIN LATERAL (
           SELECT verification_id, full_name, status, admin_remarks, submitted_at, reviewed_at
           FROM provider_verifications
           WHERE user_id = u.id
           ORDER BY submitted_at DESC, verification_id DESC
           LIMIT 1
         ) latest ON TRUE
         WHERE u.id = $1`,
        [req.user.id],
      );
      res.json(result.rows[0] || { verification_status: "unverified" });
    } catch (err) {
      next(err);
    }
  },
);

const ensureCanSubmitKyc = async (req, res, next) => {
  try {
    const currentRes = await query(
      "SELECT verification_status FROM users WHERE id = $1",
      [req.user.id],
    );
    const currentStatus = currentRes.rows[0]?.verification_status;
    if (currentStatus === "pending" || currentStatus === "approved") {
      return res.status(409).json({
        message:
          currentStatus === "approved"
            ? "Your provider account is already verified."
            : "You already have a verification application under review.",
      });
    }
    return next();
  } catch (err) {
    return next(err);
  }
};

router.post(
  "/submit",
  protect,
  authorize("provider"),
  ensureCanSubmitKyc,
  verificationUploads,
  validateUploadedImages,
  async (req, res, next) => {
    const uploadedList = Object.values(req.files || {}).flat();

    try {
      const fullName =
        typeof req.body.full_name === "string" ? req.body.full_name.trim() : "";
      if (fullName.length < 2 || fullName.length > 160) {
        cleanupFiles(uploadedList);
        return res.status(400).json({
          message: "Enter your full legal name as shown on your MyKad / ID.",
        });
      }

      const files = req.files || {};
      if (
        !files.id_front_image?.[0] ||
        !files.id_back_image?.[0] ||
        !files.id_selfie_image?.[0] ||
        !files.experience_photos?.length
      ) {
        cleanupFiles(uploadedList);
        return res.status(400).json({
          message:
            "Upload your ID Front, ID Back, Selfie with ID, and at least one work portfolio photo.",
        });
      }

      const idFrontPath = files.id_front_image[0].filename;
      const idBackPath = files.id_back_image[0].filename;
      const idSelfiePath = files.id_selfie_image[0].filename;
      const expPhotoPaths = files.experience_photos.map((file) =>
        storageService.getPublicUrl(file.filename),
      );

      await withTransaction(async (client) => {
        const lockUser = await client.query(
          "SELECT verification_status FROM users WHERE id = $1 FOR UPDATE",
          [req.user.id],
        );
        const lockedStatus = lockUser.rows[0]?.verification_status;
        if (lockedStatus === "pending" || lockedStatus === "approved") {
          throw new AppError(
            409,
            lockedStatus === "approved"
              ? "Your provider account is already verified."
              : "You already have a verification application under review.",
          );
        }

        await client.query(
          `INSERT INTO provider_verifications (
            user_id, full_name, id_front_path, id_back_path,
            id_selfie_path, experience_photos, status
          )
          VALUES ($1, $2, $3, $4, $5, $6::jsonb, 'pending')`,
          [
            req.user.id,
            fullName,
            idFrontPath,
            idBackPath,
            idSelfiePath,
            JSON.stringify(expPhotoPaths),
          ],
        );

        await client.query(
          "UPDATE users SET verification_status = 'pending', updated_at = NOW() WHERE id = $1",
          [req.user.id],
        );

        const admins = await client.query(
          "SELECT id FROM users WHERE role = 'admin'",
        );
        for (const admin of admins.rows) {
          await createNotification(client, {
            userId: admin.id,
            type: "verification_submitted",
            title: "New provider KYC submission",
            body: `${fullName} submitted identity documents for verification.`,
            linkUrl: "/admin/verifications",
          });
        }
      });

      res.status(201).json({
        message: "Verification submitted. Our team will review your application.",
      });
    } catch (err) {
      cleanupFiles(uploadedList);
      next(err);
    }
  },
);

router.get(
  "/admin/requests",
  protect,
  authorize("admin"),
  async (req, res, next) => {
    try {
      const status =
        typeof req.query.status === "string" ? req.query.status : "pending";
      const validStatuses = new Set(["pending", "approved", "rejected", "all"]);
      const filterStatus = validStatuses.has(status) ? status : "pending";

      const params = [];
      let whereClause = "";
      if (filterStatus !== "all") {
        params.push(filterStatus);
        whereClause = "WHERE pv.status = $1";
      }

      const result = await query(
        `SELECT
           pv.*,
           u.email,
           u.name AS username,
           u.phone_number,
           reviewer.name AS reviewed_by_name
         FROM provider_verifications pv
         JOIN users u ON pv.user_id = u.id
         LEFT JOIN users reviewer ON reviewer.id = pv.reviewed_by
         ${whereClause}
         ORDER BY
           CASE WHEN pv.status = 'pending' THEN 0 ELSE 1 END,
           pv.submitted_at DESC`,
        params,
      );

      res.json(result.rows);
    } catch (err) {
      next(err);
    }
  },
);

router.get(
  "/secure-image/:filename",
  protect,
  authorize("admin"),
  (req, res) => {
    const resolved = storageService.resolveSecureFile(req.params.filename);
    if (!resolved) {
      return res
        .status(404)
        .json({ message: "Verification document not found." });
    }
    res.setHeader("Cache-Control", "private, no-store");
    return res.sendFile(resolved);
  },
);

router.put(
  "/admin/decide/:verificationId",
  protect,
  authorize("admin"),
  validate(decideSchema),
  async (req, res, next) => {
    try {
      const verificationId = Number.parseInt(req.params.verificationId, 10);
      if (!Number.isInteger(verificationId) || verificationId <= 0) {
        return res.status(400).json({ message: "Invalid verification ID." });
      }

      const { status, admin_remarks } = req.body;
      if (status === "rejected" && !admin_remarks) {
        return res.status(400).json({
          message:
            "Provide feedback remarks explaining why the application was rejected.",
        });
      }

      const updated = await withTransaction(async (client) => {
        const existingRes = await client.query(
          `SELECT verification_id, user_id, status
           FROM provider_verifications
           WHERE verification_id = $1
           FOR UPDATE`,
          [verificationId],
        );

        if (existingRes.rows.length === 0) return null;
        if (existingRes.rows[0].status !== "pending") {
          throw new AppError(
            409,
            `This verification application was already ${existingRes.rows[0].status} and cannot be modified.`,
          );
        }

        const verRes = await client.query(
          `UPDATE provider_verifications
           SET status = $1, admin_remarks = $2, reviewed_by = $3, reviewed_at = NOW()
           WHERE verification_id = $4
           RETURNING verification_id, user_id, full_name, status, admin_remarks, reviewed_at`,
          [status, admin_remarks || null, req.user.id, verificationId],
        );

        const row = verRes.rows[0];
        await client.query(
          "UPDATE users SET verification_status = $1, updated_at = NOW() WHERE id = $2",
          [status, row.user_id],
        );

        await createNotification(client, {
          userId: row.user_id,
          type: "verification_decided",
          title:
            status === "approved"
              ? "Your provider profile is verified"
              : "Verification update required",
          body:
            status === "approved"
              ? "You can now publish your rates and accept customer bookings."
              : admin_remarks || "Please review the admin notes and resubmit.",
          linkUrl: "/dashboard",
        });

        return row;
      });

      if (!updated) {
        return res
          .status(404)
          .json({ message: "Verification request not found." });
      }

      res.json({
        message: `Provider application ${status}.`,
        verification: updated,
      });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
