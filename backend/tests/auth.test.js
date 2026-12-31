import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import crypto from "crypto";
import { createApp } from "../src/app.js";
import { pool, query } from "../src/db/pool.js";
import { runMigrations } from "../src/db/migrate.js";
import { seedDemoData, DEMO_ACCOUNTS } from "../src/db/seedDemo.js";

const app = createApp();
const testEmail = `tdd-auth-${Date.now()}@example.com`;
const strongPass = "Str0ng#Pass2026";

async function getCsrfAgent() {
  const agent = request.agent(app);
  const res = await agent.get("/api/auth/csrf");
  expect(res.status).toBe(200);
  expect(res.body.csrfToken).toBeTruthy();
  return { agent, csrf: res.body.csrfToken };
}

describe("Task 2: Hardened Auth, CSRF, RBAC, and User Account API", () => {
  beforeAll(async () => {
    await runMigrations();
    await seedDemoData();
  });

  afterAll(async () => {
    await query("DELETE FROM users WHERE email = $1", [testEmail]);
    await pool.end();
  });

  it("reports healthy status and DB connectivity on GET /api/health", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.db).toBe("connected");
    expect(typeof res.body.demoLoginEnabled).toBe("boolean");
  });

  it("blocks mutating auth requests missing X-CSRF-Token with 403", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "No CSRF",
      email: "nocsrf@example.com",
      password: strongPass,
    });
    expect(res.status).toBe(403);
  });

  it("rejects admin role privilege escalation on POST /api/auth/register with 400", async () => {
    const { agent, csrf } = await getCsrfAgent();
    const res = await agent
      .post("/api/auth/register")
      .set("X-CSRF-Token", csrf)
      .send({
        name: "Mallory Admin",
        email: `mallory-${Date.now()}@example.com`,
        password: strongPass,
        role: "admin",
      });
    expect(res.status).toBe(400);
  });

  it("registers a valid user, sets HttpOnly cookie, and returns safe /me profile", async () => {
    const { agent, csrf } = await getCsrfAgent();
    const reg = await agent
      .post("/api/auth/register")
      .set("X-CSRF-Token", csrf)
      .send({
        name: "TDD Client",
        email: testEmail,
        password: strongPass,
        role: "user",
      });

    expect(reg.status).toBe(201);
    expect(reg.body.user.email).toBe(testEmail);
    expect(reg.body.user.role).toBe("user");
    expect(reg.body.user.password).toBeUndefined();
    expect(reg.body.csrfToken).toBeTruthy();
    const activeCsrf = reg.body.csrfToken;
    const cookies = reg.headers["set-cookie"] || [];
    expect(cookies.some((c) => c.startsWith("token=") && c.includes("HttpOnly"))).toBe(true);

    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.email).toBe(testEmail);
    expect(me.body.password).toBeUndefined();

    // Save then clear phone_number (Important #7)
    const setPhone = await agent
      .put("/api/user/profile")
      .set("X-CSRF-Token", activeCsrf)
      .send({ name: "TDD Client", phone_number: "012-111 2222" });
    expect(setPhone.status).toBe(200);
    expect(setPhone.body.user.phone_number).toBe("012-111 2222");

    const clearPhone = await agent
      .put("/api/user/profile")
      .set("X-CSRF-Token", activeCsrf)
      .send({ name: "TDD Client", phone_number: "" });
    expect(clearPhone.status).toBe(200);
    expect(clearPhone.body.user.phone_number).toBeNull();

    // Upgrade to provider and verify fresh cookie grants immediate provider access
    const upgrade = await agent
      .put("/api/user/become-provider")
      .set("X-CSRF-Token", activeCsrf)
      .send({});
    expect(upgrade.status).toBe(200);
    expect(upgrade.body.role).toBe("provider");

    const meAfter = await agent.get("/api/auth/me");
    expect(meAfter.status).toBe(200);
    expect(meAfter.body.role).toBe("provider");
  });

  it("rejects disallowed CORS origins with 403 instead of 500", async () => {
    const res = await request(app)
      .get("/api/health")
      .set("Origin", "https://evil-origin.example.com");
    expect(res.status).toBe(403);
  });

  it("prevents email enumeration on forgot-password and stores SHA-256 hashed reset token", async () => {
    const { agent, csrf } = await getCsrfAgent();
    const resUnknown = await agent
      .post("/api/auth/forgot-password")
      .set("X-CSRF-Token", csrf)
      .send({ email: "nonexistent-user-xyz@example.com" });
    const resKnown = await agent
      .post("/api/auth/forgot-password")
      .set("X-CSRF-Token", csrf)
      .send({ email: testEmail });

    expect(resUnknown.status).toBe(200);
    expect(resKnown.status).toBe(200);
    expect(resUnknown.body.message).toBe(resKnown.body.message);

    const row = await query(
      "SELECT reset_password_token FROM users WHERE email = $1",
      [testEmail],
    );
    expect(row.rows[0].reset_password_token).toMatch(/^[a-f0-9]{64}$/);
  });

  it("supports 1-click demo-login for provider role when ENABLE_DEMO_LOGIN is enabled", async () => {
    const { agent, csrf } = await getCsrfAgent();
    const res = await agent
      .post("/api/auth/demo-login")
      .set("X-CSRF-Token", csrf)
      .send({ role: "provider" });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(DEMO_ACCOUNTS.provider);
    expect(res.body.user.role).toBe("provider");
    expect(res.body.user.profile_id).toBeTruthy();
  });
});
