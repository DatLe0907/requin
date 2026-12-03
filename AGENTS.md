# Requin development guidelines

## Product and design
- Brand: Requin (Requin Language Studio). English is the default interface language; the study language is independent.
- Preserve the Ocean design system, Lucide functional icons, custom shark identity, unified dialogs and feedback, and responsive layouts.
- Requin courses must remain usable without importing personal materials. Keep lesson templates and format guide aligned with the parser.

## Architecture and data
- Maintain modular, feature-based vanilla HTML/CSS/JS, compatible with static GitHub Pages. Do not add a build dependency without agreement.
- Keep rendering, learning state, lesson data, and services separate. Respect script dependency order in index.html.
- Preserve existing localStorage keys, lesson IDs, quiz attempts, earned XP, and review schedules. Do not silently discard corrupted data; provide backup/recovery where possible.
- Validate Word/JSON at the import boundary. Render authored text safely; never interpolate untrusted text as executable HTML or code.
- Keep correct answers and authored learning content unchanged when translating interface copy. Use the shared i18n catalogue and preserve placeholders; update bundled packs together if changing the catalogue.
- Keep API keys in server environment variables or GitHub Actions secrets, never in frontend files. CORS is not authentication. Do not publish personal data or secrets.

## Workflow
- Inspect the actual baseline, make focused changes, and check the diff. Prefer a feature/fix branch and a reviewed Git patch; do not push or merge without explicit approval.
- Run `node scripts/check.mjs`, `node scripts/test-learning.mjs`, `node scripts/test-i18n.mjs`, and `node scripts/test-stability.mjs`.
- For UI/import changes run `python scripts/test-ui.py` and `python scripts/test-course-library.py` with Playwright Chromium. Test relevant mobile/desktop states and language switching.
- Report any unverified live API/CDN, microphone or TTS integration honestly. Use fixtures/mocks for offline tests.
- Use Semantic Versioning for public releases; update VERSION, README and CHANGELOG for a release. Storage/schema/catalogue versions are independent. Keep old prototype notes as history.
