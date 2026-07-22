import { expect } from "chai";
import { WebDriver, By } from "selenium-webdriver";
import { buildDriver } from "../driver";
import { BASE_URL, DEFAULT_PASSWORD } from "../config";
import { createTestUser } from "../apiHelpers";
import { waitVisible, waitUrlMatches, isEventuallyPresent } from "../waits";

async function fillSignupForm(
  driver: WebDriver,
  opts: { firstName: string; lastName: string; username: string; email: string; password: string },
) {
  // A leftover tempToken in sessionStorage (from a prior test's signup/signin)
  // makes SignupPage redirect straight to /signin-otp on mount, so clear it
  // *before* loading /signup, not after (the redirect fires on mount).
  await driver.get(BASE_URL);
  await driver.executeScript(() => window.sessionStorage.clear());
  await driver.get(`${BASE_URL}/signup`);
  await (await waitVisible(driver, By.id("firstName"))).sendKeys(opts.firstName);
  await driver.findElement(By.id("lastName")).sendKeys(opts.lastName);
  await driver.findElement(By.id("username")).sendKeys(opts.username);
  await driver.findElement(By.id("email")).sendKeys(opts.email);
  await driver.findElement(By.id("password")).sendKeys(opts.password);
}

async function checkTerms(driver: WebDriver) {
  const box = await driver.findElement(By.id("terms"));
  if (!(await box.isSelected())) await box.click();
}

async function submitSignup(driver: WebDriver) {
  await driver
    .findElement(By.xpath("//button[@type='submit' and contains(., 'Create free account')]"))
    .click();
}

describe("Sign-up", function () {
  let driver: WebDriver;

  before(async () => { driver = await buildDriver(); });
  after(async () => { await driver.quit(); });

  it("valid signup moves to the email-OTP verification step", async () => {
    const ts = Date.now();
    await fillSignupForm(driver, {
      firstName: "Selenium",
      lastName: "User",
      username: `selu${ts}`,
      email: `selsignup${ts}@vaultshare.test`,
      password: DEFAULT_PASSWORD,
    });
    await checkTerms(driver);
    await submitSignup(driver);
    await waitUrlMatches(driver, /signin-otp/, 15_000);
    expect(await isEventuallyPresent(driver, By.css('input[maxlength="6"]'))).to.equal(true);
  });

  it("duplicate email shows an error and does not navigate away", async () => {
    const user = await createTestUser("dup");
    const ts = Date.now();
    await fillSignupForm(driver, {
      firstName: "Dup",
      lastName: "User",
      username: `dup${ts}`,
      email: user.email,
      password: DEFAULT_PASSWORD,
    });
    await checkTerms(driver);
    await submitSignup(driver);

    const errorShown = await isEventuallyPresent(
      driver,
      By.xpath("//*[contains(translate(text(), 'ALREADY', 'already'), 'already')]"),
      8_000,
    );
    expect(errorShown, "duplicate-email error message visible").to.equal(true);
    expect(await driver.getCurrentUrl()).to.not.match(/dashboard/);
  });

  it("short password is blocked by the minLength=8 hint and does not submit", async () => {
    const ts = Date.now();
    await fillSignupForm(driver, {
      firstName: "Short",
      lastName: "Pass",
      username: `short${ts}`,
      email: `short${ts}@vaultshare.test`,
      password: "abc",
    });
    await checkTerms(driver);
    await submitSignup(driver);

    // HTML5 minLength should prevent submission — we must still be on /signup
    await driver.sleep(1_000);
    expect(await driver.getCurrentUrl()).to.match(/\/signup$/);
    expect(await isEventuallyPresent(driver, By.xpath("//*[contains(., 'at least 8 characters')]"))).to.equal(
      true,
    );
  });

  it("submit button stays disabled until terms are accepted", async () => {
    const ts = Date.now();
    await fillSignupForm(driver, {
      firstName: "No",
      lastName: "Terms",
      username: `noterms${ts}`,
      email: `noterms${ts}@vaultshare.test`,
      password: DEFAULT_PASSWORD,
    });
    const button = await driver.findElement(
      By.xpath("//button[@type='submit' and contains(., 'Create free account')]"),
    );
    expect(await button.getAttribute("disabled")).to.not.equal(null);
  });
});
