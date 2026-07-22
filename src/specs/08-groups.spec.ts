import { expect } from "chai";
import { WebDriver, By } from "selenium-webdriver";
import { buildDriver } from "../driver";
import { BASE_URL } from "../config";
import { createTestUser } from "../apiHelpers";
import { injectAuth } from "../authInject";
import { waitVisible, isEventuallyPresent, xpathContainsText } from "../waits";

describe("Groups (authenticated)", function () {
  let driver: WebDriver;

  before(async () => {
    driver = await buildDriver();
    const user = await createTestUser("grp");
    await injectAuth(driver, user);
  });
  after(async () => { await driver.quit(); });

  it("creates a new group and it appears in the list", async () => {
    const groupName = `Selenium Group ${Date.now()}`;
    await driver.get(`${BASE_URL}/groups`);

    await (await waitVisible(driver, By.xpath("//button[contains(., 'New Group')]"))).click();
    await (await waitVisible(driver, By.css('input[placeholder="Group name *"]'))).sendKeys(groupName);
    await driver.findElement(By.xpath("//button[@type='submit' and contains(., 'Create')]")).click();

    const created = await isEventuallyPresent(driver, xpathContainsText("*", groupName), 10_000);
    expect(created, `"${groupName}" visible after creation`).to.equal(true);
  });
});
