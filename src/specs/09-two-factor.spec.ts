import { expect } from "chai";
import { WebDriver, By } from "selenium-webdriver";
import { buildDriver } from "../driver";
import { BASE_URL, DEFAULT_PASSWORD } from "../config";
import { createTestUser, TestUser } from "../apiHelpers";
import { injectAuth } from "../authInject";
import { waitVisible, waitUrlMatches, isEventuallyPresent } from "../waits";
import { decodeQrDataUrl, secretFromOtpauthUrl, currentTotpCode } from "../totpHelpers";

describe("Two-factor authentication (TOTP, authenticated)", function () {
  let driver: WebDriver;
  let user: TestUser;
  let secret: string;

  before(async () => {
    driver = await buildDriver();
    user = await createTestUser("2fa");
    await injectAuth(driver, user);
  });
  after(async () => { await driver.quit(); });

  it("generates a QR code and enables 2FA with a valid TOTP code", async () => {
    await driver.get(`${BASE_URL}/2fa-setup`);
    await (await waitVisible(driver, By.xpath("//button[contains(., 'Generate QR Code')]"))).click();

    const qrImg = await waitVisible(driver, By.css('img[alt="2FA QR Code"]'), 10_000);
    const dataUrl = await qrImg.getAttribute("src");
    expect(dataUrl, "QR image has a src attribute").to.be.a("string").and.not.empty;
    const otpauthUrl = decodeQrDataUrl(dataUrl as string);
    secret = secretFromOtpauthUrl(otpauthUrl);
    expect(secret.length, "decoded a base32 TOTP secret").to.be.greaterThan(0);

    await driver.findElement(By.css('input[maxlength="6"]')).sendKeys(currentTotpCode(secret));
    await driver.findElement(By.xpath("//button[@type='submit' and contains(., 'Verify')]")).click();

    // BUG: TwoFactorSetupPage's `isEnabled` (state.auth.twoFactorEnabled ||
    // user.twoFactorEnabled) flips true the instant verify2fa succeeds, and
    // the outer `isEnabled ? <disable-flow> : <setup/verify/done-flow>`
    // ternary then always takes the disable-flow branch — so the local
    // `step === "done"` "2FA Enabled!" screen becomes unreachable, even
    // though it's still set. Users are bounced straight to the "Disable
    // 2FA" screen right after enabling, with no success confirmation.
    // This assertion intentionally documents the expected behavior and will
    // keep failing until that's fixed.
    const enabled = await isEventuallyPresent(driver, By.xpath("//h1[contains(., '2FA Enabled')]"), 10_000);
    expect(enabled, "'2FA Enabled!' confirmation shown").to.equal(true);
  });

  it("requires a TOTP code (not email OTP) to complete sign-in once enabled", async () => {
    // The `before` hook injected a full session (via /test/session) just to
    // reach the protected /2fa-setup page. That leftover token would make
    // SigninPage redirect straight to /dashboard on mount instead of showing
    // the form, so clear it — this test wants a real, from-scratch sign-in.
    await driver.get(BASE_URL);
    await driver.executeScript(() => { window.localStorage.clear(); window.sessionStorage.clear(); });
    await driver.get(`${BASE_URL}/signin`);
    await (await waitVisible(driver, By.css('input[placeholder="you@example.com"]'))).sendKeys(user.email);
    await driver.findElement(By.css('input[placeholder="Password"]')).sendKeys(DEFAULT_PASSWORD);
    await driver.findElement(By.xpath("//button[@type='submit' and contains(., 'Sign in')]")).click();

    await waitUrlMatches(driver, /2fa-validate/, 10_000);
    await (await waitVisible(driver, By.css('input[maxlength="6"]'))).sendKeys(currentTotpCode(secret));
    await driver.findElement(By.xpath("//button[@type='submit' and contains(., 'Verify')]")).click();

    // BUG: TwoFactorPrompt never navigates away on a successful validate2fa —
    // there's no redirect-on-success effect (unlike SigninPage/SignupPage,
    // which both watch `token`/`requiresOtp` and navigate). The user is
    // authenticated (tokens are saved) but the UI just sits on /2fa-validate.
    // This assertion intentionally documents the expected behavior and will
    // keep failing until that redirect is added.
    await waitUrlMatches(driver, /\/dashboard/, 10_000);
  });

  it("disables 2FA with a fresh valid TOTP code", async () => {
    await driver.get(`${BASE_URL}/2fa-setup`);
    await (await waitVisible(driver, By.css('input[maxlength="6"]'))).sendKeys(currentTotpCode(secret));
    await driver.findElement(By.xpath("//button[@type='submit' and contains(., 'Disable 2FA')]")).click();

    const disabled = await isEventuallyPresent(driver, By.xpath("//h1[contains(., '2FA Disabled')]"), 10_000);
    expect(disabled, "'2FA Disabled' confirmation shown").to.equal(true);
  });
});
