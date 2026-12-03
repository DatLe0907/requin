# Changelog

## 1.1.0 — Learning Experience

- Add 20 original listening passages (16 French, 4 English), with 60 new questions and browser-generated audio. Preserve every reading-derived listening test and its identity.
- Add a language-scoped Mistake Notebook for checked incorrect answers; prioritise repeated errors and practise again without granting extra XP.
- Add daily unique-question targets (5/10/20/30) and Learning Insights from submitted quiz history. Existing data is retained; mistake and daily counts start with this release.
- Keep the existing vocabulary spaced-repetition schedule; link review to mistake practice.
- Extend the English, Vietnamese and French UI catalogues. Regenerate previously generated AI packs.

## 1.0.1 — Quality & Stability

- Protect existing personal lesson JSON from accidental overwrite if it is damaged; keep original backup accessible.
- Recover malformed quiz attempts individually, without resetting XP or mastery.
- Preserve full reading/listening passages containing dashes and bound speech chunks.
- Validate imported study language, CEFR and option length; synchronize the day label when the CEFR selection changes.
- Reduce repeated progress hashing and localization work for unchanged nodes.
- Expand static checks, add stability regressions, and include browser regression checks in CI.
- Preserve all built-in courses, lesson storage keys, UI catalogue version and the Ocean design system.

## 1.0.0 — Initial public release

The internal prototype 3.4 was published as Requin 1.0.0. Historical prototype notes follow for traceability.

### Prototype 3.4 — Course Library & Import Templates

- Added four original English starter lessons (B1, B2, C1, C2), all immediately available, and preserved the original French archive.
- Added dashboard learning paths, source tabs, lesson origin labels, and personal-library empty state.
- Added downloadable English/French DOCX examples and an in-app format guide.
- Recognize six explicit vocabulary headers, preserve authored examples, detect declared study language and validate the draft before preview; preserve legacy Word layouts.
- Localized new UI in English, Vietnamese and French. AI-generated locale packs need regeneration.
- Preserve existing learning/storage keys and date-based replacement semantics. Existing imports take precedence at matching dates.
- Verified static checks, learning/i18n regressions and Chromium UI. DOCX parser checked with OOXML-derived HTML fixtures; live CDN/TTS/microphone remain unverified.

## Prototype 3.3.0 — Lucide & Listening

- Standardized functional icon names and rendering using pinned Lucide SVG with local fallbacks; retained brand and flags.
- Added a dedicated listening workspace using existing reading passages and browser text-to-speech, with speed selection, optional transcript and quiz.
- Added separate listening attempts, history, mastery and first-correct XP while keeping the original lesson-completion denominator.
- Updated EN/VI/FR locale catalogue and regression tests. Previously generated AI packs need regeneration.
- Live CDN and actual TTS remain unverified; isolated Chromium tests exercise fallback icons and simulated speech.

## Prototype 3.2.0 — Requin / Multilingual Experience

- Rebranded the app as Requin Language Studio; default interface is English.
- Added independent, persisted interface locale and bundled English/Vietnamese/French packs.
- Added a versioned English UI catalogue, localized dialogs, feedback, controls and accessibility labels, and preserved authored lesson content.
- Added validated AI locale generation for seven additional languages, a manual GitHub Actions workflow, and an optional server-side on-demand translation API with a fixed catalogue, persistent cache and generation cap.
- Preserved lesson archive, learning data, study language, quiz state and XP.
- Verified the new locale switch, missing-pack fallback and mock AI requests. Real API calls and deployment remain unverified.

## Prototype 3.1.0 — Unified Feedback

- Unified all app-owned dialog, toast, confirmation and inline feedback styles with Ocean Language Studio tokens and both language themes.
- Replaced browser alert/confirm calls, added confirmation before deleting imported lessons, and preserved cancel semantics.
- Added shared focus management, keyboard dismissal, background locking, nested confirmations, semantic notice tones and toast queue.
- Restyled quick quiz, guide, Word import, JSON restore, quiz results and audio/speaking status.
- Guarded stale asynchronous Word imports, and added Chromium regression coverage for the new feedback flows.
- Preserved learning data, XP rules, progress and browser-local storage keys. Actual microphone, TTS and live DOCX parsing with CDN remain unverified.

## Prototype 3.0.0 — Ocean Language Studio

- Rebuilt all screens with a new visual system, single sidebar, dedicated dashboard, lesson library, review screen and responsive learning workspace.
- Added original local SVG brand and ocean artwork, simplified bilingual title layout and reduced visual clutter.
- Preserved the v2 quiz engine, built-in lesson data, storage keys, XP rules, speech services and validation.
- Added cross-lesson overview of due studied vocabulary, per-card touch/keyboard meaning reveal and UI smoke tests.
- Replaced legacy CSS with six readable stylesheets; removed the floating mascot bubble while retaining its quick quiz and guide dialog.
- Verified Node regression tests and isolated Chromium UI smoke tests; live CDN, microphone, TTS and actual DOCX import remain unverified.

## Prototype 2.0.0

### Fixed
- Balanced 530 built-in answer keys and corrected a duplicate distractor.
- Persisted answers and feedback across quiz modes, navigation and page reload.
- Prevented repeated rewards when rechecking, submitting, retrying or toggling cards.
- Used vocabulary, grammar and reading mastery for lesson completion and mascot navigation.
- Rejected incomplete answer sheets, malformed JSON and unsafe text rendering.
- Restored bundled lessons when a same-date imported replacement is removed.

### Added
- Shared quiz engine and versioned learning state.
- Per-lesson quiz history and separate speaking practice count.
- Basic per-lesson spaced review schedule.
- Automated regression tests in GitHub Actions.

### Compatibility
- Keeps static GitHub Pages deployment and existing browser-local lessons, learned cards and XP total. Historical quiz outcomes from earlier versions cannot be reconstructed.
