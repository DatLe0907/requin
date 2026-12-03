# Requin — Language Studio (v1.0.1)

**Dive deeper. Speak further.**

A multilingual personal language-learning studio. The static application includes French (A2–B1), English starter lessons (B1–C2), an independent interface-language setting, vocabulary, grammar, reading, listening, speaking practice and spaced review.

## Run locally / deploy

```bash
python -m http.server 8000
```

Open `http://localhost:8000` or use VS Code Live Server. GitHub Pages can deploy the repository root directly; no frontend build is required. Keep `index.html` at the root. The microphone requires a secure context and a compatible browser. Mammoth.js, JSZip, Lucide Icons, and the web font use CDN resources with the original fallback behavior.

## Requin Courses and personal library

- Start learning without uploading anything: the French course retains all 16 original lesson packs; the English course includes four original starter lessons, one each at B1, B2, C1 and C2. These are starter materials, not complete accredited CEFR courses.
- The dashboard links to **Requin courses** and **My lessons**. The lesson library filters by All lessons, Requin courses or My lessons alongside existing CEFR, topic and date filters.
- English starter lessons use English definitions and explanations. The original French lesson aids are still Vietnamese. Interface language remains independent of study language.
- Imported lessons and progress are still local to the browser. Existing date-based lesson IDs and storage keys are retained. If a personal lesson uses the same date as a bundled lesson, it takes precedence in the combined library; deleting that personal copy restores the bundled lesson. Pick a different date to keep both visible.

### Import a compatible Word file

Open **Import lesson**. Download a completed [English example](assets/templates/requin-english-template.docx) or [French example](assets/templates/requin-french-template.docx), and expand **View format guide**. Replace the sample content, retaining the six required tables in order:

1. Banner table: `DAY 01 (B1)`, `Study language: English` (or `French`), `Date: YYYY-MM-DD`, `Topic: ...`.
2. Vocabulary table: the exact six headers `Word | Part of speech | IPA | Meaning | Example | Example translation`. One word per row; the word, part of speech and meaning are required. IPA and example fields can be left blank. The older four-column and paired six-column layouts still work.
3. Grammar questions: one cell per question, numbered stem followed by `A.`, `B.`, `C.`, `D.` on separate lines.
4. Reading passage: title in the first paragraph, then the passage in the same table. The Listening screen reuses this passage via TTS.
5. Reading questions: four choices in the same format; continue the question numbering after Grammar.
6. Answer key: `Question 1: B. correct option — explanation`, one entry per question. Use the correct letter and retain distinct options.

An optional final `SPEAKING | Content | IPA | Hint` table accepts `Word` and `Sentence` rows. For multiple test sets, repeat tables 3–6 before this optional table. Save as `.docx` (10 MB limit). The parser detects the declared study language and validates the parsed lesson before showing the preview. Verify the date, level and course before saving. The guide and buttons are translated into the three bundled interface languages; parser tokens remain literal.

The downloadable templates were visually rendered and checked. The optional browser regression `python scripts/test-course-library.py` checks the actual DOCX table text through an OOXML-derived HTML fixture, and tests preview, saving and source filters. This is a parser and UI test, not a live Mammoth CDN integration test. Generated AI UI packs from older releases must be regenerated because new catalogue strings were added.

## Icons and Listening

- Functional icons use the official Lucide vanilla JavaScript package pinned to `0.456.0`, loaded via unpkg. `assets/js/services/icons.js` exposes a single `requinIcon(name)` helper and hydrates new dynamic UI icons. The Requin brand artwork and flags remain separate. Local original line-art fallbacks are embedded in the markup for offline use or CDN failures; no Font Awesome dependency is used. See https://lucide.dev/guide/packages/lucide.
- **Listening** is available for lessons with reading passages. The audio uses the browser's text-to-speech voice in the study language, with play/stop, playback speed, and an optional transcript. The same authored passage and comprehension questions are reused; this release does not invent new listening content or supply recorded audio.
- Listening attempts, mastery, quiz history and first-correct XP (10 per question) are independent from Reading. The original lesson-completion denominator is intentionally unchanged to preserve completed lessons; Listening has its own dashboard skill progress. Imported lessons with reading passages work without a schema change.
- The English, Vietnamese and French UI includes Listening. Regenerate any previously generated AI locale packs because the catalogue version has changed.
- The isolated browser tests use local icon fallbacks and simulated TTS; loading the live Lucide CDN, actual speech output and microphone remain unverified in the offline test environment.

## Interface language vs. study language

- English is the default interface. Vietnamese and French are bundled and work without an AI account or network translation request.
- Use **Interface language** in the sidebar to change app copy. The **Study language** buttons still control the selected course, TTS and speech-recognition language.
- Language selection persists in `requin_ui_locale_v1`. It never resets attempts, lessons, review schedules, or XP.
- Spanish, German, Italian, Portuguese (Brazil), Japanese, Korean and Simplified Chinese can be enabled by generating a locale pack or configuring the optional on-demand API. Until a pack is available, the previous interface stays active and the app shows a warning.
- UI strings, dialogs, toast messages, aria labels and CSS reveal labels share the English source catalogue. Existing Vietnamese renderers are bridged using a catalogue-based localization adapter; new UI components should use explicit catalogue keys as they are migrated.
- **Important:** this release localizes app copy, not authored lesson content. The built-in French lessons have Vietnamese meanings, examples, grammar explanations and glosses; those remain in the source language. This avoids changing test semantics. Translation of study aids should be a separate rendering layer in a future release. Word-format tokens (SPEAKING, Word, Sentence) stay literal and valid in every interface language. Browser-controlled permission prompts follow browser settings.

## AI translation: recommended static deployment

No AI key is shipped to the browser. The generator sends only checked-in English UI templates (never user lesson content, answers, progress, microphone transcripts or filenames). Each generated JSON pack is validated against the catalogue version, exact IDs and placeholders. The browser caches valid packs locally.

### Option A: GitHub Actions (no backend required)

1. Add the repository Actions secret `OPENAI_API_KEY` under Settings → Secrets and variables → Actions. An API account with billing and an available JSON-mode-capable model are required; a ChatGPT subscription alone does not supply API credentials.
2. Open Actions → **Generate AI interface language** → Run workflow. Choose a locale and a model available in your API project. This is a manual, potentially billable job; it does not auto-commit or deploy.
3. Download the artifact for the generated language. Copy the `<locale>.json` file to `assets/i18n/locales/` and commit it to your Pages branch. The user can then select it directly without a live AI call.
4. If the catalogue changes, regenerate older packs: the browser rejects a mismatched version. Review translated labels, especially technical text, before publication.

### Option B: local generation

Use Node.js 22. Set environment variables privately, e.g. in PowerShell:

```powershell
$env:OPENAI_API_KEY = 'YOUR_PRIVATE_API_KEY'
$env:OPENAI_TRANSLATION_MODEL = 'YOUR_JSON_MODE_MODEL'
node scripts/generate-locales.mjs ja es
```

Valid codes: `es`, `de`, `it`, `pt`, `ja`, `ko`, `zh`. Existing valid files are reused without another API call. The script writes an entire validated pack atomically; failures do not replace a valid file. Commit only JSON packs, never `.env` or credentials.

## Optional live AI service (when the user selects an ungenerated language)

GitHub Pages cannot run a private API server. Deploy `server/translation-api.mjs` separately on a Node 22 host with HTTPS, using server-side environment variables from `server/.env.example`. Example local development:

```bash
node --env-file=server/.env server/translation-api.mjs
```

Set `assets/i18n/config.js` `endpoint` to your deployed HTTPS `/translate-locale` URL. On missing pack the browser sends only `{language, version}`; the service accepts a finite locale allowlist, generates from the checked-in English catalogue, validates the response, and persists it in the cache directory. The cache directory should be private and persistent across restarts. Use a correctly configured allowed origin (scheme and hostname, no path). The default generation cap is two packs per UTC day, one concurrent generation, and the service refuses other requests. Configure provider spend limits, monitoring and hosting-level rate limiting; CORS alone is not authentication. The disk quota/lock are intended for a **single server instance**, not a distributed production cluster. The endpoint is disabled by default; no deployment or paid translation has been performed in this release.

## Source layout

```text
index.html
assets/
  css/                  # Shared Ocean design system
  icons/                # Requin branding and ocean artwork
  i18n/
    catalog.js          # English source + legacy Vietnamese aliases
    fr.js               # Bundled AI-assisted French pack
    config.js           # Optional public endpoint URL, never a secret
    locales/            # Generated JSON packs
  js/
    core/               # Learning state, quiz engine, rules and validation
    data/               # Original French archive + English starter lessons
    features/           # Dashboard, lessons, practice, review, import
    services/           # Audio, storage, feedback, icons, i18n
    app.js              # Initialization
scripts/
  check.mjs             # Static asset / JS syntax checks
  test-learning.mjs     # Learning engine regression
  test-i18n.mjs         # Catalogue and mocked AI generation
  test-ui.py            # Chromium smoke / locale regression
  generate-locales.mjs  # AI generation and validation
server/
  translation-api.mjs   # Optional Node service
.github/workflows/
  check.yml             # CI regression tests
  translate-ui.yml      # Manual AI language generation
```

## Tests

```bash
node scripts/check.mjs
node scripts/test-learning.mjs
node scripts/test-i18n.mjs
node scripts/test-stability.mjs
```

Optional browser smoke tests:

```bash
pip install playwright==1.57.0
python -m playwright install chromium
python scripts/test-ui.py
python scripts/test-course-library.py
```

Chromium tests cover English/Vietnamese/French switching, preservation of an in-progress attempt and XP, localized dialogs, missing-pack fallback, a mocked on-demand translation endpoint, review, import/restore dialog workflows and the existing responsive checks. `CHROMIUM_PATH` can select an installed browser; `REQUIN_SCREENSHOTS` can set the screenshot directory. Tests inline resources, mock browser storage and exclude external CDN assets. The provider is mocked: no API key, real billable AI call, production deployment, live microphone/TTS or real DOCX conversion has been verified.

## Updating an existing installation

Back up imported lessons and retain the same origin (scheme, hostname, port) for existing localStorage. Keep the repository's `.git` directory. Apply a reviewed Git patch or merge a tested feature branch. Keep any local modifications; do not replace the whole project directory. The original French archive and learning storage keys are unchanged. Commit:

```bash
git add -A
git commit -m "fix: improve learning stability and data protection"
git push origin main
```

A new repository can deploy with Settings → Pages → Deploy from a branch → main / (root). If you rename the repository or custom domain, check the deployment address; changing the origin may make old browser storage inaccessible. Exported JSON backs up imported lessons, not the entire learning history. If existing lesson JSON cannot be parsed, imports are blocked rather than overwriting it. Open Import lesson to download a backup of the original raw data before repairing it. A malformed saved quiz attempt is reset independently; XP, mastery and other valid attempts are retained.

## Previous features and limitations

Requin keeps the Ocean design system, accessible dialog and toast feedback, topic/date/CEFR archive filters, 16 original French lesson packs, balanced 530 questions, persisted quiz attempts, XP deduplication, spaced review, speaking recognition and Word/JSON import/export. The English course includes four starter lessons and accepts additional imported lessons. See `CHANGELOG.md` for previous updates. Learning progress stays on the local device; no user account or cloud synchronization is included.

## Release numbering

The internal prototypes through 3.4 became the first public release, 1.0.0. This maintenance release is 1.0.1. `VERSION` tracks public releases; locale catalogue versions and localStorage keys are independent compatibility identifiers and must not be renamed just to match a release. Existing locale packs remain valid for this release.
