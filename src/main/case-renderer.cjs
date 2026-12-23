"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

function run(executable, args, timeoutMs = 60 * 60 * 1000, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, { windowsHide: true, ...(cwd ? { cwd } : {}) });
    let stderr = "";
    let stdout = "";
    const timer = setTimeout(() => { child.kill(); finish(new Error("FFmpeg case render timed out.")); }, timeoutMs);
    let settled = false;
    function finish(error) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      error ? reject(error) : resolve({ stdout: stdout.trim(), stderr: stderr.trim() });
    }
    child.stdout.on("data", chunk => { stdout = (stdout + chunk.toString()).slice(-8000); });
    child.stderr.on("data", chunk => { stderr = (stderr + chunk.toString()).slice(-8000); });
    child.on("error", error => finish(error));
    child.on("close", code => code === 0 ? finish() : finish(new Error("FFmpeg failed: " + (stderr || "exit " + code))));
  });
}

function quoteDrawtext(value) {
  return String(value || "").replace(/\\/g, "\\\\").replace(/:/g, "\\:").replace(/'/g, "\\'").replace(/,/g, "\\,").replace(/\[/g, "\\[").replace(/\]/g, "\\]").replace(/;/g, "\\;");
}

function videoBaseFilter(preset) {
  const width = Math.max(640, Math.min(1920, Number(preset.width) || 1920));
  const height = Math.max(360, Math.min(1080, Number(preset.height) || 1080));
  let filters = "";
  const crop = preset.crop;
  if (crop && [crop.x, crop.y, crop.width, crop.height].every(value => Number.isFinite(Number(value)))) {
    const x = Math.max(0, Math.min(0.8, Number(crop.x)));
    const y = Math.max(0, Math.min(0.8, Number(crop.y)));
    const w = Math.max(0.2, Math.min(1 - x, Number(crop.width)));
    const h = Math.max(0.2, Math.min(1 - y, Number(crop.height)));
    filters += "crop=iw*" + w + ":ih*" + h + ":iw*" + x + ":ih*" + y + ",";
  }
  filters += "scale=" + width + ":" + height + ":force_original_aspect_ratio=increase,crop=" + width + ":" + height + ",setsar=1,fps=" + Math.max(24, Math.min(60, Number(preset.fps) || 30));
  for (const mask of Array.isArray(preset.masks) ? preset.masks : []) {
    if (!mask || mask.enabled !== true) continue;
    const x = Math.max(0, Math.min(1, Number(mask.x) || 0));
    const y = Math.max(0, Math.min(1, Number(mask.y) || 0));
    const w = Math.max(0, Math.min(1 - x, Number(mask.width) || 0));
    const h = Math.max(0, Math.min(1 - y, Number(mask.height) || 0));
    if (w > 0 && h > 0) filters += ",drawbox=x=iw*" + x + ":y=ih*" + y + ":w=iw*" + w + ":h=ih*" + h + ":color=black:t=fill";
  }
  return filters;
}

async function renderSurvivalIntro({ ffmpeg, outputPath, preset = {} }) {
  const width = Number(preset.width) || 1920;
  const height = Number(preset.height) || 1080;
  const fps = Number(preset.fps) || 30;
  const args = [
    "-hide_banner", "-y",
    "-f", "lavfi", "-i", "color=c=0x101722:s=" + width + "x" + height + ":r=" + fps + ":d=4",
    "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000:d=4",
    "-vf", "drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='CS2 SURVIVAL AUDIT':fontcolor=white:fontsize=72:x=(w-text_w)/2:y=h*0.38,drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='EVERY DECISION HAS A COST':fontcolor=yellow:fontsize=36:x=(w-text_w)/2:y=h*0.53",
    "-t", "4", "-c:v", "libx264", "-preset", String(preset.preset || "veryfast"), "-crf", String(preset.crf || 24),
    "-threads", String(Math.max(1, Math.min(4, Number(preset.threads) || 4))), "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-map_metadata", "-1", outputPath
  ];
  await run(ffmpeg, args, 120000);
  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size < 20000) throw new Error("Could not render the Survival Audit cold open.");
  return outputPath;
}

async function renderSurvivalCase({ ffmpeg, clipPath, audit, narrationPath, audioDurationSeconds = 0, outputPath, workDir, preset = {} }) {
  if (!fs.existsSync(clipPath) || !fs.existsSync(narrationPath)) throw new Error("Case media or narration file is missing.");
  fs.mkdirSync(workDir, { recursive: true });
  const freezePath = path.join(workDir, "freeze.png");
  const freezeAt = Math.max(0, Number(audit.freeze_timestamp_sec));
  const mistakeAt = Math.max(freezeAt + 0.1, Number(audit.mistake_timestamp_sec));
  const endAt = Math.max(mistakeAt + 0.1, Number(audit.end_timestamp_sec));
  const hold = Math.max(1.5, Math.min(6, Number(preset.freeze_card_seconds) || 2.8));
  const slow = preset.slow_motion_enabled === false ? 1 : Math.max(0.25, Math.min(1, Number(preset.slow_motion_factor) || 0.5));
  const base = videoBaseFilter(preset);
  const width = Number(preset.width) || 1920;
  const height = Number(preset.height) || 1080;
  const freezeLabel = audit.survival_before_pct == null ? "SURVIVAL: UNKNOWN" : "SURVIVAL: " + audit.survival_before_pct + "%";
  const survivalBar = audit.survival_before_pct == null ? "" : ",drawbox=x=iw*0.25:y=ih*0.91:w=iw*0.5:h=ih*0.025:color=white@0.25:t=fill,drawbox=x=iw*0.25:y=ih*0.91:w=iw*0.5*" + (Math.max(0, Math.min(100, Number(audit.survival_before_pct))) / 100) + ":h=ih*0.025:color=0x35d07f:t=fill";
  const punishment = "PUNISHMENT SCORE: " + audit.punishment_score + "/100";
  const verdict = String(audit.verdict_tag || "UNKNOWN") + " · " + (audit.survival_after_pct == null ? "AFTER UNKNOWN" : "AFTER " + audit.survival_after_pct + "%");
  await run(ffmpeg, ["-hide_banner", "-y", "-ss", String(freezeAt), "-i", clipPath, "-frames:v", "1", "-vf", base + ",format=rgb24", freezePath], 90000);
  if (!fs.existsSync(freezePath) || fs.statSync(freezePath).size < 1000) throw new Error("Could not extract the freeze frame.");
  const preDuration = Math.max(0.1, freezeAt);
  const postDuration = Math.max(0.2, endAt - mistakeAt);
  const cardMinimum = 3.2;
  const audioDuration = Math.max(0, Number(audioDurationSeconds) || 0);
  const cardDuration = Math.max(cardMinimum, audioDuration - preDuration - hold - postDuration / slow);
  const videoDuration = preDuration + hold + postDuration / slow + cardDuration;
  const ffprobe = path.isAbsolute(ffmpeg) ? path.join(path.dirname(ffmpeg), process.platform === "win32" ? "ffprobe.exe" : "ffprobe") : (process.platform === "win32" ? "ffprobe.exe" : "ffprobe");
  const audioProbe = await run(ffprobe, ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=index", "-of", "csv=p=0", clipPath], 15000).catch(() => ({ stdout: "" }));
  const hasSourceAudio = Boolean(String(audioProbe.stdout || "").trim());
  const audioFilter = hasSourceAudio
    ? "[0:a]aresample=48000,volume=0.10[game];[3:a]aresample=48000,volume=1.0[narr];[4:a]volume=0.06,adelay=" + Math.round((preDuration + hold + postDuration / slow) * 1000) + "[sfx];[narr][game][sfx]amix=inputs=3:duration=first:dropout_transition=0,alimiter=limit=0.95,apad,atrim=duration=" + videoDuration.toFixed(3) + "[a]"
    : "[3:a]aresample=48000,volume=1.0[narr];[4:a]volume=0.06,adelay=" + Math.round((preDuration + hold + postDuration / slow) * 1000) + "|0[sfx];[narr][sfx]amix=inputs=2:duration=first:dropout_transition=0,alimiter=limit=0.95,apad,atrim=duration=" + videoDuration.toFixed(3) + "[a]";
  const args = [
    "-hide_banner", "-y", "-i", clipPath,
    "-loop", "1", "-framerate", String(Number(preset.fps) || 30), "-t", String(hold), "-i", freezePath,
    "-f", "lavfi", "-t", String(cardDuration), "-i", "color=c=0x101722:s=" + width + "x" + height + ":r=" + (Number(preset.fps) || 30),
    "-i", narrationPath,
    "-f", "lavfi", "-i", "sine=frequency=880:sample_rate=48000:duration=0.28",
    "-filter_complex",
    "[0:v]trim=start=0:end=" + preDuration.toFixed(3) + ",setpts=PTS-STARTPTS," + base + "[pre];" +
    "[1:v]trim=duration=" + hold.toFixed(3) + ",setpts=PTS-STARTPTS," + base + survivalBar +
      ",drawbox=x=0:y=ih*0.72:w=iw:h=ih*0.16:color=black@0.72:t=fill" +
      ",drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='" + quoteDrawtext(freezeLabel) + "':expansion=none:fontcolor=white:fontsize=48:x=(w-text_w)/2:y=h*0.77" +
      ",drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='DECISION POINT':expansion=none:fontcolor=yellow:fontsize=30:x=(w-text_w)/2:y=h*0.84[hold];" +
    "[0:v]trim=start=" + mistakeAt.toFixed(3) + ":end=" + endAt.toFixed(3) + ",setpts=(PTS-STARTPTS)/" + slow + "," + base + "[post];" +
    "[2:v]drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='" + quoteDrawtext(punishment) + "':expansion=none:fontcolor=white:fontsize=48:x=(w-text_w)/2:y=h*0.38," +
      "drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='" + quoteDrawtext(verdict) + "':expansion=none:fontcolor=yellow:fontsize=64:x=(w-text_w)/2:y=h*0.52[card];" +
    "[pre][hold][post][card]concat=n=4:v=1:a=0,format=yuv420p,tpad=stop_mode=clone:stop_duration=0.5,trim=duration=" + videoDuration.toFixed(3) + "[v];" +
    audioFilter,
    "-map", "[v]", "-map", "[a]", "-t", String(Math.max(videoDuration, 1)),
    "-c:v", "libx264", "-preset", String(preset.preset || "veryfast"), "-crf", String(preset.crf || 24),
    "-threads", String(Math.max(1, Math.min(4, Number(preset.threads) || 4))),
    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
    "-map_metadata", "-1", outputPath
  ];
  await run(ffmpeg, args, 2 * 60 * 60 * 1000);
  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size < 50000) throw new Error("FFmpeg did not produce a valid survival case MP4.");
  return { outputPath, estimatedVideoSeconds: videoDuration };
}

async function concatSurvivalCases({ ffmpeg, casePaths, outputPath, subtitlePath, chapterMetadataPath, preset = {} }) {
  if (!Array.isArray(casePaths) || !casePaths.length) throw new Error("No completed survival cases to assemble.");
  const listPath = path.join(path.dirname(outputPath), "cases.concat.txt");
  fs.writeFileSync(listPath, casePaths.map(file => "file '" + path.resolve(file).replace(/\\/g, "/").replace(/'/g, "'\\''") + "'").join("\n"), "utf8");
  const args = ["-hide_banner", "-y", "-f", "concat", "-safe", "0", "-i", listPath];
  const hasChapters = Boolean(chapterMetadataPath && fs.existsSync(chapterMetadataPath));
  if (hasChapters) args.push("-f", "ffmetadata", "-i", chapterMetadataPath);
  if (subtitlePath) {
    if (!fs.existsSync(subtitlePath)) throw new Error("Survival subtitle file is missing before FFmpeg: " + path.resolve(subtitlePath));
    if (fs.statSync(subtitlePath).size === 0) throw new Error("Survival subtitle file is empty: " + path.resolve(subtitlePath));
    // FFmpeg's subtitles filter parses Windows drive-letter colons separately.
    // Use a normalized absolute path with the drive colon escaped for the filter parser.
    const subtitleName = path.resolve(subtitlePath).replace(/\\\\/g, "/").replace(/^([A-Za-z]):/, "$1\\\\:").replace(/'/g, "\\\\'");
    args.push("-vf", "subtitles=filename='" + subtitleName + "':charenc=UTF-8:force_style='FontName=Myanmar Text,FontSize=24,Outline=2,Shadow=1,MarginV=" + (Number(preset.subtitle_margin_v) || 58) + "'");
  }
  args.push("-c:v", "libx264", "-preset", String(preset.preset || "veryfast"), "-crf", String(preset.crf || 24),
    "-threads", String(Math.max(1, Math.min(4, Number(preset.threads) || 4))), "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", ...(hasChapters ? ["-map_metadata", "1", "-map_chapters", "1"] : ["-map_metadata", "-1"]), outputPath);
  await run(ffmpeg, args, 4 * 60 * 60 * 1000);
  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size < 100000) throw new Error("Long-form survival assembly did not produce a valid MP4.");
  return outputPath;
}

module.exports = { renderSurvivalIntro, renderSurvivalCase, concatSurvivalCases };
