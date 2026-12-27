const testHost = "ep-icy-silence-bhvp9jdm.c-10.eu-central-1.aws.neon.tech";

export const frontendUrl = "http://127.0.0.1:3207";
export const backendUrl = "http://127.0.0.1:8187";
export const supabaseUrl = "http://127.0.0.1:55321";

export const neonPoc = process.env.E2E_NEON_POC === "1";
export const neonAuthUrl = "https://ep-small-pond-bg0nxlp5.neonauth.c-9.eu-central-1.aws.neon.tech/liam_groupe/auth";
export const neonStorageUrl = "https://br-green-credit-bgzzyxwy.storage.c-9.eu-central-1.aws.neon.tech";

export const accounts = neonPoc ? JSON.parse(process.env.NEON_POC_ACCOUNTS) : {
  admin: "admin@liam-test.local",
  user: "user@liam-test.local",
  secondUser: "second-user@liam-test.local",
};

export function testDatabase(value, useNeon = neonPoc) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Renseigner E2E_DATABASE_URL avec la connexion directe de la base Neon liam_e2e.");
  }
  if (useNeon && url.hostname === "ep-small-pond-bg0nxlp5.c-9.eu-central-1.aws.neon.tech"
    && ["postgres:", "postgresql:"].includes(url.protocol) && ["", "5432"].includes(url.port)
    && url.pathname === "/liam_groupe" && url.username === "liam_migrator" && url.password) {
    return url;
  }
  if (useNeon || !["postgres:", "postgresql:"].includes(url.protocol)
    || url.hostname !== testHost || !["", "5432"].includes(url.port)
    || url.pathname !== "/liam_e2e" || url.username !== "liam_e2e" || !url.password) {
    throw new Error("E2E_DATABASE_URL doit cibler exclusivement la branche Neon test et le rôle liam_e2e.");
  }
  return url;
}
