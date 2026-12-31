import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { pool, query } from "../src/db/pool.js";
import { runMigrations } from "../src/db/migrate.js";
import { seedDemoData } from "../src/db/seedDemo.js";

const app = createApp();
let createdCategoryId = null;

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

describe("Task 3: Public Discovery, Admin Category RBAC, Provider Studio & KYC API", () => {
  beforeAll(async () => {
    await runMigrations();
    await seedDemoData();
  });

  afterAll(async () => {
    if (createdCategoryId) {
      await query("DELETE FROM categories WHERE categoryid = $1", [
        createdCategoryId,
      ]);
    }
    await pool.end();
  });

  it("serves public categories with verified_provider_count and blocks non-admin writes", async () => {
    const publicCats = await request(app).get("/api/category");
    expect(publicCats.status).toBe(200);
    expect(Array.isArray(publicCats.body)).toBe(true);
    expect(publicCats.body.length).toBeGreaterThan(0);
    expect(typeof publicCats.body[0].verified_provider_count).toBe("number");

    // Anonymous POST blocked
    const anonCsrf = await request.agent(app).get("/api/auth/csrf");
    const anonPost = await request(app)
      .post("/api/category")
      .set("Cookie", anonCsrf.headers["set-cookie"])
      .set("X-CSRF-Token", anonCsrf.body.csrfToken)
      .send({ categoryname: "HackCat", description: "Should fail" });
    expect(anonPost.status).toBe(401);

    // Regular client POST blocked
    const client = await demoAgent("user");
    const clientPost = await client.agent
      .post("/api/category")
      .set("X-CSRF-Token", client.csrf)
      .send({ categoryname: "HackCat", description: "Should fail" });
    expect(clientPost.status).toBe(403);

    // Admin POST succeeds
    const admin = await demoAgent("admin");
    const adminPost = await admin.agent
      .post("/api/category")
      .set("X-CSRF-Token", admin.csrf)
      .send({
        categoryname: "TDD Temp Category",
        description: "Temporary category created during automated API test.",
        icon_name: "Zap",
        is_featured: true,
      });
    expect(adminPost.status).toBe(201);
    expect(adminPost.body.categoryid).toBeTruthy();
    createdCategoryId = adminPost.body.categoryid;

    // Partial PUT preserves icon_name and is_featured (Important #1)
    const partialPut = await admin.agent
      .put(`/api/category/${createdCategoryId}`)
      .set("X-CSRF-Token", admin.csrf)
      .send({ categoryname: "TDD Temp Category Renamed" });
    expect(partialPut.status).toBe(200);
    expect(partialPut.body.icon_name).toBe("Zap");
    expect(partialPut.body.is_featured).toBe(true);

    // Admin DELETE succeeds
    const adminDel = await admin.agent
      .delete(`/api/category/${createdCategoryId}`)
      .set("X-CSRF-Token", admin.csrf);
    expect(adminDel.status).toBe(200);
    createdCategoryId = null;
  });

  it("lists only approved providers publicly, strips emails, and exposes slot availability", async () => {
    const res = await request(app).get("/api/providers?page=1&limit=10");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(typeof res.body.total).toBe("number");
    for (const p of res.body.items) {
      expect(p.verification_status).toBe("approved");
      expect(p.email).toBeUndefined();
    }

    const featured = await request(app).get("/api/providers/featured");
    expect(featured.status).toBe(200);
    expect(featured.body.providers.length).toBeGreaterThan(0);
    expect(featured.body.stats.totalCategories).toBeGreaterThan(0);

    const profileId = res.body.items[0].profile_id;
    const detail = await request(app).get(`/api/providers/${profileId}`);
    expect(detail.status).toBe(200);
    expect(detail.body.profile_id).toBe(profileId);
    expect(detail.body.email).toBeUndefined();
    expect(Array.isArray(detail.body.reviews)).toBe(true);

    const avail = await request(app).get(
      `/api/providers/${profileId}/availability?date=2027-01-15`,
    );
    expect(avail.status).toBe(200);
    expect(avail.body.slots).toHaveLength(4);
    expect(avail.body.slots[0]).toHaveProperty("slot");
    expect(avail.body.slots[0]).toHaveProperty("available");
  });

  it("blocks path traversal on admin secure-image and returns latest verification status", async () => {
    const admin = await demoAgent("admin");
    const traversal = await admin.agent.get(
      "/api/verification/secure-image/..%2F..%2Fpackage.json",
    );
    expect([400, 403, 404]).toContain(traversal.status);

    const pendingList = await admin.agent.get(
      "/api/verification/admin/requests?status=pending",
    );
    expect(pendingList.status).toBe(200);
    expect(pendingList.body.length).toBeGreaterThanOrEqual(2);

    const provider = await demoAgent("provider");
    const statusRes = await provider.agent.get("/api/verification/status");
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.verification_status).toBe("approved");

    // Duplicate KYC submit when already approved returns 409
    const dupSubmit = await provider.agent
      .post("/api/verification/submit")
      .set("X-CSRF-Token", provider.csrf)
      .field("full_name", "Already Verified");
    expect(dupSubmit.status).toBe(409);

    // Provider profile endpoint includes KPIs
    const profRes = await provider.agent.get("/api/provider/profile");
    expect(profRes.status).toBe(200);
    expect(profRes.body.kpis).toBeDefined();
    expect(typeof profRes.body.kpis.completedJobs).toBe("number");

    // Admin attempting to re-decide an already-approved verification must get 409 (Critical #2)
    const approvedList = await admin.agent.get(
      "/api/verification/admin/requests?status=approved",
    );
    expect(approvedList.status).toBe(200);
    expect(approvedList.body.length).toBeGreaterThan(0);
    const alreadyDecidedId = approvedList.body[0].verification_id;
    const reDecide = await admin.agent
      .put(`/api/verification/admin/decide/${alreadyDecidedId}`)
      .set("X-CSRF-Token", admin.csrf)
      .send({ status: "rejected", admin_remarks: "Should be blocked" });
    expect(reDecide.status).toBe(409);
  });
});
