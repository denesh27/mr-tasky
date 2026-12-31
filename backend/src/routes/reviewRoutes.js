import express from "express";
import { z } from "zod";
import { query, withTransaction } from "../db/pool.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { AppError } from "../middleware/errorHandler.js";
import { recalculateProviderStats } from "../services/providerRatingService.js";
import { createNotification } from "../services/notificationService.js";

const router = express.Router();

const createReviewSchema = z.object({
  booking_id: z.coerce.number().int().positive(),
  rating: z.coerce
    .number()
    .int()
    .min(1, "Select a star rating between 1 and 5.")
    .max(5, "Select a star rating between 1 and 5."),
  comment: z
    .string()
    .trim()
    .min(10, "Share at least 10 characters about your service experience.")
    .max(1200, "Review must be under 1200 characters."),
});

const replySchema = z.object({
  provider_reply: z
    .string()
    .trim()
    .min(2, "Enter a reply of at least 2 characters.")
    .max(800, "Reply must be under 800 characters."),
});

router.post(
  "/",
  protect,
  validate(createReviewSchema),
  async (req, res, next) => {
    try {
      const { booking_id, rating, comment } = req.body;

      const outcome = await withTransaction(async (client) => {
        const bookingRes = await client.query(
          "SELECT * FROM bookings WHERE booking_id = $1",
          [booking_id],
        );
        if (bookingRes.rows.length === 0) {
          throw new AppError(404, "Booking not found.");
        }

        const booking = bookingRes.rows[0];
        if (booking.client_id !== req.user.id) {
          throw new AppError(
            403,
            "Only the client who booked this job can leave a review.",
          );
        }

        if (booking.status !== "completed") {
          throw new AppError(
            400,
            "You can submit a verified review once the provider marks the job completed.",
          );
        }

        let reviewRow;
        try {
          const ins = await client.query(
            `INSERT INTO reviews (
              booking_id, client_id, provider_id, provider_profile_id, rating, comment
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *`,
            [
              booking.booking_id,
              req.user.id,
              booking.provider_id,
              booking.provider_profile_id,
              rating,
              comment,
            ],
          );
          reviewRow = ins.rows[0];
        } catch (pgErr) {
          if (pgErr.code === "23505") {
            throw new AppError(409, "You have already reviewed this booking.");
          }
          throw pgErr;
        }

        const stats = await recalculateProviderStats(
          client,
          booking.provider_profile_id,
        );

        await createNotification(client, {
          userId: booking.provider_id,
          type: "review_received",
          title: `New ${rating}-star review on ${booking.booking_code}`,
          body: `${req.user.name}: "${comment.slice(0, 100)}"`,
          linkUrl: "/dashboard",
        });

        return { review: reviewRow, stats };
      });

      res.status(201).json(outcome);
    } catch (err) {
      next(err);
    }
  },
);

router.patch(
  "/:reviewId/reply",
  protect,
  authorize("provider"),
  validate(replySchema),
  async (req, res, next) => {
    try {
      const reviewId = Number.parseInt(req.params.reviewId, 10);
      if (!Number.isInteger(reviewId) || reviewId <= 0) {
        return res.status(400).json({ message: "Invalid review ID." });
      }

      const result = await withTransaction(async (client) => {
        const revRes = await client.query(
          "SELECT * FROM reviews WHERE review_id = $1",
          [reviewId],
        );
        if (revRes.rows.length === 0) {
          return { error: { code: 404, message: "Review not found." } };
        }
        const review = revRes.rows[0];
        if (review.provider_id !== req.user.id) {
          return {
            error: {
              code: 403,
              message: "You can only reply to reviews on your own profile.",
            },
          };
        }

        const upd = await client.query(
          `UPDATE reviews
           SET provider_reply = $1, provider_replied_at = NOW()
           WHERE review_id = $2
           RETURNING *`,
          [req.body.provider_reply, reviewId],
        );

        await createNotification(client, {
          userId: review.client_id,
          type: "review_reply",
          title: `${req.user.name} replied to your review`,
          body: req.body.provider_reply.slice(0, 100),
          linkUrl: `/providers/${review.provider_profile_id}`,
        });

        return { review: upd.rows[0] };
      });

      if (result.error) {
        return res
          .status(result.error.code)
          .json({ message: result.error.message });
      }

      res.json(result.review);
    } catch (err) {
      next(err);
    }
  },
);

export default router;
