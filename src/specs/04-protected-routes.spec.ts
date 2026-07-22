import { expect } from "chai";
import { WebDriver } from "selenium-webdriver";
import { buildDriver } from "../driver";
import { BASE_URL } from "../config";
import { createTestUser } from "../apiHelpers";
import { injectAuth } from "../authInject";
import { waitUrlMatches } from "../waits";

const PROTECTED_PATHS = [
  "/dashboard",
  "/upload",
  "/collaboration",
  "/file-sharing",
  "/activity",
  "/groups",
  "/version-requests",
  "/2fa-setup",
];

describe("Protected routes", function () {
  let driver: WebDriver;

  before(async () => {
    driver = await buildDriver();
    await driver.get(`${BASE_URL}/signin`);
    await driver.executeScript(() => window.localStorage.clear());
  });
  after(async () => { await driver.quit(); });

  for (const path of PROTECTED_PATHS) {
    it(`redirects ${path} to /signin when logged out`, async () => {
      await driver.get(`${BASE_URL}${path}`);
      await waitUrlMatches(driver, /\/signin$/, 8_000);
    });
  }

  it("a valid injected session reaches /dashboard instead of being redirected", async () => {
    const user = await createTestUser("prot");
    await injectAuth(driver, user);
    await driver.get(`${BASE_URL}/dashboard`);
    await waitUrlMatches(driver, /\/dashboard/, 10_000);
    expect(await driver.getCurrentUrl()).to.match(/\/dashboard/);
  });
});
