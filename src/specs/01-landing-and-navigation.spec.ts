import { expect } from "chai";
import { WebDriver, By } from "selenium-webdriver";
import { buildDriver } from "../driver";
import { BASE_URL } from "../config";
import { waitVisible, waitUrlMatches, xpathContainsText } from "../waits";

describe("Landing page & public navigation", function () {
  let driver: WebDriver;

  before(async () => { driver = await buildDriver(); });
  after(async () => { await driver.quit(); });

  it("loads the landing page", async () => {
    await driver.get(BASE_URL);
    await waitVisible(driver, xpathContainsText("*", "VaultShare"));
    expect(await driver.getTitle()).to.match(/vaultshare/i);
  });

  it("navigates to Sign in", async () => {
    await driver.get(BASE_URL);
    await (await waitVisible(driver, By.css('a[href="/signin"]'))).click();
    await waitUrlMatches(driver, /\/signin$/);
  });

  it("navigates to Sign up (via the 'Get Started' CTA)", async () => {
    await driver.get(BASE_URL);
    await (await waitVisible(driver, By.css('a[href="/signup"]'))).click();
    await waitUrlMatches(driver, /\/signup$/);
  });

  for (const path of ["/about", "/contact", "/team"]) {
    it(`loads ${path} without crashing`, async () => {
      await driver.get(`${BASE_URL}${path}`);
      await waitUrlMatches(driver, new RegExp(`${path}$`));
      const bodyText = await driver.findElement(By.css("body")).getText();
      expect(bodyText.length, "page rendered some content").to.be.greaterThan(0);
    });
  }
});
