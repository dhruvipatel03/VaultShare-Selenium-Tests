import { By, WebDriver, WebElement, until } from "selenium-webdriver";
import { DEFAULT_TIMEOUT_MS } from "./config";

export async function waitVisible(
  driver: WebDriver,
  locator: By,
  timeout = DEFAULT_TIMEOUT_MS,
): Promise<WebElement> {
  const el = await driver.wait(until.elementLocated(locator), timeout);
  await driver.wait(until.elementIsVisible(el), timeout);
  return el;
}

export async function waitUrlMatches(
  driver: WebDriver,
  pattern: RegExp,
  timeout = DEFAULT_TIMEOUT_MS,
): Promise<void> {
  await driver.wait(async () => pattern.test(await driver.getCurrentUrl()), timeout);
}

export async function waitBodyContains(
  driver: WebDriver,
  text: string | RegExp,
  timeout = DEFAULT_TIMEOUT_MS,
): Promise<void> {
  const matches = (body: string) =>
    typeof text === "string" ? body.toLowerCase().includes(text.toLowerCase()) : text.test(body);
  await driver.wait(async () => {
    const body = await driver.findElement(By.css("body")).getText();
    return matches(body);
  }, timeout);
}

/** True if an element matching the locator shows up within `timeout`; never throws. */
export async function isEventuallyPresent(
  driver: WebDriver,
  locator: By,
  timeout = 4_000,
): Promise<boolean> {
  try {
    await driver.wait(until.elementLocated(locator), timeout);
    return true;
  } catch {
    return false;
  }
}

export const xpathContainsText = (tag: string, text: string) =>
  By.xpath(`//${tag}[contains(normalize-space(.), ${xpathLiteral(text)})]`);

/** Builds a safe XPath string literal even when `text` itself contains quotes. */
function xpathLiteral(text: string): string {
  if (!text.includes("'")) return `'${text}'`;
  if (!text.includes('"')) return `"${text}"`;
  const parts = text.split("'").map((p) => `'${p}'`);
  return `concat(${parts.join(`, "'", `)})`;
}
