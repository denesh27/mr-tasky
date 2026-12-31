import { describe, it, expect, afterAll } from "vitest";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { pool, query } from "../src/db/pool.js";
import { runMigrations } from "../src/db/migrate.js";
import { seedDemoData, DEMO_ACCOUNTS } from "../src/db/seedDemo.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe("Task 1: Database migrations and idempotent demo seeder", () => {
  afterAll(async () => {
    await pool.end();
  });

  it("runs migrations idempotently and creates marketplace tables + exclusive slot index", async () => {
    await runMigrations();
    await runMigrations();

    const tables = await query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'",
    );
    const names = tables.rows.map((r) => r.table_name);
    expect(names).toEqual(
      expect.arrayContaining([
        "schema_migrations",
        "users",
        "categories",
        "provider_profiles",
        "provider_verifications",
        "bookings",
        "booking_messages",
        "reviews",
        "favorites",
        "notifications",
      ]),
    );

    const idx = await query(
      "SELECT indexname FROM pg_indexes WHERE indexname = 'idx_bookings_exclusive_slot'",
    );
    expect(idx.rows).toHaveLength(1);
  });

  it("seeds showcase accounts, demo providers, and bundled sample assets idempotently without removing existing categories", async () => {
    const beforeCats = Number(
      (await query("SELECT count(*) FROM categories")).rows[0].count,
    );

    await seedDemoData();
    await seedDemoData();

    const afterCats = Number(
      (await query("SELECT count(*) FROM categories")).rows[0].count,
    );
    expect(afterCats).toBeGreaterThanOrEqual(beforeCats);

    const demoUsers = await query(
      "SELECT email, role, verification_status FROM users WHERE email = ANY($1)",
      [Object.values(DEMO_ACCOUNTS)],
    );
    expect(demoUsers.rows).toHaveLength(3);

    const verifiedDemoProviders = await query(
      `SELECT p.profile_id, p.avg_rating, p.review_count
       FROM provider_profiles p
       JOIN users u ON u.id = p.user_id
       WHERE u.email LIKE '%@mrtasky.my' AND u.verification_status = 'approved'`,
    );
    expect(verifiedDemoProviders.rows.length).toBeGreaterThanOrEqual(6);

    const pendingKyc = await query(
      `SELECT id_front_path, id_back_path, id_selfie_path
       FROM provider_verifications
       WHERE status = 'pending'`,
    );
    expect(pendingKyc.rows.length).toBeGreaterThanOrEqual(2);
    const secureDir = path.resolve(__dirname, "../secure_uploads");
    expect(
      fs.existsSync(path.join(secureDir, pendingKyc.rows[0].id_front_path)),
    ).toBe(true);
  });
});
