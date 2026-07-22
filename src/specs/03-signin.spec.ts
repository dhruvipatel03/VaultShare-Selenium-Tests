import { expect } from "chai";
import { WebDriver, By } from "selenium-webdriver";
import { buildDriver } from "../driver";
import { BASE_URL, DEFAULT_PASSWORD } from "../config";
import { createTestUser } from "../apiHelpers";
import { waitVisible, waitUrlMatches, isEventuallyPresent } from "../waits";

async function fillSignin(driver: WebDriver, email: string, password: string) {
  // A leftover tempToken in sessionStorage (from a prior test's signup/signin)
  // makes SigninPage redirect straight to /signin-otp on mount, so clear it
  // *before* loading /signin, not after (the redirect fires on mount).
  await driver.get(BASE_URL);
  await driver.executeScript(() => window.sessionStorage.clear());
  await driver.get(`${BASE_URL}/signin`);
  await (await waitVisible(driver, By.css('input[placeholder="you@example.com"]'))).sendKeys(email);
  await driver.findElement(By.css('input[placeholder="Password"]')).sendKeys(password);
  await driver.findElement(By.xpath("//button[@type='submit' and contains(., 'Sign in')]")).click();
}

describe("Sign-in", function () {
  let driver: WebDriver;

  before(async () => { driver = await buildDriver(); });
  after(async () => { await driver.quit(); });

  it("valid credentials move to the email-OTP verification step", async () => {
    const user = await createTestUser("si");
    await fillSignin(driver, user.email, DEFAULT_PASSWORD);
    await waitUrlMatches(driver, /signin-otp/, 12_000);
  });

  it("wrong password shows an error and stays on /signin", async () => {
    const user = await createTestUser("wp");
    await fillSignin(driver, user.email, "TotallyWrongPassword999!");
    const errorShown = await isEventuallyPresent(
      driver,
      By.xpath("//*[contains(translate(text(), 'INVALID', 'invalid'), 'invalid')]"),
      8_000,
    );
    expect(errorShown, "invalid-credentials error visible").to.equal(true);
    expect(await driver.getCurrentUrl()).to.not.match(/dashboard/);
  });

  it("unknown email shows an error", async () => {
    await fillSignin(driver, `nobody${Date.now()}@nowhere.test`, "SomePassword123!");
    const errorShown = await isEventuallyPresent(
      driver,
      By.xpath("//*[contains(translate(text(), 'INVALID', 'invalid'), 'invalid')]"),
      8_000,
    );
    expect(errorShown, "invalid-credentials error visible").to.equal(true);
  });
});
