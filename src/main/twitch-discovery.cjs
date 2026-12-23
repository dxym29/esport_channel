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
  const allClips = [];
  const windowMs = 7 * 86400000;
  for (let windowIndex = 0; windowIndex < 5; windowIndex++) {
    const endedAt = Date.now() - windowIndex * windowMs;
    const startedAt = endedAt - windowMs;
    const clipsUrl = new URL("https://api.twitch.tv/helix/clips");
    clipsUrl.searchParams.set("game_id", game.id);
    clipsUrl.searchParams.set("first", "100");
    clipsUrl.searchParams.set("started_at", new Date(startedAt).toISOString());
    clipsUrl.searchParams.set("ended_at", new Date(endedAt).toISOString());
    const response = await request(clipsUrl.toString(), { headers });
    const data = JSON.parse(response.body || "{}");
    if (response.status < 200 || response.status >= 300) throw new Error(data.message || "Twitch clips query failed.");
    allClips.push(...(data.data || []));
  }
  const uniqueClips = [...new Map(allClips.map(clip => [String(clip.id), clip])).values()];
  const items = uniqueClips.filter(clip => Number(clip.duration) >= 15 && Number(clip.duration) <= 45).map(clip => {
    const duration = Number(clip.duration);
    const title = String(clip.title || "CS2 Twitch Clip");
    const failSignal = /fail|throw|choke|whiff|team.?kill|\btk\b|nuke|economy|cringe|silver|misplay|mistake|bad peek|overpeek|clutch/i.test(title);
    return { video_id: "twitch_" + String(clip.id), platform: "Twitch", story_id: null, story_title: "Twitch CS2 Clips", content_type: "Twitch Community Clips", moment_kind: "Gameplay / Community Moment", title, fail_signal: failSignal, channel_title: String(clip.broadcaster_name || clip.creator_name || "Twitch creator"), description: "Public Twitch clip · " + String(clip.game_name || game.name) + " · creator " + String(clip.creator_name || ""), published_at: String(clip.created_at || ""), thumbnail_url: String(clip.thumbnail_url || ""), duration_seconds: duration, view_count: Number(clip.view_count || 0), like_count: 0, tags: [], youtube_license: "not_applicable", rights_verified: false, license: "Twitch public clip — not rights-cleared; human review required", url: String(clip.url || ""), query: "Twitch Counter-Strike 2 public clips (rolling 35-day harvest)", moment_score: Math.round(Math.min(30, Math.log10(Math.max(1, Number(clip.view_count || 0))) * 5) + (failSignal ? 55 : 8)), analysis: { model: "visual-verification-required", video_summary: "Twitch category/title metadata only. Held out of recap matching until the downloaded video is visually analyzed; do not treat the title as proof of the event.", moments: [], analyzed_at: new Date().toISOString(), processing: "held-pending-visual-verification" } };
  }).sort((a, b) => b.moment_score - a.moment_score).slice(0, 60);
  return { items, configured: true, game_id: game.id };
}
module.exports = { discoverTwitchCS2Clips };
