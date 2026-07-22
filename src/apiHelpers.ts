import { API_URL, DEFAULT_PASSWORD } from "./config";

export interface TestUser {
  id: string;
  name: string;
  email: string;
  token: string;
  refreshToken: string;
}

/**
 * Creates (or fetches) a real, logged-in test user via the backend's test-only
 * /test/session endpoint, bypassing the email-OTP step that a browser script
 * can't complete (no inbox access). Requires ENABLE_E2E_ROUTES=true on the backend.
 */
export async function createTestUser(tag = ""): Promise<TestUser> {
  const ts = Date.now();
  const email = `selenium${ts}${tag}@vaultshare.test`;
  const name = `Selenium ${tag} ${ts}`.trim();

  const res = await fetch(`${API_URL}/test/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, name, password: DEFAULT_PASSWORD }),
  });

  if (!res.ok) {
    throw new Error(
      `/test/session failed (${res.status}): ${await res.text()}\n` +
        `Make sure the backend is running and ENABLE_E2E_ROUTES=true is set in its .env.`,
    );
  }

  const data = (await res.json()) as {
    token: string;
    refreshToken: string;
    user: { id: string; name: string; email: string };
  };

  return { ...data.user, token: data.token, refreshToken: data.refreshToken };
}
