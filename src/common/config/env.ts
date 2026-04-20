import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  API_PREFIX: z.string().default("api"),
  CORS_ORIGIN: z.string().default("*"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  BOT_INGEST_SHARED_SECRET: z.string().min(16, "BOT_INGEST_SHARED_SECRET required"),
  DISCORD_BOT_TOKEN: z.string().optional(),
  DISCORD_INGEST_URL: z.string().url().optional(),
  GOOGLE_SERVICE_ACCOUNT_EMAIL: z.string().optional(),
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: z.string().optional(),
  GOOGLE_SHEETS_SPREADSHEET_ID: z.string().optional(),
  WORKER_POLL_INTERVAL_MS: z.coerce.number().default(2000),
  WORKER_BATCH_SIZE: z.coerce.number().default(50),
  WORKER_MAX_RETRIES: z.coerce.number().default(5),
  LOG_LEVEL: z.enum(["debug", "log", "warn", "error"]).default("log")
});

export const env = envSchema.parse(process.env);
