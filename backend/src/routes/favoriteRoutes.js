import express from "express";
import { query } from "../db/pool.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/", protect, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT
         p.profile_id,
         p.user_id,
         u.name,
         u.verification_status,
         p.phone_number,
         p.location,
         p.profile_image,
         p.category_ids,
         p.service_rates,
         p.bio,
         p.years_experience,
         p.is_available,
         p.completed_jobs_count,
         p.avg_rating,
         p.review_count,
         f.created_at AS saved_at,
         COALESCE(
           (
             SELECT json_agg(json_build_object('categoryid', c.categoryid, 'categoryname', c.categoryname, 'icon_name', COALESCE(c.icon_name, 'Wrench')))
             FROM categories c
             WHERE c.categoryid = ANY(p.category_ids)
           ),
           '[]'::json
         ) AS categories
       FROM favorites f
       JOIN provider_profiles p ON p.profile_id = f.provider_profile_id
       JOIN users u ON u.id = p.user_id
       WHERE f.client_id = $1 AND u.verification_status = 'approved'
       ORDER BY f.created_at DESC`,
      [req.user.id],
    );

    res.json(
      result.rows.map((row) => {
        const rates = Array.isArray(row.service_rates) ? row.service_rates : [];
        const prices = rates
          .map((r) => Number(r?.price))
          .filter((n) => Number.isFinite(n));
        return {
          ...row,
          service_rates: rates,
          starting_price: prices.length ? Math.min(...prices) : null,
          avg_rating: Number(row.avg_rating || 0),
          review_count: Number(row.review_count || 0),
          completed_jobs_count: Number(row.completed_jobs_count || 0),
          is_favorited: true,
        };
      }),
    );
  } catch (err) {
    next(err);
  }
});

router.post("/:profileId", protect, async (req, res, next) => {
  try {
    const profileId = Number.parseInt(req.params.profileId, 10);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      return res.status(400).json({ message: "Invalid provider profile ID." });
    }

    const exists = await query(
      `SELECT 1 FROM provider_profiles p
       JOIN users u ON u.id = p.user_id
       WHERE p.profile_id = $1 AND u.verification_status = 'approved'`,
      [profileId],
    );
    if (exists.rows.length === 0) {
      return res.status(404).json({ message: "Verified provider not found." });
    }

    await query(
      `INSERT INTO favorites (client_id, provider_profile_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [req.user.id, profileId],
    );

    res.json({ saved: true, profile_id: profileId });
  } catch (err) {
    next(err);
  }
});

router.delete("/:profileId", protect, async (req, res, next) => {
  try {
    const profileId = Number.parseInt(req.params.profileId, 10);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      return res.status(400).json({ message: "Invalid provider profile ID." });
    }

    await query(
      "DELETE FROM favorites WHERE client_id = $1 AND provider_profile_id = $2",
      [req.user.id, profileId],
    );

    res.json({ saved: false, profile_id: profileId });
  } catch (err) {
    next(err);
  }
});

export default router;
