import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { pool } from "../src/db/pool.js";
import {
  formatPhotonFeature,
  formatNominatimResult,
} from "../src/services/geocodeService.js";

const app = createApp();

describe("Geocode address autocomplete & reverse lookup API", () => {
  afterAll(async () => {
    await pool.end();
  });

  it("formats Photon and Nominatim payloads into clean Malaysian address suggestions", () => {
    const photonItem = formatPhotonFeature({
      geometry: { coordinates: [101.5795, 3.0461] },
      properties: {
        name: "USJ 11",
        street: "Jalan USJ 11/1",
        city: "Subang Jaya",
        state: "Selangor",
        postcode: "47620",
        countrycode: "MY",
      },
    });
    expect(photonItem).toEqual({
      primary: "USJ 11",
      secondary: "Jalan USJ 11/1, Subang Jaya, Selangor, 47620",
      label: "USJ 11, Jalan USJ 11/1, Subang Jaya, Selangor, 47620",
      lat: 3.0461,
      lng: 101.5795,
    });

    const nomItem = formatNominatimResult({
      lat: "3.0738",
      lon: "101.5883",
      display_name: "SS 15, Subang Jaya, Selangor, 47500, Malaysia",
      address: {
        road: "Jalan SS 15/4D",
        suburb: "SS 15",
        city: "Subang Jaya",
        state: "Selangor",
        postcode: "47500",
      },
    });
    expect(nomItem.primary).toBe("Jalan SS 15/4D");
    expect(nomItem.label).toContain("Subang Jaya");
    expect(nomItem.lat).toBeCloseTo(3.0738, 4);
    expect(nomItem.lng).toBeCloseTo(101.5883, 4);
  });

  it("returns empty list for queries shorter than 3 chars and validates reverse coordinates", async () => {
    const shortRes = await request(app).get("/api/geocode/suggest?q=us");
    expect(shortRes.status).toBe(200);
    expect(shortRes.body.suggestions).toEqual([]);

    const badReverse = await request(app).get(
      "/api/geocode/reverse?lat=invalid&lng=101.5",
    );
    expect(badReverse.status).toBe(400);
  });
});
