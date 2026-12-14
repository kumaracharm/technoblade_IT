// Defaults to the host serving the page, so a laptop opening http://<server-ip>:3001 reaches <server-ip>:8000.
export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.hostname}:8000/api/v1`
    : "http://127.0.0.1:8000/api/v1");
