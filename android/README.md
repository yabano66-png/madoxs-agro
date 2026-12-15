# Madoxs Agro — Android APK Wrapper

Native Android WebView wrapper for the **Madox Agricultural Transaction & Intelligence Platform (MATIP)** (`master` branch).

## Features
- Exact 1:1 MATIP website experience inside a native installable Android app (`com.madox.agro`).
- Persistent login sessions & language selection (`CookieManager` + `localStorage`).
- File upload support (`<input type="file">`) for compliance/KYC documents and images.
- Document download support (`/api/v1/documents/*/download`) via Android `DownloadManager`.
- Native handling for `tel:` and `mailto:` support links, pull-to-refresh, and Android back-button history.
- Configurable MATIP Server URL:
  - Can be baked in at build time via GitHub Actions `server_url` input (`-PMADOX_SERVER_URL=...`).
  - Or configured/changed directly on the phone on first launch (or anytime by long-pressing the **Madoxs Agro** app icon and tapping **Server URL**).

## Building the APK Automatically on GitHub
1. Push this branch (`master`) to GitHub.
2. Open your repository on GitHub → **Actions** → **Build Android APK**.
3. Click **Run workflow** (optionally enter your live `server_url`, e.g. `https://your-madox-server.com`), then download the **`MadoxsAgro-APK`** artifact containing `MadoxsAgro.apk`.
4. Transfer `MadoxsAgro.apk` to your Android phone and install it (enable *Install unknown apps* if prompted).
