import { apiRequest } from "./client";

export async function isBackendAdmin() {
  try {
    return (await apiRequest("/api/auth/me", { cache: "no-store" })).role === "ADMIN";
  } catch {
    return false;
  }
}
