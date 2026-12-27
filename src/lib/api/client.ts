type Session = { access_token: string } | null;
type SessionResult = { data: { session: Session } };
type AuthClient = { getSession(): Promise<SessionResult>; refreshSession(): Promise<SessionResult> };
type FieldError = { field: string; message: string };
type ErrorBody = { status?: number; timestamp?: string; path?: string; code?: string; message?: string; fieldErrors?: FieldError[] };
type RequestOptions = RequestInit & { requireAuth?: boolean };

const GENERIC_ERROR = "Une erreur est survenue, veuillez réessayer";

export class ApiError extends Error {
  status: number;
  code?: string;
  timestamp?: string;
  path?: string;
  fieldErrors: FieldError[];

  constructor(status: number, body: ErrorBody = {}) {
    const fieldErrors = Array.isArray(body.fieldErrors) ? body.fieldErrors : [];
    const details = fieldErrors.map(({ field, message }) => field + " : " + message).join(" · ");
    const message =
      status === 400 ? "Vérifiez les informations saisies." + (details ? " " + details : body.message ? " " + body.message : "") :
      (status === 409 || status === 422 || status === 404) && body.message ? body.message :
      GENERIC_ERROR;
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code;
    this.timestamp = body.timestamp;
    this.path = body.path;
    this.fieldErrors = fieldErrors;
  }
}

export function redirectToLogin() {
  if (typeof window !== "undefined" && window.location.pathname !== "/login") {
    const next = window.location.pathname + window.location.search;
    window.location.assign("/login?next=" + encodeURIComponent(next));
  }
}

export function createApiClient({ baseUrl, getAuth, send = fetch, onUnauthorized = redirectToLogin }: {
  baseUrl?: string;
  getAuth: () => Promise<AuthClient>;
  send?: typeof fetch;
  onUnauthorized?: () => void;
}) {
  let refresh: Promise<SessionResult> | undefined;
  return async function apiRequest<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
    if (!baseUrl) throw new Error("L’adresse de l’API n’est pas configurée.");
    if (!path.startsWith("/api/") || path.includes("\\")) throw new Error("Route API invalide.");
    const auth = await getAuth();
    const { requireAuth, ...init } = options;
    const session = (await auth.getSession()).data.session;

    const request = (token?: string) => {
      const headers = new Headers(init.headers);
      headers.set("Accept", "application/json");
      if (token) headers.set("Authorization", "Bearer " + token);
      else headers.delete("Authorization");
      return send(baseUrl.replace(/[/]+$/, "") + path, { ...init, headers });
    };

    let response: Response;
    try {
      response = await request(session?.access_token);
      if (response.status === 401) {
        refresh ??= auth.refreshSession().finally(() => { refresh = undefined; });
        const renewed = await refresh.catch(() => null);
        if (renewed?.data.session || (!requireAuth && session)) {
          response = await request(renewed?.data.session?.access_token);
        }
      }
    } catch (cause) {
      if (init.signal?.aborted) throw cause;
      throw new ApiError(0);
    }

    if (response.status === 401 && requireAuth) onUnauthorized();
    if (response.status === 204) return undefined as T;
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new ApiError(response.status, data ?? {});
    return data as T;
  };
}

export const apiRequest = createApiClient({
  baseUrl: process.env.NEXT_PUBLIC_API_URL,
  getAuth: async () => {
    if (process.env.NEXT_PUBLIC_LIAM_NEON_POC === "1") {
      return (await import("../neonPocAuth.js")).neonApiAuth;
    }
    return (await import("../supabase.js")).supabase.auth;
  },
});

export function jsonRequest(method: string, body: unknown) {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}
