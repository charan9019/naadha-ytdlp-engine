/**
 * Resolves API and WS base URLs.
 *
 * 1. NEXT_PUBLIC_API_URL / NEXT_PUBLIC_WS_URL, when set, win. If only one of them is set the
 *    other one is derived from it, so a half-filled .env still works.
 * 2. Otherwise, when the page is served by the Next.js dev/start server (port 3000 or any
 *    non-standard port), the Bun server is assumed to be on the same host at port 8080.
 *    Next.js cannot proxy WebSockets: pointing the socket at the Next.js port makes it hang in
 *    "connecting" forever, which is the bug this guards against.
 * 3. Otherwise (standard 80/443 behind a reverse proxy such as Caddy) use the same origin.
 */

const SERVER_PORT = process.env.NEXT_PUBLIC_SERVER_PORT || "8080";

let cached: { apiUrl: string; wsUrl: string } | null = null;

const trimSlash = (s: string) => s.replace(/\/+$/, "");

function apiToWs(api: string): string {
  return `${trimSlash(api).replace(/^http/, "ws")}/ws`;
}

function wsToApi(ws: string): string {
  return trimSlash(ws).replace(/\/ws$/, "").replace(/^ws/, "http");
}

function resolve(): { apiUrl: string; wsUrl: string } {
  if (cached) return cached;

  const envApi = process.env.NEXT_PUBLIC_API_URL;
  const envWs = process.env.NEXT_PUBLIC_WS_URL;

  if (envApi || envWs) {
    cached = {
      apiUrl: trimSlash(envApi ?? wsToApi(envWs as string)),
      wsUrl: envWs ?? apiToWs(envApi as string),
    };
  } else if (typeof window !== "undefined") {
    const { protocol, host, hostname, port } = window.location;
    const isSecure = protocol === "https:";
    const behindProxy = port === ""; // default 80/443 -> a reverse proxy routes /ws to the server
    if (behindProxy) {
      cached = {
        apiUrl: `${protocol}//${host}`,
        wsUrl: `${isSecure ? "wss" : "ws"}://${host}/ws`,
      };
    } else {
      // Local development / LAN testing: Next.js on :3000, Bun server on :8080 of the same machine.
      const h = hostname.includes(":") ? `[${hostname}]` : hostname;
      cached = {
        apiUrl: `${protocol}//${h}:${SERVER_PORT}`,
        wsUrl: `${isSecure ? "wss" : "ws"}://${h}:${SERVER_PORT}/ws`,
      };
    }
  } else {
    // SSR fallback — don't cache empty strings so client can resolve properly after hydration
    return { apiUrl: "", wsUrl: "" };
  }

  return cached;
}

export function getApiUrl(): string {
  return resolve().apiUrl;
}

export function getWsUrl(): string {
  return resolve().wsUrl;
}
