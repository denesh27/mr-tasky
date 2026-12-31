import express from "express";
import crypto from "crypto";
import { z } from "zod";
import { query, withTransaction } from "../db/pool.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { AppError } from "../middleware/errorHandler.js";
import { createNotification } from "../services/notificationService.js";
import { emitToUsers } from "../realtime/eventBus.js";
import { CANONICAL_SLOTS } from "../config/constants.js";

const router = express.Router();

const isRealCalendarDate = (val) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const parsed = new Date(`${val}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === val;
};

const getTodayIso = () => new Date().toISOString().slice(0, 10);

const createBookingSchema = z.object({
  provider_profile_id: z.coerce.number().int().positive(),
  category_id: z.string().trim().max(50).optional().nullable(),
  service_name: z
    .string()
    .trim()
    .min(2, "Select or enter the service you want to book.")
    .max(160),
  quoted_price: z.coerce.number().min(0).max(500000).optional(),
  scheduled_date: z
    .string()
    .refine(isRealCalendarDate, "Select a valid calendar date (YYYY-MM-DD).")
    .refine(
      (val) => val >= getTodayIso(),
      "Choose today or a future date for your appointment.",
    ),
  scheduled_slot: z.enum(CANONICAL_SLOTS, {
    errorMap: () => ({
      message: "Choose one of the available 2-hour time slots.",
    }),
  }),
  service_address: z
    .string()
    .trim()
    .min(5, "Enter the full service address where the provider should arrive.")
    .max(500),
  notes: z.string().trim().max(1000).optional().default(""),
});

const statusUpdateSchema = z.object({
  status: z.enum([
    "accepted",
    "in_progress",
    "completed",
    "declined",
    "cancelled",
  ]),
  cancellation_reason: z.string().trim().max(500).optional(),
});

const messageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Enter a message before sending.")
    .max(1000, "Message must be under 1000 characters."),
});

const generateBookingCode = () => {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `TSK-${year}-${suffix}`;
};

const PROVIDER_TRANSITIONS = {
  pending: new Set(["accepted", "declined"]),
  accepted: new Set(["in_progress", "cancelled"]),
  in_progress: new Set(["completed"]),
};

const CLIENT_TRANSITIONS = {
  pending: new Set(["cancelled"]),
  accepted: new Set(["cancelled"]),
};

const ADMIN_TRANSITIONS = {
  pending: new Set(["accepted", "declined", "cancelled"]),
  accepted: new Set(["in_progress", "cancelled"]),
  in_progress: new Set(["completed", "cancelled"]),
};

const DEFAULT_INSPECTION_PRICE_RM = 100;

router.post(
  "/",
  protect,
  authorize("user", "provider"),
  validate(createBookingSchema),
  async (req, res, next) => {
    try {
      const {
        provider_profile_id,
        category_id,
        service_name,
        scheduled_date,
        scheduled_slot,
        service_address,
        notes,
      } = req.body;

      const provRes = await query(
        `SELECT p.profile_id, p.user_id, p.category_ids, p.service_rates,
                COALESCE(p.is_available, TRUE) AS is_available,
                u.name AS provider_name, u.verification_status
         FROM provider_profiles p
         JOIN users u ON u.id = p.user_id
         WHERE p.profile_id = $1`,
        [provider_profile_id],
      );

      if (
        provRes.rows.length === 0 ||
        provRes.rows[0].verification_status !== "approved"
      ) {
        return res
          .status(404)
          .json({ message: "Verified provider not found." });
      }

      const provider = provRes.rows[0];

      if (provider.user_id === req.user.id) {
        return res.status(400).json({
          message:
            "You cannot create a booking with your own provider profile.",
        });
      }

      if (!provider.is_available) {
        return res.status(400).json({
          message: "This provider is temporarily paused for new bookings.",
        });
      }

      // Authoritatively derive quoted_price from provider_profiles.service_rates
      const rates = Array.isArray(provider.service_rates)
        ? provider.service_rates
        : [];
      let authoritativePrice = DEFAULT_INSPECTION_PRICE_RM;
      let authoritativeServiceName = service_name;

      if (rates.length > 0) {
        const matched = rates.find(
          (r) =>
            typeof r?.name === "string" &&
            r.name.trim().toLowerCase() === service_name.trim().toLowerCase(),
        );
        if (!matched) {
          return res.status(400).json({
            message:
              "Select one of this provider's listed services to confirm an accurate quote.",
          });
        }
        authoritativeServiceName = matched.name.trim();
        authoritativePrice = Number(matched.price);
      }

      const conflictRes = await query(
        `SELECT 1 FROM bookings
         WHERE provider_id = $1
           AND scheduled_date = $2
           AND scheduled_slot = $3
           AND status IN ('accepted', 'in_progress')
         LIMIT 1`,
        [provider.user_id, scheduled_date, scheduled_slot],
      );

      if (conflictRes.rows.length > 0) {
        return res.status(409).json({
          message:
            "That 2-hour slot is already booked. Choose another available time slot.",
        });
      }

      let resolvedCategoryId = provider.category_ids?.[0] || null;
      if (category_id) {
        const catCheck = await query(
          "SELECT categoryid FROM categories WHERE categoryid = $1 LIMIT 1",
          [category_id],
        );
        if (catCheck.rows.length === 0) {
          return res
            .status(400)
            .json({ message: "Selected service category does not exist." });
        }
        resolvedCategoryId = category_id;
      }

      const bookingCode = generateBookingCode();

      const created = await withTransaction(async (client) => {
        const ins = await client.query(
          `INSERT INTO bookings (
            booking_code, client_id, provider_id, provider_profile_id, category_id,
            service_name, quoted_price, scheduled_date, scheduled_slot,
            service_address, notes, status
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending')
          RETURNING *`,
          [
            bookingCode,
            req.user.id,
            provider.user_id,
            provider.profile_id,
            resolvedCategoryId,
            authoritativeServiceName,
            authoritativePrice,
            scheduled_date,
            scheduled_slot,
            service_address,
            notes || null,
          ],
        );

        const booking = ins.rows[0];

        await createNotification(client, {
          userId: provider.user_id,
          type: "booking_created",
          title: `New booking request ${booking.booking_code}`,
          body: `${req.user.name} requested ${authoritativeServiceName} on ${scheduled_date} (${scheduled_slot}).`,
          linkUrl: `/bookings/${booking.booking_id}`,
        });

        return booking;
      });

      emitToUsers([provider.user_id], "booking:created", {
        booking_id: created.booking_id,
        booking_code: created.booking_code,
        service_name: created.service_name,
        status: created.status,
      });
      emitToUsers([provider.user_id], "notification:new", {
        title: `New booking request ${created.booking_code}`,
        link_url: `/bookings/${created.booking_id}`,
      });

      res.status(201).json({
        ...created,
        quoted_price: Number(created.quoted_price),
      });
    } catch (err) {
      next(err);
    }
  },
);

router.get("/", protect, async (req, res, next) => {
  try {
    const scope =
      req.query.scope === "provider" && req.user.role === "provider"
        ? "provider"
        : "client";
    const status = typeof req.query.status === "string" ? req.query.status : "";
    const page = Math.max(1, Number.parseInt(req.query.page || "1", 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit || "15", 10) || 15),
    );
    const offset = (page - 1) * limit;

    const params = [req.user.id];
    const clauses = [
      scope === "provider" ? "b.provider_id = $1" : "b.client_id = $1",
    ];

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

    const whereSql = `WHERE ${clauses.join(" AND ")}`;

    const [countRes, listRes] = await Promise.all([
      query(`SELECT COUNT(*)::int AS total FROM bookings b ${whereSql}`, params),
      query(
        `SELECT
           b.*,
           c.categoryname AS category_name,
           cu.name AS client_name,
           cu.phone_number AS client_phone,
           pu.name AS provider_name,
           pp.phone_number AS provider_phone,
           pp.location AS provider_location,
           pp.profile_image AS provider_image,
           EXISTS(SELECT 1 FROM reviews r WHERE r.booking_id = b.booking_id) AS has_review
         FROM bookings b
         LEFT JOIN categories c ON c.categoryid = b.category_id
         JOIN users cu ON cu.id = b.client_id
         JOIN users pu ON pu.id = b.provider_id
         JOIN provider_profiles pp ON pp.profile_id = b.provider_profile_id
         ${whereSql}
         ORDER BY b.created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
    ]);

    const total = countRes.rows[0].total;
    res.json({
      items: listRes.rows.map((row) => ({
        ...row,
        quoted_price: Number(row.quoted_price),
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

router.get("/:bookingId", protect, async (req, res, next) => {
  try {
    const bookingId = Number.parseInt(req.params.bookingId, 10);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return res.status(400).json({ message: "Invalid booking ID." });
    }

    const bookingRes = await query(
      `SELECT
         b.*,
         c.categoryname AS category_name,
         cu.name AS client_name,
         cu.phone_number AS client_phone,
         pu.name AS provider_name,
         pp.phone_number AS provider_phone,
         pp.location AS provider_location,
         pp.latitude AS provider_lat,
         pp.longitude AS provider_lng,
         pp.profile_image AS provider_image
       FROM bookings b
       LEFT JOIN categories c ON c.categoryid = b.category_id
       JOIN users cu ON cu.id = b.client_id
       JOIN users pu ON pu.id = b.provider_id
       JOIN provider_profiles pp ON pp.profile_id = b.provider_profile_id
       WHERE b.booking_id = $1`,
      [bookingId],
    );

    if (bookingRes.rows.length === 0) {
      return res.status(404).json({ message: "Booking not found." });
    }

    const booking = bookingRes.rows[0];
    const isAllowed =
      req.user.role === "admin" ||
      booking.client_id === req.user.id ||
      booking.provider_id === req.user.id;

    if (!isAllowed) {
      return res
        .status(403)
        .json({ message: "You are not authorized to view this booking." });
    }

    const [messagesRes, reviewRes] = await Promise.all([
      query(
        `SELECT m.message_id, m.booking_id, m.sender_id, m.body, m.created_at, u.name AS sender_name, u.role AS sender_role
         FROM booking_messages m
         JOIN users u ON u.id = m.sender_id
         WHERE m.booking_id = $1
         ORDER BY m.created_at ASC`,
        [bookingId],
      ),
      query(
        `SELECT r.*, u.name AS client_name
         FROM reviews r
         JOIN users u ON u.id = r.client_id
         WHERE r.booking_id = $1
         LIMIT 1`,
        [bookingId],
      ),
    ]);

    res.json({
      ...booking,
      quoted_price: Number(booking.quoted_price),
      messages: messagesRes.rows,
      review: reviewRes.rows[0] || null,
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  "/:bookingId/status",
  protect,
  validate(statusUpdateSchema),
  async (req, res, next) => {
    try {
      const bookingId = Number.parseInt(req.params.bookingId, 10);
      if (!Number.isInteger(bookingId) || bookingId <= 0) {
        return res.status(400).json({ message: "Invalid booking ID." });
      }

      const { status: nextStatus, cancellation_reason } = req.body;

      const updatedBooking = await withTransaction(async (client) => {
        const currentRes = await client.query(
          "SELECT * FROM bookings WHERE booking_id = $1 FOR UPDATE",
          [bookingId],
        );
        if (currentRes.rows.length === 0) {
          throw new AppError(404, "Booking not found.");
        }

        const booking = currentRes.rows[0];
        const isProvider = booking.provider_id === req.user.id;
        const isClient = booking.client_id === req.user.id;
        const isAdmin = req.user.role === "admin";

        if (!isProvider && !isClient && !isAdmin) {
          throw new AppError(
            403,
            "You are not authorized to update this booking.",
          );
        }

        const allowedSet = isProvider
          ? PROVIDER_TRANSITIONS[booking.status]
          : isClient
            ? CLIENT_TRANSITIONS[booking.status]
            : ADMIN_TRANSITIONS[booking.status];

        if (!allowedSet || !allowedSet.has(nextStatus)) {
          throw new AppError(
            400,
            `Cannot change booking from "${booking.status}" to "${nextStatus}".`,
          );
        }

        let updatedRow;
        try {
          const upd = await client.query(
            `UPDATE bookings
             SET status = $1,
                 cancellation_reason = COALESCE($2, cancellation_reason),
                 updated_at = NOW()
             WHERE booking_id = $3
             RETURNING *`,
            [nextStatus, cancellation_reason || null, bookingId],
          );
          updatedRow = upd.rows[0];
        } catch (pgErr) {
          if (pgErr.code === "23505") {
            throw new AppError(
              409,
              "You already have an accepted booking in this time slot.",
            );
          }
          throw pgErr;
        }

        if (nextStatus === "completed" && booking.status !== "completed") {
          await client.query(
            `UPDATE provider_profiles
             SET completed_jobs_count = COALESCE(completed_jobs_count, 0) + 1, updated_at = NOW()
             WHERE profile_id = $1`,
            [booking.provider_profile_id],
          );
        }

        const notifyUserId = isProvider
          ? booking.client_id
          : booking.provider_id;
        const statusLabel = nextStatus.replace("_", " ");
        await createNotification(client, {
          userId: notifyUserId,
          type: "booking_status",
          title: `Booking ${booking.booking_code} is now ${statusLabel}`,
          body: `${req.user.name} updated "${booking.service_name}" to ${statusLabel}.`,
          linkUrl: `/bookings/${booking.booking_id}`,
        });

        return updatedRow;
      });

      const notifyUserId =
        updatedBooking.provider_id === req.user.id
          ? updatedBooking.client_id
          : updatedBooking.provider_id;

      emitToUsers(
        [updatedBooking.client_id, updatedBooking.provider_id],
        "booking:updated",
        {
          booking_id: updatedBooking.booking_id,
          booking_code: updatedBooking.booking_code,
          status: updatedBooking.status,
          cancellation_reason: updatedBooking.cancellation_reason,
          updated_at: updatedBooking.updated_at,
        },
      );
      emitToUsers([notifyUserId], "notification:new", {
        title: `Booking ${updatedBooking.booking_code} is now ${updatedBooking.status.replace("_", " ")}`,
        link_url: `/bookings/${updatedBooking.booking_id}`,
      });

      res.json({
        ...updatedBooking,
        quoted_price: Number(updatedBooking.quoted_price),
      });
    } catch (err) {
      next(err);
    }
  },
);

router.post(
  "/:bookingId/messages",
  protect,
  validate(messageSchema),
  async (req, res, next) => {
    try {
      const bookingId = Number.parseInt(req.params.bookingId, 10);
      if (!Number.isInteger(bookingId) || bookingId <= 0) {
        return res.status(400).json({ message: "Invalid booking ID." });
      }

      const bookingRes = await query(
        "SELECT booking_id, booking_code, client_id, provider_id FROM bookings WHERE booking_id = $1",
        [bookingId],
      );
      if (bookingRes.rows.length === 0) {
        return res.status(404).json({ message: "Booking not found." });
      }

      const booking = bookingRes.rows[0];
      if (
        booking.client_id !== req.user.id &&
        booking.provider_id !== req.user.id &&
        req.user.role !== "admin"
      ) {
        return res
          .status(403)
          .json({ message: "You are not a participant in this booking." });
      }

      const created = await withTransaction(async (client) => {
        const ins = await client.query(
          `INSERT INTO booking_messages (booking_id, sender_id, body)
           VALUES ($1, $2, $3)
           RETURNING *`,
          [bookingId, req.user.id, req.body.body],
        );

        const recipientId =
          req.user.id === booking.client_id
            ? booking.provider_id
            : booking.client_id;

        if (recipientId !== req.user.id) {
          await createNotification(client, {
            userId: recipientId,
            type: "booking_message",
            title: `New message on ${booking.booking_code}`,
            body: `${req.user.name}: ${req.body.body.slice(0, 100)}`,
            linkUrl: `/bookings/${bookingId}`,
          });
        }

        return {
          ...ins.rows[0],
          sender_name: req.user.name,
          sender_role: req.user.role,
        };
      });

      emitToUsers(
        [booking.client_id, booking.provider_id],
        "booking:message",
        created,
      );
      const otherParty =
        req.user.id === booking.client_id
          ? booking.provider_id
          : booking.client_id;
      if (otherParty !== req.user.id) {
        emitToUsers([otherParty], "notification:new", {
          title: `New message on ${booking.booking_code}`,
          link_url: `/bookings/${bookingId}`,
        });
      }

      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  },
);

export default router;
