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

## YouTube account connection (OAuth setup)

The publishing workspace can connect a Google account using the installed-app OAuth flow. The connection securely stores the refresh token with Electron/Windows secure storage and is used by the current resumable Long Recap upload workflow.

1. In [Google Cloud Console](https://console.cloud.google.com/), create or select a project and enable **YouTube Data API v3**.
2. Configure the OAuth consent screen. Add your Google account as a test user while the app is in Testing mode.
3. Create an OAuth client ID with application type **Desktop app**. Copy its Client ID and Client Secret.
4. Add these values to the repository-root `.env` file (never commit or share `.env`):
   ```dotenv
   GOOGLE_CLIENT_ID=your-desktop-oauth-client-id
   GOOGLE_CLIENT_SECRET=your-desktop-oauth-client-secret
   ```
5. Restart with `npm run start`, open a recap project, and use **Connect YouTube account** in the publishing panel. Sign in to the intended channel owner account and grant the YouTube upload permission.
6. The refresh token is encrypted with Electron/Windows secure storage before being saved in the local SQLite settings table. If secure storage is unavailable, the app refuses to save the token.

Disconnect removes the app's locally stored encrypted token; it does not revoke the app from the Google Account security page. OAuth setup alone does not mean a video has been uploaded. The next publishing stage must enforce current-video QC approval and resumable upload before reporting success.

## Local Myanmar narration (Nara Mini v1)

The project workspace includes an offline CPU narration stage using [Nara Mini v1](https://huggingface.co/YeeNyunn/nara-mini-v1), an Apache-2.0 Burmese/English TTS model with four preset voices (Shoon, Thazin, Ko Banyar, Htet Myat). Audio is generated locally as 24 kHz mono WAV; no narration text is sent to a cloud TTS API. First-time setup downloads the model and Python dependencies once.

### Windows setup (Command Prompt)

Nara's pinned `misaki==0.9.4` dependency does not support Python 3.14. Keep your existing Python installation unchanged and use Python 3.11 specifically for Nara.

1. Install Python 3.11 if it is not already installed. Check with:
   ```cmd
   py -3.11 --version
   ```
2. Install the Hugging Face download CLI and define the model directory:
   ```cmd
   py -3.11 -m pip install -U huggingface_hub
   set "MODEL=%APPDATA%\cs2-recap-studio\models\nara-mini-v1"
   ```
3. Download the model files. If `hf` is not on PATH, use the Scripts path shown here (adjust the Python folder if your installation differs):
   ```cmd
   "%APPDATA%\Python\Python311\Scripts\hf.exe" download YeeNyunn/nara-mini-v1 --local-dir "%MODEL%" --include "onnx/**" "frontend/**" "synthesize.py" "requirements.txt" "config.json" "LICENSE" "NOTICE"
   ```
   If Python 3.11 was installed for all users rather than the current user, locate `hf.exe` with `py -3.11 -c "import sys; print(sys.executable)"` and use the matching Python `Scripts\hf.exe`.
4. Install inference dependencies with the same Python 3.11 interpreter:
   ```cmd
   py -3.11 -m pip install -r "%MODEL%\requirements.txt"
   ```
5. Optional standalone smoke test:
   ```cmd
   py -3.11 "%MODEL%\synthesize.py" --voice shoon --text "မင်္ဂလာပါ။ ဒါက အသံစမ်းသပ်မှုပါ။" --output "%TEMP%\nara-test.wav" --threads 4
   dir "%TEMP%\nara-test.wav"
   ```
6. In the repository-root `.env`, set the Python 3.11 executable and model directory. Example for a per-user Python 3.11 installation:
   ```dotenv
   NARA_PYTHON=C:\Users\YOUR_USER\AppData\Local\Programs\Python\Python311\python.exe
   NARA_MODEL_DIR=
   NARA_CPU_THREADS=4
   ```
   Replace `YOUR_USER` with the Windows account folder name. Leaving `NARA_MODEL_DIR` blank uses the app's default `%APPDATA%\cs2-recap-studio\models\nara-mini-v1` directory.
7. Restart `npm run start`, open a project with a saved Myanmar script, select a voice, and click **Generate WAV narration**. Choose an output file when prompted; use **Play / Open WAV** to listen in the Windows default audio player.

Optional `.env` settings:
- `NARA_PYTHON`: Python executable (default: `python`; use the full Python 3.11 path on systems where Python 3.14 is the default).
- `NARA_MODEL_DIR`: model directory (default: `%APPDATA%/cs2-recap-studio/models/nara-mini-v1`).
- `NARA_CPU_THREADS`: CPU threads (default: 4; capped at 4 to avoid overwhelming the i5-8265U).

Actual speed and pronunciation depend on the PC and text; listen to the generated WAV and correct names/numbers before video production. The model's pronunciation/prosody can vary, especially with mixed Burmese/English text. Preserve the model's Apache-2.0 LICENSE and NOTICE if redistributing its weights or derivatives.

## Local FFmpeg video rendering

The project workspace can import still images and video clips that you own or are licensed to use, copy them into the local project media folder, and assemble a 1080p / 30 fps MP4 from the ordered timeline, generated Nara WAV narration, and Myanmar SRT subtitles. Each item can have a custom scene duration; duration 0 means Auto and shares the remaining narration time evenly. Video clips also support a source start/in-point in seconds. All-custom durations must add up to the narration length. Use the up/down controls to reorder items; short clips loop to fill their assigned scene. Supported still images: JPG, JPEG, PNG, WEBP, BMP. Supported video: MP4, MOV, M4V, MKV, WEBM, AVI. The renderer uses CPU-based H.264 (libx264) and AAC encoding; eligible Creative Commons moment clips are downloaded and added automatically, while standard-license/unverified footage remains metadata-only.

### Windows setup

1. Install the FFmpeg Essentials build from Windows Package Manager:
   ```cmd
   winget install "FFmpeg (Essentials Build)"
   ```
   The Gyan Essentials build includes both libass (subtitle filter) and libx264 (H.264 encoder). You can also download it from https://www.gyan.dev/ffmpeg/builds/; the FFmpeg download page links to this Windows build provider.
2. Add the folder containing ffmpeg.exe to the Windows PATH if the installer did not do so, then close and reopen Command Prompt before starting the app.
3. Alternatively, set FFMPEG_PATH in the repository-root .env to the full path of ffmpeg.exe, for example:
   ```dotenv
   FFMPEG_PATH=C:\\ffmpeg\\bin\\ffmpeg.exe
   ```
4. Restart npm run start. In a project, import owned/licensed still images and match clips, arrange the timeline with the up/down controls, confirm the narration WAV and SRT, then click Render MP4. The output location is selected in the save dialog and can be reopened from the project workspace.

The renderer supports an ordered mixed-media timeline of still images and user-imported video clips. Per-item video source in-points and scene durations are supported. Each scene can be assigned to one of the project's selected stories for editorial traceability; this association is saved locally and does not claim automatic footage verification. Choose Cut or Fade through black per scene. Automatic editorial finishing applies a restrained contrast/saturation grade, gentle Ken Burns motion to still images, and strips container metadata from the rendered MP4. These edits improve presentation and privacy; they do not grant reuse rights or prevent copyright claims. Gameplay is not automatically mirrored because that can reverse HUD/map information. Rendering may take substantial time on a CPU-only PC. Check the complete MP4, subtitle readability, media rights, audio, and factual accuracy manually before publishing.

## Automatic CS2 highlight source discovery

The Video assembly panel searches seven independent YouTube moment lanes: Clutch & Ace, Best Plays & Multi-kills, Comebacks & Big Rounds, WTF & Funny Moments, Fails & Whiffs, Player Reactions & Interviews, and Tournament Highlights. It prioritizes the YouTube Creative Commons search filter, falls back to general metadata only when no CC results exist, then checks each candidate's `status.license` through YouTube Data API v3.

Gemini analyzes public video candidates and extracts moment timestamps, regardless of the platform's Creative Commons label. The app automatically prepares `yt-dlp` `(YTDLP_PATH` or Python module auto-install)` and uses FFmpeg-backed section downloads to create short MP4 clips. Up to six clips / 120 seconds total are attached to their matching project stories and inserted into the actual mixed-media timeline. The app also generates original Myanmar editorial cards to fill narration gaps. The clips are stored under the project's local media folder and remain available when the project is reopened.

Public YouTube candidates are eligible for yt-dlp section downloads even when the platform labels them Standard YouTube license or does not expose a license field. The app marks every downloaded source as not cleared and requires the user's separate human copyright review before upload. If no eligible Creative Commons videos or timestamped moments are available, the app will not invent or silently substitute a gameplay clip. The project can still use its Myanmar editorial cards and manually imported media.

For downloaded clips, the app stores source title, channel, URL, license URL, and source time range. The YouTube upload workflow automatically appends a CC BY 3.0 attribution block with source links and an edited/trimmed notice for clips still present in the timeline. YouTube's Creative Commons label is a platform license signal, not a guarantee that every uploader owns all third-party material; review the source and attribution before publication. The final human QC rights check remains mandatory. Keep the upload Private until rights and the complete video have been checked.

The automatic visual treatment (gentle still-image motion, restrained colour grading, transitions, and metadata stripping) is for editorial quality and privacy. It is not a copyright workaround and cannot guarantee a claim-free upload. Gameplay is not automatically mirrored because that can reverse HUD/map information.

## Built-in CS2 source discovery

On first launch after this update, the app automatically adds a starter source pack to the existing Sources list without deleting or replacing any source the user already configured. The pack includes HLTV's public news RSS, Valve/Steam's Counter-Strike 2 app news feed, a community-maintained Counter-Strike news feed, and separate Google News RSS searches for CS2 esports, match results/events, roster moves, player/community coverage, and game updates. Active feeds are collected automatically at startup and then at the configured collection interval while the desktop app remains open. Google News is a discovery aggregator: scripts must cite the underlying publisher/article, not treat Google News itself as the original reporting source. Valve's feed is prioritized for official game-update claims.

## CS2 content discovery and Auto Produce

The project is intended to support several CS2 content formats, not only HLTV-style news: match highlights, clutch/ace plays, WTF moments, fails/whiffs, and player/community moments. The project workspace's **Find CS2 moments** action searches seven independent YouTube discovery lanes: Clutch & Ace, Best Plays & Multi-kills, Comebacks & Big Rounds, WTF & Funny Moments, Fails & Whiffs, Player Reactions & Interviews, and Tournament Highlights. It searches recent uploads (last 90 days), enriches results with video duration, view/like counts and tags, ranks candidates using a transparent heuristic (title keywords, recency, engagement and duration), caches each lane for 12 hours per project, and adds up to four moment candidates to that project's story list. Search prioritizes YouTube's Creative Commons search filter and falls back to general public-video metadata only when no CC results exist. YouTube video status is checked through the Data API; public videos are eligible for automatic yt-dlp media download, regardless of `status.license`; downloaded items are flagged for mandatory human copyright review. The top four candidates are sent one at a time to Gemini video understanding (agentic processing) to inspect the actual video and extract up to five timestamped gameplay/community moments per video. Successful analyses are cached by video ID and reused across projects. For eligible videos, the app automatically prepares `yt-dlp` through the configured `NARA_PYTHON` interpreter (or detects `YTDLP_PATH` / PATH), then downloads up to six short timestamp-selected clips per project run (maximum 120 seconds total) into the project media folder and inserts them as real video timeline items linked to their story. It uses FFmpeg section cutting, H.264-compatible MP4 remuxing, and the existing timeline renderer; progress is shown in the discovery panel. Standard-license or unverified public videos may be auto-downloaded for private editorial review and are not considered cleared for publication. `YTDLP_PATH` may be set in `.env` if yt-dlp is installed separately. YouTube's Creative Commons label is a platform license signal, not a guarantee that every uploader owns all third-party material; retain attribution and review the source before publication. To stay within the Gemini YouTube URL free-tier allowance, the app limits newly analyzed video duration to eight hours per UTC day; cached analyses do not consume a new video-analysis request. The script generator uses observed video analysis and estimated timestamps when available; if video analysis fails, it falls back to title/channel/date/description metadata and is explicitly instructed not to invent exact round events, player actions, scores, maps or reactions. Gemini YouTube URL analysis is a preview feature for public videos; see the [official video understanding documentation](https://ai.google.dev/gemini-api/docs/video-understanding) for current model support and limits. It labels these sections as **Moment**, separately from **သတင်း** sections. The visual-card generator recognizes both section types.

**Auto Produce Recap** first runs moment discovery, refreshes the project's combined news/moment story list, then runs Gemini Myanmar script → local Nara WAV and audio-timed SRT → story-based scene ordering → Long Recap MP4 render. If YouTube discovery is unavailable, it continues with the news already in the project. It downloads eligible Creative Commons gameplay moment clips directly into the timeline and also generates original Myanmar editorial cards to fill the narration gaps; imported timeline media remains optional. Outputs use non-interactive paths under the app's user-data `exports/project-<id>` folder. Moment discovery ranks recent YouTube candidates, then asks Gemini to inspect up to four public videos per run and return moment categories, descriptions, players where observable, confidence and approximate start/end seconds. Video analysis results are cached by video ID. Timestamp precision and event descriptions must be checked against the original video; eligible Creative Commons gameplay segments are automatically downloaded and inserted into the FFmpeg timeline, while standard-license or unverified sources remain link-only. The final video still goes through the existing QC and upload approval workflow.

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
- Myanmar SRT subtitle draft generated from the edited script; after Nara narration, cue timing is anchored to each synthesized WAV segment's measured duration, with proportional timing estimated inside each segment. SRT remains editable in the project workspace and exportable as UTF-8 .srt; listen through and manually correct cue boundaries before publishing
- Local Myanmar narration generation through Nara Mini v1 CPU/ONNX with four selectable voices; long scripts are chunked and merged into WAV, saved per project, and opened for human listening QC. Requires one-time local model/dependency setup
- Project media library for user-imported still images and video clips (copied into local project storage), with removal controls and persisted timeline ordering
- Multi-category CS2 YouTube discovery for Match Highlights, Clutch & Ace, WTF Moments, Fails/Whiffs, and Player/Community Moments; searches Creative Commons first, falls back to clearly marked rights-unverified results, and caches each category for 12 hours to reduce API quota use. Public YouTube clips are downloaded through yt-dlp and linked to their story; every clip remains pending human rights review until the user clears it.
- Automatic render finishing with gentle Ken Burns motion on stills, restrained colour grading, cut/fade transitions, and container metadata stripping; gameplay is not automatically mirrored because that can reverse HUD/map information
- Separate 1080×1920 (9:16) vertical Shorts MP4 export from a user-selected narration/timeline time range (5–180 seconds), with matching trimmed audio and time-shifted Myanmar subtitles; does not overwrite the Long Recap render
- CPU-based FFmpeg 1080p/30fps MP4 mixed-media timeline rendering using project narration WAV and Myanmar SRT subtitles burned in; saves output path to the project and supports reopening the rendered file; supports ordered story-linked scenes, per-scene source in-points and durations, cut/fade-through-black transitions, and Auto duration allocation
- Automatic RSS collection on app startup and at a configurable interval (default: 15 minutes); runs while the desktop app is open
- Collection run history and per-source error logging
- Persistent final-video QC checklist and approval gate tied to the exact rendered MP4; changing the render invalidates prior approval
- YouTube metadata draft editor for title, description, tags, and Private/Unlisted visibility, saved locally per project; Google OAuth and resumable Long Recap upload are implemented
- Dashboard shell for the planned analysis, narration, rendering, and review workflow

## Data location

The SQLite database is created automatically at:

- Windows: `%APPDATA%/cs2-recap-studio/data/cs2-recap-studio.sqlite`

The database is not stored in the repository folder.

## Important

The production pipeline is being implemented in stages. RSS / Atom collection, story triage, cross-source evidence review, Gemini Myanmar script drafting, Nara narration, SRT generation, mixed-media FFmpeg rendering, scene timing/transitions/story ordering, and a persistent human QC approval gate are implemented. Local triage and AI-generated scripts do not certify facts; a human must verify source claims and media rights. Subtitle cue boundaries inside WAV segments are estimated rather than word-level forced alignment.

YouTube OAuth, encrypted refresh-token storage, resumable Long Recap upload, upload progress, and local publish metadata are implemented. Upload is gated by the current MP4's six-item human QC approval and defaults to Private; Public visibility is not offered. Shorts are currently a separate vertical export only and are not uploaded by the Long Recap upload action. The project workspace now includes an Auto Produce Recap action that runs Gemini script generation, Nara WAV + audio-timed SRT, story-based scene ordering, and Long Recap rendering without intermediate save dialogs. Outputs are stored under the app's local user-data exports/project folder. It requires at least one selected news or moment story; original Myanmar editorial cards are also generated automatically to fill narration gaps alongside downloaded gameplay clips. Discovered YouTube links are saved as story evidence metadata; eligible Creative Commons timestamped segments are downloaded into the project media folder and inserted as real video timeline items. Automatic moment discovery from seven YouTube search lanes, Gemini video inspection for up to four candidates per project run, and AI-estimated timestamp extraction are implemented. Timestamps still require playback review; timestamped Creative Commons clips are automatically downloaded and inserted into the rendered timeline, while standard-license or unverified videos remain link-only. Story-aware automatic Short selection, CS2 demo parsing, independent automated fact verification, and word-level subtitle alignment are also not implemented. Shorts still require a selected start time and duration; scene transitions are not carried into the Short. Automatic collection runs only while the desktop app is open; Windows startup/background service support is not implemented.


## YouTube resumable upload

After connecting a Google account, save the project's title/description/tags, render the Long Recap MP4, complete all six QC checks, and approve that exact MP4. The Upload button remains disabled until those conditions are met; the main process checks them again immediately before starting. Upload uses YouTube Data API v3 resumable sessions in 8 MiB chunks. The session URL is encrypted with Electron safeStorage in the local SQLite settings so a retry can continue after a temporary interruption. The default visibility is Private; Unlisted is optional. Public uploads are not offered. A successful upload is reported only after YouTube returns the completed video resource and video ID. Shorts are not uploaded by this action.
