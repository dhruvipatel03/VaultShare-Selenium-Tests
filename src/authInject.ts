import { WebDriver } from "selenium-webdriver";
import { BASE_URL } from "./config";
import { TestUser } from "./apiHelpers";

/**
 * Injects real JWTs into localStorage so the app's Redux store picks them up
 * on the next navigation — the same trick the Playwright suite uses to reach
 * protected pages without solving the email-OTP screen.
 */
export async function injectAuth(driver: WebDriver, user: TestUser): Promise<void> {
  await driver.get(`${BASE_URL}/signin`); // establish the origin before touching localStorage
  await driver.executeScript(
    (token: string, refreshToken: string, email: string) => {
      window.localStorage.setItem("token", token);
      window.localStorage.setItem("refreshToken", refreshToken);
      window.localStorage.setItem("userEmail", email);
    },
    user.token,
    user.refreshToken,
    user.email,
  );
}
