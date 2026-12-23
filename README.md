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

## Theme-first video recap workflow\n\nChoose one daily theme in the project workspace (Pro Player Moments, Public Match WTF, Tournament Recap, Clutch/Ace, or Community Mix). Discovery searches within that theme, selects one title-matched public video, downloads the full source locally (up to 30 minutes / 500 MB), uploads it to Gemini Files API for visual and audio analysis, and only attaches a recap story when Gemini confirms the video is CS2, fits the theme, and returns usable moments. If YouTube has no candidate, Twitch is used as a fallback candidate. The downloaded analysis copy is deleted after analysis; selected moment segments are separately downloaded for the editing timeline. A metadata-only title match is never promoted into the recap story. Human review remains required before publishing.\n\n## Gemini recap script setup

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

The project workspace can import still images and video clips that you own or are licensed to use, copy them into the local project media folder, and assemble a 1080p / 30 fps MP4 from the ordered timeline, generated Nara WAV narration, and Myanmar SRT subtitles. Each item can have a custom scene duration; duration 0 means Auto and shares the remaining narration time evenly. Video clips also support a source start/in-point in seconds. All-custom durations must add up to the narration length. Use the up/down controls to reorder items; short clips loop to fill their assigned scene. Supported still images: JPG, JPEG, PNG, WEBP, BMP. Supported video: MP4, MOV, M4V, MKV, WEBM, AVI. The renderer uses CPU-based H.264 (libx264) and AAC encoding; publicly accessible moment clips may be downloaded for private editorial review; all footage remains uncleared until human QC.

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

The renderer supports an ordered mixed-media timeline of downloaded public video clips and user-imported video clips or still images. Per-item video source in-points and scene durations are supported. Each scene can be assigned to one of the project's selected stories for editorial traceability; this association is saved locally and does not claim automatic footage verification. Choose Cut or Fade through black per scene. Automatic editorial finishing applies a restrained contrast/saturation grade, gentle Ken Burns motion to still images, and strips container metadata from the rendered MP4. These edits improve presentation and privacy; they do not grant reuse rights or prevent copyright claims. Gameplay is not automatically mirrored because that can reverse HUD/map information. Rendering may take substantial time on a CPU-only PC. Check the complete MP4, subtitle readability, media rights, audio, and factual accuracy manually before publishing.

## Automatic public video discovery and media ingestion

The moment discovery pipeline currently searches two public-video platforms:

- **YouTube:** seven independent CS2 search lanes (Clutch/Ace, Best Plays/Multi-kills, Comebacks/Big Rounds, WTF/Funny, Fails/Whiffs, Player Reactions/Interviews, Tournament Highlights). The app searches Creative Commons and general public metadata, merges duplicates, enriches public results with the YouTube Data API, and asks Gemini to inspect up to four leading public YouTube videos per run for timestamped moments.
- **Twitch:** Twitch Helix app authentication searches the Counter-Strike game category and retrieves recent public clips. Clips are matched using game category, title/caption metadata, creator and engagement. Twitch clips are **not visually analyzed by Gemini** in this implementation; the app treats the clip itself as a candidate moment and clearly labels it as metadata-only until a person checks the clip.
- **Reddit:** public CS2 community posts in r/GlobalOffensive and r/cs2 are searched for Reddit-hosted video posts. Only posts with an accessible Reddit video and a usable 6–30 second duration become automatic clip candidates. Reddit posts are matched by title/community metadata, not visual AI analysis; the original video must be checked manually.

Candidates are ranked by an editorial heuristic, not verified as facts. Up to 18 selected moment clips per run are downloaded with third-party `yt-dlp` and cut/remuxed by FFmpeg into the project's real media timeline. Current per-run intake is capped at 18 clips / 540 seconds total to keep the CPU-only rendering workload manageable; each selected segment is between 6 and 45 seconds. Publicly accessible media may be downloaded regardless of the platform's license label for private editorial review; the app never claims that a source is copyright-cleared. Every downloaded source is marked **Not reviewed — human copyright QC required**. Do not upload until the actual source, reuse permissions, visual content, and attribution have been checked.

`yt-dlp` is detected from `YTDLP_PATH`, PATH, or Python and can be auto-installed by the app. FFmpeg performs section cutting and MP4 remuxing. This does not bypass private, DRM-protected, subscription-only, or other access-controlled content. YouTube and Twitch API credentials are used for discovery; Reddit public JSON search currently requires no app credentials. These credentials do not grant rights to reuse media.

### Twitch setup

1. Create an application in the [Twitch Developer Console](https://dev.twitch.tv/console/apps).
2. Copy its Client ID and Client Secret into the repository-root `.env`:
   ```dotenv
   TWITCH_CLIENT_ID=your-twitch-client-id
   TWITCH_CLIENT_SECRET=your-twitch-client-secret
   ```
3. Keep the credentials private and restart `npm run start`.
4. The app obtains an app access token using the client-credentials flow and searches public Counter-Strike clips through Twitch Helix. No Twitch account login is required for this public clip discovery.

Twitch public clip titles/captions are only matching signals. The actual gameplay event, clip context, and rights still require human review.

## Built-in CS2 source discovery

On first launch after this update, the app automatically adds a starter source pack to the existing Sources list without deleting or replacing any source the user already configured. The pack includes HLTV's public news RSS, Valve/Steam's Counter-Strike 2 app news feed, a community-maintained Counter-Strike news feed, and separate Google News RSS searches for CS2 esports, match results/events, roster moves, player/community coverage, game updates, ESL/IEM, BLAST Premier, PGL, FACEIT, and notable public clips/highlights. Active feeds are collected automatically at startup and then at the configured collection interval while the desktop app remains open. Google News is a discovery aggregator: scripts must cite the underlying publisher/article, not treat Google News itself as the original reporting source. Valve's feed is prioritized for official game-update claims.

## CS2 content discovery and Auto Produce

The app combines the existing news-feed sources (HLTV, Valve/Steam, community Counter-Strike RSS, and Google News RSS queries) with public video discovery. YouTube, Twitch, and Reddit are currently supported for automatic moment discovery. YouTube videos are inspected by Gemini for timestamped moments; Twitch clips are selected using game category and title/caption metadata; Reddit-hosted videos are discovered from CS2 community posts and matched using post title/community metadata. Twitch and Reddit candidates are not visually inspected by Gemini in this implementation. The discovery UI identifies the platform and the kind of analysis performed.

**Auto Produce Recap** runs moment discovery, downloads eligible public video clips into the actual project timeline, refreshes the project's combined news/moment story list, generates the Myanmar script with Gemini, creates local Nara WAV narration and audio-timed SRT, arranges scenes, and renders the Long Recap MP4. YouTube timestamped segments and full Twitch clips are downloaded with yt-dlp and remuxed/cut with FFmpeg. The app no longer generates PNG editorial cards or uses them as a substitute for missing footage. Auto Produce stops with a visible error if no real video clips are available; manual still-image import remains optional.

The pipeline is designed to expand to additional platforms. Other useful sources include Kick, TikTok, and Rumble; these are not yet integrated as automatic discovery providers in this build. A public URL being discoverable does not mean its media is downloadable or reusable. The app does not attempt to bypass private, DRM, subscription-only, or access-controlled media. All downloaded media remains pending human copyright and content QC before upload.

Current discovery is not literally an index of every video on the internet: API search limits, recency windows, platform quotas, available metadata, and per-run candidate limits apply. The app should report failed or unavailable sources rather than imply complete coverage. Moment scores are ranking heuristics, not independent verification. Timestamp accuracy, the actual event, names, match facts, and rights must be checked against the original source.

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
- Multi-platform CS2 moment discovery across seven YouTube search lanes, Twitch public Counter-Strike clips, and Reddit-hosted CS2 community videos; Gemini visually inspects up to four YouTube candidates per run, while Twitch/Reddit use clearly labeled title/category metadata matching. Public accessible candidates are downloaded through yt-dlp and cut with FFmpeg into the timeline; all media remain pending human rights review.
- Automatic render finishing with gentle Ken Burns motion on stills, restrained colour grading, cut/fade transitions, and container metadata stripping; gameplay is not automatically mirrored because that can reverse HUD/map information
- Separate 1080×1920 (9:16) vertical Shorts MP4 export from a user-selected narration/timeline time range (5–180 seconds), with matching trimmed audio and time-shifted Myanmar subtitles; does not overwrite the Long Recap render
- CPU-based FFmpeg 1080p/30fps MP4 mixed-media timeline rendering using project narration WAV and Myanmar SRT subtitles burned in; saves output path to the project and supports reopening the rendered file; supports ordered story-linked scenes, per-scene source in-points and durations, cut/fade-through-black transitions, and Auto duration allocation
- Automatic RSS collection on app startup and at a configurable interval (default: 15 minutes); runs while the desktop app is open
- Collection run history and per-source error logging
- Persistent final-video QC checklist and approval gate tied to the exact rendered MP4; changing the render invalidates prior approval
- YouTube metadata draft editor for title, description, tags, and Private/Unlisted visibility, saved locally per project; Google OAuth and resumable Long Recap upload are implemented
- Dashboard shell for the planned analysis, narration, rendering, and review workflow

## Survival & Punishment Audit pipeline

The default production direction is now **CS2 Survival & Punishment Audit**. It is integrated into the existing Electron/Node application; start it with `npm run start` as before. The existing news recap path remains available as a legacy workflow and existing project data is preserved.

### Source discovery

Choose the Survival & Punishment Audit theme and run **Harvest CS2 source pool**, or click **Produce Survival Audit** (it harvests automatically before production). This is a backlog workflow rather than a one-query/one-episode search:
- YouTube Data API searches fail-signals such as `throw`, `biggest whiff`, `1v5 fail`, `teamkill`, `overtime choke`, `silver moments`, `economy mistake`, `overpeek`, and `bad peek`. Survival searches are not restricted to the last 180 days and request up to 25 results per query category.
- Twitch Helix harvests a rolling 35-day window using five API-safe seven-day requests, prioritizing 15–45 second clips whose titles contain fail/throw/choke/whiff/teamkill/misplay signals. If a title has no signal it remains a lower-priority candidate for Gemini to judge.
- Reddit searches five CS2 community fail-signal query groups over the last month and keeps 15–45 second hosted videos where the public JSON endpoint permits access.

Every discovered candidate is merged by `clip_id` into a persistent per-project `sources_pool.json` under Electron's userData media folder. Its status is `queued`, `audited`, `rejected`, or `used`; reruns preserve these states and do not re-analyze used, audited, or explicitly rejected candidates; transient failures remain queued for retry. The repository-root `sources_pool.json` is only the schema template. The UI reports queue counts.

For Survival Audit, Gemini analysis no longer stops after the first successful video: it can inspect up to 10 YouTube and 8 Twitch candidates per harvest run, then download timestamped 6–45 second moments from eligible full videos. The audit stage scans a backlog of up to 40 downloaded/imported clips and stops after it finds 3 valid cases for dry-run or 6 for a full episode. Valid cases move to `audited`; explicit visual/schema rejection moves them to `rejected`; successfully rendered cases move to `used`. Temporary API/network failures remain queued for retry.

Search results and titles are only candidate signals, not proof. Every downloaded clip is inspected again by Gemini Vision using a six-frame timestamped contact sheet. Metadata-only Twitch/Reddit matching is not treated as visual verification. Full-video analysis can extract round/moment windows from longer public VODs; the resulting 6–45 second segments are downloaded as real video files. No generated stills are substituted for missing gameplay.

### Case audit and production

Each case is keyed by its clip ID and source-file fingerprint. Completed Gemini audits and Nara WAV segments are cached locally; unchanged clips/segments are skipped on reruns. The audit JSON validates timestamp ordering, clip duration, survival percentages (0–100 or `null`), punishment score (0–100), and verdict tags. Illegible HUD/HP/economy values must remain unknown; the model is explicitly told not to guess.

Each case contains:
1. Gameplay lead-in and a freeze frame before the mistake.
2. Survival meter (or UNKNOWN when the HUD does not support a reliable value).
3. Mistake and immediate outcome, with optional slow motion.
4. Punishment Score and verdict card.
5. Three Burmese narration segments (`hook`, `freeze_analysis`, `punishment`) synthesized by the existing local Hugging Face Nara Mini Python bridge.

The editable root `glossary.json` locks common CS2 terms and player-name spellings before TTS. `config/survival-render-presets.json` controls CPU render settings, crop and masks. The default `clean_gameplay` preset preserves the complete HUD. The optional sponsor-strip preset must be checked against the HUD before use. Rendering remains CPU-first (maximum four threads by default), H.264/AAC, with Myanmar subtitles in safe margins.

A full episode requires at least six usable cases and an assembled timeline between 8 and 12 minutes, including the cold open. The final MP4 duration is checked with ffprobe; if the cases do not meet that target, the full render is stopped instead of padding with fake footage or pretending the duration is valid.

### First verification: 3-clip dry run

1. Pull the latest repository changes and install dependencies if needed:
   ```cmd
   git pull
   npm install
   npm run start
   ```
2. Open an existing project (or create one), select **Survival & Punishment Audit**, keep **Clean gameplay · keep HUD**, and choose the Nara voice.
3. Click **3-clip Dry Run**. It searches public sources, downloads/reuses three clips, audits them, synthesizes the three narration sections per case, renders freeze/survival/punishment cards, and assembles a short preview.
4. Watch the complete preview. Check the freeze timing, whether the HUD remains visible, the Survival value (including UNKNOWN cases), punishment card, Burmese voice/subtitles, and CPU render stability.

The dry run is a technical preview, not an 8–12 minute episode and not a rights approval. Review the original source and usage rights manually before any upload. The existing YouTube QC approval gate remains in place.

## Data location

The SQLite database is created automatically at:

- Windows: `%APPDATA%/cs2-recap-studio/data/cs2-recap-studio.sqlite`

The database is not stored in the repository folder.

## Important

The production pipeline is being implemented in stages. RSS / Atom collection, story triage, cross-source evidence review, Gemini Myanmar script drafting, Nara narration, SRT generation, mixed-media FFmpeg rendering, scene timing/transitions/story ordering, and a persistent human QC approval gate are implemented. Local triage and AI-generated scripts do not certify facts; a human must verify source claims and media rights. Subtitle cue boundaries inside WAV segments are estimated rather than word-level forced alignment.

YouTube OAuth, encrypted refresh-token storage, resumable Long Recap upload, upload progress, and local publish metadata are implemented. Upload is gated by the current MP4's six-item human QC approval and defaults to Private; Public visibility is not offered. Shorts are currently a separate vertical export only and are not uploaded by the Long Recap upload action. The project workspace includes an Auto Produce Recap action that runs moment discovery, real video clip downloads, Gemini script generation, Nara WAV + audio-timed SRT, scene ordering, and Long Recap rendering without intermediate save dialogs. Outputs are stored under the app's local user-data exports/project folder. Auto Produce requires at least one real video clip in the timeline and no longer creates PNG editorial cards. Discovered YouTube, Twitch, and Reddit links are saved as story evidence metadata; selected public accessible timestamped segments are downloaded into the project media folder and inserted as real video timeline items. Automatic moment discovery from seven YouTube search lanes, Twitch public clips, and Reddit-hosted community videos is implemented. Gemini video inspection is used for up to four YouTube candidates per project run; Twitch and Reddit candidates use metadata/title matching only and require visual review. Timestamps still require playback review; all downloaded media remain pending human copyright QC. Story-aware automatic Short selection, CS2 demo parsing, independent automated fact verification, and word-level subtitle alignment are also not implemented. Shorts still require a selected start time and duration; scene transitions are not carried into the Short. Automatic collection runs only while the desktop app is open; Windows startup/background service support is not implemented.


## YouTube resumable upload

After connecting a Google account, save the project's title/description/tags, render the Long Recap MP4, complete all six QC checks, and approve that exact MP4. The Upload button remains disabled until those conditions are met; the main process checks them again immediately before starting. Upload uses YouTube Data API v3 resumable sessions in 8 MiB chunks. The session URL is encrypted with Electron safeStorage in the local SQLite settings so a retry can continue after a temporary interruption. The default visibility is Private; Unlisted is optional. Public uploads are not offered. A successful upload is reported only after YouTube returns the completed video resource and video ID. Shorts are not uploaded by this action.
