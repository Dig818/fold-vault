# Fold project handoff

Start in the directory containing this project's package.json. Read [AGENTS.md](../AGENTS.md), [README](../README.md), [security model](SECURITY.md), [roadmap](ROADMAP.md) and [future recovery design](RECOVERY.md). This is a snapshot for continuity. Check current code and the user's newest instructions before making changes.

## Where work stopped

The user chose the B+C prototype and moved into Phase 2. The current priority is a reliable local vault on a real phone, including encryption, persistence and biometrics. Defer Firebase, live recovery and store release until the user moves on. Use fictional data only. This is an unaudited alpha with no recovery path.

- Work on [phase-2-local-vault](https://github.com/Dig818/fold-vault/tree/phase-2-local-vault). Check the current tree and Git history before acting.
- SDK 58 uses TypeScript 6.0.3 and the workspace compiler. The Android initializer retries native module installation before Expo imports. Its real-device impact needs verification.
- Phase 2A added independent vault creation from the lock screen, biometric availability guidance and Expo Go-only test profile deletion. Never assume data can be reset in the standalone app.
- TypeScript and 34 tests passed locally. The 0.2.2 universal APK opened a fictional vault created with 0.2.1 after an in-place emulator upgrade. The same password login went from 29.5 s to 3.2 s, measured from tap until Android UI inspection detected the vault. This includes inspection overhead. Benchmark separately on real phones.
- The visible Passwords tab still uses the Vault route. Add password offers seven offline shortcuts including TMS, direct manual and Custom entry, and all original templates. Service-specific field labels and grouping are presentation only. See [service icons](SERVICE_ICONS.md).
- The Void UX pass passed TypeScript and 38 tests. On Android 13, Fold Dev 0.2.2 with Metro passed disposable store-level save, edit, search, clipboard write, background lock and password reopen after force-stop. Repeat manually including separate-app paste and standalone offline reopen on Android and iPhone. Native autofill and save providers remain proposals.
- Emulator checks covered a saved favorite after force-stop, background lock, a rejected password, second-profile isolation, and the keyboard at 320 dp with 130% text, 360 dp and 1080 × 2400 pixels. No biometric was enrolled on that emulator. Test actual biometric enrollment, unlock, cancellation and fallback on a physical device.
- The EAS preview profile targets an internally distributed Android APK. Check the build status and follow README.md for device testing. Keep signing material, personal information and local test artifacts out of Git.

## First phone session

Check the login and setup forms at both 392 dp and 512 dp, including with the keyboard visible. At 392 dp the form should use 352 dp. At 512 dp it should use 464 dp. The form shares the app's side padding and grows its text and controls between 440 and 520 dp. Keep system font scaling enabled.

For live Android work use `npm run usb` with the separate **Fold Dev** ARM64 debug client installed. See [USB setup](../README.md#live-android-testing-over-usb). It loads Metro over ADB on port 8098 and has a separate test vault. Keep the offline preview installed for release checks. Stop the USB session before starting Expo Go on that port.

On Windows PowerShell use the following from the project root. Inspect local changes before installing or editing. On a fresh checkout run npm.cmd ci first. Node 22.17.0 worked here.

```powershell
git status -sb
git diff --stat
npm.cmd run check
npm.cmd start -- --port 8098 --clear
```

The last command above is the Expo Go alternative. Check for an existing Fold Metro process before starting another one. Port 8081 was previously occupied. The start script uses Expo Go and offline CLI mode, which already selects LAN. Do not combine --lan with --offline. Use the current QR on the same trusted network. Standalone vault features must work in airplane mode.

1. Prioritize any new phone error the user reports. Capture the first relevant error and SDK/build context without secrets. Check Android cold start and reload, especially the import order in index.ts. Do not assume the initializer is still needed or remove it without testing.
2. Test a new profile with a disposable 8+ character test passphrase. Add and edit a fictional entry, pin it, lock, force quit, reopen and verify persistence. Try incorrect passwords, the five-attempt delay and a second profile. Verify data and reveal state never carry over on switch or lock.
3. Test Settings → Set up biometrics, password reconfirmation, cancellation, biometric unlock, enrollment changes, disabling and password fallback. Verify app switcher, screenshot, idle and background behavior. Benchmark Argon2id on a slower phone.
4. Expo Go has a separate ordinary SQLite test namespace with encrypted payloads. It cannot exercise SQLCipher. iOS Expo Go uses password fallback. Build a standalone release for full native checks. See README for commands and SECURITY.md for acceptance checks. Never weaken the standalone cipher requirement to make Expo Go work.
5. Re-run typecheck, tests and relevant exports after changes. Distinguish desktop checks, phone observations and outstanding work. Avoid destructive resets, deleting vault files or uninstalling an app holding data.

## Product and design decisions

Fold is for quickly retrieving passwords and helping a family member with consent. Design for family members with limited mobile experience. Make common actions obvious, use plain language and avoid a technical setup burden. Each person has a separate master password. Helping someone does not imply an administrator bypass. Explain that any eligible biometric enrolled on a shared phone could unlock an opted-in profile.

- Keep B's matte warm obsidian, stone hairlines, off-white text, restrained brass accents, subtle contour motif, Geist and IBM Plex Mono. Preserve the optional porcelain theme. Combine with C's compact scanning, one-handed controls and bottom search. Pixel-art A/A2 was explored and set aside. Avoid generic card grids, excessive ornament, neon glows and heavy shadows.
- Keep the pill dock with Vault, Profiles and Settings. Use 48 dp minimum controls, readable contrast, screen-reader labels, text scaling and independent reveal controls. Simple mode uses larger type and explicit Show and Copy labels. Maintain local search excluding secret fields, favorites and category filters.
- User-requested design references include the installed impeccable, frontend-design, web-design-guidelines, gpt-taste and vercel-react-best-practices skills. Check availability for relevant UI work. Preserve strongly typed modular components and centralized tokens. Check actual SDK and React Native versions before relying on APIs.

## Template intent

Use src/domain/model.ts to verify the current fields. Preserve these needs when evolving storage or localization.

- **MeroShare / TMS** — broker number, TMS URL, client ID, BOID, login password, hidden transaction PIN, DP/Demat, email and recovery notes.
- **Payments and cards** — bank or wallet such as eSewa, holder, masked grouped card number, expiry, hidden CVV and ATM/MPIN, billing notes.
- **Wi-Fi** — SSID, password, security type, router admin URL/login/password, room or location. Optional local QR sharing later.
- **GitHub and developer** — username/email, password, hidden multiline recovery codes, PAT/SSH notes and optional TOTP seed.
- **Social and general** — username/email, password, URL and notes. **Custom** supports text, hidden values, URLs, dates and multiline notes.

## Implementation boundaries

- SDK 58 is needed for the user's Expo Go. Inspected baseline was Expo 58.1.5, React Native 0.88.2, React 19.3.0 and native styles. App.tsx handles routing and lifecycle. src/ui.tsx centralizes UI primitives. Unlock, Vault, Editor and Family contain the main screens.
- src/store.ts holds Zustand session state. src/domain/model.ts uses Zod. src/domain/vault.ts coordinates sessions, lockout and persistence. src/domain/crypto.ts uses HKDF and XChaCha20-Poly1305. Standalone Android derives the wrapping key through modules/fold-kdf. Expo Go and iOS use Noble Argon2id. src/platform.native.ts bridges Expo Crypto, SecureStore, Local Authentication and Screen Capture. src/storage/sqlite.ts owns the database. src/platform.ts selects the fictional web path. Keep storage and crypto outside views.
- Preserve the per-profile salt, password-derived wrapping key, independent random 256-bit data key, separate database/record keys, fresh nonces and authenticated entry and manifest context. Use native CSPRNG only. Never use Math.random or AsyncStorage for secrets. Keep password fallback. Lock clears displayed entries and session key buffers, with JS memory limitations documented. Profile aliases and certain metadata are visible while locked.
- Web uses sample data and simulates unlock and Copy. Rebuild native clients with modules/fold-clipboard for actual writes. Expo Go cannot load the module. Verify cross-app paste, replacement items, Android sensitive previews and iPhone expiration on disposable devices. See SECURITY.md. Protect existing data with a migration plan before modifying the v1 format or field identifiers.

## Later phases

- Nepali (ne-NP) first, especially for Simple mode. Prepare additional languages with offline translation catalogs, stable field IDs, bundled Devanagari support and accessibility testing. Never translate passwords or change identifiers.
- No analytics, automatic sync or internet dependency for normal vault use. The original zero-network requirement was refined to allow future explicit transfers only. Firebase is a proposal for versioned encrypted backups. Only upload locally sealed data. Keep separate off-device recovery material and plan encrypted file export, authenticated header checks and atomic non-overwriting restore. A Firebase-enabled Android build would need app-wide internet permission. No Firebase code or live service in this phase.
- Public GitHub use and Google Play are future goals. A public repository already exists. There has been no general release or Play Store submission. Plan review, licensing, privacy disclosures, release signing, migration and recovery drills before distribution. Details are in ROADMAP.md.
