# Losing a phone without losing the vault

**Future design only.** Mobile vaults persist locally without backups. The web demo makes one in-memory practice copy per profile. Closing the session loses that copy. The TypeScript transport interface neither encrypts data nor connects to any service. See [local security](SECURITY.md) for the current implementation.

## What should need a connection?

| Action | Intended connection policy |
| --- | --- |
| Unlock, search, reveal, generate, edit or switch profiles | Always local, even on first launch |
| Export or restore an encrypted file on local storage | Local |
| Back up now to Firebase | Explicit foreground connection for authentication and upload |
| Restore from Firebase | Explicit foreground connection for authentication, version selection and download |

Use manual, versioned snapshots first. A mistaken edit or deletion should leave an earlier good version available. Show the last **confirmed** backup per profile, including when there is none. Changes made after that time remain only on the device. If the phone is lost before the first off-device copy, Fold cannot recover those entries.

The standalone app config uses Expo's [Android permission exclusions](https://docs.expo.dev/guides/permissions/) for internet and network state. Check the merged release manifest on a built APK. A future single-app Firebase version will need Android internet permission for the app. The operating system will not confine that permission to a button. Enforce the narrower policy in code and test network traffic. Keep a build without the adapter or internet permission available for people who want a strict offline option.

## Before any real credentials

1. Route UI requests through domain services and a native key and encryption bridge to a SQLCipher database per profile. Keep keys and plaintext out of AsyncStorage, logs, crash reports and device backups. Review the [OWASP storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html).
2. Give each profile an independent master password, random salt and random 256-bit data key. Derive a 256-bit wrapping key with Argon2id and recorded, bounded parameters tuned on the slowest supported device. Use vetted native implementations and OS randomness. Wrap the data key and separate database, entry and backup key uses. Encrypt entries with an authenticated cipher and a unique nonce per encryption under each key. Bind the profile, entry ID and schema as authenticated data.
3. Offer biometric unlock through a device-bound keychain wrapper with master-password fallback. Explain that any biometric accepted by the device could gain access. Default shared devices to master-password unlock per profile. A family member can help by agreement without a universal bypass.
4. On profile switch, timeout or backgrounding, hide sensitive views, clear plaintext state and clipboard where safe, release keys and close the database. Implement the five-attempt delay, screenshot and task-switcher defenses, then test on actual devices. A delay alone cannot protect a stolen database from offline guesses.

## Backup and recovery flow

- **Prepare.** Create an independent high-entropy recovery key for each profile. Ask the owner to keep a printed copy somewhere safe away from the phone. Verify that they can read it back. Keep cloud sign-in recovery codes available separately so a lost phone cannot block the only way to sign in.
- **Seal locally.** Use a fresh random snapshot key wrapped for recovery. Put the portable data and required key material inside an authenticated, versioned encrypted envelope. Authenticate the canonical header as associated data, including format, algorithm, opaque profile and version identifiers. Never export a device-only biometric wrapper as the recovery method.
- **Transfer on request.** Confirm the selected profile. Use [Firebase Authentication and owner-scoped Security Rules](https://firebase.google.com/docs/firestore/security/overview) with default-deny access. Upload only ciphertext and minimal routing metadata. Keep entry names, passwords, profile names, keys and search indexes off the server in plaintext. The provider may still see account, size and timing metadata. Keep prior versions and separate deletion from upload.
- **Stop.** Avoid startup initialization, listeners, background jobs, persistent offline write queues, analytics and automatic retries. Cancel on lock or backgrounding and close the transport. Require a new explicit action after interruption. Verify this behavior with network capture before selecting an adapter.
- **Restore on another phone.** Choose Restore before creating a new vault. Sign in to fetch a version or select an encrypted file. Enter the recovery key locally. Bound input sizes and parameters, authenticate the envelope and validate the schema before staging a new encrypted profile. Set a new local master password. Verify counts, commit atomically and keep the original intact on any error. Flag stale versions against a trusted checkpoint where available. A valid old ciphertext alone cannot prove it is the newest.
- **If stolen.** Revoke cloud sessions from a trusted device, use platform lost-device controls and rotate exposed credentials if the vault may have been open. Revocation cannot wipe an offline copy or undo prior access. Without a recovery key or another unlocked device, cloud account recovery alone should not decrypt an archive.

## Release checks

Exercise fresh-phone recovery with no original device, wrong key, missing account access, tampered or truncated archives, interrupted transfer, disk exhaustion, duplicate restore and a stale version. Prove cross-account access is denied. Check that no secrets appear in logs, process snapshots or backups. Test offline use and verify zero app traffic outside explicitly initiated transfers. Get independent security review before storing real credentials.
