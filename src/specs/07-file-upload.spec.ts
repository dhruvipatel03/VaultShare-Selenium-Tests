import { expect } from "chai";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { WebDriver, By, until } from "selenium-webdriver";
import { buildDriver } from "../driver";
import { BASE_URL } from "../config";
import { createTestUser } from "../apiHelpers";
import { injectAuth } from "../authInject";
import { isEventuallyPresent, xpathContainsText } from "../waits";

describe("File upload (authenticated)", function () {
  let driver: WebDriver;
  let tmpFile: string;
  const fileName = `selenium-upload-${Date.now()}.txt`;

  before(async () => {
    driver = await buildDriver();
    const user = await createTestUser("upl");
    await injectAuth(driver, user);

    tmpFile = path.join(os.tmpdir(), fileName);
    fs.writeFileSync(tmpFile, "Uploaded by the VaultShare Selenium suite.\n");
  });

  after(async () => {
    await driver.quit();
    if (tmpFile && fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  });

  it("uploads a file from the Upload page and it shows up as uploaded", async () => {
    await driver.get(`${BASE_URL}/upload`);
    // input[type=file] is intentionally display:none; WebDriver's file-upload
    // command works on it regardless of the normal visibility precondition,
    // so we only wait for it to be *located*, not visible.
    const fileInput = await driver.wait(until.elementLocated(By.css('input[type="file"]')), 10_000);
    await fileInput.sendKeys(tmpFile);

    const done = await isEventuallyPresent(driver, xpathContainsText("*", fileName), 20_000);
    expect(done, `"${fileName}" appears in the upload list`).to.equal(true);
  });
});
