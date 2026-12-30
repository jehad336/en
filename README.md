# TalkHop | توك هَب

منصة تفاعلية لتأسيس اللغة الإنجليزية للأطفال، بأربعة عوالم و20 درسًا وألعاب تعليمية ونطق الكلمات وتتبع الحروف.

**Live demo:** https://jehad336.github.io/en/

## Local development

Requires Node.js 22.13+ (SQLite support; Node.js 24 recommended).

```bash
npm test
npm run build
npm run dev
```

Open http://localhost:4173. The preview uses an in-memory SQLite database; anonymous progress remains in browser storage.

## Project structure

- `web/` — interface (`app.js`, `extra.css`), curriculum, logo, characters and icons (`pals.js`), fonts and audio
- `worker/` — backend API
- `drizzle/` — database schema and migrations
- `tests/` — local preview and smoke tests
- `build.mjs` — builds the deployable Worker

## Audio

`web/audio/` holds one MP3 per spoken word, generated with the SVOX Pico British English voice. To use a teacher's voice, replace a file and keep its name.

## The course

The site accompanies a four-week classroom course: each world is one week, and lessons marked `bonus` are extra. Course details, fees and the WhatsApp number are in `COURSE` in `web/curriculum.js` and appear on the page `#course`, which can be shared directly.

`web/strokes.js` (from `tools/make-strokes.mjs`) holds the writing order of every letter, used by both the tracing screen and the workbooks.

## Brand

Name: TalkHop | توك هَب. Tagline: إنجليزيتي تبدأ هنا. Children choose who accompanies them: Hiba, Aknan or Alphino the fox. `node tools/make-brand.mjs` redraws the icon and the sharing picture. Saved-progress keys keep the old `alphino-` names on purpose.

## Fonts

Baloo Bhaijaan 2, Andika and Noto Emoji (workbook drawings), all under the SIL Open Font License 1.1.

## Adding a lesson

1. Append it to the end of `L` in `web/curriculum.js` (its position is its saved ID; never reorder), and place that ID in `ORDER`. Add its sticker to `STICKERS` in `web/app.js`.
2. Add its answer key and card count to `worker/api.mjs`.
3. Run `python3 tools/make-audio.py` to record the new words (see the file for what it needs).
4. Run `node tools/make-workbook.mjs` to reprint the weekly workbooks (needs Playwright).
5. Run `npm test`: it fails if a recording is missing or the interface and the backend disagree.

Quizzes mix written questions with ones generated from the cards. `g:'meaning'` limits generation to translation questions; `g:'none'` turns it off.

## Deployment

Every push to `main` runs the tests and publishes the site to GitHub Pages (`.github/workflows/pages.yml`). One-time setup: **Settings → Pages → Source → GitHub Actions**.

The published site is static (`npm run build:pages`). All lessons and games work, and progress is saved in the browser on each device.

### Optional account backend

`npm run build` also produces a Worker (`dist/server/index.js`) with an account API, which needs a D1 binding named `DB`. GitHub Pages does not use it.

The account API trusts identity headers set by an authentication gateway. **Do not expose it without a trusted authentication layer that strips untrusted incoming headers and injects verified identity.** Admin and teacher access are intentionally disabled in this version. No student data, credentials or environment secrets are included.
