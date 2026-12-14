/**
 * Centralized API configuration. All service modules import API_URL / API_BASE from here.
 * Default: the host serving the page, so a laptop opening http://<server-ip>:3001 reaches <server-ip>:8000.
 */
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "").replace(/\/api\/v1$/, "") ||
  (typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.hostname}:8000`
    : "http://127.0.0.1:8000");

export const API_BASE = `${API_URL}/api/v1`;
