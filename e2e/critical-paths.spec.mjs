import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
import { setTimeout } from "node:timers/promises";
import { accounts, backendUrl, frontendUrl, neonAuthUrl, neonPoc, neonStorageUrl, supabaseUrl, testDatabase } from "./environment.mjs";
import { clearFixtures, seedFixtures } from "./database.mjs";

const password = process.env.E2E_ACCOUNT_PASSWORD;
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j1ioAAAAASUVORK5CYII=", "base64");
const candidate = {
  fullName: "Candidate E2E",
  phone: "+236 75 00 00 01",
  birthDate: "1999-05-12",
  city: "Bangui",
  motivation: "Candidature de recette",
};

let db;
test.beforeAll(async () => {
  if (process.env.E2E_READY !== "1") throw new Error("Lancer npm run e2e pour préparer l’environnement isolé.");
  const url = testDatabase(process.env.E2E_DATABASE_URL);
  db = new pg.Client({
    host: url.hostname, user: url.username, password: decodeURIComponent(url.password),
    database: url.pathname.slice(1), ssl: true, connectionTimeoutMillis: 15_000,
  });
  await db.connect();
});
test.beforeEach(() => seedFixtures(db));
test.afterAll(async () => {
  if (!db) return;
  try {
    await clearFixtures(db);
  } finally {
    await db.end();
  }
});

async function login(role) {
  if (neonPoc) {
    const origin = { Origin: frontendUrl };
    const loginResponse = await fetch(neonAuthUrl + "/sign-in/email", {
      method: "POST", headers: { ...origin, "Content-Type": "application/json" },
      body: JSON.stringify({ email: accounts[role], password }),
    });
    expect(loginResponse.status).toBe(200);
    const { user } = await loginResponse.json();
    const cookies = loginResponse.headers.getSetCookie().map(cookie => cookie.split(";", 1)[0]).join("; ");
    const tokenResponse = await fetch(neonAuthUrl + "/token", { headers: { ...origin, Cookie: cookies } });
    expect(tokenResponse.status).toBe(200);
    const { token } = await tokenResponse.json();
    return { user, access_token: token };
  }
  const auth = createClient(supabaseUrl, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await auth.auth.signInWithPassword({ email: accounts[role], password });
  if (error) throw new Error("Connexion Supabase E2E : " + error.message);
  return data.session;
}

async function api(request, path, { status = 200, method = "GET", token, data } = {}) {
  const response = await request.fetch(backendUrl + path, {
    method, data, headers: token ? { Authorization: "Bearer " + token } : {},
  });
  expect(response.status(), method + " " + path).toBe(status);
  return response.json();
}

function waitForApi(page, path, method) {
  return page.waitForResponse(response => response.url() === backendUrl + path && response.request().method() === method);
}

async function fillLogin(page, email) {
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Me connecter", exact: true }).click();
}

async function submitCheckout(page, context, { merchant, names, total, phone, table }) {
  const shop = merchant === "shop";
  let captureWhatsApp;
  const whatsappOpened = new Promise(resolve => { captureWhatsApp = resolve; });
  await context.route("https://wa.me/**", async route => {
    captureWhatsApp(route.request().url());
    await route.fulfill({ contentType: "text/plain", body: "WhatsApp E2E" });
  });
  await page.goto(shop ? "/fr/boutique" : "/fr/domaines/ogab");
  for (const [i, name] of names.entries()) {
    const card = page.getByRole("article").filter({ has: page.getByRole("heading", { name, exact: true }) });
    await card.evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }));
    await card.hover();
    await page.getByRole("button", { name: "Ajouter au panier : " + name, exact: true }).click();
    await expect(page.getByRole("heading", { name: "Mon panier" })).toBeVisible();
    if (i < names.length - 1) {
      await page.keyboard.press("Escape");
      await expect(page.getByRole("heading", { name: "Mon panier" })).toBeHidden();
    }
  }
  await page.locator('input[name="guestName"]').fill("Client E2E");
  await page.locator('input[name="guestPhone"]').fill("+236 72 00 00 00");
  if (table) await page.locator('input[name="tableNumber"]').fill(table);

  const creation = waitForApi(page, "/api/" + merchant + "/orders/guest", "POST");
  await page.getByRole("button", { name: shop ? /Commander sur WhatsApp.*Boutique/ : /Commander sur WhatsApp.*O.GAB/ }).click();
  const response = await creation;
  expect(response.status()).toBe(201);
  const { orderNo, whatsappUrl, totalAmount } = await response.json();
  expect(orderNo).toMatch(shop ? /^ORD-\d{8}-\d{4}$/ : /^OGAB-\d{8}-\d{4}$/);
  expect(totalAmount).toBe(total);
  expect(await whatsappOpened).toBe(whatsappUrl);
  const link = new URL(whatsappUrl);
  expect(link.pathname).toBe("/" + phone);
  const message = link.searchParams.get("text");
  expect(message).toContain(orderNo);
  for (const name of names) expect(message).toContain(name);
  expect(message.replace(/\s+/g, " ")).toContain("Total : " + String(total).replace(/(\d)(?=(\d{3})+$)/g, "$1 ") + " FCFA");
  if (table) expect(message).toContain("Table : " + table);

  const tracked = waitForApi(page, "/api/" + merchant + "/orders/" + orderNo, "GET");
  await page.getByRole("button", { name: "Suivre", exact: true }).click();
  expect(await (await tracked).json()).toMatchObject({ orderNo, status: "PENDING_WHATSAPP", totalAmount });
  await expect(page.getByRole("status").filter({ hasText: "PENDING_WHATSAPP" })).toContainText(orderNo);
}

async function register(page, fields, photo = false) {
  await page.goto("/fr/domaines/miss-centrafrique#candidature");
  await page.getByLabel("Nom complet").fill(fields.fullName);
  await page.getByLabel("Téléphone").fill(fields.phone);
  await page.getByLabel("Date de naissance").fill(fields.birthDate);
  await page.getByLabel("Ville").fill(fields.city);
  await page.getByLabel("Motivation (facultative)").fill(fields.motivation);
  if (photo) {
    await page.getByLabel("Photo (facultative)").setInputFiles({ name: "candidate.png", mimeType: "image/png", buffer: png });
  }
  const submitted = waitForApi(page, "/api/pageant/register", "POST");
  await page.getByRole("button", { name: "Envoyer ma candidature" }).click();
  const response = await submitted;
  expect(response.status()).toBe(201);
  const registration = await response.json();
  await expect(page.getByRole("status").filter({ hasText: "Candidature enregistrée" })).toContainText(String(registration.registrationId));
  return registration;
}

test("1 · Boutique : panier invité, lien WhatsApp et suivi public", async ({ page, context }) => {
  await submitCheckout(page, context, {
    merchant: "shop", names: ["Article E2E A", "Article E2E B"], total: 10_000, phone: "23670000001",
  });
});

test("2 · OGAB : deux plats, numéro de table et numéro WhatsApp restaurant", async ({ page, context }) => {
  await submitCheckout(page, context, {
    merchant: "restaurant", names: ["Plat E2E A", "Plat E2E B"], total: 13_000, phone: "23670000002", table: "T5",
  });
});

test("3 · Boutique : l’admin confirme et le visiteur voit le nouveau statut", async ({ request }) => {
  const order = await api(request, "/api/shop/orders/guest", {
    method: "POST", status: 201, data: {
      items: [{ productId: 1, quantity: 1 }], guestName: "Client E2E", guestPhone: "+236 72 00 00 00",
    },
  });
  const token = (await login("admin")).access_token;
  const queue = await api(request, "/api/admin/shop/orders?status=PENDING_WHATSAPP", { token });
  expect(queue.content).toHaveLength(1);
  expect(queue.content[0].orderNo).toBe(order.orderNo);
  const path = "/api/admin/shop/orders/" + queue.content[0].id + "/status";
  expect(await api(request, path, { token, method: "PATCH", data: { status: "CONFIRMED" } })).toMatchObject({ status: "CONFIRMED" });
  expect(await api(request, "/api/shop/orders/" + order.orderNo)).toMatchObject({ status: "CONFIRMED" });
  await api(request, path, { token, method: "PATCH", status: 422, data: { status: "COMPLETED" } });
});

test("4 · GFitness : souscription, conflit, annulation admin et nouvelle souscription", async ({ page, request }) => {
  const plansResponse = waitForApi(page, "/api/fitness/plans", "GET");
  await page.goto("/fr/domaines/g-fitness");
  const plans = await (await plansResponse).json();
  expect(plans).toEqual([expect.objectContaining({ name: "Mensuel E2E" })]);
  const { id: planId } = plans[0];
  await page.getByRole("button", { name: "Souscrire", exact: true }).click();
  await expect(page).toHaveURL(/\/login\?/);
  await fillLogin(page, accounts.user);
  const creation = waitForApi(page, "/api/fitness/subscriptions", "POST");
  await page.getByRole("button", { name: "Confirmer mon abonnement" }).click();
  expect((await creation).status()).toBe(201);
  await expect(page.getByText("Ton abonnement est actif.")).toBeVisible();
  const token = (await login("user")).access_token;
  const active = await api(request, "/api/fitness/subscriptions/my", { token });
  expect(active).toMatchObject({ planId, status: "ACTIVE" });
  await api(request, "/api/fitness/subscriptions", { token, method: "POST", status: 409, data: { planId } });
  const adminToken = (await login("admin")).access_token;
  expect(await api(request, "/api/admin/fitness/subscriptions/" + active.id + "/cancel", {
    token: adminToken, method: "PATCH", data: { reason: "Annulation de recette E2E" },
  })).toMatchObject({ status: "CANCELLED" });
  const replacement = await api(request, "/api/fitness/subscriptions", {
    token, method: "POST", status: 201, data: { planId },
  });
  expect(replacement.id).not.toBe(active.id);
});

test("5 · Miss Centrafrique : inscription invitée avec photo et doublon", async ({ page, request }) => {
  if (neonPoc) {
    const permit = await api(request, "/api/pageant/photos/upload-url", {
      method: "POST", data: { contentType: "image/png", size: png.length },
    });
    expect((await request.put(permit.uploadUrl, {
      data: Buffer.concat([png, Buffer.alloc(1)]), headers: { "Content-Type": "image/png" },
    })).status()).toBe(403);
    expect((await request.put(permit.uploadUrl, {
      data: png, headers: { "Content-Type": "image/jpeg" },
    })).status()).toBe(403);
  }
  const result = await register(page, candidate, true);
  expect(result.status).toBe("SUBMITTED");
  const token = (await login("admin")).access_token;
  const saved = await api(request, "/api/admin/pageant/registrations/" + result.registrationId, { token });
  expect(saved).toMatchObject({ userId: null, status: "SUBMITTED" });
  if (neonPoc) expect(saved.photoUrl.startsWith(neonStorageUrl + "/pageant-photos/")).toBe(true);
  else expect(saved.photoUrl).toMatch(/^http:\/\/127\.0\.0\.1:55321\/storage\/v1\/object\/public\/pageant-photos\//);
  const photo = await request.get(saved.photoUrl);
  expect(photo.status()).toBe(200);
  expect(await photo.body()).toEqual(png);
  await api(request, "/api/pageant/register", { method: "POST", status: 409, data: candidate });
});

test("6 · Miss Centrafrique : une candidate connectée est liée à son UUID", async ({ page, request }) => {
  await page.goto("/login");
  await fillLogin(page, accounts.user);
  await expect(page).not.toHaveURL(/\/login(?:\?|$)/);
  const result = await register(page, candidate);
  const user = (await login("user")).user;
  const token = (await login("admin")).access_token;
  expect(await api(request, "/api/admin/pageant/registrations/" + result.registrationId, { token }))
    .toMatchObject({ userId: user.id, status: "SUBMITTED" });
});

test("7 · Miss Centrafrique : revue admin et publication sans données privées", async ({ page, request }) => {
  const submitted = await api(request, "/api/pageant/register", {
    method: "POST", status: 201, data: { ...candidate, email: "candidate@liam-test.local" },
  });
  const token = (await login("admin")).access_token;
  const queue = await api(request, "/api/admin/pageant/registrations?status=SUBMITTED", { token });
  expect(queue.content).toEqual([expect.objectContaining({ id: submitted.registrationId })]);
  const path = "/api/admin/pageant/registrations/" + submitted.registrationId + "/status";
  for (const status of ["REVIEWING", "APPROVED"]) {
    expect(await api(request, path, { token, method: "PATCH", data: { status } })).toMatchObject({ status });
  }
  const list = await api(request, "/api/pageant/editions/current/contestants");
  expect(list).toEqual([{ fullName: candidate.fullName, city: candidate.city, photoUrl: null, motivation: candidate.motivation }]);
  const publicListing = waitForApi(page, "/api/pageant/editions/current/contestants", "GET");
  await page.goto("/fr/domaines/miss-centrafrique#candidature");
  expect((await publicListing).status()).toBe(200);
  await expect(page.getByRole("heading", { name: candidate.fullName, exact: true })).toBeVisible();
  await api(request, path, {
    token, method: "PATCH", status: 422, data: { status: "REJECTED", rejectionReason: "Motif de rejet de recette" },
  });
});

test("9 · Exploitation : les six rubriques du back-office appellent Spring Boot", async ({ page, request }) => {
  test.setTimeout(90_000);
  const shop = await api(request, "/api/shop/orders/guest", {
    method: "POST", status: 201, data: {
      items: [{ productId: 1, quantity: 1 }], guestName: "Client boutique E2E", guestPhone: "+236 72 00 00 00",
    },
  });
  const restaurant = await api(request, "/api/restaurant/orders/guest", {
    method: "POST", status: 201, data: {
      items: [{ menuItemId: 1, quantity: 1 }], guestName: "Client OGAB E2E", guestPhone: "+236 72 00 00 01", tableNumber: "T5",
    },
  });
  const user = await login("user");
  const subscription = await api(request, "/api/fitness/subscriptions", {
    token: user.access_token, method: "POST", status: 201, data: { planId: 1 },
  });
  await api(request, "/api/pageant/register", { method: "POST", status: 201, data: candidate });

  await page.goto("/admin");
  await page.locator("#admin-email").fill(accounts.admin);
  await page.locator("#admin-password").fill(password);
  await page.locator("form").filter({ has: page.locator("#admin-email") }).locator("button[type=submit]").click();
  await page.getByRole("button", { name: "Exploitation", exact: true }).click({ timeout: 30_000 });

  const record = name => page.getByRole("article").filter({ has: page.getByRole("heading", { name, exact: true }) });
  const open = name => page.getByRole("button", { name, exact: true }).click();
  const applyStatus = async (row, status) => {
    await row.getByLabel("Nouveau statut").selectOption(status);
    await row.getByRole("button", { name: "Appliquer le statut" }).click();
  };

  await applyStatus(record(shop.orderNo), "CONFIRMED");
  await expect(record(shop.orderNo).getByText(/^Confirmée/)).toBeVisible();
  await open("Commandes OGAB");
  await expect(record(restaurant.orderNo).getByText(/Table T5/)).toBeVisible();
  await applyStatus(record(restaurant.orderNo), "CONFIRMED");
  await expect(record(restaurant.orderNo).getByText(/^Confirmée/)).toBeVisible();

  await open("Formules GFitness");
  const plan = record("Mensuel E2E");
  await plan.getByRole("button", { name: "Désactiver", exact: true }).click();
  await expect(plan.getByRole("button", { name: "Réactiver" })).toBeVisible();
  await plan.getByRole("button", { name: "Réactiver" }).click();
  await expect(plan.getByRole("button", { name: "Désactiver", exact: true })).toBeVisible();

  await open("Abonnements GFitness");
  const active = record("Mensuel E2E · abonnement nº " + subscription.id);
  await active.getByText("Annuler l’abonnement", { exact: true }).click();
  await active.getByLabel("Motif (facultatif)").fill("Annulation de recette depuis le back-office");
  await active.getByRole("button", { name: "Confirmer l’annulation" }).click();
  await expect(active.getByText(/Annulé$/)).toBeVisible();

  await open("Éditions Miss Centrafrique");
  const edition = record("Miss Centrafrique E2E · 2030");
  await edition.getByRole("button", { name: "Fermer les inscriptions" }).click();
  await expect(edition.getByText("Inscriptions fermées")).toBeVisible();
  await edition.getByRole("button", { name: "Ouvrir les inscriptions" }).click();
  await expect(edition.getByText("Inscriptions ouvertes")).toBeVisible();

  await open("Candidatures Miss Centrafrique");
  const registration = record(candidate.fullName);
  await applyStatus(registration, "REVIEWING");
  await expect(registration.getByText(/En cours de revue$/)).toBeVisible();
  await applyStatus(registration, "APPROVED");
  await expect(registration.getByText(/Approuvée$/)).toBeVisible();
});

test("8 · Sécurité : 403, 401, isolation des abonnements et expiration du JWT", async ({ request }) => {
  test.setTimeout(neonPoc ? 990_000 : 150_000);
  const user = await login("user");
  const other = await login("secondUser");
  const myPath = "/api/fitness/subscriptions/my";
  await api(request, "/api/admin/shop/orders", { token: user.access_token, status: 403 });
  await api(request, myPath, { status: 401 });
  const created = await api(request, "/api/fitness/subscriptions", {
    token: other.access_token, method: "POST", status: 201, data: { planId: 1 },
  });
  expect(await api(request, myPath, { token: other.access_token })).toMatchObject({ id: created.id });
  expect(await api(request, myPath, { token: user.access_token, status: 404 })).toMatchObject({ code: "NO_ACTIVE_SUBSCRIPTION" });
  const session = await login("user");
  const jwt = session.access_token;
  const header = JSON.parse(Buffer.from(jwt.split(".")[0], "base64url").toString("utf8"));
  expect(header.alg).toBe(neonPoc ? "EdDSA" : "ES256");
  await api(request, "/api/auth/me", { token: jwt });
  if (neonPoc) {
    const expiring = process.env.NEON_POC_EXPIRING_JWT;
    const expiry = JSON.parse(Buffer.from(expiring.split(".")[1], "base64url").toString("utf8")).exp;
    await setTimeout(Math.max(0, expiry * 1000 - Date.now() + 1000));
    await api(request, "/api/auth/me", { token: expiring, status: 401 });
    return;
  }
  const expiresIn = session.expires_at * 1000 - Date.now();
  expect(expiresIn).toBeGreaterThan(0);
  expect(expiresIn).toBeLessThan(90_000);
  await setTimeout(expiresIn + 1_000);
  await api(request, "/api/auth/me", { token: jwt, status: 401 });
});
