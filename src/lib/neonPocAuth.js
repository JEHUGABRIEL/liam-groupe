"use client";

import { createAuthClient } from "@neon/auth/next";

export const usesNeonPoc = process.env.NEXT_PUBLIC_LIAM_NEON_POC === "1";
export const neonAuth = usesNeonPoc ? createAuthClient() : null;

export async function customerSession() {
  if (neonAuth) {
    const { data } = await neonAuth.getSession();
    return data?.user ? { user: data.user } : null;
  }
  const { supabase } = await import("./supabase.js");
  return (await supabase.auth.getSession()).data.session;
}

export async function endAdminSession() {
  if (neonAuth) return neonAuth.signOut();
  const { supabase } = await import("./supabase.js");
  return supabase.auth.signOut();
}

async function getApiSession() {
  const session = await customerSession();
  if (!session) return { data: { session: null } };
  const { data } = await neonAuth.token();
  return { data: { session: data?.token ? { access_token: data.token } : null } };
}

export const neonApiAuth = {
  getSession: getApiSession,
  refreshSession: getApiSession,
};
