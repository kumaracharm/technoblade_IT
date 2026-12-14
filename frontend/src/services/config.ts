/**
 * Centralized API configuration.
 * All service modules must import API_URL / API_BASE from here.
 */
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://127.0.0.1:8000";

export const API_BASE = API_URL.endsWith("/api/v1")
  ? API_URL
  : `${API_URL}/api/v1`;
