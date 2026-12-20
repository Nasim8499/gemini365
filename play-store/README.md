# Play Store publishing kit

Everything here turns the live workbench into a real Android app on Google Play, as a
Trusted Web Activity (TWA). The app is the site itself, so every web update ships to
Play users without a new APK release.

## What is already in the app

- `public/manifest.webmanifest` — installable manifest: id, start_url, standalone display,
  `any` + `maskable` icons, phone screenshots, and three working shortcuts
  (`/?panel=skills`, `/?panel=launch`, `/?panel=editor`).
- `public/sw.js` — Workbox service worker, generated at build and copied into the deploy
  output by `npm run postbuild` (`scripts/sync-sw.mjs`). Network-first for pages, so the
  app opens offline with the last shell it saw.
- `/.well-known/assetlinks.json` — served by `src/server.ts` from environment variables.
  Android reads it to prove the site owns the app. It answers `[]` until a fingerprint is
  configured, and never serves an invented fingerprint.
- `/privacy` — live privacy policy URL, required by Play Console.

## One-time setup

1. Pick the host the app should ship on and set it in `play-store/twa-manifest.json`
   (`host`, `iconUrl`, `webManifestUrl`, `fullScopeUrl`). Default is
   `gemini365.lovable.app`. If the domain changes, edit all four in the same file.
2. Build the Android project:
   ```bash
   npm i -g @bubblewrap/cli
   bubblewrap init --manifest https://gemini365.lovable.app/manifest.webmanifest
   bubblewrap build
   ```
   `bubblewrap init` asks for the package id; use `com.visahobe.gemini365` unless you
   change it in `twa-manifest.json` too.
3. Keep `android.keystore` and its passwords safe. Losing them means a new app listing.
4. Read both SHA-256 fingerprints: the **upload key** (from your keystore) and the
   **Play App Signing key** (Play Console → Release → Setup → App signing).
   ```bash
   keytool -list -v -keystore android.keystore -alias android | grep SHA256
   ```
5. Put them in the hosting environment so asset links verify:
   ```
   ANDROID_PACKAGE_NAME=com.visahobe.gemini365
   ANDROID_SHA256_FINGERPRINT=AA:BB:...:FF,11:22:...:00
   ```
   Comma separated, colons kept. Then check:
   `curl https://<your-domain>/.well-known/assetlinks.json`
6. Play Console → create app → upload the `.aab` from `bubblewrap build` → fill the
   listing from `store-listing.md` → Data safety from `data-safety.md` → privacy policy
   URL `https://<your-domain>/privacy` → internal testing → production.

## Verify before every release

```bash
curl -sI https://<domain>/manifest.webmanifest | head -1
curl -s  https://<domain>/sw.js | head -3
curl -s  https://<domain>/.well-known/assetlinks.json
curl -sI https://<domain>/privacy | head -1
```
All four must answer 200, and assetlinks must list your fingerprints before the app stops
showing a browser bar.

## Assets in this folder

- `assets/play-icon-512.png` — 512x512, opaque, Play Console icon.
- `assets/play-feature-graphic-1024x500.png` — feature graphic.
- `assets/phone-1..3.png` — 1080x1920 phone screenshots of the real app.
- `twa-manifest.json` — Bubblewrap config.
- `store-listing.md`, `data-safety.md` — copy-paste text for Play Console.
