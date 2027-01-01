# Local vault · alpha

Use only invented data. This design needs physical-device testing, independent review and a recovery path before daily use. Do not include production credentials, device logs, vault files or local QR codes in issues.

Fold Dev is a debuggable Android client with its own app storage. It can load JavaScript with access to that test vault. Use only a trusted checkout, PC and USB connection. The USB shortcut binds Metro to loopback, but the client itself has network permission. Verify offline operation and release permissions separately in the signed standalone preview.

## Stored data

- The profile picker uses a public SQLite directory. It exposes aliases, random identifiers, salts, wrapped data keys, biometric status and the failure timer. Use non-sensitive nicknames. The master password never goes into this directory.
- Each profile has a random 256-bit data key. A random 128-bit salt and Argon2id derive a 256-bit wrapping key from the exact UTF-8 password. Version 1 fixes the parameters to 19 MiB, two passes and one lane, the baseline in [OWASP guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Benchmark and tune on target devices before release. Standalone Android runs Argon2id off the JavaScript thread through the local FoldKdf Expo module and Argon2Kt 1.6.0. Expo Go, iOS and Node tests use the asynchronous Noble implementation. Both paths operate on the same UTF-8 input and raw salt. No vault conversion or password change is required. Benchmark upgrade compatibility by creating a fictional vault with the previous signed APK and unlocking it with the new APK on the same device.
- XChaCha20-Poly1305 wraps the data key with version, profile ID, alias and salt as associated data. HKDF-SHA256 separates database and record keys. Every encryption uses a fresh random 192-bit nonce from Expo Crypto's native random source. Each entry binds its ID to the profile context. An encrypted manifest authenticates the collection, order and Simple mode.
- Each save rewrites the small encrypted collection in one SQLite statement. Each connection closes after use. Native standalone builds key SQLCipher before schema access and check the cipher version. Only Expo Go uses ordinary SQLite in a separate test namespace. Its payloads are still encrypted. The web demo never imports the native adapter.
- A successful unlock opens one profile in Zustand. Lock removes its entries and remounts the screen, clears the session key buffer and invalidates late operations. JavaScript strings, runtime copies and garbage collection prevent guaranteed memory erasure. Device compromise, instrumentation, rollback and an unlocked phone remain risks.

## Unlock

From the lock screen a person can create an independent profile with a new name. Existing vaults remain locked. Only the Expo Go test adapter allows unauthenticated deletion after typing the selected alias. This confirmation prevents accidental taps. Anyone with access to that screen can delete test data. The operation revokes the selected SecureStore item, removes its test database, then removes the directory row. Cleanup spans separate stores and can be interrupted. Reload the directory and retry if the row remains. This is not a secure erase guarantee. Standalone builds have no deletion adapter for this flow.

Every profile needs a master password. The default minimum for new profiles is 15 characters. Expo Go and explicitly flagged fictional EAS previews accept 8 for testing. This increases the risk of offline guessing. Existing profiles keep their original passwords. Choose a unique, long test passphrase. The app waits 30 seconds after five failed password attempts. A person with filesystem access can reset the counter or try guesses offline. The delay protects the interactive flow only.

Enabling biometrics from Settings asks for the master password again. Local Authentication checks device capabilities. SecureStore gates the profile data key itself using authenticated access. No prompt-only boolean authorizes decryption. A canceled prompt or invalidated key leaves password unlock available. Any matching biometric enrolled on a shared device may work. Disable biometrics on shared devices where that is inappropriate. See [Expo SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/).

The phone app requests screen capture protection and iOS app-switcher blur. It locks on backgrounding or after an idle timeout. The default is five minutes. Touch and text input reset the timer. Shorter intervals or 15 minutes can be selected for the current run. Test device-specific behavior. Debug hosts and Expo Go are outside the release trust boundary.

## Clipboard

Only a user action on a saved field in the current unlocked profile can request a native write. The store resolves the rendered entry and field by object identity. Writes run in order. A new request supersedes pending work. Locking, switching profiles or navigating invalidates queued writes and old feedback. A write already dispatched to the OS may still complete after lock. A successful return confirms the write call returned normally, not that another app pasted the item.

The clipboard is shared outside the app. Locking leaves a completed copy available to paste. Fold never reads back or clears the clipboard. It cannot erase a later item from another app with a delayed clear. Android marks clips sensitive and relies on system expiration where available. Older Android versions can retain a clip until replaced. Sensitive preview masking depends on OS and keyboard support. iPhone requests local-only pasteboard storage and system expiration after 30 seconds. Neither platform guarantees that other apps discard copies already obtained.

For each native build, copy a masked fictional value into a separate disposable text field. Check rapid repeated copies, background lock, password fallback, and that a newer unrelated clipboard item survives the earlier item's expiration window. Test expiration independently with no replacement. Never log clipboard contents.

## Verification before release

Run `npm run check`. Tests use actual cryptography and temporary SQLite files, with a fake keychain. They cover cold reopen, metadata and secret masking, ciphertext corruption, wrong profile, lockout, key invalidation, missing SQLCipher and late authentication. Expo exports validate JavaScript bundles only.

On signed Android and iOS builds, verify the following with disposable profiles.

1. Create two profiles, edit and pin entries, force quit, reopen offline and test separation. Check Devanagari and emoji round trips.
2. Confirm the actual vault file requires SQLCipher, the public directory has only expected fields, and no secrets appear in logs, backups or task-switcher snapshots. Check the final Android manifest and network capture.
3. Cancel biometric prompts, change enrollment, test password fallback and revoke biometrics. Test shared-device warnings and profile changes while prompts are open.
4. Interrupt saves, exhaust storage, corrupt a copy and check errors. Test timeout and background transitions during creation, saves and unlock. Benchmark Argon2id on slower phones.
5. Complete an independent security audit, permission review and recovery drills. There is currently no Firebase service or durable off-device backup.
