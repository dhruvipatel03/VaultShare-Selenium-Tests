import { expect } from "chai";
import { WebDriver, By } from "selenium-webdriver";
import { buildDriver } from "../driver";
import { BASE_URL } from "../config";
import { createTestUser } from "../apiHelpers";
import { waitVisible, isEventuallyPresent } from "../waits";

describe("Forgot password", function () {
  let driver: WebDriver;

  before(async () => { driver = await buildDriver(); });
  after(async () => { await driver.quit(); });

  it("is reachable from the sign-in page", async () => {
    await driver.get(`${BASE_URL}/signin`);
    await (await waitVisible(driver, By.linkText("Forgot password?"))).click();
    await driver.wait(async () => (await driver.getCurrentUrl()).includes("/forgot-password"), 8_000);
    expect(await isEventuallyPresent(driver, By.xpath("//h1[contains(., 'Forgot')]"))).to.equal(true);
  });

  it("submitting an unknown email still shows generic success (no email enumeration)", async () => {
    await driver.get(`${BASE_URL}/forgot-password`);
    await (await waitVisible(driver, By.css('input[placeholder="you@example.com"]'))).sendKeys(
      `nobody${Date.now()}@vaultshare.test`,
    );
    await driver.findElement(By.xpath("//button[contains(., 'Send Reset Code')]")).click();

    const success = await isEventuallyPresent(driver, By.xpath("//*[contains(., 'Check your inbox')]"), 8_000);
    expect(success, "generic success shown for unknown email").to.equal(true);
    const bodyText = (await driver.findElement(By.css("body")).getText()).toLowerCase();
    expect(bodyText).to.not.include("undefined");
  });

  it("submitting a real user's email advances to the OTP-entry confirmation", async () => {
    const user = await createTestUser("fp");
    await driver.get(`${BASE_URL}/forgot-password`);
    await (await waitVisible(driver, By.css('input[placeholder="you@example.com"]'))).sendKeys(user.email);
    await driver.findElement(By.xpath("//button[contains(., 'Send Reset Code')]")).click();

    const shown = await isEventuallyPresent(driver, By.xpath("//*[contains(., 'Check your inbox')]"), 10_000);
    expect(shown, "OTP-sent confirmation visible").to.equal(true);
    expect(await isEventuallyPresent(driver, By.linkText("Enter OTP"))).to.equal(true);
  });
});
