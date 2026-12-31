import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { z } from "zod";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../../.env"), quiet: true });

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().optional(),
  PG_SSL: z.string().optional(),
  PG_USER: z.string().default("postgres"),
  PG_HOST: z.string().default("localhost"),
  PG_DATABASE: z.string().default("tasky"),
  PG_PASSWORD: z.string().default(""),
  PG_PORT: z.coerce.number().int().positive().default(5432),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  CLIENT_URL: z.string().default("http://localhost:5173"),
  FRONTEND_URL: z.string().default("http://localhost:5173"),
  COOKIE_SECURE: z.string().optional(),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).optional(),
  ENABLE_DEMO_LOGIN: z.string().optional(),
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_PUBLIC_BASE_URL: z.string().optional(),
  SMTP_HOST: z.string().default("smtp.gmail.com"),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  EMAIL_USER: z.string().optional(),
  EMAIL_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default('"MR TASKY" <noreply@mrtasky.my>'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error(
    "Invalid environment configuration:",
    parsed.error.flatten().fieldErrors,
  );
  throw new Error("Environment validation failed");
}

const raw = parsed.data;
const isProduction = raw.NODE_ENV === "production";
const cookieSecure =
  raw.COOKIE_SECURE !== undefined
    ? raw.COOKIE_SECURE === "true"
    : isProduction;
const cookieSameSite = raw.COOKIE_SAME_SITE || "lax";

const railwayDomain = process.env.RAILWAY_PUBLIC_DOMAIN
  ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN.trim()}`
  : null;

const parsedClientUrls = raw.CLIENT_URL.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (railwayDomain && !parsedClientUrls.includes(railwayDomain)) {
  parsedClientUrls.push(railwayDomain);
}

const resolvedFrontendUrl = (
  railwayDomain && raw.FRONTEND_URL === "http://localhost:5173"
    ? railwayDomain
    : raw.FRONTEND_URL
).replace(/\/+$/, "");

export const env = {
  nodeEnv: raw.NODE_ENV,
  isProduction,
  isTest: raw.NODE_ENV === "test",
  port: raw.PORT,
  pg: {
    connectionString: raw.DATABASE_URL || undefined,
    ssl:
      raw.PG_SSL !== undefined
        ? raw.PG_SSL === "true"
        : Boolean(
            raw.DATABASE_URL &&
              /sslmode=(require|verify)/i.test(raw.DATABASE_URL),
          ),
    user: raw.PG_USER,
    host: raw.PG_HOST,
    database: raw.PG_DATABASE,
    password: raw.PG_PASSWORD,
    port: raw.PG_PORT,
  },
  jwtSecret: raw.JWT_SECRET,
  clientUrls: parsedClientUrls,
  frontendUrl: resolvedFrontendUrl,
  cookieSecure,
  cookieSameSite,
  enableDemoLogin: raw.ENABLE_DEMO_LOGIN !== "false",
  storageDriver: raw.STORAGE_DRIVER,
  s3: {
    bucket: raw.S3_BUCKET,
    region: raw.S3_REGION,
    endpoint: raw.S3_ENDPOINT,
    accessKeyId: raw.S3_ACCESS_KEY_ID,
    secretAccessKey: raw.S3_SECRET_ACCESS_KEY,
    publicBaseUrl: raw.S3_PUBLIC_BASE_URL,
  },
  smtp: {
    host: raw.SMTP_HOST,
    port: raw.SMTP_PORT,
    user: raw.EMAIL_USER,
    pass: raw.EMAIL_PASS,
    from: raw.EMAIL_FROM,
  },
};
