# VaultShare — Selenium Functional Test Suite

Standalone Selenium WebDriver (TypeScript + Mocha + Chai) tests that drive the
real VaultShareFrontened UI against a real running VaultShareBackend-1, in
Chrome. Independent of the existing Playwright suite in `VaultShareFrontened/tests/e2e`.

## What it covers

| Spec | Covers |
|---|---|
| `01-landing-and-navigation` | Landing page, public nav links, About/Contact/Team |
| `02-signup` | Valid signup → OTP step, duplicate email, short password, unchecked terms |
| `03-signin` | Valid login → OTP step, wrong password, unknown email |
| `04-protected-routes` | Every protected route redirects to `/signin` when logged out; loads when logged in |
| `05-forgot-password` | Reachability, unknown-email generic response, known-email OTP-sent confirmation |
| `06-dashboard-and-pages` | Dashboard + every protected page renders; sidebar nav; profile dropdown |
| `07-file-upload` | Uploads a real file through the Upload page's file input |
| `08-groups` | Creates a group via the UI |
| `09-two-factor` | Enables real TOTP 2FA (decodes the QR code and generates codes with `speakeasy`), signs in with it, disables it |
| `10-logout` | Sign-out clears the session and re-locks protected routes |

## Why some specs use an API bypass

Real signup/signin sends a 6-digit code by **email**. A browser script has no
inbox to read, so specs that need to reach *authenticated* pages (dashboard,
groups, file upload, etc.) use the backend's test-only endpoint
`POST /api/test/session` to mint a real JWT for a throwaway user and inject it
into `localStorage` (`src/authInject.ts`) — the same technique the existing
Playwright suite uses. Specs that test the OTP *step itself* (02, 03) go
through the real UI and only assert that the OTP screen is reached, since
they can't type in a code they never received.

The 2FA spec (`09`) does **not** take this shortcut — TOTP secrets are
encoded right there in the QR code, so the test decodes the QR image
(`jsqr` + `pngjs`), pulls the `secret` out of the `otpauth://` URL, and
generates real codes with `speakeasy`, exactly like an authenticator app would.

## Prerequisites

1. **Backend** (`VaultShareBackend-1`) running with `ENABLE_E2E_ROUTES=true`
   in its `.env` (already set in this repo) — this mounts `/api/test/session`.
   ```
   cd ../VaultShareBackend-1
   npm run dev
   ```
2. **Frontend** (`VaultShareFrontened`) running:
   ```
   cd ../VaultShareFrontened
   npm run dev
   ```
   By default Vite serves on `http://localhost:5173`. If yours runs on a
   different port, set `SELENIUM_BASE_URL` (see below).
3. **Google Chrome** installed. `selenium-webdriver` v4.6+ ships Selenium
   Manager, which resolves a matching `chromedriver` automatically — no
   separate driver install needed.

## Install

```
cd selenium-tests
npm install
```

## Configure (optional)

Create a `.env` in this folder to override defaults:

```
SELENIUM_BASE_URL=http://localhost:5173
SELENIUM_API_URL=http://localhost:5001/api
SELENIUM_HEADLESS=false
```

## Run

```
npm test                 # everything, headed (visible browser)
npm run test:headed      # explicit headed run
npm run test:signup      # just the signup spec
npm run test:2fa         # just the 2FA spec
```

Each spec file opens its own Chrome window/session and closes it when done.
