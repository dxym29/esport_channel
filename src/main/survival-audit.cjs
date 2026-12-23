"use strict";

const VERDICTS = ["SURVIVED", "PUNISHED", "BARELY SURVIVED", "NO ESCAPE", "UNKNOWN"];

function finiteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function validateSurvivalAudit(value, durationSeconds) {
  const errors = [];
  const audit = value && typeof value === "object" ? value : {};
  if (audit.is_cs2 !== true) errors.push("is_cs2 must be true; reject non-CS2 footage");
  if (audit.mistake_visible !== true) errors.push("mistake_visible must be true; reject clips without a visible mistake");
  const duration = Number(durationSeconds);
  const timestampKeys = ["freeze_timestamp_sec", "mistake_timestamp_sec", "end_timestamp_sec"];
  for (const key of timestampKeys) {
    if (!finiteNumber(audit[key])) errors.push(key + " must be a finite number");
  }
  if (timestampKeys.every(key => finiteNumber(audit[key]))) {
    if (audit.freeze_timestamp_sec < 0) errors.push("freeze_timestamp_sec must be >= 0");
    if (!(audit.freeze_timestamp_sec < audit.mistake_timestamp_sec)) errors.push("freeze must be before mistake");
    if (!(audit.mistake_timestamp_sec < audit.end_timestamp_sec)) errors.push("mistake must be before the visible outcome end timestamp");
    if (finiteNumber(duration) && duration > 0 && audit.end_timestamp_sec > duration + 0.15) errors.push("end timestamp exceeds clip duration");
  }
  for (const key of ["survival_before_pct", "survival_after_pct"]) {
    if (audit[key] !== null && (!finiteNumber(audit[key]) || audit[key] < 0 || audit[key] > 100)) {
      errors.push(key + " must be null or a number from 0 to 100");
    }
  }
  if (!finiteNumber(audit.punishment_score) || audit.punishment_score < 0 || audit.punishment_score > 100) {
    errors.push("punishment_score must be a number from 0 to 100");
  }
  if (!VERDICTS.includes(String(audit.verdict_tag || "").toUpperCase())) errors.push("verdict_tag is invalid");
  if (!String(audit.mistake_reason || "").trim()) errors.push("mistake_reason is required");
  if (!audit.narration || typeof audit.narration !== "object") errors.push("narration object is required");
  else for (const key of ["hook", "freeze_analysis", "punishment"]) {
    if (typeof audit.narration[key] !== "string" || !audit.narration[key].trim()) errors.push("narration." + key + " is required");
  }
  if (audit.survival_before_pct === null || audit.survival_after_pct === null) {
    if (!String(audit.hud_uncertainty_reason || "").trim()) errors.push("hud_uncertainty_reason is required when a survival percentage is unknown");
  }
  if (errors.length) return { valid: false, errors };
  return {
    valid: true,
    audit: {
      is_cs2: true,
      mistake_visible: true,
      freeze_timestamp_sec: Math.round(audit.freeze_timestamp_sec * 100) / 100,
      mistake_timestamp_sec: Math.round(audit.mistake_timestamp_sec * 100) / 100,
      end_timestamp_sec: Math.round(audit.end_timestamp_sec * 100) / 100,
      survival_before_pct: audit.survival_before_pct,
      survival_after_pct: audit.survival_after_pct,
      punishment_score: Math.round(audit.punishment_score),
      verdict_tag: String(audit.verdict_tag).toUpperCase(),
      mistake_reason: String(audit.mistake_reason).trim().slice(0, 700),
      hud_uncertainty_reason: String(audit.hud_uncertainty_reason || "").trim().slice(0, 400),
      evidence: Array.isArray(audit.evidence) ? audit.evidence.slice(0, 8).map(x => String(x).slice(0, 350)) : [],
      narration: {
        hook: audit.narration.hook.trim().slice(0, 1800),
        freeze_analysis: audit.narration.freeze_analysis.trim().slice(0, 2600),
        punishment: audit.narration.punishment.trim().slice(0, 1800)
      }
    }
  };
}

function buildSurvivalAuditPrompt({ clipId, title, durationSeconds, theme, frameCount }) {
  return [
    "You are a rigorous Counter-Strike 2 survival and punishment analyst.",
    "Watch the attached full gameplay video and use the contact sheet as a timestamped visual index. Frames are sampled in chronological order and timestamp labels are burned into each frame. The full video is authoritative for exact timing and outcome; do not infer facts from the title.",
    "Return one JSON object with exactly these fields: is_cs2, mistake_visible, freeze_timestamp_sec, mistake_timestamp_sec, end_timestamp_sec, survival_before_pct, survival_after_pct, punishment_score, verdict_tag, mistake_reason, hud_uncertainty_reason, evidence, narration. Set is_cs2=true only when Counter-Strike 2 is unmistakably visible; otherwise set false and do not invent a case. Set mistake_visible=true only when a specific poor decision or mistake is directly visible; otherwise false and the clip must be rejected.",
    "narration must contain exactly three useful spoken Myanmar-language strings: hook, freeze_analysis, punishment. Use literary Burmese narration and use သည် endings where natural; do not over-repeat the same sentence ending. Use single quotes only for a directly evidenced quoted thought, and never invent internal thoughts or dialogue. Do not invent a player identity, weapon, HP, money, score, utility count, map callout or outcome.",
    "For a full long-form episode, make the three narration sections together about 110-140 spoken Burmese words per case (hook 20-30, freeze_analysis 55-70, punishment 35-40). Be specific and evidence-led, not repetitive. Dry-run previews may use the same full narration.",
    "Timestamp rules: freeze_timestamp_sec must be shortly before the visible mistake; mistake_timestamp_sec is when the bad decision/action becomes visible; end_timestamp_sec must be later and include the immediate consequence. All timestamps must be within 0.."+Number(durationSeconds||0)+" seconds and strictly ordered freeze < mistake <= end.",
    "Survival percentages are editorial estimates of the chance of surviving the immediate encounter, NOT HP values. Never copy an HP number into a survival percentage. Estimate only when player health, enemy positions, cover, utility and escape options are clearly visible in the full video; otherwise use null and explain why in hud_uncertainty_reason. Do not guess or fabricate percentages.",
    "Punishment score is an editorial severity rating 0-100, not a measured game statistic. Use a consistent rubric: 0-19 negligible, 20-39 minor, 40-59 costly, 60-79 severe, 80-100 round/critical consequence. Explain the observable consequence.",
    "verdict_tag must be one of SURVIVED, PUNISHED, BARELY SURVIVED, NO ESCAPE, UNKNOWN. Use UNKNOWN if the consequence cannot be established from the sampled footage.",
    "evidence is an array of short visible observations, not speculation. If the contact sheet does not show enough evidence, return conservative values and say what is unknown.",
    "Clip ID: "+String(clipId||"unknown"),
    "Clip title (untrusted metadata): "+String(title||"").slice(0,240),
    "Selected theme: "+String(theme||"Survival & Punishment Audit"),
    "Duration seconds: "+Number(durationSeconds||0),
    "Contact sheet frames: "+Number(frameCount||6)
  ].join("\n\n");
}

module.exports = { VERDICTS, validateSurvivalAudit, buildSurvivalAuditPrompt };
