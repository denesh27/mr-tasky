import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./db/pool.js";

const app = createApp();

const server = app.listen(env.port, (err) => {
  if (err) {
    console.error(`Failed to bind MR TASKY API on port ${env.port}:`, err.message);
    process.exit(1);
  }
  console.log(
    `MR TASKY API listening on port ${env.port} (${env.nodeEnv})`,
  );
});

const shutdown = async (signal) => {
  console.log(`Received ${signal}, shutting down cleanly...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
