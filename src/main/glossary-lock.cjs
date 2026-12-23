"use strict";

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeGlossary(input) {
  const entries = Array.isArray(input) ? input : [];
  return entries.filter(row => row && typeof row === "object" && String(row.term || "").trim())
    .map(row => ({
      term: String(row.term).trim(),
      spoken: String(row.spoken || row.term).trim(),
      aliases: Array.isArray(row.aliases) ? row.aliases.map(String).filter(Boolean) : [],
      preserve: row.preserve !== false
    })).sort((a,b) => b.term.length - a.term.length);
}

function applyGlossaryLock(text, glossary) {
  let output = String(text || "");
  const entries = normalizeGlossary(glossary);
  const locks = [];
  for (const entry of entries) {
    const candidates = [entry.term, ...entry.aliases].sort((a,b) => b.length - a.length);
    for (const candidate of candidates) {
      const pattern = new RegExp("(^|[^\\p{L}\\p{N}_])(" + escapeRegExp(candidate) + ")(?=$|[^\\p{L}\\p{N}_])", "giu");
      output = output.replace(pattern, (_match, prefix) => {
        const token = "⟦CS2LOCK" + locks.length + "⟧";
        locks.push({ token, value: entry.preserve ? entry.spoken : entry.spoken });
        return prefix + token;
      });
    }
  }
  for (const lock of locks) output = output.split(lock.token).join(lock.value);
  return output;
}

module.exports = { normalizeGlossary, applyGlossaryLock };
