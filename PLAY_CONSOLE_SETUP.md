# My Mickey AI — Google Play Console Setup Guide (Internal Testing)

This Android wrapper loads your live deployed Cloudflare site (`https://mymickey.ai`) via Capacitor. **No API keys, tokens, or secrets are bundled inside the Android app.**

## App Identifiers (Already Configured)
- **App Name:** `My Mickey AI`
- **Package Name (`appId` / `applicationId`):** `ai.mymickey.app`
- **Initial Version:** `versionCode 1`, `versionName "1.0.0"`
- **SDK Levels:** `minSdkVersion 24`, `compileSdkVersion 36`, `targetSdkVersion 36`
- **Permissions:** `INTERNET`, `ACCESS_NETWORK_STATE`, `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` (no contacts, SMS, call logs, or background location)

---

## 1. Local Prerequisites (Windows)
1. **Node.js 22+ LTS**
2. **Android Studio** (includes JDK 17/21 and Android SDK 36)
3. Pull the latest repo changes, then install & sync:
   ```bash
   npm install
   npm run cap:sync
   ```

---

## 2. Generate Your Upload Keystore (One-Time)
Create your signing keystore **outside the repository** (never commit `.jks` / `.keystore` files to GitHub).

In **Git Bash** (or Android Studio Terminal):
```bash
keytool -genkey -v -keystore "$HOME/mymickey-upload-key.jks" \
  -alias mymickey -keyalg RSA -keysize 2048 -validity 10000
```
Back up `mymickey-upload-key.jks` and your passwords securely (password manager / encrypted backup). If you lose it, Google Play requires a key reset request.

---

## 3. Build the Signed `.aab` Bundle

### Option A — Android Studio (Recommended)
1. Open the Android project:
   ```bash
   npm run cap:open:android
   ```
2. Wait for Gradle Sync to finish.
3. Click **Build → Generate Signed App Bundle / APK…**
4. Choose **Android App Bundle** → **Next**.
5. Select your `mymickey-upload-key.jks`, enter keystore password, alias (`mymickey`), and key password.
6. Choose build variant **`release`** → **Create**.
7. Output file:
   ```text
   android/app/release/app-release.aab
   ```

### Option B — Command Line (Git Bash / Terminal)
If you configure signing in `android/app/build.gradle` (reading from an untracked `android/key.properties`, already listed in `.gitignore`):
```bash
cd android
./gradlew bundleRelease
```
Output file:
```text
android/app/build/outputs/bundle/release/app-release.aab
```

> **Note:** On every future Play Store upload, increment `versionCode` (e.g. `2`, `3`, …) and update `versionName` (e.g. `"1.0.1"`) in `android/app/build.gradle`.

---

## 4. Upload to Google Play Console (Internal Testing)
1. Open **Google Play Console** and select **My Mickey AI** (`ai.mymickey.app`).
2. Go to **Testing → Internal testing**.
3. Open the **Testers** tab → create/select an email list → add your invited friends' Gmail addresses → **Save**.
4. Open the **Releases** tab → **Create new release**.
5. Upload `android/app/release/app-release.aab`.
6. Enter release name (`1.0.0 (1)`) and brief release notes → **Next** → **Save and publish** (Internal testing rolls out immediately to invited testers with no public review delay).
7. Go back to the **Testers** tab and click **Copy link** to share the opt-in URL with your friends.

---

## 5. Play Console Compliance Checklist (Before Publishing)
- **Privacy Policy URL:** Required in **App content → Privacy policy** (host a live HTTPS page on `https://mymickey.ai/privacy` explaining chat/voice handling and that no account/login is required right now).
- **Data Safety Form:**
  - Account creation / login: **No** (no sign-up/sign-in in v1.0.0).
  - Audio / Microphone: Collected/transmitted **only when the user actively starts a Live Voice Call**; not collected in the background.
  - Encryption in transit: **Yes** (HTTPS / TLS only, `usesCleartextTraffic="false"`).
  - Memory Vault / Templates: Stored locally on the user's device (`localStorage`), with no third-party ad tracking.
- **App Access:** Select **"All functionality is available without special access"** (no login credentials required for Play review).
- **Ads / Content Rating:** Declare accurately (no ads unless added later) and complete the short IARC questionnaire.
- **Store Listing Graphics:** Upload your 512×512 PNG icon (`public/icon-512.png`), a 1024×500 feature graphic, and phone screenshots.

---

## 6. Security Verification
Confirm zero API keys or secrets exist in:
- `capacitor.config.ts`
- `android/`
- `capacitor-www/`
- `public/manifest.json`
All AI, voice, search, and support requests go securely through your live Cloudflare backend (`https://mymickey.ai/api/*`) using server-side Cloudflare environment variables.
