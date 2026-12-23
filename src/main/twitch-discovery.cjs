"use strict";
const https = require("node:https");
let tokenCache = { token: "", expiresAt: 0 };
function request(url, options = {}, body = null) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, { method: options.method || "GET", headers: options.headers || {}, timeout: 30000 }, res => {
      const chunks = []; let size = 0;
      res.on("data", chunk => { size += chunk.length; if (size > 2 * 1024 * 1024) { req.destroy(new Error("Twitch API response exceeded 2 MB.")); return; } chunks.push(chunk); });
      res.on("end", () => resolve({ status: res.statusCode || 0, body: Buffer.concat(chunks).toString("utf8") }));
    });
    req.on("timeout", () => req.destroy(new Error("Twitch API request timed out.")));
    req.on("error", reject); if (body) req.write(body); req.end();
  });
}
async function getToken(clientId, clientSecret) {
  if (tokenCache.token && tokenCache.expiresAt > Date.now() + 60000) return tokenCache.token;
  const body = new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: "client_credentials" }).toString();
  const response = await request("https://id.twitch.tv/oauth2/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "Content-Length": Buffer.byteLength(body) } }, body);
  const data = JSON.parse(response.body || "{}");
  if (response.status < 200 || response.status >= 300 || !data.access_token) throw new Error(data.message || "Twitch app token request failed.");
  tokenCache = { token: data.access_token, expiresAt: Date.now() + Number(data.expires_in || 0) * 1000 };
  return tokenCache.token;
}
async function discoverTwitchCS2Clips() {
  const clientId = String(process.env.TWITCH_CLIENT_ID || "").trim();
  const clientSecret = String(process.env.TWITCH_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) return { items: [], configured: false };
  const token = await getToken(clientId, clientSecret);
  const headers = { "Client-ID": clientId, "Authorization": "Bearer " + token };
  const gameUrl = new URL("https://api.twitch.tv/helix/games"); gameUrl.searchParams.set("name", "Counter-Strike");
  const gameResponse = await request(gameUrl.toString(), { headers });
  const gameData = JSON.parse(gameResponse.body || "{}");
  if (gameResponse.status < 200 || gameResponse.status >= 300) throw new Error(gameData.message || "Twitch game lookup failed.");
  const game = (gameData.data || []).find(item => /counter.?strike/i.test(item.name || ""));
  if (!game) return { items: [], configured: true, error: "Twitch Counter-Strike category not found." };
  const clipsUrl = new URL("https://api.twitch.tv/helix/clips");
  clipsUrl.searchParams.set("game_id", game.id); clipsUrl.searchParams.set("first", "100");
  clipsUrl.searchParams.set("started_at", new Date(Date.now() - 7 * 86400000).toISOString());
  clipsUrl.searchParams.set("ended_at", new Date().toISOString());
  const response = await request(clipsUrl.toString(), { headers });
  const data = JSON.parse(response.body || "{}");
  if (response.status < 200 || response.status >= 300) throw new Error(data.message || "Twitch clips query failed.");
  const items = (data.data || []).filter(clip => Number(clip.duration) >= 6 && Number(clip.duration) <= 30).map(clip => {
    const duration = Number(clip.duration);
    return { video_id: "twitch_" + String(clip.id), platform: "Twitch", story_id: null, story_title: "Twitch CS2 Clips", content_type: "Twitch Community Clips", moment_kind: "Gameplay / Community Moment", title: String(clip.title || "CS2 Twitch Clip"), channel_title: String(clip.broadcaster_name || clip.creator_name || "Twitch creator"), description: "Public Twitch clip · " + String(clip.game_name || game.name) + " · creator " + String(clip.creator_name || ""), published_at: String(clip.created_at || ""), thumbnail_url: String(clip.thumbnail_url || ""), duration_seconds: duration, view_count: Number(clip.view_count || 0), like_count: 0, tags: [], youtube_license: "not_applicable", rights_verified: false, license: "Twitch public clip — not rights-cleared; human review required", url: String(clip.url || ""), query: "Twitch Counter-Strike 2 public clips", moment_score: Math.round(Math.min(30, Math.log10(Math.max(1, Number(clip.view_count || 0))) * 5) + 20), analysis: { model: "Twitch caption/title matcher", video_summary: "Matched by Twitch game category and clip metadata; visual event is not independently analyzed.", moments: [{ start_seconds: 0, end_seconds: duration, category: "Twitch Clip", headline_en: String(clip.title || "CS2 Twitch moment").slice(0, 180), description_en: "Caption/title-matched public Twitch clip. Inspect the original clip to confirm the event.", players: [String(clip.broadcaster_name || "")].filter(Boolean), confidence: "medium", evidence: "Twitch title, game category, creator and clip metadata only; no visual verification." }], analyzed_at: new Date().toISOString(), processing: "metadata-caption-match" } };
  }).sort((a, b) => b.moment_score - a.moment_score).slice(0, 40);
  return { items, configured: true, game_id: game.id };
}
module.exports = { discoverTwitchCS2Clips };
