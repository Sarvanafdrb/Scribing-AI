import { NextRequest, NextResponse } from "next/server";
import {
  applyClientIpForwardingHeaders,
  PROXY_CLIENT_IP_HEADERS,
} from "@/lib/api-proxy-headers";
import {
  API_WAKING_RESPONSE,
  isRenderHibernateLimited,
} from "@/lib/render-wake";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/**
 * Long consultation audio through /api/backend needs elevated duration.
 * Vercel Hobby max is 300s; Pro can raise to 800 via maxDuration.
 * Prefer direct S3 PUT (presigned) for large files so the proxy is not on the critical path.
 */
export const maxDuration = 300;

const getApiProxyTarget = () =>
  (process.env.API_PROXY_TARGET || "http://localhost:5000/api").replace(
    /\/$/,
    "",
  );

const STRIP_REQUEST_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
  // Avoid upstream compression; fetch() decompresses but we must not
  // forward content-encoding to the browser with a decompressed body.
  "accept-encoding",
  // Never forward browser cookies — they can exceed Vercel/header limits (HTTP 431).
  "cookie",
]);

const ALLOWED_REQUEST_HEADERS = new Set([
  "authorization",
  "content-type",
  "accept",
  "x-workspace-id",
  "x-requested-with",
  ...PROXY_CLIENT_IP_HEADERS,
]);

const STRIP_RESPONSE_HEADERS = new Set([
  ...STRIP_REQUEST_HEADERS,
  "content-encoding",
  "set-cookie",
  "etag",
]);

const buildTargetUrl = (request: NextRequest, path: string[]) => {
  const targetPath = path.join("/");
  const url = new URL(`${getApiProxyTarget()}/${targetPath}`);

  request.nextUrl.searchParams.forEach((value, key) => {
    url.searchParams.append(key, value);
  });

  return url;
};

const buildForwardHeaders = (request: NextRequest) => {
  const headers = new Headers();

  request.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (STRIP_REQUEST_HEADERS.has(lower)) return;
    if (!ALLOWED_REQUEST_HEADERS.has(lower)) return;
    headers.set(key, value);
  });

  applyClientIpForwardingHeaders(headers, request.headers);

  const proxySecret = process.env.API_PROXY_SECRET?.trim();
  if (proxySecret) {
    headers.set("x-scribing-proxy-secret", proxySecret);
  }

  return headers;
};

const buildResponseHeaders = (response: Response) => {
  const headers = new Headers();

  response.headers.forEach((value, key) => {
    if (STRIP_RESPONSE_HEADERS.has(key.toLowerCase())) return;
    headers.set(key, value);
  });

  headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private",
  );
  headers.set("Pragma", "no-cache");

  return headers;
};

const isBackendUnreachable = (error: unknown) => {
  if (!(error instanceof Error)) return false;

  const cause = (error as Error & { cause?: { code?: string } }).cause;
  const code = cause?.code;
  if (
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    code === "ECONNRESET" ||
    code === "UND_ERR_CONNECT_TIMEOUT"
  ) {
    return true;
  }

  return (
    error instanceof TypeError &&
    /fetch failed|failed to fetch|network/i.test(error.message)
  );
};

const isReplayableBody = (request: NextRequest) => {
  const contentType = request.headers.get("content-type") || "";
  return (
    contentType.includes("application/json") ||
    contentType.includes("application/x-www-form-urlencoded")
  );
};

const wait = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

async function proxyRequest(request: NextRequest, path: string[]) {
  const url = buildTargetUrl(request, path);
  const headers = buildForwardHeaders(request);

  const init: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers,
    redirect: "manual",
  };

  let replayBody: ArrayBuffer | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    if (isReplayableBody(request)) {
      replayBody = await request.arrayBuffer();
      init.body = replayBody;
    } else {
      // Stream the body through — buffering multi‑hundred‑MB audio OOMs the
      // Next process and makes the API look "unreachable".
      init.body = request.body;
      init.duplex = "half";
    }
  }

  try {
    let response = await fetch(url.toString(), init);
    let body = await response.arrayBuffer();

    for (
      let attempt = 0;
      attempt < 3 &&
      isRenderHibernateLimited(response.status, response.headers) &&
      (request.method === "GET" ||
        request.method === "HEAD" ||
        replayBody !== undefined);
      attempt += 1
    ) {
      await wait(1500 * (attempt + 1));
      response = await fetch(url.toString(), {
        ...init,
        body: replayBody ?? init.body,
      });
      body = await response.arrayBuffer();
    }

    if (isRenderHibernateLimited(response.status, response.headers)) {
      console.warn(
        JSON.stringify({
          event: "api_waking",
          origin: "vercel-proxy",
          timestamp: new Date().toISOString(),
          method: request.method,
          route: `/${path.join("/")}`,
          renderRouting: response.headers.get("x-render-routing"),
        }),
      );
      return NextResponse.json(API_WAKING_RESPONSE, {
        status: 503,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, private",
          "Retry-After": "5",
          "X-Render-Routing":
            response.headers.get("x-render-routing") || "hibernate-rate-limited",
        },
      });
    }

    if (response.status === 429) {
      console.warn(
        JSON.stringify({
          event: "auth_rate_limited",
          origin: "vercel-proxy",
          timestamp: new Date().toISOString(),
          method: request.method,
          route: `/${path.join("/")}`,
          requestId: request.headers.get("x-request-id") || null,
        }),
      );
    }

    return new NextResponse(body, {
      status: response.status,
      statusText: response.statusText,
      headers: buildResponseHeaders(response),
    });
  } catch (error) {
    const target = getApiProxyTarget();
    const unreachable = isBackendUnreachable(error);

    if (unreachable) {
      console.warn(`API proxy unreachable for ${url.toString()}:`, error);
    } else {
      console.error(`API proxy failed for ${url.toString()}:`, error);
    }

    return NextResponse.json(
      {
        success: false,
        message: unreachable
          ? `Cannot reach the API server at ${target}. Start the backend with "npm run dev" in the scribing-ai-api folder.`
          : "The API server is temporarily unavailable. Please try again.",
      },
      { status: 503 },
    );
  }
}

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function handle(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  return proxyRequest(request, path);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
