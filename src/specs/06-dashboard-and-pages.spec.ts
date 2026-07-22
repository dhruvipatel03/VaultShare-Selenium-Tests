import { expect } from "chai";
import { WebDriver, By } from "selenium-webdriver";
import { buildDriver } from "../driver";
import { BASE_URL } from "../config";
import { createTestUser, TestUser } from "../apiHelpers";
import { injectAuth } from "../authInject";
import { waitVisible, isEventuallyPresent, xpathContainsText } from "../waits";

const PAGES: { path: string; heading: string }[] = [
  { path: "/collaboration", heading: "Collaboration" },
  { path: "/groups", heading: "Groups" },
  { path: "/activity", heading: "My Activity" },
  { path: "/file-sharing", heading: "Manage File Sharing" },
  { path: "/version-requests", heading: "Version Requests" },
];

describe("Dashboard & protected pages (authenticated)", function () {
  let driver: WebDriver;
  let user: TestUser;

  before(async () => {
    driver = await buildDriver();
    user = await createTestUser("dash");
    await injectAuth(driver, user);
  });
  after(async () => { await driver.quit(); });

  it("dashboard loads with the sidebar and 'My Drive' nav item", async () => {
    await driver.get(`${BASE_URL}/dashboard`);
    await waitVisible(driver, xpathContainsText("aside", "My Drive"));
    expect(await driver.getCurrentUrl()).to.match(/\/dashboard/);
  });

  for (const { path, heading } of PAGES) {
    it(`${path} renders its "${heading}" heading`, async () => {
      await driver.get(`${BASE_URL}${path}`);
      const found = await isEventuallyPresent(driver, xpathContainsText("h1", heading), 10_000);
      expect(found, `heading "${heading}" visible on ${path}`).to.equal(true);
    });
  }

  it("sidebar navigation moves between pages without losing auth", async () => {
    await driver.get(`${BASE_URL}/dashboard`);
    await (await waitVisible(driver, By.xpath("//aside//button[contains(., 'Groups')]"))).click();
    await driver.wait(async () => (await driver.getCurrentUrl()).includes("/groups"), 8_000);
    expect(await isEventuallyPresent(driver, xpathContainsText("h1", "Groups"))).to.equal(true);
  });

  it("profile dropdown shows the signed-in user's email", async () => {
    await driver.get(`${BASE_URL}/dashboard`);
    const avatarButton = await waitVisible(
      driver,
      By.xpath("//header//button[contains(@class,'rounded-full')]"),
    );
    await avatarButton.click();
    const found = await isEventuallyPresent(driver, xpathContainsText("p", user.email));
    expect(found, "dropdown shows current user's email").to.equal(true);
  });
});
