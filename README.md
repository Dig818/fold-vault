# Fold

A mobile password manager prototype for people who share the work of looking after family accounts. Personal keeps frequently used credentials one tap away. Mum uses larger labels and spells out actions like **Show** and **Copy**.

> **Interactive demo. Use made-up details only.** Anyone can unlock any profile. Data lives in memory, including while the lock screen is visible. Reloading resets everything. No real passwords should be entered here.

<p>
  <img src="docs/lock.png" alt="Fold unlock screen with the Personal profile selected" width="30%" />
  <img src="docs/vault.png" alt="Personal vault with favorites and bottom search" width="30%" />
  <img src="docs/mum.png" alt="Simple mode with larger type and labeled copy buttons" width="30%" />
</p>

## Take a short tour

1. Tap **Unlock vault** with the prefilled sample. Search for `mrshr` to find MeroShare. Open it to reveal the password and transaction PIN independently.
2. Use **+** to try a trading account, card, Wi-Fi network, developer account, general login or custom entry. Star an entry to keep it at the top.
3. Open **Profiles → Mum → Unlock vault**. The wording, controls and entries change. Each profile has its own Simple mode setting. **New profile** starts with an empty list.
4. Try **Settings → Backup and restore**. Make a practice copy, edit an entry and restore the earlier version. The restored profile appears alongside the original. This only works within the current session.

Copy feedback, the generator, fingerprint prompt and unlock flow are simulations. Fold does not touch the system clipboard, save credentials, authenticate users or upload backups. Profile switching separates the displayed lists only.

## Run locally

Tested with Node 22.17.0 and npm. Initial dependency installation requires registry access.

```sh
npm ci
npm run check
npm run web
```

The web preview runs the same React Native components through React Native Web. Expo uses a local development server. To check production JavaScript bundles for all targets, run `npx expo export --platform all`. Exporting bundles does not produce a signed mobile app.

| Stack | Version |
| --- | --- |
| Expo | 54.0.33 |
| React Native / React | 0.81.5 / 19.1.0 |
| NativeWind / Tailwind CSS | 4.2.1 / 3.4.17 |
| TypeScript | 5.9.3 |
| Zustand / Zod | 5.0.8 / 4.1.12 |

## Source guide

| Path | Responsibility |
| --- | --- |
| `App.tsx` | Screen routing, safe areas, fonts and background lock view |
| `src/ui.tsx` | Color tokens, typography, controls and pill navigation |
| `src/Unlock.tsx`, `src/Vault.tsx`, `src/Editor.tsx` | Unlock, search, detail and editing |
| `src/Family.tsx` | Profiles, settings, generator preview and recovery rehearsal |
| `src/domain/model.ts` | Templates, validation, display masking and search |
| `src/demo/` | Fictional entries and in-memory state |
| `src/domain/backup.ts` | Future interface for transferring encrypted snapshots |
| `tests/` | Profile boundaries, search, display masking, recovery and configuration |

## Next milestone

The [recovery design](docs/RECOVERY.md) covers the local security work required before real storage, followed by optional manual backup and restore. The current app has no Firebase integration or background sync. Please use fictional data in issues, screenshots and test cases.
