import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import pg from "pg";
import { backendUrl, frontendUrl, neonAuthUrl, neonStorageUrl, testDatabase } from "./environment.mjs";

const input = process.env.NEON_POC_ENV_FILE;
if (!input) throw new Error("Renseigner NEON_POC_ENV_FILE avec la configuration de la branche d’essai.");
const settings = JSON.parse(readFileSync(input, "utf8"));
if (settings.NEON_POC_AUTH_URL !== neonAuthUrl || settings.NEON_POC_STORAGE_URL !== neonStorageUrl) {
  throw new Error("Les endpoints Neon doivent cibler la branche temporaire de recette.");
}
const database = testDatabase(settings.E2E_DATABASE_URL, true);
const dbPassword = decodeURIComponent(database.password);
const jdbc = "jdbc:postgresql://" + database.host + database.pathname + "?sslmode=require";
const env = {
  ...process.env,
  ...settings,
  CI: "1",
  E2E_READY: "1",
  E2E_NEON_POC: "1",
  NEXT_PUBLIC_LIAM_NEON_POC: "1",
  NEXT_PUBLIC_NEON_STORAGE_URL: neonStorageUrl,
  NEXT_PUBLIC_API_URL: backendUrl,
  NEXT_PUBLIC_SUPABASE_URL: "https://unused.invalid",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "unused",
  NEON_AUTH_BASE_URL: neonAuthUrl,
  DB_URL: jdbc,
  DB_MIGRATION_URL: jdbc,
  DB_USERNAME: database.username,
  DB_PASSWORD: dbPassword,
  LIAM_CORS_ALLOWED_ORIGINS: frontendUrl,
  LIAM_WHATSAPP_SHOP_NUMBER: "23670000001",
  LIAM_WHATSAPP_RESTAURANT_NUMBER: "23670000002",
};

const lock = new pg.Client({
  host: database.hostname, user: database.username, password: dbPassword,
  database: database.pathname.slice(1), ssl: true, connectionTimeoutMillis: 15_000,
});
await lock.connect();
try {
  if (!(await lock.query("SELECT pg_try_advisory_lock(270027) AS acquired")).rows[0].acquired) {
    throw new Error("La base Neon de recette est déjà utilisée.");
  }
  const result = spawnSync(process.execPath, [
    "node_modules/@playwright/test/cli.js", "test", ...process.argv.slice(2),
  ], { stdio: "inherit", env });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  await lock.end();
}
