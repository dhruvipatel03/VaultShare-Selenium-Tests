import { expect } from "chai";
import { WebDriver, By } from "selenium-webdriver";
import { buildDriver } from "../driver";
import { BASE_URL } from "../config";
import { createTestUser } from "../apiHelpers";
import { injectAuth } from "../authInject";
import { waitVisible, waitUrlMatches } from "../waits";

describe("Sign-out (authenticated)", function () {
  let driver: WebDriver;

  before(async () => { driver = await buildDriver(); });
  after(async () => { await driver.quit(); });

  it("clears the session and redirects away from the dashboard", async () => {
    const user = await createTestUser("logout");
    await injectAuth(driver, user);
    await driver.get(`${BASE_URL}/dashboard`);
    await waitUrlMatches(driver, /\/dashboard/, 10_000);

    const avatarButton = await waitVisible(driver, By.xpath("//header//button[contains(@class,'rounded-full')]"));
    await avatarButton.click();
    await (await waitVisible(driver, By.xpath("//button[contains(., 'Sign out')]"))).click();

    await waitUrlMatches(driver, /\/signin|\/$/, 10_000);

    // Session should now be gone — visiting /dashboard again must bounce back to /signin.
    await driver.get(`${BASE_URL}/dashboard`);
    await waitUrlMatches(driver, /\/signin$/, 8_000);

    const token = await driver.executeScript(() => window.localStorage.getItem("token"));
    expect(token).to.equal(null);
  });
});
