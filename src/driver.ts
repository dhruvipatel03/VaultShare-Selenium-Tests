import { Builder, WebDriver } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome";
import { HEADLESS } from "./config";

/** Builds a fresh Chrome WebDriver instance. Selenium Manager (bundled with selenium-webdriver v4.6+) auto-resolves chromedriver, no separate driver install needed. */
export async function buildDriver(): Promise<WebDriver> {
  const options = new chrome.Options();
  if (HEADLESS) options.addArguments("--headless=new");
  options.addArguments(
    "--window-size=1440,1024",
    "--disable-gpu",
    "--no-sandbox",
    "--disable-dev-shm-usage",
  );

  const driver = await new Builder()
    .forBrowser("chrome")
    .setChromeOptions(options)
    .build();

  await driver.manage().setTimeouts({ implicit: 0 });
  return driver;
}
