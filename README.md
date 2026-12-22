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

## Local Myanmar narration (Nara Mini v1)

The project workspace includes an offline CPU narration stage using [Nara Mini v1](https://huggingface.co/YeeNyunn/nara-mini-v1), an Apache-2.0 Burmese/English TTS model with four preset voices (Shoon, Thazin, Ko Banyar, Htet Myat). Audio is generated locally as 24 kHz mono WAV; no narration text is sent to a cloud TTS API. First-time setup downloads the model and Python dependencies once.

1. Install Python 3.10 or newer. The app calls `python` by default; set `NARA_PYTHON` in `.env` to the full path of another Python executable if needed.
2. Install the Hugging Face CLI:
   ```powershell
   python -m pip install -U huggingface_hub
   ```
3. Download Nara Mini v1 into the app's local model directory:
   ```powershell
   $model = "$env:APPDATA\cs2-recap-studio\models\nara-mini-v1"
   hf download YeeNyunn/nara-mini-v1 --local-dir $model --include "onnx/**" "frontend/**" "synthesize.py" "requirements.txt" "config.json" "LICENSE" "NOTICE"
   ```
4. Install its inference dependencies:
   ```powershell
   python -m pip install -r "$env:APPDATA\cs2-recap-studio\models\nara-mini-v1\requirements.txt"
   ```
5. In the app, open a project with a saved Myanmar script, select a voice, and click **Generate WAV narration**. Choose an output file when prompted; use **Play / Open WAV** to listen in the Windows default audio player.

Optional `.env` settings:
- `NARA_PYTHON`: Python executable (default: `python`).
- `NARA_MODEL_DIR`: model directory (default: `%APPDATA%/cs2-recap-studio/models/nara-mini-v1`).
- `NARA_CPU_THREADS`: CPU threads (default: 4; capped at 4 to avoid overwhelming the i5-8265U).

If Python 3.14 cannot install one of the model's dependencies, install Python 3.12 and set `NARA_PYTHON` to its full executable path, then install the requirements with that same interpreter. Actual speed and pronunciation depend on the PC and text; listen to the generated WAV and correct names/numbers before video production. The model's pronunciation/prosody can vary, especially with mixed Burmese/English text. Preserve the model's Apache-2.0 LICENSE and NOTICE if redistributing its weights or derivatives.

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
- Local Myanmar narration generation through Nara Mini v1 CPU/ONNX with four selectable voices; long scripts are chunked and merged into WAV, saved per project, and opened for human listening QC. Requires one-time local model/dependency setup
- Automatic RSS collection on app startup and at a configurable interval (default: 15 minutes); runs while the desktop app is open
- Collection run history and per-source error logging
- Dashboard shell for the planned analysis, narration, rendering, and review workflow

## Data location

The SQLite database is created automatically at:

- Windows: `%APPDATA%/cs2-recap-studio/data/cs2-recap-studio.sqlite`

The database is not stored in the repository folder.

## Important

The current dashboard is a foundation, not a completed automated video pipeline. The current automation foundation collects active RSS / Atom sources, groups duplicate URLs across sources, and applies a lightweight local keyword-based CS2 relevance/category/priority triage. This triage is a heuristic only; it does not verify facts or replace editorial review. CS2 demo parsing, full independent-source validation and fact checks, AI story selection, final editorial verification, narration-to-audio subtitle synchronization, FFmpeg rendering, the human QC queue, and YouTube publishing remain separate implementation stages. Publishing must remain approval-gated. Automatic collection runs only while the desktop app is open; Windows startup/background service support is not implemented yet.