# Product direction

Fold is a local-first, family-friendly password manager. The main flows must work without a network, an account or a subscription. A family member can help with consent. Each person controls a separate master password. Simple mode should use large touch targets and plain language.

## Local vault first

- Test SDK 58 on phones with fictional data. Verify cold starts, offline unlock, profile switching, encrypted saves, interrupted writes, lockouts and biometric enrollment changes.
- Before real daily use, complete an independent review, encrypted offline export and restore drills. Avoid promising recovery while there is only one device copy.
- Keep Firebase out of this milestone. Later, a user can explicitly upload or download encrypted snapshots. No analytics, startup network activity or automatic background sync.

## Languages and accessibility

- Nepali (ne-NP) is the first additional language, especially for family members who prefer it. Offer language choice per profile, including Simple mode and unlock instructions.
- Use translation keys, locale-aware formatting and bundled Devanagari fonts. Keep stable field identifiers independent from translated labels. Never translate or normalize a password, PIN or identifier.
- Check readability with native speakers, large system text and TalkBack. Add other languages using the same catalogs and fallback rules.

## Public distribution

- Publish reviewed source on GitHub. Before general use, choose a license, publish a security reporting process, threat model, tested compatibility matrix, signed releases and upgrade instructions.
- Plan Google Play distribution after device testing and security review. Reserve the final app ID before shipping. Protect signing keys outside Git. Recheck current target API, testing and policy requirements. Prepare privacy disclosures, Data safety information, accessible screenshots and a staged rollout. Verify the release manifest and network behavior on the actual build.
