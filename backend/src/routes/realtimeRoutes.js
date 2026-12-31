import express from "express";
import { protect } from "../middleware/auth.js";
import {
  registerRealtimeClient,
  unregisterRealtimeClient,
} from "../realtime/eventBus.js";

const router = express.Router();

router.get("/stream", protect, (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }

  registerRealtimeClient(req.user.id, res);

  res.write(
    `event: connected\ndata: ${JSON.stringify({
      userId: req.user.id,
      timestamp: new Date().toISOString(),
    })}\n\n`,
  );

  const heartbeat = setInterval(() => {
    try {
      res.write(`: heartbeat ${Date.now()}\n\n`);
    } catch {
      clearInterval(heartbeat);
      unregisterRealtimeClient(req.user.id, res);
    }
  }, 25000);

  req.on("close", () => {
    clearInterval(heartbeat);
    unregisterRealtimeClient(req.user.id, res);
  });
});

export default router;
