# Fold

A local-first mobile password manager for people who help look after family accounts. The main vault keeps frequent logins within thumb reach. Simple mode uses larger type and spells out actions like **Show** and **Copy**.

> **0.2 alpha · Use fictional data only.** The mobile app now saves local encrypted test vaults. There is no recovery, backup or migration between Expo Go and standalone builds. Losing your passphrase or app data may permanently lock you out. This project has not had an independent security review.

<p>
  <img src="docs/lock.png" alt="Design preview of Fold's lock screen" width="30%" />
  <img src="docs/vault.png" alt="Preview of personal vault with favorites and bottom search" width="30%" />
  <img src="docs/mum.png" alt="Simple mode with larger type and labeled copy buttons" width="30%" />
</p>

*Screens from the fictional web demo. On a phone, Fold starts with a new, empty vault.*

## Test on a phone

### Live Android testing over USB

Use **Fold Dev** on an ARM64 phone with fictional data only. It has its own app ID and storage, separate from Fold and Expo Go. It includes FoldKdf, SQLCipher and biometric support. The debug client can load code from Metro and has network access. Use the standalone preview for offline release checks.

1. Install Node 22.17 or newer, Android SDK Platform-Tools and the project dependencies (`npm ci`). Set `ANDROID_HOME` or put `adb` on PATH if the SDK is outside the usual Windows location.
2. Install the internal **Fold Dev** APK once. To produce it, run `npx eas-cli build --platform android --profile usb` from a trusted checkout. Rebuild after changes to native dependencies, Android configuration or the Expo SDK.
3. Connect one unlocked Android phone with a data cable. Enable USB debugging and authorize only your trusted PC.
4. Run `npm run usb` from this folder. Keep the terminal and cable connected. Metro listens on `127.0.0.1:8098`. The script forwards that port with `adb -d reverse` and opens Fold Dev. Save JavaScript, TypeScript or layout changes to refresh on the phone.
5. Press Ctrl+C to stop. After disconnecting, reconnect the cable and restart the command for a new session. Disable USB debugging when finished.

### Expo Go over Wi-Fi

Use Node 22.17.0 or a compatible newer version and Expo Go for **SDK 58**. Installing dependencies needs registry access. Use a trusted network for development.

```sh
npm ci
npm run check
npm start -- --port 8098
```

1. Connect your phone and computer to the same local network. Scan the printed QR code in Expo Go on Android or Camera on iOS. The development server delivers code over the LAN. Keep it running during testing.
2. Create a profile with an alias and a unique **test** passphrase of at least 8 characters in Expo Go and the fictional preview builds. Try a trading, card, Wi-Fi, developer, login or custom entry. Lock, reload and unlock with the passphrase.
3. In **Settings**, try Simple mode and the idle lock. If supported, choose **Set up biometrics**, read the shared-device warning and confirm your master password. Lock again and test both biometric unlock and password fallback.
4. Add a second profile from **Profiles**. Check that its searches return only its own entries.

### Forgotten test password

Use **Unlock with biometrics** if it was already enabled. **Biometric options** explains setup or device limitations. You can also use **Forgot master password? → Create a new vault** from the lock screen. Choose a different nickname. The old vault stays locked.

Only in Expo Go, select the intended profile and use **Forgot master password? → Delete this test vault**. Type the displayed nickname and choose **Delete permanently**. This removes that test profile and its entries without recovering the password. Anyone with the unlocked phone can do this to Expo Go test data. The last deletion opens setup. Never clear all Expo Go storage to reset one profile.

| Runtime | Local behavior |
| --- | --- |
| Expo Go 58 | Separate test SQLite files with authenticated encrypted payloads. No SQLCipher. Protected biometric storage depends on the host. iOS Expo Go uses password unlock. |
| Standalone Android / iOS | Requires SQLCipher for each profile database, plus the same entry encryption. Biometric unlock requires supported enrolled hardware. |
| Web (`npm run web`) | In-memory UI demo with fictional data and simulated unlock. |

Expo Go cannot load SQLCipher. To test the native engine with a configured Android toolchain use `npx expo run:android --variant release`. On macOS with Xcode use `npx expo run:ios --configuration Release`. Use a clean generated native project after changing plugins. The standalone Android preview removes internet permission and uses an embedded release bundle. See [Expo SQLite](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/) and [SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/).

### Standalone Android preview

Use a standalone APK for password performance tests. It includes the native Android Argon2id module. Expo Go and iOS still derive keys in JavaScript and may take substantially longer. Install updates over the existing test app to keep local profiles. Use the universal preview for x86 emulators even when they advertise ARM translation.

The `preview` profile in `eas.json` builds a signed APK for direct installation. It uses the preview package ID, EAS-managed signing, an automatically incremented Android version code and an embedded JavaScript bundle. It does not submit to Google Play. Use the `phone` profile for smaller ARM64-only APKs. Keep `preview` for universal APKs including x86 emulators and older 32-bit ARM phones. Both profiles use fictional data only. Keep the same EAS project and signing key for updates.

1. Run `npm run check`. Sign in with `npx eas-cli login` and confirm the project with `npx eas-cli project:info`. On the first build, link the project with `npx eas-cli init`.
2. Run `npx eas-cli build --platform android --profile preview`. Keep the install link private. Download the APK from the completed EAS build on the test phone.
3. Install alongside Expo Go. Open **Fold** in airplane mode with Metro disconnected. Check the **Local alpha** label, create a disposable profile, save a fictional entry, lock, force-stop and reopen. Verify password unlock and profile isolation.
4. Enable biometrics in Settings. Confirm the password, lock and try biometric unlock. Cancel a prompt and check password fallback. Verify background locking and screen protection. See [the security checklist](docs/SECURITY.md) for the remaining device checks.

The preview starts with separate storage. Never uninstall a build containing data you need. If Android rejects an update, check the signing identity and version code first.

### Test on an existing Android emulator

Run `npm run emulator -- --list` to list installed Android virtual devices. Run `npm run emulator` if there is only one, or `npm run emulator -- Medium_Phone` to select one. The launcher uses 3 GB of virtual RAM and skips snapshots. Drag a compatible APK onto the booted emulator. Use only fictional data. Changes in this temporary session disappear on close. For persistence tests, force-stop and reopen Fold without closing the emulator.

## Source guide

- **UI** — `App.tsx`, `src/ui.tsx`, `src/Unlock.tsx`, `src/Vault.tsx`, `src/Editor.tsx` and `src/Family.tsx`.
- **State and domain** — `src/store.ts`, `src/domain/model.ts`, `src/domain/vault.ts`. The web demo uses `src/demo/fixtures.ts`.
- **Encryption and device services** — `src/domain/crypto.ts` and `src/platform.native.ts`, with the Android password adapter in `modules/fold-kdf`.
- **Persistence** — `src/storage/sqlite.ts`. Test adapters exercise the SQL with temporary Node SQLite databases.
- **Toolchain** — Expo 58.1.5, React Native 0.88.2, React 19.3.0, TypeScript 6.0.3, Zustand and Zod.

Read the [local security model](docs/SECURITY.md), [proposed recovery flow](docs/RECOVERY.md) and [roadmap](docs/ROADMAP.md). Planned work includes Nepali, additional languages, public releases and Google Play. The practice backup and example generator are web-only. There is no Firebase integration or analytics.

### Copying saved fields

Rebuild Android (including Fold Dev) and iPhone binaries to include the local `FoldClipboard` module. Expo Go and older clients without the module report that copying is unavailable. Web simulates Copy with fictional entries. Native Copy writes the selected field without revealing it. Switching apps locks Fold and leaves the copied item available for pasting. See [clipboard handling](docs/SECURITY.md#clipboard) for platform limits.
