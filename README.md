# Ahmadiyya Library — offline app (Android, later iOS)

An Islam360-style app with Jamaat content: Holy Quran (Arabic + Jamaat translations, Jamaat verse numbering with Bismillah as verse 1),
Tafseer, Ruhani Khazain, Hadith (Jamaat translations only), Duas (Duaiya Khazain), offline prayer times and Qibla,
and the Friday Sermon summary — the only feature that uses the internet.

## Build the APK (no software needed on your computer)
1. Put this project in a GitHub repository.
2. On GitHub: **Actions → Build Android APK → Run workflow**.
3. When it finishes, open the run and download **AhmadiyyaLibrary-apk**.

Untick "Pack the books" for a quick (~30 MB) test build.

## Signing (do this once, before sharing with anyone)
Without a fixed signing key, each build gets a new key and phones can't install updates over the old app.
Add two repository secrets (Settings → Secrets → Actions): `KEYSTORE_B64` and `KEYSTORE_PASSWORD`.
Keep a backup of the key — if it's lost, no one can update the app again.

## Adding or changing books
Everything is listed in `content-manifest.json`:
- `"bundle": true` → packed inside the APK.
- `"bundle": false` → a Download button in the app; stays offline after downloading.
- `"verify": true` → URL not yet confirmed; the build log lists anything that failed to download, and the app hides it.

## Quran data
`content/quran/` holds the Jamaat Arabic text, the three translations (with footnotes) and surah introductions,
read from alislam.org's Quran reader by `.github/workflows/collect-quran.yml` and converted with
`node scripts/import-quran.mjs <folder>`. Run that workflow again only if alislam.org updates its text.

## Still to do
- Permanent signing key (before sharing the APK).
- iOS build workflow (needs an Apple Developer account).

## Credits
Quran text, translations and notes: alislam.org (Ahmadiyya Muslim Jamaat). Fallback Arabic text: Tanzil Project.
Books and translations © Islam International Publications Ltd. / the Ahmadiyya Muslim Jamaat — distribution requires the Jamaat's permission.
