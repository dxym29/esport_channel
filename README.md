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

## Current foundation

- Electron main process with isolated renderer and preload bridge
- React + Vite desktop UI
- Local SQLite database stored in Electron's user data directory
- Initial project creation and listing
- Dashboard shell for the planned collection, analysis, narration, rendering, and review workflow

## Data location

The SQLite database is created automatically at:

- Windows: `%APPDATA%/cs2-recap-studio/data/cs2-recap-studio.sqlite`

The database is not stored in the repository folder.

## Important

The current dashboard is a foundation, not a completed automated video pipeline. Source collection, CS2 demo parsing, AI scripting, Myanmar TTS, FFmpeg rendering, review, and YouTube publishing will be implemented as separate stages. Publishing must remain approval-gated.