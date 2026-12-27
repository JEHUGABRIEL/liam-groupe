import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { accounts, backendUrl, frontendUrl, supabaseUrl, testDatabase } from "./environment.mjs";

const args = process.argv.slice(2);
const cli = process.env.E2E_SUPABASE_CLI || "supabase";
const windows = process.platform === "win32";

function run(command, parameters, options = {}) {
  const result = spawnSync(command, parameters, { stdio: "inherit", ...options });
  if (result.error) throw new Error(command + " indisponible (" + result.error.code + ").");
  if (result.status !== 0) throw new Error(command + " a échoué (code " + result.status + ").");
  return result.stdout;
}

function supabase(parameters, cwd, capture = false) {
  return run(cli, parameters, { cwd, encoding: "utf8", stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit" });
}

if (args.includes("--list")) {
  run(process.execPath, ["node_modules/@playwright/test/cli.js", "test", ...args, "--reporter=list"]);
} else {
  await main();
}

async function main() {
  config({ path: ".env.e2e", quiet: true });
  const database = testDatabase(process.env.E2E_DATABASE_URL);
  const backend = resolve(process.env.E2E_BACKEND_DIR || "../liam-api");
  run("docker", ["info", "--format", "{{.ServerVersion}}"]);
  run(windows ? "mvn.cmd" : "mvn", ["-B", "-DskipTests", "package"], { cwd: backend, shell: windows });
  const workdir = mkdtempSync(join(tmpdir(), "liam-test-"));
  const lock = new pg.Client({
    host: database.hostname,
    user: database.username,
    password: decodeURIComponent(database.password),
    database: "liam_e2e",
    ssl: true,
    connectionTimeoutMillis: 15_000,
  });
  let started = false;
  let locked = false;
  try {
    await lock.connect();
    locked = (await lock.query("SELECT pg_try_advisory_lock(270027) AS acquired")).rows[0].acquired;
    if (!locked) throw new Error("La base Neon E2E est déjà utilisée par une autre exécution.");
    mkdirSync(join(workdir, "supabase"));
    copyFileSync("e2e/supabase/config.toml", join(workdir, "supabase", "config.toml"));
    const docker = spawnSync("docker", ["container", "inspect", "supabase_db_liam-test"], { stdio: "ignore" });
    if (docker.status === 0) throw new Error("Une instance Docker liam-test existe déjà sur ce poste.");
    started = true;
    supabase(["start"], workdir, true);
    const status = JSON.parse(supabase([
      "status", "-o", "json",
      "--override-name", "api.url=API_URL",
      "--override-name", "auth.anon_key=ANON_KEY",
      "--override-name", "auth.service_role_key=SERVICE_ROLE_KEY",
    ], workdir, true));
    if (status.API_URL !== supabaseUrl || !status.ANON_KEY || !status.SERVICE_ROLE_KEY) {
      throw new Error("L’instance Supabase liam-test doit être accessible sur " + supabaseUrl + ".");
    }
    const password = randomBytes(24).toString("hex");
    const admin = createClient(supabaseUrl, status.SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    for (const [role, email] of Object.entries(accounts)) {
      const { error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true, app_metadata: { role: role === "admin" ? "ADMIN" : "USER" },
      });
      if (error) throw new Error("Création du compte E2E : " + error.message);
    }
    const { error } = await admin.storage.createBucket("pageant-photos", {
      public: true, fileSizeLimit: 5 * 1024 * 1024, allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    });
    if (error) throw new Error("Création du bucket E2E : " + error.message);

    const jdbc = "jdbc:postgresql://" + database.host + database.pathname + "?sslmode=require";
    run(process.execPath, ["node_modules/@playwright/test/cli.js", "test", ...args], {
      env: {
        ...process.env,
        E2E_READY: "1",
        E2E_ACCOUNT_PASSWORD: password,
        E2E_BACKEND_DIR: backend,
        NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: status.ANON_KEY,
        NEXT_PUBLIC_API_URL: backendUrl,
        SUPABASE_URL: supabaseUrl,
        SUPABASE_JWKS_URL: supabaseUrl + "/auth/v1/.well-known/jwks.json",
        SUPABASE_SERVICE_ROLE_KEY: status.SERVICE_ROLE_KEY,
        DB_URL: jdbc,
        DB_MIGRATION_URL: jdbc,
        DB_USERNAME: database.username,
        DB_PASSWORD: decodeURIComponent(database.password),
        LIAM_CORS_ALLOWED_ORIGINS: frontendUrl,
        LIAM_WHATSAPP_SHOP_NUMBER: "23670000001",
        LIAM_WHATSAPP_RESTAURANT_NUMBER: "23670000002",
      },
    });
  } finally {
    try {
      if (started) supabase(["stop", "--project-id", "liam-test", "--no-backup"], workdir, true);
    } finally {
      await lock.end();
      rmSync(workdir, { recursive: true, force: true });
    }
  }
}
