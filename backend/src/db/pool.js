import { Pool } from "pg";
import { env } from "../config/env.js";

const sslOption = env.pg.ssl ? { rejectUnauthorized: false } : undefined;

const poolConfig = env.pg.connectionString
  ? {
      connectionString: env.pg.connectionString,
      ...(sslOption ? { ssl: sslOption } : {}),
      max: 20,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    }
  : {
      user: env.pg.user,
      host: env.pg.host,
      database: env.pg.database,
      password: env.pg.password,
      port: env.pg.port,
      ...(sslOption ? { ssl: sslOption } : {}),
      max: 20,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    };

export const pool = new Pool(poolConfig);

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err.message);
});

export const query = (text, params) => pool.query(text, params);

export const withTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackErr) {
      console.error("Transaction rollback failed:", rollbackErr.message);
    }
    throw err;
  } finally {
    client.release();
  }
};
