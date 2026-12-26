import assert from "node:assert/strict";
import test from "node:test";
import { ApiError, createApiClient } from "../src/lib/api/client.ts";

function mock(statuses, { initial = "old", renewed = "new", errorBody } = {}) {
  const requests = [];
  let refreshes = 0;
  let redirects = 0;
  const getSession = (token) => ({data: {session: token ? {access_token: token} : null}});
  const api = createApiClient({
    baseUrl: "https://api.example.test",
    getAuth: async () => ({
      getSession: async () => getSession(initial),
      refreshSession: async () => { refreshes++; return getSession(renewed); },
    }),
    send: async (url, options) => {
      requests.push({url, auth: options.headers.get("Authorization")});
      const status = statuses.shift();
      return Response.json(status === 200 ? { ok: true } : errorBody ?? {}, {status});
    },
    onUnauthorized: () => { redirects++; },
  });
  return {api, requests, refreshes: () => refreshes, redirects: () => redirects};
}

test("attache le JWT de la session", async () => {
  const m = mock([200]);
  assert.deepEqual(await m.api("/api/fitness/plans"), {ok: true});
  assert.deepEqual(m.requests, [{url: "https://api.example.test/api/fitness/plans", auth: "Bearer old"}]);
});

test("rafraîchit un 401 puis retente exactement une fois", async () => {
  const m = mock([401, 200]);
  assert.deepEqual(await m.api("/api/fitness/subscriptions/my", {requireAuth: true}), {ok: true});
  assert.deepEqual(m.requests.map(item => item.auth), ["Bearer old", "Bearer new"]);
  assert.equal(m.refreshes(), 1);
  assert.equal(m.redirects(), 0);
});

test("redirige sur un deuxième 401 protégé", async () => {
  const m = mock([401, 401, 200]);
  await assert.rejects(m.api("/api/fitness/subscriptions/my", {requireAuth: true}), {status: 401});
  assert.equal(m.requests.length, 2);
  assert.equal(m.redirects(), 1);
});

test("un appel public avec un JWT expiré peut continuer sans session", async () => {
  const m = mock([401, 200], {renewed: null});
  await m.api("/api/pageant/editions/current");
  assert.deepEqual(m.requests.map(item => item.auth), ["Bearer old", null]);
  assert.equal(m.redirects(), 0);
});

test("conserve le message d'un conflit et masque le détail d'un 500", async () => {
  const m = mock([409, 500], {errorBody: {message: "Un abonnement actif existe déjà."}});
  await assert.rejects(m.api("/api/fitness/subscriptions"), {name: "ApiError", message: "Un abonnement actif existe déjà."});
  await assert.rejects(m.api("/api/fitness/subscriptions"), {name: "ApiError", message: "Une erreur est survenue, veuillez réessayer"});
});

test("expose les erreurs de champs dans le message de validation", () => {
  const error = new ApiError(400, {fieldErrors: [{field: "guestPhone", message: "doit être valide"}]});
  assert.match(error.message, /guestPhone : doit être valide/);
});
