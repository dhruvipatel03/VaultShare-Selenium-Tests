import "dotenv/config";

/** Frontend dev server. Playwright's e2e suite uses 5174; plain `npm run dev` uses 5173 — override with SELENIUM_BASE_URL if yours differs. */
export const BASE_URL = process.env.SELENIUM_BASE_URL ?? "http://localhost:5173";

/** Backend API root. Requires ENABLE_E2E_ROUTES=true in the backend .env for the /test/session bypass used by these tests. */
export const API_URL = process.env.SELENIUM_API_URL ?? "http://localhost:5001/api";

/** Runs headed by default so you can watch it; set SELENIUM_HEADLESS=true for CI. */
export const HEADLESS = process.env.SELENIUM_HEADLESS === "true";

export const DEFAULT_TIMEOUT_MS = 15_000;

/** Password used for users created through the test-session/UI-signup helpers. */
export const DEFAULT_PASSWORD = "Sel3nium!Test#2026";
