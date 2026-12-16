# Madoxs Agro — Standalone Android APK

100% self-contained Android application (`com.madox.agro`) bundling the full **Madox Agricultural Transaction & Intelligence Platform (MATIP)** inside the APK using an embedded Node.js 18 runtime (`nodejs-mobile`).

## How It Works
- On startup, the app unpacks the bundled MATIP server (`main.js`, `server.cjs`, and `assets/logo.png`) into Android's private `filesDir/nodejs-project/` (preserving user runtime persistence in `data/runtime-auth-state.json` across app updates).
- Embedded `libnode.so` starts the MATIP HTTP & REST API server locally on `http://127.0.0.1:3000`.
- While booting, the branded Madoxs Agro splash screen polls `http://127.0.0.1:3000/api/v1/health?format=json` and opens `http://127.0.0.1:3000/` directly in the WebView—no PC, Wi-Fi IP, or external server setup required.

## Building Automatically via GitHub Actions
1. Push changes to `master`.
2. GitHub Actions (`Build Android APK`):
   - Compiles `src/server.ts` into `android/app/src/main/assets/nodejs-project/server.cjs` via `scripts/build-android-bundle.mjs`.
   - Downloads `nodejs-mobile-v18.20.4-android.zip` (`arm64-v8a`, `armeabi-v7a`, `x86_64`).
   - Compiles the JNI bridge and builds `MadoxsAgro.apk`.
3. Download **`MadoxsAgro-APK`** from the workflow run's **Artifacts** section and install `MadoxsAgro.apk` on your Android phone.
