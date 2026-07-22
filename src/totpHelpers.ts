import { PNG } from "pngjs";
import jsQR from "jsqr";
import speakeasy from "speakeasy";

/** Decodes a `data:image/png;base64,...` QR code image into its raw text payload. */
export function decodeQrDataUrl(dataUrl: string): string {
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
  const png = PNG.sync.read(Buffer.from(base64, "base64"));
  const result = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  if (!result) throw new Error("Could not decode QR code image into a TOTP secret.");
  return result.data;
}

/** Extracts the base32 `secret` query param from an `otpauth://totp/...?secret=...` URL. */
export function secretFromOtpauthUrl(otpauthUrl: string): string {
  const secret = new URL(otpauthUrl).searchParams.get("secret");
  if (!secret) throw new Error(`No secret param found in otpauth URL: ${otpauthUrl}`);
  return secret;
}

export function currentTotpCode(base32Secret: string): string {
  return speakeasy.totp({ secret: base32Secret, encoding: "base32" });
}
