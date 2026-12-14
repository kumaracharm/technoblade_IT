/**
 * Centralized API configuration. All service modules import API_URL / API_BASE from here.
 *
 * Server address order (first one wins):
 *   1. `?api=` in the page URL (saved in localStorage, so it only has to be typed once)
 *   2. localStorage value saved earlier
 *   3. NEXT_PUBLIC_API_URL (set at build time)
 *   4. the host that served the page, on port 8000
 *
 * So a portal copy on another laptop can point at the server once:
 *   http://localhost:3001/?api=http://192.168.0.116:8000
 * When the portal itself is served from the server laptop, nothing is needed.
 */

const STORAGE_KEY = "twincraft_api_url";

function clean(raw: string): string {
  return raw.trim().replace(/\/+$/, "").replace(/\/api\/v1$/, "");
}

function withScheme(raw: string): string {
  const value = clean(raw);
  if (!value) return "";
  return /^https?:\/\//i.test(value) ? value : `http://${value}`;
}

function runtimeApiUrl(): string {
  if (typeof window === "undefined") return "";
  try {
    const fromQuery = new URLSearchParams(window.location.search).get("api");
    if (fromQuery) {
      const url = withScheme(fromQuery);
      if (url) window.localStorage.setItem(STORAGE_KEY, url);
      return url;
    }
    return withScheme(window.localStorage.getItem(STORAGE_KEY) || "");
  } catch {
    return "";
  }
}

export const API_URL =
  runtimeApiUrl() ||
  withScheme(process.env.NEXT_PUBLIC_API_URL || "") ||
  (typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.hostname}:8000`
    : "http://127.0.0.1:8000");

export const API_BASE = `${API_URL}/api/v1`;
