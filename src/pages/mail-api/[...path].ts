import type { APIRoute } from "astro";

// Same-origin proxy to the mailing-list service, so the browser never talks
// to the backend directly (no CORS, backend URL stays a server-side env var).
const MAIL_API_URL =
  import.meta.env.MAIL_API_URL || "https://mail.80.69.173.166.sslip.io";

const PROXY_SECRET = import.meta.env.MAIL_API_PROXY_SECRET ?? "";

/** Paths exposed through the site proxy (mail-list mounts handlers under /api/). */
const ALLOWED: Record<string, Set<string> | "*"> = {
  subscribe: new Set(["POST"]),
  confirm: new Set(["GET"]),
  unsubscribe: new Set(["GET", "POST"]),
  health: new Set(["GET"]),
};

function clientIp(request: Request, clientAddress: string | undefined): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  if (clientAddress) return clientAddress;
  return request.headers.get("x-real-ip") ?? "";
}

const proxyResponse = (
  upstream: Response,
  extraHeaders?: HeadersInit
) =>
  new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "application/json",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });

export const ALL: APIRoute = async ({ params, request, clientAddress }) => {
  const path = (params.path ?? "").replace(/^\/+/, "");
  const methods = ALLOWED[path];
  if (!methods || methods === "*" || !methods.has(request.method)) {
    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }

  const body =
    request.method === "GET" || request.method === "HEAD"
      ? undefined
      : await request.text();

  const headers: Record<string, string> = {
    "Content-Type": request.headers.get("content-type") ?? "application/json",
  };

  const ip = clientIp(request, clientAddress);
  if (PROXY_SECRET) {
    headers["X-Mail-Api-Proxy-Secret"] = PROXY_SECRET;
    if (ip) headers["X-Mail-Api-Client-Ip"] = ip;
  } else if (import.meta.env.PROD) {
    console.warn(
      "MAIL_API_PROXY_SECRET is unset — backend rate limiting will not see real client IPs."
    );
  }

  const upstream = await fetch(
    `${MAIL_API_URL}/api/${path}${new URL(request.url).search}`,
    {
      method: request.method,
      headers,
      body,
    }
  );

  return proxyResponse(upstream);
};