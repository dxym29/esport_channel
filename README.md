# CS2 Recap Studio

A local-first Windows desktop workspace for producing CS2 esports recaps.

## Development setup

Requirements:
- Node.js 22 LTS or newer
- npm
- Git

```bash
git clone https://github.com/dxym29/esport_channel.git
cd esport_channel
npm install
npm run start
```

`npm run start` launches the Vite development server and opens the Electron desktop window. This repository currently targets development mode only; there is intentionally no EXE packaging or distribution script.

## Gemini recap script setup

1. Copy `.env.example` to a new file named `.env` in the repository root.
2. Open `.env` and paste your Google AI Studio API key into `GEMINI_API_KEY`.
3. Keep `.env` private. It is ignored by Git and must never be committed or shared.
4. Run `npm run start`, open a recap project, and choose **Generate with Gemini**.

Default model: `gemini-3.8-flash`. You can change it with `GEMINI_MODEL`. If a request fails with a retryable model/service error (such as an unavailable model endpoint, rate limit, server error, or timeout), the app automatically tries `gemini-3.6-flash`, then `gemini-3.1-flash-lite`, then `gemini-3.5-flash-lite`. The order can be changed with the comma-separated `GEMINI_FALLBACK_MODELS` setting. Authentication/configuration errors (such as an invalid API key) stop immediately rather than retrying every model. The UI reports which model completed generation. The script generator sends cleaned source article text to Gemini, requests structured JSON, and saves the Burmese narration and linked source references in the existing local SQLite database. Stories without usable source text are excluded; reported claims must remain attributed and all generated scripts still require human fact-check and QC.

The Gemini API call is made directly from the Electron main process over HTTPS. The API key is sent in the request header and is not stored in the SQLite database or renderer UI. API usage may incur charges or be subject to free-tier limits under your Google AI Studio account; check your account's current usage and billing before repeated generation.

## Current foundation

- Electron main process with isolated renderer and preload bridge
- React + Vite desktop UI
- Local SQLite database stored in Electron's user data directory
- Initial project creation and listing
- Persistent RSS / Atom source library with duplicate-safe local collection
- Cross-source story inbox with canonical URL deduplication
- Local CS2 relevance triage, story category, priority score, confidence, and review filters
- Cross-source evidence triage with bounded full-article retrieval (up to 8 article pages per manual research run), readable-text extraction, cautious score-candidate extraction, and disagreement flags; it does not certify facts; expandable per-story evidence panel shows each linked source, full-article/RSS-only/failure status, publication date, and a short excerpt
- Local editorial shortlist ranks eligible CS2 stories by relevance, priority, source count, retrieved article evidence, and recency; selected stories can be grouped into a persistent recap project and viewed in its workspace
- Gemini-powered Myanmar recap script generation from cleaned full-article/RSS evidence; requests structured JSON, filters stories without usable source text, keeps reported claims attributed, and saves editable narration plus linked source references in local SQLite. AI output is still an unverified draft and requires human fact-check/QC
- Estimated-timing Myanmar SRT subtitle draft generated from the edited script, editable in the project workspace and exportable as UTF-8 .srt. Timing is provisional and must be synchronized to final narration audio
- Automatic RSS collection on app startup and at a configurable interval (default: 15 minutes); runs while the desktop app is open
- Collection run history and per-source error logging
- Dashboard shell for the planned analysis, narration, rendering, and review workflow

## Data location

The SQLite database is created automatically at:

- Windows: `%APPDATA%/cs2-recap-studio/data/cs2-recap-studio.sqlite`

The database is not stored in the repository folder.

## Important

The current dashboard is a foundation, not a completed automated video pipeline. The current automation foundation collects active RSS / Atom sources, groups duplicate URLs across sources, and applies a lightweight local keyword-based CS2 relevance/category/priority triage. This triage is a heuristic only; it does not verify facts or replace editorial review. CS2 demo parsing, full independent-source validation and fact checks, AI story selection, final editorial verification, Myanmar TTS, FFmpeg rendering, the human QC queue, and YouTube publishing remain separate implementation stages. Publishing must remain approval-gated. Automatic collection runs only while the desktop app is open; Windows startup/background service support is not implemented yet.