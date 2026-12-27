import { createNeonAuth } from "@neon/auth/next/server";
import type { NextRequest } from "next/server";

let handler: ReturnType<ReturnType<typeof createNeonAuth>["handler"]> | undefined;

function auth() {
  if (process.env.NEXT_PUBLIC_LIAM_NEON_POC !== "1") return undefined;
  handler ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
  }).handler();
  return handler;
}

type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: NextRequest, context: Context) {
  return auth()?.GET(request, context) ?? new Response(null, { status: 404 });
}

export async function POST(request: NextRequest, context: Context) {
  return auth()?.POST(request, context) ?? new Response(null, { status: 404 });
}
