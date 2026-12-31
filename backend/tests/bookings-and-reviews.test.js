import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { pool, query } from "../src/db/pool.js";
import { runMigrations } from "../src/db/migrate.js";
import { seedDemoData } from "../src/db/seedDemo.js";
import { recalculateProviderStats } from "../src/services/providerRatingService.js";

const app = createApp();
const createdBookingIds = [];
let targetProfileId = null;

async function demoAgent(role) {
  const agent = request.agent(app);
  const csrfRes = await agent.get("/api/auth/csrf");
  const loginRes = await agent
    .post("/api/auth/demo-login")
    .set("X-CSRF-Token", csrfRes.body.csrfToken)
    .send({ role });
  expect(loginRes.status).toBe(200);
  return { agent, csrf: loginRes.body.csrfToken, user: loginRes.body.user };
}

describe("Task 4: Bookings, Slot Conflict Prevention, Reviews, Favorites, Notifications & Admin API", () => {
  beforeAll(async () => {
    await runMigrations();
    await seedDemoData();
    const prov = await demoAgent("provider");
    targetProfileId = prov.user.profile_id;
  });

  afterAll(async () => {
    if (createdBookingIds.length > 0) {
      await query("DELETE FROM bookings WHERE booking_id = ANY($1)", [
        createdBookingIds,
      ]);
      if (targetProfileId) {
        await recalculateProviderStats(pool, targetProfileId);
        await query(
          `UPDATE provider_profiles p
           SET completed_jobs_count = (
             SELECT COUNT(*)::int FROM bookings b
             WHERE b.provider_profile_id = p.profile_id AND b.status = 'completed'
           )
           WHERE p.profile_id = $1`,
          [targetProfileId],
        );
      }
    }
    await pool.end();
  });

  it("blocks self-booking, enforces exclusive slot locking on accept (409), and isolates bookings from third parties", async () => {
    const client = await demoAgent("user");
    const provider = await demoAgent("provider");
    const admin = await demoAgent("admin");
    const testDate = "2027-06-18";
    const testSlot = "09:00 - 11:00";

    // Self-booking rejected
    const selfRes = await provider.agent
      .post("/api/bookings")
      .set("X-CSRF-Token", provider.csrf)
      .send({
        provider_profile_id: targetProfileId,
        service_name: "Self Pipe Test",
        quoted_price: 100,
        scheduled_date: testDate,
        scheduled_slot: testSlot,
        service_address: "12 Jalan Test, Subang Jaya",
      });
    expect(selfRes.status).toBe(400);

    // Admin cannot book a provider (Critical #1 role gate)
    const adminBook = await admin.agent
      .post("/api/bookings")
      .set("X-CSRF-Token", admin.csrf)
      .send({
        provider_profile_id: targetProfileId,
        service_name: "Sink & Floor Trap Unclogging",
        quoted_price: 95,
        scheduled_date: testDate,
        scheduled_slot: testSlot,
        service_address: "12 Jalan Admin, Subang Jaya",
      });
    expect(adminBook.status).toBe(403);

    // Impossible calendar date and past date return 400 instead of 500 (Important #3)
    const impossibleDate = await client.agent
      .post("/api/bookings")
      .set("X-CSRF-Token", client.csrf)
      .send({
        provider_profile_id: targetProfileId,
        service_name: "Sink & Floor Trap Unclogging",
        quoted_price: 95,
        scheduled_date: "2027-02-31",
        scheduled_slot: testSlot,
        service_address: "Unit 5-02, SS15 Courtyard, Subang Jaya",
      });
    expect(impossibleDate.status).toBe(400);

    const pastDate = await client.agent
      .post("/api/bookings")
      .set("X-CSRF-Token", client.csrf)
      .send({
        provider_profile_id: targetProfileId,
        service_name: "Sink & Floor Trap Unclogging",
        quoted_price: 95,
        scheduled_date: "2020-01-10",
        scheduled_slot: testSlot,
        service_address: "Unit 5-02, SS15 Courtyard, Subang Jaya",
      });
    expect(pastDate.status).toBe(400);

    // Client creates two pending bookings for the same provider/date/slot;
    // Tampered quoted_price (1) must be overridden by server using provider's real RM 95 rate (Critical #1)
    const b1 = await client.agent
      .post("/api/bookings")
      .set("X-CSRF-Token", client.csrf)
      .send({
        provider_profile_id: targetProfileId,
        service_name: "Sink & Floor Trap Unclogging",
        quoted_price: 1,
        scheduled_date: testDate,
        scheduled_slot: testSlot,
        service_address: "Unit 5-02, SS15 Courtyard, Subang Jaya",
        notes: "TDD booking #1",
      });
    expect(b1.status).toBe(201);
    expect(Number(b1.body.quoted_price)).toBe(95);
    createdBookingIds.push(b1.body.booking_id);

    const b2 = await client.agent
      .post("/api/bookings")
      .set("X-CSRF-Token", client.csrf)
      .send({
        provider_profile_id: targetProfileId,
        service_name: "Water Heater Installation",
        quoted_price: 150,
        scheduled_date: testDate,
        scheduled_slot: testSlot,
        service_address: "Unit 5-02, SS15 Courtyard, Subang Jaya",
        notes: "TDD booking #2 overlapping slot",
      });
    expect(b2.status).toBe(201);
    createdBookingIds.push(b2.body.booking_id);

    // Provider accepts booking #1
    const acc1 = await provider.agent
      .patch(`/api/bookings/${b1.body.booking_id}/status`)
      .set("X-CSRF-Token", provider.csrf)
      .send({ status: "accepted" });
    expect(acc1.status).toBe(200);
    expect(acc1.body.status).toBe("accepted");

    // Availability endpoint now marks the slot unavailable
    const avail = await request(app).get(
      `/api/providers/${targetProfileId}/availability?date=${testDate}`,
    );
    expect(avail.status).toBe(200);
    const slotInfo = avail.body.slots.find((s) => s.slot === testSlot);
    expect(slotInfo.available).toBe(false);

    // Provider accepting overlapping booking #2 gets 409 Conflict
    const acc2 = await provider.agent
      .patch(`/api/bookings/${b2.body.booking_id}/status`)
      .set("X-CSRF-Token", provider.csrf)
      .send({ status: "accepted" });
    expect(acc2.status).toBe(409);

    // Unrelated user cannot view or message Booking #1
    const outsiderAgent = request.agent(app);
    const outCsrfRes = await outsiderAgent.get("/api/auth/csrf");
    const outReg = await outsiderAgent
      .post("/api/auth/register")
      .set("X-CSRF-Token", outCsrfRes.body.csrfToken)
      .send({
        name: "Outsider User",
        email: `outsider-${Date.now()}@example.com`,
        password: "Str0ng#Pass2026",
        role: "user",
      });
    expect(outReg.status).toBe(201);

    const forbiddenGet = await outsiderAgent.get(
      `/api/bookings/${b1.body.booking_id}`,
    );
    expect(forbiddenGet.status).toBe(403);

    const forbiddenMsg = await outsiderAgent
      .post(`/api/bookings/${b1.body.booking_id}/messages`)
      .set("X-CSRF-Token", outReg.body.csrfToken)
      .send({ body: "Sneaky message" });
    expect(forbiddenMsg.status).toBe(403);

    await query("DELETE FROM users WHERE id = $1", [outReg.body.user.id]);

    // Participant messaging works
    const msgRes = await client.agent
      .post(`/api/bookings/${b1.body.booking_id}/messages`)
      .set("X-CSRF-Token", client.csrf)
      .send({ body: "Please ring the intercom upon arrival." });
    expect(msgRes.status).toBe(201);

    // Progress to in_progress -> review before completed must fail (400)
    const inProg = await provider.agent
      .patch(`/api/bookings/${b1.body.booking_id}/status`)
      .set("X-CSRF-Token", provider.csrf)
      .send({ status: "in_progress" });
    expect(inProg.status).toBe(200);

    const earlyRev = await client.agent
      .post("/api/reviews")
      .set("X-CSRF-Token", client.csrf)
      .send({
        booking_id: b1.body.booking_id,
        rating: 5,
        comment: "Trying to review before completion.",
      });
    expect(earlyRev.status).toBe(400);

    // Complete job -> submit review -> duplicate review fails (409) -> provider replies
    const comp = await provider.agent
      .patch(`/api/bookings/${b1.body.booking_id}/status`)
      .set("X-CSRF-Token", provider.csrf)
      .send({ status: "completed" });
    expect(comp.status).toBe(200);

    const rev = await client.agent
      .post("/api/reviews")
      .set("X-CSRF-Token", client.csrf)
      .send({
        booking_id: b1.body.booking_id,
        rating: 5,
        comment: "Punctual, clean work, transparent RM 95 quote.",
      });
    expect(rev.status).toBe(201);
    expect(rev.body.review.rating).toBe(5);

    const dupRev = await client.agent
      .post("/api/reviews")
      .set("X-CSRF-Token", client.csrf)
      .send({
        booking_id: b1.body.booking_id,
        rating: 4,
        comment: "Duplicate review should be blocked.",
      });
    expect(dupRev.status).toBe(409);

    const reply = await provider.agent
      .patch(`/api/reviews/${rev.body.review.review_id}/reply`)
      .set("X-CSRF-Token", provider.csrf)
      .send({ provider_reply: "Thank you for booking with Hafiz Plumbing!" });
    expect(reply.status).toBe(200);
    expect(reply.body.provider_reply).toContain("Hafiz Plumbing");

    // Favorites, Notifications & Admin Overview
    const favAdd = await client.agent
      .post(`/api/favorites/${targetProfileId}`)
      .set("X-CSRF-Token", client.csrf);
    expect(favAdd.status).toBe(200);

    const favList = await client.agent.get("/api/favorites");
    expect(favList.status).toBe(200);
    expect(favList.body.some((p) => p.profile_id === targetProfileId)).toBe(true);

    const notifRes = await provider.agent.get("/api/notifications");
    expect(notifRes.status).toBe(200);
    expect(Array.isArray(notifRes.body.items)).toBe(true);

    const adminOverview = await admin.agent.get("/api/admin/overview");
    expect(adminOverview.status).toBe(200);
    expect(adminOverview.body.stats.totalUsers).toBeGreaterThan(0);
    expect(adminOverview.body.stats.totalBookings).toBeGreaterThan(0);
  });
});
