import express from "express";
import {
  reverseGeocode,
  suggestAddresses,
} from "../services/geocodeService.js";

const router = express.Router();

router.get("/suggest", async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q.length < 3 || q.length > 160) {
      return res.json({ suggestions: [] });
    }
    const suggestions = await suggestAddresses(q);
    return res.json({ suggestions });
  } catch (err) {
    return next(err);
  }
});

router.get("/reverse", async (req, res, next) => {
  try {
    const lat = Number.parseFloat(String(req.query.lat ?? ""));
    const lng = Number.parseFloat(String(req.query.lng ?? ""));
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res
        .status(400)
        .json({ message: "Provide valid numeric latitude and longitude." });
    }

    const suggestion = await reverseGeocode(lat, lng);
    return res.json({ suggestion });
  } catch (err) {
    return next(err);
  }
});

export default router;
