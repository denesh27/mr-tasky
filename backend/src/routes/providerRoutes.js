import express from "express";
import { query } from "../db/pool.js";
import { optionalAuth } from "../middleware/auth.js";
import { CANONICAL_SLOTS } from "../config/constants.js";

const router = express.Router();

const getMinPrice = (rates) => {
  if (!Array.isArray(rates) || rates.length === 0) return null;
  const nums = rates
    .map((r) => Number(r?.price))
    .filter((n) => Number.isFinite(n) && n >= 0);
  return nums.length ? Math.min(...nums) : null;
};

const calcDistanceKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
};

const formatProviderRow = (row, userLat, userLng, favoriteSet) => {
  const lat = row.latitude !== null ? Number(row.latitude) : null;
  const lng = row.longitude !== null ? Number(row.longitude) : null;
  const distance_km =
    Number.isFinite(userLat) &&
    Number.isFinite(userLng) &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
      ? calcDistanceKm(userLat, userLng, lat, lng)
      : null;

  const serviceRates = Array.isArray(row.service_rates) ? row.service_rates : [];

  return {
    profile_id: row.profile_id,
    user_id: row.user_id,
    name: row.name,
    verification_status: row.verification_status,
    phone_number: row.phone_number,
    location: row.location,
    profile_image: row.profile_image,
    category_ids: row.category_ids || [],
    categories: row.categories || [],
    service_rates: serviceRates,
    starting_price: getMinPrice(serviceRates),
    latitude: lat,
    longitude: lng,
    distance_km,
    bio: row.bio || "",
    years_experience: row.years_experience ?? 2,
    service_radius_km: row.service_radius_km ?? 25,
    is_available: row.is_available !== false,
    response_time_mins: row.response_time_mins ?? 30,
    completed_jobs_count: Number(row.completed_jobs_count || 0),
    avg_rating: Number(row.avg_rating || 0),
    review_count: Number(row.review_count || 0),
    is_favorited: favoriteSet ? favoriteSet.has(row.profile_id) : false,
  };
};

const fetchFavoriteSet = async (userId) => {
  if (!userId) return new Set();
  const res = await query(
    "SELECT provider_profile_id FROM favorites WHERE client_id = $1",
    [userId],
  );
  return new Set(res.rows.map((r) => r.provider_profile_id));
};

const BASE_PROVIDER_SELECT = `
  SELECT
    p.profile_id,
    p.user_id,
    u.name,
    u.verification_status,
    p.phone_number,
    p.location,
    p.profile_image,
    p.category_ids,
    p.service_rates,
    p.latitude,
    p.longitude,
    p.bio,
    p.years_experience,
    p.service_radius_km,
    p.is_available,
    p.response_time_mins,
    p.completed_jobs_count,
    p.avg_rating,
    p.review_count,
    COALESCE(
      (
        SELECT json_agg(json_build_object('categoryid', c.categoryid, 'categoryname', c.categoryname, 'icon_name', COALESCE(c.icon_name, 'Wrench')))
        FROM categories c
        WHERE c.categoryid = ANY(p.category_ids)
      ),
      '[]'::json
    ) AS categories
  FROM provider_profiles p
  JOIN users u ON u.id = p.user_id
`;

router.get("/featured", optionalAuth, async (req, res, next) => {
  try {
    const [providersRes, statsRes, favoriteSet] = await Promise.all([
      query(
        `${BASE_PROVIDER_SELECT}
         WHERE u.verification_status = 'approved'
         ORDER BY p.avg_rating DESC, p.review_count DESC, p.completed_jobs_count DESC, p.profile_id ASC
         LIMIT 6`,
      ),
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM categories) AS total_categories,
          (SELECT COUNT(*)::int FROM provider_profiles p JOIN users u ON u.id = p.user_id WHERE u.verification_status = 'approved') AS verified_providers,
          (SELECT COUNT(*)::int FROM bookings WHERE status = 'completed') AS completed_bookings,
          (SELECT COALESCE(ROUND(AVG(rating)::numeric, 2), 4.9) FROM reviews) AS average_rating
      `),
      fetchFavoriteSet(req.user?.id),
    ]);

    const statsRow = statsRes.rows[0];
    res.json({
      providers: providersRes.rows.map((row) =>
        formatProviderRow(row, NaN, NaN, favoriteSet),
      ),
      stats: {
        totalCategories: Number(statsRow.total_categories),
        verifiedProviders: Number(statsRow.verified_providers),
        completedBookings: Number(statsRow.completed_bookings),
        averageRating: Number(statsRow.average_rating),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/category/:categoryId", optionalAuth, async (req, res, next) => {
  try {
    const { categoryId } = req.params;
    const [result, favoriteSet] = await Promise.all([
      query(
        `${BASE_PROVIDER_SELECT}
         WHERE u.verification_status = 'approved'
           AND $1 = ANY(p.category_ids)
         ORDER BY p.avg_rating DESC, p.review_count DESC, p.profile_id ASC`,
        [categoryId],
      ),
      fetchFavoriteSet(req.user?.id),
    ]);

    res.json(
      result.rows.map((row) => formatProviderRow(row, NaN, NaN, favoriteSet)),
    );
  } catch (err) {
    next(err);
  }
});

router.get("/", optionalAuth, async (req, res, next) => {
  try {
    const categoryId =
      typeof req.query.categoryId === "string" && req.query.categoryId.trim()
        ? req.query.categoryId.trim()
        : null;
    const search =
      typeof req.query.q === "string" && req.query.q.trim()
        ? req.query.q.trim()
        : null;
    const availableOnly = req.query.availableOnly === "true";
    const sort = typeof req.query.sort === "string" ? req.query.sort : "rating";
    const userLat =
      req.query.lat !== undefined && req.query.lat !== ""
        ? Number.parseFloat(req.query.lat)
        : NaN;
    const userLng =
      req.query.lng !== undefined && req.query.lng !== ""
        ? Number.parseFloat(req.query.lng)
        : NaN;
    const page = Math.max(1, Number.parseInt(req.query.page || "1", 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit || "12", 10) || 12),
    );

    const clauses = ["u.verification_status = 'approved'"];
    const params = [];

    if (categoryId) {
      params.push(categoryId);
      clauses.push(`$${params.length} = ANY(p.category_ids)`);
    }

    if (availableOnly) {
      clauses.push("COALESCE(p.is_available, TRUE) = TRUE");
    }

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      clauses.push(`(
        u.name ILIKE $${idx}
        OR COALESCE(p.location, '') ILIKE $${idx}
        OR COALESCE(p.bio, '') ILIKE $${idx}
        OR p.service_rates::text ILIKE $${idx}
        OR EXISTS (
          SELECT 1 FROM categories c
          WHERE c.categoryid = ANY(p.category_ids)
            AND c.categoryname ILIKE $${idx}
        )
      )`);
    }

    const [result, favoriteSet] = await Promise.all([
      query(
        `${BASE_PROVIDER_SELECT}
         WHERE ${clauses.join(" AND ")}`,
        params,
      ),
      fetchFavoriteSet(req.user?.id),
    ]);

    const mapped = result.rows.map((row) =>
      formatProviderRow(row, userLat, userLng, favoriteSet),
    );

    mapped.sort((a, b) => {
      if (sort === "distance") {
        const da = a.distance_km ?? Number.POSITIVE_INFINITY;
        const db = b.distance_km ?? Number.POSITIVE_INFINITY;
        if (da !== db) return da - db;
        return b.avg_rating - a.avg_rating;
      }
      if (sort === "price_low") {
        const pa = a.starting_price ?? Number.POSITIVE_INFINITY;
        const pb = b.starting_price ?? Number.POSITIVE_INFINITY;
        return pa - pb;
      }
      if (sort === "price_high") {
        const pa = a.starting_price ?? -1;
        const pb = b.starting_price ?? -1;
        return pb - pa;
      }
      if (sort === "reviews") {
        if (b.review_count !== a.review_count) {
          return b.review_count - a.review_count;
        }
        return b.avg_rating - a.avg_rating;
      }
      if (b.avg_rating !== a.avg_rating) return b.avg_rating - a.avg_rating;
      if (b.review_count !== a.review_count) return b.review_count - a.review_count;
      return b.completed_jobs_count - a.completed_jobs_count;
    });

    const total = mapped.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;
    const items = mapped.slice(offset, offset + limit);

    res.json({ items, total, page, limit, totalPages });
  } catch (err) {
    next(err);
  }
});

router.get("/:profileId/availability", async (req, res, next) => {
  try {
    const profileId = Number.parseInt(req.params.profileId, 10);
    const date = typeof req.query.date === "string" ? req.query.date.trim() : "";

    if (!Number.isInteger(profileId) || profileId <= 0) {
      return res.status(400).json({ message: "Invalid provider profile ID." });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res
        .status(400)
        .json({ message: "Provide a valid date in YYYY-MM-DD format." });
    }
    const parsedDate = new Date(`${date}T00:00:00Z`);
    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      return res
        .status(400)
        .json({ message: "Provide a real calendar date in YYYY-MM-DD format." });
    }

    const provRes = await query(
      `SELECT p.user_id, COALESCE(p.is_available, TRUE) AS is_available
       FROM provider_profiles p
       JOIN users u ON u.id = p.user_id
       WHERE p.profile_id = $1 AND u.verification_status = 'approved'`,
      [profileId],
    );

    if (provRes.rows.length === 0) {
      return res.status(404).json({ message: "Verified provider not found." });
    }

    const provider = provRes.rows[0];
    const bookedRes = await query(
      `SELECT scheduled_slot
       FROM bookings
       WHERE provider_id = $1
         AND scheduled_date = $2
         AND status IN ('accepted', 'in_progress')`,
      [provider.user_id, date],
    );

    const bookedSet = new Set(bookedRes.rows.map((r) => r.scheduled_slot));

    const slots = CANONICAL_SLOTS.map((slot) => {
      if (!provider.is_available) {
        return {
          slot,
          available: false,
          reason: "Provider is currently paused for new bookings",
        };
      }
      if (bookedSet.has(slot)) {
        return { slot, available: false, reason: "Already booked" };
      }
      return { slot, available: true };
    });

    res.json({ date, is_available: provider.is_available, slots });
  } catch (err) {
    next(err);
  }
});

router.get("/:profileId", optionalAuth, async (req, res, next) => {
  try {
    const profileId = Number.parseInt(req.params.profileId, 10);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      return res.status(400).json({ message: "Invalid provider profile ID." });
    }

    const [provRes, favoriteSet] = await Promise.all([
      query(
        `${BASE_PROVIDER_SELECT}
         WHERE p.profile_id = $1 AND u.verification_status = 'approved'`,
        [profileId],
      ),
      fetchFavoriteSet(req.user?.id),
    ]);

    if (provRes.rows.length === 0) {
      return res.status(404).json({ message: "Verified provider not found." });
    }

    const provider = formatProviderRow(
      provRes.rows[0],
      NaN,
      NaN,
      favoriteSet,
    );

    const [portfolioRes, reviewsRes] = await Promise.all([
      query(
        `SELECT experience_photos
         FROM provider_verifications
         WHERE user_id = $1 AND status = 'approved'
         ORDER BY submitted_at DESC
         LIMIT 1`,
        [provider.user_id],
      ),
      query(
        `SELECT
           r.review_id,
           r.booking_id,
           r.rating,
           r.comment,
           r.provider_reply,
           r.provider_replied_at,
           r.created_at,
           u.name AS client_name,
           b.service_name
         FROM reviews r
         JOIN users u ON u.id = r.client_id
         LEFT JOIN bookings b ON b.booking_id = r.booking_id
         WHERE r.provider_profile_id = $1
         ORDER BY r.created_at DESC
         LIMIT 25`,
        [profileId],
      ),
    ]);

    let portfolio_photos = [];
    const rawPhotos = portfolioRes.rows[0]?.experience_photos;
    if (Array.isArray(rawPhotos)) {
      portfolio_photos = rawPhotos;
    } else if (typeof rawPhotos === "string") {
      try {
        const parsed = JSON.parse(rawPhotos);
        if (Array.isArray(parsed)) portfolio_photos = parsed;
      } catch {
        portfolio_photos = [];
      }
    }

    res.json({
      ...provider,
      portfolio_photos,
      reviews: reviewsRes.rows,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
