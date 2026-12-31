import express from "express";
import { z } from "zod";
import { query } from "../db/pool.js";
import { protect, authorize } from "../middleware/auth.js";
import {
  upload,
  validateUploadedImages,
  cleanupFiles,
} from "../middleware/upload.js";
import { storageService } from "../services/storageService.js";
import { geocodeAddress } from "../services/geocodeService.js";

const router = express.Router();

const serviceRateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  price: z.coerce.number().min(0).max(500000),
});

const providerProfileSchema = z.object({
  phone_number: z
    .string()
    .trim()
    .min(7, "Provide a valid Malaysian contact phone number.")
    .max(30),
  location: z
    .string()
    .trim()
    .min(2, "Provide your service area (e.g. Subang Jaya, Selangor).")
    .max(200),
  bio: z.string().trim().max(1200).optional().default(""),
  years_experience: z.coerce.number().int().min(0).max(60).optional().default(2),
  service_radius_km: z.coerce.number().int().min(1).max(200).optional().default(25),
  response_time_mins: z.coerce.number().int().min(5).max(1440).optional().default(30),
  is_available: z
    .union([z.boolean(), z.string()])
    .optional()
    .transform((v) =>
      v === undefined ? true : v === true || v === "true",
    ),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
});

const ensureApproved = async (req, res, next) => {
  try {
    const result = await query(
      "SELECT verification_status FROM users WHERE id = $1",
      [req.user.id],
    );
    if (result.rows[0]?.verification_status !== "approved") {
      return res.status(403).json({
        message: "Complete provider verification before publishing your profile.",
      });
    }
    next();
  } catch (err) {
    next(err);
  }
};

router.get("/", protect, authorize("provider"), async (req, res, next) => {
  try {
    const [profileRes, kpiRes, reviewsRes] = await Promise.all([
      query(
        `SELECT
           u.id AS user_id,
           u.name,
           u.email,
           u.verification_status,
           p.profile_id,
           p.phone_number,
           p.location,
           p.profile_image,
           COALESCE(p.category_ids, ARRAY[]::varchar[]) AS category_ids,
           COALESCE(p.service_rates, '[]'::jsonb) AS service_rates,
           p.latitude,
           p.longitude,
           COALESCE(p.bio, '') AS bio,
           COALESCE(p.years_experience, 2) AS years_experience,
           COALESCE(p.service_radius_km, 25) AS service_radius_km,
           COALESCE(p.is_available, TRUE) AS is_available,
           COALESCE(p.response_time_mins, 30) AS response_time_mins,
           COALESCE(p.completed_jobs_count, 0) AS completed_jobs_count,
           COALESCE(p.avg_rating, 0.00) AS avg_rating,
           COALESCE(p.review_count, 0) AS review_count
         FROM users u
         LEFT JOIN provider_profiles p ON p.user_id = u.id
         WHERE u.id = $1`,
        [req.user.id],
      ),
      query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_bookings,
           COUNT(*) FILTER (WHERE status IN ('accepted', 'in_progress'))::int AS active_bookings,
           COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_bookings,
           COALESCE(SUM(quoted_price) FILTER (WHERE status = 'completed'), 0)::numeric AS estimated_revenue_rm
         FROM bookings
         WHERE provider_id = $1`,
        [req.user.id],
      ),
      query(
        `SELECT
           r.review_id, r.booking_id, r.rating, r.comment,
           r.provider_reply, r.provider_replied_at, r.created_at,
           u.name AS client_name, b.service_name
         FROM reviews r
         JOIN users u ON u.id = r.client_id
         LEFT JOIN bookings b ON b.booking_id = r.booking_id
         WHERE r.provider_id = $1
         ORDER BY r.created_at DESC
         LIMIT 25`,
        [req.user.id],
      ),
    ]);

    if (profileRes.rows.length === 0) {
      return res.status(404).json({ message: "Provider account not found." });
    }

    const row = profileRes.rows[0];
    const kpi = kpiRes.rows[0];

    res.json({
      ...row,
      avg_rating: Number(row.avg_rating || 0),
      review_count: Number(row.review_count || 0),
      completed_jobs_count: Math.max(
        Number(row.completed_jobs_count || 0),
        Number(kpi.completed_bookings || 0),
      ),
      reviews: reviewsRes.rows,
      kpis: {
        pendingBookings: Number(kpi.pending_bookings || 0),
        activeBookings: Number(kpi.active_bookings || 0),
        completedJobs: Math.max(
          Number(row.completed_jobs_count || 0),
          Number(kpi.completed_bookings || 0),
        ),
        estimatedRevenueRm: Number(kpi.estimated_revenue_rm || 0),
        avgRating: Number(row.avg_rating || 0),
        reviewCount: Number(row.review_count || 0),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  protect,
  authorize("provider"),
  ensureApproved,
  upload.single("profile_image"),
  validateUploadedImages,
  async (req, res, next) => {
    try {
      const parsed = providerProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        if (req.file) cleanupFiles([req.file]);
        return res.status(400).json({
          message:
            parsed.error.issues[0]?.message ||
            "Please check your provider profile fields.",
          errors: parsed.error.flatten().fieldErrors,
        });
      }

      let categoriesArray = [];
      let ratesArray = [];

      try {
        if (req.body.category_ids) {
          const parsedCats =
            typeof req.body.category_ids === "string"
              ? JSON.parse(req.body.category_ids)
              : req.body.category_ids;
          if (!Array.isArray(parsedCats)) throw new Error();
          categoriesArray = parsedCats.map(String).filter(Boolean);
        }
        if (req.body.service_rates) {
          const rawRates =
            typeof req.body.service_rates === "string"
              ? JSON.parse(req.body.service_rates)
              : req.body.service_rates;
          ratesArray = z.array(serviceRateSchema).parse(rawRates);
        }
      } catch {
        if (req.file) cleanupFiles([req.file]);
        return res.status(400).json({
          message:
            "Categories and service rates must be valid lists with non-negative RM prices.",
        });
      }

      const imagePath = req.file
        ? storageService.getPublicUrl(req.file.filename)
        : null;

      let resolvedLat =
        parsed.data.latitude !== undefined ? parsed.data.latitude : null;
      let resolvedLng =
        parsed.data.longitude !== undefined ? parsed.data.longitude : null;

      if (resolvedLat === null || resolvedLng === null) {
        const coords = await geocodeAddress(parsed.data.location);
        if (coords) {
          resolvedLat = coords.lat;
          resolvedLng = coords.lng;
        }
      }

      const result = await query(
        `INSERT INTO provider_profiles (
          user_id, phone_number, location, category_ids, service_rates,
          profile_image, latitude, longitude, bio, years_experience,
          service_radius_km, is_available, response_time_mins, updated_at
        )
        VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
        ON CONFLICT (user_id)
        DO UPDATE SET
          phone_number = EXCLUDED.phone_number,
          location = EXCLUDED.location,
          category_ids = EXCLUDED.category_ids,
          service_rates = EXCLUDED.service_rates,
          profile_image = COALESCE($6, provider_profiles.profile_image),
          latitude = COALESCE($7, provider_profiles.latitude),
          longitude = COALESCE($8, provider_profiles.longitude),
          bio = EXCLUDED.bio,
          years_experience = EXCLUDED.years_experience,
          service_radius_km = EXCLUDED.service_radius_km,
          is_available = EXCLUDED.is_available,
          response_time_mins = EXCLUDED.response_time_mins,
          updated_at = NOW()
        RETURNING *`,
        [
          req.user.id,
          parsed.data.phone_number,
          parsed.data.location,
          categoriesArray,
          JSON.stringify(ratesArray),
          imagePath,
          resolvedLat,
          resolvedLng,
          parsed.data.bio,
          parsed.data.years_experience,
          parsed.data.service_radius_km,
          parsed.data.is_available,
          parsed.data.response_time_mins,
        ],
      );

      res.json(result.rows[0]);
    } catch (err) {
      if (req.file) cleanupFiles([req.file]);
      next(err);
    }
  },
);

export default router;
