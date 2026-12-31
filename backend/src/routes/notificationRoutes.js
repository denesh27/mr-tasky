import express from "express";
import { query } from "../db/pool.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/", protect, async (req, res, next) => {
  try {
    const [itemsRes, unreadRes] = await Promise.all([
      query(
        `SELECT notification_id, type, title, body, link_url, is_read, created_at
         FROM notifications
         WHERE user_id = $1
         ORDER BY created_at DESC
         LIMIT 30`,
        [req.user.id],
      ),
      query(
        `SELECT COUNT(*)::int AS unread_count
         FROM notifications
         WHERE user_id = $1 AND is_read = FALSE`,
        [req.user.id],
      ),
    ]);

    res.json({
      items: itemsRes.rows,
      unreadCount: unreadRes.rows[0].unread_count,
    });
  } catch (err) {
    next(err);
  }
});

router.patch("/read-all", protect, async (req, res, next) => {
  try {
    await query(
      "UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE",
      [req.user.id],
    );
    res.json({ message: "All notifications marked as read." });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/read", protect, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid notification ID." });
    }

    await query(
      "UPDATE notifications SET is_read = TRUE WHERE notification_id = $1 AND user_id = $2",
      [id, req.user.id],
    );
    res.json({ notification_id: id, is_read: true });
  } catch (err) {
    next(err);
  }
});

export default router;
