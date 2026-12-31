import express from "express";
import { query } from "../db/pool.js";
import { protect, authorize } from "../middleware/auth.js";

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/overview", async (req, res, next) => {
  try {
    const [statsRes, statusBreakdownRes, recentBookingsRes] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM users) AS total_users,
          (SELECT COUNT(*)::int FROM users WHERE role = 'user') AS total_clients,
          (SELECT COUNT(*)::int FROM users WHERE role = 'provider') AS total_providers,
          (SELECT COUNT(*)::int FROM users WHERE role = 'provider' AND verification_status = 'approved') AS verified_providers,
          (SELECT COUNT(*)::int FROM provider_verifications WHERE status = 'pending') AS pending_verifications,
          (SELECT COUNT(*)::int FROM categories) AS total_categories,
          (SELECT COUNT(*)::int FROM bookings) AS total_bookings,
          (SELECT COUNT(*)::int FROM bookings WHERE status = 'completed') AS completed_bookings,
          (SELECT COALESCE(SUM(quoted_price), 0)::numeric FROM bookings WHERE status = 'completed') AS completed_volume_rm,
          (SELECT COUNT(*)::int FROM reviews) AS total_reviews
      `),
      query(`
        SELECT status, COUNT(*)::int AS count
        FROM bookings
        GROUP BY status
        ORDER BY count DESC
      `),
      query(`
        SELECT
          b.booking_id,
          b.booking_code,
          b.service_name,
          b.quoted_price,
          b.scheduled_date,
          b.scheduled_slot,
          b.status,
          b.created_at,
          cu.name AS client_name,
          pu.name AS provider_name
        FROM bookings b
        JOIN users cu ON cu.id = b.client_id
        JOIN users pu ON pu.id = b.provider_id
        ORDER BY b.created_at DESC
        LIMIT 10
      `),
    ]);

    const s = statsRes.rows[0];
    res.json({
      stats: {
        totalUsers: Number(s.total_users),
        totalClients: Number(s.total_clients),
        totalProviders: Number(s.total_providers),
        verifiedProviders: Number(s.verified_providers),
        pendingVerifications: Number(s.pending_verifications),
        totalCategories: Number(s.total_categories),
        totalBookings: Number(s.total_bookings),
        completedBookings: Number(s.completed_bookings),
        completedVolumeRm: Number(s.completed_volume_rm),
        totalReviews: Number(s.total_reviews),
      },
      bookingBreakdown: statusBreakdownRes.rows,
      recentBookings: recentBookingsRes.rows.map((r) => ({
        ...r,
        quoted_price: Number(r.quoted_price),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/users", async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const role = typeof req.query.role === "string" ? req.query.role : "";
    const page = Math.max(1, Number.parseInt(req.query.page || "1", 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit || "20", 10) || 20),
    );
    const offset = (page - 1) * limit;

    const params = [];
    const clauses = [];

    if (q) {
      params.push(`%${q}%`);
      clauses.push(
        `(u.name ILIKE $${params.length} OR u.email ILIKE $${params.length})`,
      );
    }
    if (["user", "provider", "admin"].includes(role)) {
      params.push(role);
      clauses.push(`u.role = $${params.length}`);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";

    const [countRes, rowsRes] = await Promise.all([
      query(`SELECT COUNT(*)::int AS total FROM users u ${whereSql}`, params),
      query(
        `SELECT
           u.id, u.name, u.email, u.role, u.verification_status,
           u.phone_number, u.created_at,
           p.profile_id, p.location, p.avg_rating, p.review_count
         FROM users u
         LEFT JOIN provider_profiles p ON p.user_id = u.id
         ${whereSql}
         ORDER BY u.id DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
    ]);

    const total = countRes.rows[0].total;
    res.json({
      items: rowsRes.rows.map((r) => ({
        ...r,
        avg_rating: r.avg_rating !== null ? Number(r.avg_rating) : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/bookings", async (req, res, next) => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : "";
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const page = Math.max(1, Number.parseInt(req.query.page || "1", 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit || "20", 10) || 20),
    );
    const offset = (page - 1) * limit;

    const params = [];
    const clauses = [];

    if (
      [
        "pending",
        "accepted",
        "in_progress",
        "completed",
        "declined",
        "cancelled",
      ].includes(status)
    ) {
      params.push(status);
      clauses.push(`b.status = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      const idx = params.length;
      clauses.push(
        `(b.booking_code ILIKE $${idx} OR b.service_name ILIKE $${idx} OR cu.name ILIKE $${idx} OR pu.name ILIKE $${idx})`,
      );
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";

    const [countRes, rowsRes] = await Promise.all([
      query(
        `SELECT COUNT(*)::int AS total
         FROM bookings b
         JOIN users cu ON cu.id = b.client_id
         JOIN users pu ON pu.id = b.provider_id
         ${whereSql}`,
        params,
      ),
      query(
        `SELECT
           b.booking_id, b.booking_code, b.service_name, b.quoted_price,
           b.scheduled_date, b.scheduled_slot, b.status, b.created_at,
           cu.name AS client_name, pu.name AS provider_name, c.categoryname AS category_name
         FROM bookings b
         JOIN users cu ON cu.id = b.client_id
         JOIN users pu ON pu.id = b.provider_id
         LEFT JOIN categories c ON c.categoryid = b.category_id
         ${whereSql}
         ORDER BY b.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
    ]);

    const total = countRes.rows[0].total;
    res.json({
      items: rowsRes.rows.map((r) => ({
        ...r,
        quoted_price: Number(r.quoted_price),
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
