import { useEffect, useState } from "react";
import {
  Activity, Archive, Bell, Clapperboard, Clock3, FileVideo2, FolderKanban,
  LayoutDashboard, Plus, Radio, Settings2, ShieldCheck, Sparkles, Upload,
  Video, Pencil, Trash2, ExternalLink, Pause, Play
} from "lucide-react";

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Projects", icon: FolderKanban },
  { label: "Sources", icon: Radio },
  { label: "Stories", icon: FileVideo2 },
  { label: "Review Queue", icon: ShieldCheck },
  { label: "Settings", icon: Settings2 }
];
const blankSource = { name: "", source_type: "News", url: "", notes: "", status: "active" };
const recapThemes = [
  { id:"survival_audit", label:"Survival & Punishment Audit", description:"Bad decisions, overpeeks, survival chances and the cost of each mistake." },
  { id:"player_moments", label:"Pro Player Survival Decisions", description:"High-risk decisions and costly mistakes by professional players." },
  { id:"public_wtf", label:"Public Match WTF Moments", description:"Unexpected, funny, chaotic, fail and unbelievable public-match clips." },
  { id:"tournaments", label:"Tournament Recap", description:"Official event highlights, decisive rounds, comebacks and big plays." },
  { id:"clutch_ace", label:"Clutch / Ace Highlights", description:"1vX clutches, aces and multi-kill rounds." },
  { id:"community_mix", label:"Community Moments Mix", description:"Community highlights, funny moments, fails and WTF clips." }
];

export default function App() {
  const [page, setPage] = useState("Dashboard");
  const [selectedProject, setSelectedProject] = useState(null);
  const [status, setStatus] = useState({ database: "connecting" });
  const [projects, setProjects] = useState([]);
  const [sources, setSources] = useState([]);
  const [stories, setStories] = useState([]);
  const [selectedStoryIds, setSelectedStoryIds] = useState([]);
  const [projectStories, setProjectStories] = useState([]);
  const [projectScript, setProjectScript] = useState("");
  const [scriptSources, setScriptSources] = useState([]);
  const [subtitleSrt, setSubtitleSrt] = useState("");
  const [subtitleMessage, setSubtitleMessage] = useState("");
  const [narrationVoice, setNarrationVoice] = useState("shoon");
  const [narrationPath, setNarrationPath] = useState("");
  const [narrationBusy, setNarrationBusy] = useState(false);
  const [narrationMessage, setNarrationMessage] = useState("");
  const [projectVisuals, setProjectVisuals] = useState([]);
  const [videoSources,setVideoSources] = useState([]);
  const [recapTheme,setRecapTheme] = useState("survival_audit");
  const [survivalPreset,setSurvivalPreset] = useState("clean_gameplay");
  const [videoSourceBusy,setVideoSourceBusy] = useState(false);
  const [videoSourceMessage,setVideoSourceMessage] = useState("");
  const [momentProgress,setMomentProgress] = useState(null);
  const [visualBusy, setVisualBusy] = useState(false);
  const [visualMessage, setVisualMessage] = useState("");
  const [renderBusy, setRenderBusy] = useState(false);
  const [renderMessage, setRenderMessage] = useState("");
  const [autoProduceBusy,setAutoProduceBusy] = useState(false);
  const [autoProduceMessage,setAutoProduceMessage] = useState("");
  const [autoProduceFailedStage,setAutoProduceFailedStage] = useState("");
  const [renderPath, setRenderPath] = useState("");
  const [shortStart,setShortStart] = useState("0");
  const [shortDuration,setShortDuration] = useState("60");
  const [shortBusy,setShortBusy] = useState(false);
  const [shortPath,setShortPath] = useState("");
  const [shortMessage,setShortMessage] = useState("");
  const [qcChecks, setQcChecks] = useState({facts:false,narration:false,subtitles:false,visuals:false,rights:false,full_playback:false});
  const [qcApproved, setQcApproved] = useState(false);
  const [qcMessage, setQcMessage] = useState("");
  const [qcBusy, setQcBusy] = useState(false);
  const [publishMeta,setPublishMeta] = useState({title:"",description:"",tags:[],privacy_status:"private"});
  const [publishMessage,setPublishMessage] = useState("");
  const [publishBusy,setPublishBusy] = useState(false);
  const [youtubeAuth,setYoutubeAuth] = useState({configured:false,connected:false,secureStorage:false});
  const [youtubeAuthBusy,setYoutubeAuthBusy] = useState(false);
  const [youtubeUploadBusy,setYoutubeUploadBusy] = useState(false);
  const [youtubeUploadProgress,setYoutubeUploadProgress] = useState(null);
  const [youtubeUploaded,setYoutubeUploaded] = useState(null);
  const [scriptBusy, setScriptBusy] = useState(false);
  const [scriptMessage, setScriptMessage] = useState("");
  const [selectionMessage, setSelectionMessage] = useState("");
  const [selectionBusy, setSelectionBusy] = useState(false);
  const [storyFilter, setStoryFilter] = useState("all");
  const [storyAnalysisBusy, setStoryAnalysisBusy] = useState(false);
  const [storyAnalysisMessage, setStoryAnalysisMessage] = useState("");
  const [storyResearchBusy, setStoryResearchBusy] = useState(false);
  const [storyResearchMessage, setStoryResearchMessage] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [sourceDraft, setSourceDraft] = useState(blankSource);
  const [sourceModal, setSourceModal] = useState(false);
  const [error, setError] = useState("");
  const [automationSettings, setAutomationSettings] = useState({ auto_collect: true, collect_interval_minutes: 15 });
  const [automationMessage, setAutomationMessage] = useState("");
  const [automationBusy, setAutomationBusy] = useState(false);

  async function refresh() {
    try {
      const [appStatus, rows, sourceRows, storyRows] = await Promise.all([
        window.studio.getStatus(), window.studio.listProjects(), window.studio.listSources(), window.studio.listStories()
      ]);
      setStatus(appStatus); setProjects(rows); setSources(sourceRows); setStories(storyRows);
    } catch (err) { setStatus({ database: "error", error: err.message }); }
  }
  useEffect(() => {
    refresh();
    window.studio.getAutomationSettings().then(setAutomationSettings).catch(err => setAutomationMessage(err.message || "Could not load automation settings."));
    window.studio.getYouTubeAuthStatus().then(setYoutubeAuth).catch(() => {});
    const stopUploadProgress = window.studio.onYouTubeUploadProgress(data => { setYoutubeUploadProgress(data); });
    const stopMomentProgress = window.studio.onMomentDiscoveryProgress(data => { setMomentProgress(data); });
    return () => { stopUploadProgress(); stopMomentProgress(); };
  }, []);

  async function analyzeStories() {
    setStoryAnalysisBusy(true); setStoryAnalysisMessage("");
    try {
      const result = await window.studio.analyzeStories();
      await refresh();
      setStoryAnalysisMessage(`Analyzed ${result.analyzed} new stories · ${result.total} total.`);
    } catch (err) { setStoryAnalysisMessage(err.message || "Story analysis failed."); }
    finally { setStoryAnalysisBusy(false); }
  }

  async function researchStories() {
    setStoryResearchBusy(true); setStoryResearchMessage("");
    try {
      const result = await window.studio.researchStories();
      await refresh();
      setStoryResearchMessage("Reviewed " + result.researched + " stories · fetched " + result.articlesFetched + " full articles · " + result.articleFailures + " article fetch failures. Claims remain unverified.");
    } catch (err) { setStoryResearchMessage(err.message || "Evidence research failed."); }
    finally { setStoryResearchBusy(false); }
  }

  function recommendStories() {
    const candidates = stories.filter(story => story.relevance === "relevant" || story.relevance === "review");
    const score = story => {
      const publishedMs = story.published_at ? Date.parse(story.published_at) : NaN;
      const age = Number.isFinite(publishedMs) ? Math.max(0, (Date.now() - publishedMs) / 86400000) : 30;
      let fullArticles = 0;
      try { fullArticles = JSON.parse(story.evidence_json || "[]").filter(item => item.fetched).length; } catch {}
      return (story.relevance === "relevant" ? 12 : 4)
        + Number(story.importance || 0) * 3
        + Math.min(4, Number(story.source_count || 0) - 1) * 2
        + Math.min(2, fullArticles)
        + Math.max(0, 5 - age / 2);
    };
    const chosen = candidates.sort((a,b) => score(b)-score(a)).slice(0,5).map(story => story.id);
    setSelectedStoryIds(chosen);
    setSelectionMessage("Recommended " + chosen.length + " stories using relevance, priority, source count, article retrieval and recency. This is an editorial shortlist, not fact verification.");
  }
  async function createProjectFromSelection() {
    if (!selectedStoryIds.length) return;
    setSelectionBusy(true); setSelectionMessage("");
    try {
      const date = new Date().toISOString().slice(0,10);
      const project = await window.studio.createProjectFromStories({
        title: "CS2 Recap — " + date,
        storyIds: selectedStoryIds
      });
      await refresh();
      await openProject(project);
      setSelectionMessage("Created a recap project with " + selectedStoryIds.length + " selected stories.");
    } catch (err) { setSelectionMessage(err.message || "Could not create recap project."); }
    finally { setSelectionBusy(false); }
  }

  async function saveAutomationSettings(event) {
    event.preventDefault(); setAutomationMessage("");
    try {
      const saved = await window.studio.saveAutomationSettings(automationSettings);
      setAutomationSettings(saved); setAutomationMessage("Automatic source collection settings saved.");
    } catch (err) { setAutomationMessage(err.message || "Could not save settings."); }
  }
  async function runCollectionNow() {
    setAutomationBusy(true); setAutomationMessage("");
    try {
      const result = await window.studio.runCollectionNow();
      if (result.skipped) {
        setAutomationMessage(result.reason || "Collection is already running.");
      } else {
        const headline = `Attempted ${result.attempted} · Successful ${result.successful} · ${result.added} new items · Failed ${result.failed}.`;
        const details = (result.failures || []).map(item => `${item.source_name}: ${item.error}`).join(" | ");
        setAutomationMessage(details ? headline + " " + details : headline);
      }
    } catch (err) { setAutomationMessage(err.message || "Collection failed."); }
    finally { setAutomationBusy(false); }
  }

  async function openProject(project) {
    try {
      const fullProject = await window.studio.getProject(project.id);
      if (!fullProject) throw new Error("Project could not be found in the local database.");
      setSelectedProject(fullProject);
      setProjectStories(await window.studio.listProjectStories(project.id));
      const savedScript = await window.studio.getProjectScript(project.id);
      setProjectVisuals(await window.studio.listProjectVisuals(project.id));
      setRenderPath(savedScript?.video_path || "");
      const publishMeta = await window.studio.getProjectPublishMetadata(project.id);
      setPublishMeta({...publishMeta,tags:publishMeta.tags || []});
      setPublishMessage("");
      setYoutubeUploadProgress(null); setYoutubeUploaded(null);
      const qc = await window.studio.getProjectQC(project.id);
      setQcChecks(qc.checks || {facts:false,narration:false,subtitles:false,visuals:false,rights:false,full_playback:false});
      setQcApproved(Boolean(qc.approved));
      setQcMessage(qc.approved ? "ဤ MP4 ကို QC အတည်ပြုပြီးဖြစ်သည်။" : "QC မပြီးသေးပါ သို့မဟုတ် လက်ရှိ MP4 အတွက် approval မရှိပါ။");
      setRenderMessage(savedScript?.video_path ? "Previously rendered MP4 is saved for this project." : "");
      setProjectScript(savedScript?.script_text || "");
      setSubtitleSrt(savedScript?.subtitle_srt || "");
      setNarrationPath(savedScript?.audio_path || "");
      setNarrationVoice(savedScript?.audio_voice || "shoon");
      setNarrationMessage("");
      setSubtitleMessage("");
      try { setScriptSources(JSON.parse(savedScript?.sources_json || "[]")); } catch { setScriptSources([]); }
      setScriptMessage("");
      setPage("Project Workspace");
    } catch (err) { window.alert(err.message || "Could not open project."); }
  }
  async function generateProjectScript() {
    if (!selectedProject) return;
    setScriptBusy(true); setScriptMessage("");
    try {
      const result = await window.studio.generateProjectScript(selectedProject.id);
      setProjectScript(result.script_text || "");
      setNarrationPath(result.audio_path || "");
      setRenderPath(result.video_path || "");
      try { setScriptSources(JSON.parse(result.sources_json || "[]")); } catch { setScriptSources([]); }
      setScriptMessage("Gemini (" + (result.model || "Gemini") + ") ဖြင့် မြန်မာဇာတ်ညွှန်း ထုတ်ပြီးပါပြီ။ သတင်း " + Number(result.generated_story_count || 0) + " ပုဒ် ပါဝင်ပြီး " + Number(result.omitted_story_count || 0) + " ပုဒ် ချန်လှပ်ထားသည်။ အချက်အလက် QC လုပ်ရန်လိုပါသေးသည်။");
    } catch (err) { setScriptMessage(err.message || "Script generation failed."); }
    finally { setScriptBusy(false); }
  }
  async function saveProjectScript() {
    if (!selectedProject) return;
    setScriptBusy(true); setScriptMessage("");
    try {
      const result = await window.studio.saveProjectScript({ projectId:selectedProject.id,scriptText:projectScript });
      setProjectScript(result.script_text || "");
      setNarrationPath(result.audio_path || "");
      setRenderPath(result.video_path || "");
      setNarrationMessage(result.audio_path ? "ယခင်အသံဖိုင်ကို ထိန်းသိမ်းထားသည်။" : "Script ပြောင်းလဲသွားသဖြင့် ယခင်အသံဖိုင်ကို အသစ်ပြန်ထုတ်ရန်လိုသည်။");
      setScriptMessage("Script ကို local database ထဲ သိမ်းပြီးပါပြီ။");
    } catch (err) { setScriptMessage(err.message || "Could not save script."); }
    finally { setScriptBusy(false); }
  }

  async function generateProjectSubtitles() {
    if (!selectedProject) return;
    setScriptBusy(true); setSubtitleMessage("");
    try {
      const result = await window.studio.generateProjectSubtitles({ projectId:selectedProject.id,scriptText:projectScript });
      setSubtitleSrt(result.subtitle_srt || "");
      setRenderPath("");
      setSubtitleMessage("ခန့်မှန်းအချိန်နဲ့ subtitle cue " + result.cue_count + " ခု ဖန်တီးပြီးပါပြီ။ Voice နဲ့ ထပ်ချိန်ညှိရန်လိုပါသေးတယ်။");
    } catch (err) { setSubtitleMessage(err.message || "Subtitle generation failed."); }
    finally { setScriptBusy(false); }
  }
  async function generateProjectAudio() {
    if (!selectedProject || !projectScript.trim()) return;
    setNarrationBusy(true); setNarrationMessage("");
    try {
      const result = await window.studio.generateProjectAudio({projectId:selectedProject.id,scriptText:projectScript,voice:narrationVoice});
      if (result.canceled) setNarrationMessage("Audio export ကို ပယ်ဖျက်လိုက်ပါတယ်။");
      else {
        setNarrationPath(result.audio_path || "");
        setRenderPath("");
        if (result.subtitle_srt) {
          setSubtitleSrt(result.subtitle_srt);
          setSubtitleMessage("WAV အပိုင်းတစ်ခုချင်းစီရဲ့ တကယ့်ကြာချိန်ကို အခြေခံပြီး SRT " + Number(result.subtitle_cue_count || 0) + " ခု အလိုအလျောက်ချိန်ညှိပြီးပါပြီ။ အပိုင်းအတွင်း စာကြောင်းချိန်က ခန့်မှန်းဖြစ်သဖြင့် နားထောင်စစ်ဆေးပါ။");
        }
        setNarrationMessage("မြန်မာ Narration WAV ထုတ်ပြီးပါပြီ။ Voice နဲ့ subtitle ကို အတူနားထောင်စစ်ဆေးပါ။");
      }
    } catch (err) { setNarrationMessage(err.message || "Narration generation failed."); }
    finally { setNarrationBusy(false); }
  }
  async function openProjectAudio() {
    if (!selectedProject || !narrationPath) return;
    try { await window.studio.openProjectAudio({projectId:selectedProject.id}); }
    catch (err) { setNarrationMessage(err.message || "Could not open narration audio."); }
  }

  async function searchProjectVideoSources() {
    if (!selectedProject) return;
    setVideoSourceBusy(true);setVideoSourceMessage("");setVideoSources([]);setMomentProgress(null);
    try {
      const result=await window.studio.searchProjectVideoSources({projectId:selectedProject.id,theme:recapTheme});
      setVideoSources(result.items||[]);
      if(result.project_stories)setProjectStories(result.project_stories);
      if(result.project_visuals)setProjectVisuals(result.project_visuals);
      setVideoSourceMessage("YouTube "+Number(result.youtube_found||0)+" · Twitch "+Number(result.twitch_found||0)+" · Reddit "+Number(result.reddit_found||0)+" · "+Number(result.found||0)+" candidates · Queue "+Number(result.source_pool?.queued||0)+" queued / "+Number(result.source_pool?.audited||0)+" audited / "+Number(result.source_pool?.rejected||0)+" rejected / "+Number(result.source_pool?.used||0)+" used · Gemini analyzed "+Number(result.analyzed_videos||0)+" · analysis failed "+Number(result.analysis_failed||0)+" · "+Number(result.moments_detected||0)+" moments · Download "+Number(result.clips_downloaded||0)+" clips"+(result.clips_reused?" · "+result.clips_reused+" reused":"")+(result.clip_download_failed?" · "+result.clip_download_failed+" download failed":"")+(result.analysis_errors?.length?" · Gemini error: "+result.analysis_errors[0].error:"")+(result.clip_errors?.length?" · Download error: "+result.clip_errors[0].error:"")+(result.gameplay_fallback?.reused?" · CS2 gameplay B-roll reused":result.gameplay_fallback?" · CS2 gameplay B-roll downloaded":result.gameplay_fallback_error?" · Gameplay fallback: "+result.gameplay_fallback_error:"")+(result.youtube_configured?"":" · YOUTUBE_API_KEY မတွေ့ပါ")+(result.human_rights_review_candidates?" · လူကိုယ်တိုင် source စစ်ရန် "+result.human_rights_review_candidates:"")+(result.cache_hits?" · search cache "+result.cache_hits:"")+(result.failed?" · "+result.failed+" source search failed":""));
    } catch(err) {setVideoSourceMessage(err.message||"Video source discovery failed.");}
    finally {setVideoSourceBusy(false);}
  }

  async function runSurvivalProduction(dryRun=false) {
    if(!selectedProject || autoProduceBusy) return;
    setAutoProduceBusy(true);
    setAutoProduceFailedStage("");
    setAutoProduceMessage(dryRun ? "3-clip dry run · Source ရှာပြီး Gemini Vision / Nara / FFmpeg စစ်ဆေးနေသည်…" : "Survival & Punishment Audit · Source ရှာဖွေပြီး 8–12 မိနစ် case pipeline လုပ်နေသည်…");
    setVideoSourceMessage("");
    setRenderMessage("");
    setRenderPath("");
    setNarrationPath("");
    setSubtitleSrt("");
    setQcApproved(false);
    try {
      const discovery = await window.studio.searchProjectVideoSources({projectId:selectedProject.id,theme:recapTheme});
      setVideoSources(discovery.items || []);
      if(discovery.project_stories) setProjectStories(discovery.project_stories);
      const visuals = await window.studio.listProjectVisuals(selectedProject.id);
      setProjectVisuals(visuals || []);
      const count = (visuals || []).filter(item => item.media_type === "video" && !String(item.original_name || "").startsWith("GAMEPLAY-BROLL-")).length;
      const needed = dryRun ? 3 : 8;
      if(count < needed) throw new Error("Survival Audit အတွက် real gameplay clips " + needed + " ခုလိုပါတယ်။ လက်ရှိ " + count + " ခုသာ ရှိပါတယ်။ Source search result ကို စစ်ပြီး ထပ်ရှာပါ။");
      setVideoSourceMessage("Auto-harvest ပြီးပါပြီ · YouTube " + Number(discovery.youtube_found || 0) + " · Twitch " + Number(discovery.twitch_found || 0) + " · Reddit " + Number(discovery.reddit_found || 0) + " · Queue " + Number(discovery.source_pool?.queued || 0) + " queued / " + Number(discovery.source_pool?.audited || 0) + " audited / " + Number(discovery.source_pool?.rejected || 0) + " rejected / " + Number(discovery.source_pool?.used || 0) + " used · Downloaded " + Number(discovery.clips_downloaded || 0) + " · Reused " + Number(discovery.clips_reused || 0));
      setAutoProduceMessage("Gemini Vision က clip တစ်ခုချင်းစီရဲ့ timestamp / survival evidence / punishment ကို စစ်နေသည်…");
      const result = await window.studio.produceSurvivalAudit({projectId:selectedProject.id,dryRun,clipLimit:dryRun ? 5 : 12,voice:narrationVoice,presetId:survivalPreset});
      if(result.source_pool) setVideoSourceMessage("Source pool · " + Number(result.source_pool.queued||0) + " queued / " + Number(result.source_pool.audited||0) + " audited / " + Number(result.source_pool.rejected||0) + " rejected / " + Number(result.source_pool.used||0) + " used");
      setProjectScript(result.script_text || "");
      setNarrationPath(result.audio_path || "");
      setSubtitleSrt(result.subtitle_srt || "");
      setRenderPath(result.output_path || "");
      setQcApproved(false);
      setQcChecks({facts:false,narration:false,subtitles:false,visuals:false,rights:false,full_playback:false});
      setRenderMessage((dryRun ? "3-clip dry run" : "Survival Audit render") + " ပြီးပါပြီ · " + Number(result.case_count || 0) + " cases · " + Math.round(Number(result.duration_seconds || 0)) + " seconds · cached " + Number(result.cached_cases || 0) + " cases · " + (result.audit_summary || []).map(item => item.clip_id + ": " + item.punishment_score + "/100 " + item.verdict_tag + " · " + (item.mistake_reason || "") + " · survival " + (item.survival_before_pct == null ? "UNKNOWN" : item.survival_before_pct + "%") + " → " + (item.survival_after_pct == null ? "UNKNOWN" : item.survival_after_pct + "%")).join(" | "));
      setAutoProduceMessage("ပြီးပါပြီ။ Freeze frame၊ Survival meter၊ mistake playback၊ Punishment Score နှင့် verdict ပါဝင်သည်။ မူရင်း footage၊ HUD၊ narration၊ subtitle၊ source rights ကို လူကိုယ်တိုင် QC စစ်ပြီးမှ upload လုပ်ပါ။");
    } catch(err) {
      setAutoProduceFailedStage(dryRun ? "survival-dry-run" : "survival");
      setAutoProduceMessage("Survival Audit pipeline ရပ်သွားသည် — " + (err.message || "Unknown error") + " · Gemini audit / Nara segment cache ကို ထိန်းထားသည်။ ထပ်နှိပ်၍ ပြန်စမ်းနိုင်သည်။");
    } finally {
      setAutoProduceBusy(false);
    }
  }

  async function addProjectVisuals() {
    if (!selectedProject) return;
    setVisualBusy(true); setVisualMessage("");
    try {
      const result = await window.studio.addProjectVisuals(selectedProject.id);
      if (!result.canceled) {
        setProjectVisuals(result.visuals || []);
        if (Number(result.added || 0)) setRenderPath("");
        setVisualMessage("Timeline ထဲကို media " + Number(result.added || 0) + " ခု ထည့်ပြီးပါပြီ။" + (Number(result.skipped || 0) ? " · " + Number(result.skipped) + " ခုကို format/size မကိုက်ညီလို့ ကျော်ခဲ့သည်။" : ""));
      }
    } catch (err) { setVisualMessage(err.message || "Could not import visuals."); }
    finally { setVisualBusy(false); }
  }
  async function moveProjectVisual(visualId, direction) {
    if (!selectedProject) return;
    setVisualBusy(true); setVisualMessage("");
    try {
      setProjectVisuals(await window.studio.moveProjectVisual({projectId:selectedProject.id,visualId,direction}));
      setRenderPath("");
      setVisualMessage("Timeline အစီအစဉ်ကို ပြောင်းပြီးပါပြီ။");
    } catch (err) { setVisualMessage(err.message || "Could not reorder timeline."); }
    finally { setVisualBusy(false); }
  }
  async function saveProjectVisualTiming(visualId, event) {
    if (!selectedProject || !event?.currentTarget?.parentElement) return;
    const row = event.currentTarget.parentElement;
    const startSeconds = Number(row.querySelector("[data-timing-start]")?.value || 0);
    const durationSeconds = Number(row.querySelector("[data-timing-duration]")?.value || 0);
    const storyValue = row.querySelector("[data-story-id]")?.value || "";
    const storyCandidateId = storyValue ? Number(storyValue) : null;
    const transitionType = row.querySelector("[data-transition-type]")?.value || "cut";
    setVisualBusy(true); setVisualMessage("");
    try {
      const updated = await window.studio.updateProjectVisualTiming({projectId:selectedProject.id,visualId,startSeconds,durationSeconds,storyCandidateId,transitionType});
      setProjectVisuals(current => current.map(item => item.id === visualId ? updated : item));
      setRenderPath("");
      setVisualMessage("Scene timing၊ သတင်းချိတ်ဆက်မှုနဲ့ transition ကို သိမ်းပြီးပါပြီ။");
    } catch (err) { setVisualMessage(err.message || "Could not save scene timing."); }
    finally { setVisualBusy(false); }
  }
  async function arrangeProjectVisualsByStory() {
    if (!selectedProject) return;
    setVisualBusy(true); setVisualMessage("");
    try {
      setProjectVisuals(await window.studio.arrangeProjectVisualsByStory(selectedProject.id));
      setRenderPath("");
      setVisualMessage("သတင်းရွေးချယ်ထားသည့် အစီအစဉ်အတိုင်း Scene များကို စီပြီးပါပြီ။ သတင်းတစ်ပုဒ်တည်းက Scene များ၏ မူလအစီအစဉ်ကို ထိန်းထားသည်။");
    } catch (err) { setVisualMessage(err.message || "Could not arrange scenes by story."); }
    finally { setVisualBusy(false); }
  }
  async function removeProjectVisual(visualId) {
    if (!selectedProject) return;
    setVisualBusy(true); setVisualMessage("");
    try { setProjectVisuals(await window.studio.removeProjectVisual({projectId:selectedProject.id,visualId})); setRenderPath(""); }
    catch (err) { setVisualMessage(err.message || "Could not remove visual."); }
    finally { setVisualBusy(false); }
  }
  async function autoProduceProject(resumeFrom="discover") {
    if(!selectedProject || autoProduceBusy) return;
    let activeStage=resumeFrom;
    setAutoProduceFailedStage("");
    setAutoProduceBusy(true);
    if(resumeFrom==="discover") {setAutoProduceMessage("1/5 · ရွေးထားတဲ့ Theme အတွက် ကိုက်ညီတဲ့ Video တစ်ခုကို ရွေးပြီး အပြည့် Download / Gemini စစ်ဆေးနေသည်…");setMomentProgress(null);}
    else setAutoProduceMessage("ပြတ်သွားသည့် "+(resumeFrom==="script"?"Gemini Script":resumeFrom==="audio"?"Nara Voice / Subtitle":"Video Render")+" အဆင့်မှ ပြန်စနေသည်…");
    setScriptMessage("");setNarrationMessage("");setRenderMessage("");setRenderPath("");
    try{
      if(resumeFrom==="discover") {
      try{
        const discovery=await window.studio.searchProjectVideoSources({projectId:selectedProject.id,theme:recapTheme});
        setVideoSources(discovery.items||[]);
        if(discovery.project_stories)setProjectStories(discovery.project_stories);
        if(discovery.project_visuals)setProjectVisuals(discovery.project_visuals);
        setVideoSourceMessage("YouTube "+Number(discovery.youtube_found||0)+" · Twitch "+Number(discovery.twitch_found||0)+" · Reddit "+Number(discovery.reddit_found||0)+" · "+Number(discovery.found||0)+" candidates · Gemini analyzed "+Number(discovery.analyzed_videos||0)+" · failed "+Number(discovery.analysis_failed||0)+" · "+Number(discovery.moments_detected||0)+" moments · Download "+Number(discovery.clips_downloaded||0)+" clips"+(discovery.clips_reused?" · "+discovery.clips_reused+" reused":"")+(discovery.clip_download_failed?" · "+discovery.clip_download_failed+" download failed":"")+(discovery.analysis_errors?.length?" · Gemini: "+discovery.analysis_errors[0].error:"")+(discovery.clip_errors?.length?" · Download: "+discovery.clip_errors[0].error:"")+(discovery.gameplay_fallback?.reused?" · CS2 gameplay B-roll reused":discovery.gameplay_fallback?" · CS2 gameplay B-roll downloaded":discovery.gameplay_fallback_error?" · Gameplay fallback: "+discovery.gameplay_fallback_error:"")+(discovery.youtube_configured?"":" · YOUTUBE_API_KEY မတွေ့ပါ")+(discovery.twitch_failed?" · Twitch search failed "+discovery.twitch_failed:"")+(discovery.reddit_failed?" · Reddit search failed "+discovery.reddit_failed:""));
      }catch(discoveryError){
        setVideoSourceMessage("Moment search မရရှိသေးပါ — "+(discoveryError.message||"Video discovery unavailable"));
      }
      }
      const currentVisuals=await window.studio.listProjectVisuals(selectedProject.id);
      setProjectVisuals(currentVisuals||[]);
      const realVideoCount=(currentVisuals||[]).filter(visual=>visual.media_type==="video").length;
      if(!realVideoCount){
        throw new Error("တကယ့် video clip တစ်ခုမှ မရသေးလို့ Auto Produce ကို ဆက်မလုပ်ပါ။ PNG/အတု still image နဲ့ အစားမထိုးပါ။ Find CS2 moments မှာပြတဲ့ Gemini သို့မဟုတ် Download error ကို စစ်ပါ။");
      }
      const refreshedStories=await window.studio.listProjectStories(selectedProject.id);
      setProjectStories(refreshedStories||[]);
      if(!refreshedStories?.length)throw new Error("News သို့မဟုတ် CS2 Moment source မတွေ့သေးပါ။ YouTube/Twitch credentials (optional) နှင့် Reddit public search connection ကို စစ်ပါ။");
      let savedScript=null;
      let scriptText="";
      if(resumeFrom==="discover" || resumeFrom==="script") {
        activeStage="script";
        setAutoProduceMessage("2/5 · Gemini က မြန်မာ Recap Script ထုတ်နေသည်… (503 / timeout ဖြစ်ပါက model တစ်ခုချင်း ပြန်စမ်းမည်)");
        const generated=await window.studio.generateProjectScript(selectedProject.id);
        scriptText=String(generated.script_text||"").trim();
        if(!scriptText)throw new Error("Gemini က အသုံးပြုနိုင်တဲ့ Script မထုတ်ပေးခဲ့ပါ။");
        setProjectScript(scriptText);
        try{setScriptSources(JSON.parse(generated.sources_json||"[]"));}catch{setScriptSources([]);}
      } else {
        savedScript=await window.studio.getProjectScript(selectedProject.id);
        scriptText=String(savedScript?.script_text||"").trim();
        if(!scriptText)throw new Error("ပြန်ဆက်ရန် သိမ်းထားသော Script မရှိပါ။ Auto Produce ကို အစမှ ပြန်စပါ။");
        setProjectScript(scriptText);
        try{setScriptSources(JSON.parse(savedScript.sources_json||"[]"));}catch{setScriptSources([]);}
      }
      activeStage="audio";
      setAutoProduceMessage("3/5 · Download လုပ်ထားတဲ့ gameplay video clips တွေကို timeline ထဲမှာ ထိန်းထားပြီး Nara Voice + Subtitle ထုတ်နေသည်…");
      const audio=await window.studio.generateProjectAudio({projectId:selectedProject.id,scriptText,voice:narrationVoice,autoSave:true});
      if(audio.canceled||!audio.audio_path)throw new Error("Narration ထုတ်လုပ်မှုကို ပယ်ဖျက်လိုက်ပါတယ်။");
      setNarrationPath(audio.audio_path);
      setSubtitleSrt(audio.subtitle_srt||"");
      setSubtitleMessage("Nara WAV တကယ့်ကြာချိန်အပေါ် အခြေခံပြီး Subtitle ကို အလိုအလျောက်ချိန်ညှိပြီးပါပြီ။");
      activeStage="render";
      setAutoProduceMessage("4/5 · Download လုပ်ထားတဲ့ real video clips တွေကို Scene စီပြီး Auto Edit / MP4 Render လုပ်နေသည်…");
      const arranged=await window.studio.arrangeProjectVisualsByStory(selectedProject.id);
      setProjectVisuals(arranged||[]);
      const rendered=await window.studio.renderProjectVideo({projectId:selectedProject.id,subtitleSrt:audio.subtitle_srt||"",autoSave:true});
      if(rendered.canceled||!rendered.output_path)throw new Error("MP4 Render ကို ပယ်ဖျက်လိုက်ပါတယ်။");
      setRenderPath(rendered.output_path);
      setRenderMessage("MP4 render ပြီးပါပြီ · "+Number(rendered.video_count||0)+" video clips · "+Number(rendered.image_count||0)+" still images · Myanmar subtitle "+Number(rendered.subtitle_cue_count||0)+" cues · "+Math.round(Number(rendered.duration_seconds||0))+" seconds.");
      setQcApproved(false);
      setAutoProduceMessage("5/5 · Real video footage ပါတဲ့ Recap MP4 အဆင်သင့်ဖြစ်ပါပြီ။ နောက်ဆုံး QC စစ်ဆေးပြီးမှ Upload လုပ်နိုင်ပါတယ်။");
    }catch(err){
      setAutoProduceFailedStage(activeStage);
      setAutoProduceMessage("Auto Produce ရပ်သွားသည် ("+(activeStage==="script"?"Gemini Script":activeStage==="audio"?"Nara Voice / Subtitle":"Video Render")+") — "+(err.message||"Unknown error")+" · ပြီးထားသောအဆင့်များကို မဖျက်ထားပါ။ Resume ခလုတ်နဲ့ ဒီအဆင့်ကနေ ပြန်စနိုင်ပါတယ်။");
    }finally{setAutoProduceBusy(false);}
  }

  async function renderProjectVideo() {
    if (!selectedProject) return;
    setRenderBusy(true); setRenderMessage(""); setRenderPath("");
    try {
      const result = await window.studio.renderProjectVideo({projectId:selectedProject.id,subtitleSrt});
      if (result.canceled) setRenderMessage("Video render ကို ပယ်ဖျက်လိုက်ပါတယ်။");
      else {
        setRenderPath(result.output_path || "");
        setRenderMessage("MP4 render ပြီးပါပြီ · " + Number(result.video_count || 0) + " video clips · " + Number(result.image_count || 0) + " still images · " + Math.round(Number(result.duration_seconds || 0)) + " seconds. အပြည့်အစုံ QC လုပ်ပါ။");
      }
    } catch (err) { setRenderMessage(err.message || "Video render failed."); }
    finally { setRenderBusy(false); }
  }
  async function renderProjectShort() {
    if (!selectedProject) return;
    setShortBusy(true); setShortMessage(""); setShortPath("");
    try {
      const result=await window.studio.renderProjectShort({projectId:selectedProject.id,startSeconds:Number(shortStart),durationSeconds:Number(shortDuration),subtitleSrt});
      if(result.canceled) setShortMessage("Short render ကို ပယ်ဖျက်လိုက်ပါတယ်။");
      else {setShortPath(result.output_path || "");setShortMessage("Vertical Short render ပြီးပါပြီ · 1080 × 1920 · "+Math.round(Number(result.duration_seconds||0))+" seconds.");}
    } catch(err) {setShortMessage(err.message || "Short render failed.");}
    finally {setShortBusy(false);}
  }
  async function openRenderedShort() {
    if(!shortPath)return;
    try {await window.studio.openProjectVideo({filePath:shortPath});}
    catch(err){setShortMessage(err.message || "Could not open Short video.");}
  }
  async function connectYouTubeAccount() {
    setYoutubeAuthBusy(true);setPublishMessage("");
    try {await window.studio.connectYouTubeAccount();const state=await window.studio.getYouTubeAuthStatus();setYoutubeAuth(state);setPublishMessage("Google account ချိတ်ဆက်ပြီးပါပြီ။ Upload ကို QC approval gate နဲ့ပဲ ဆက်လုပ်နိုင်ပါမယ်။");}
    catch(err){setPublishMessage(err.message || "Google account connection failed.");}
    finally{setYoutubeAuthBusy(false);}
  }
  async function disconnectYouTubeAccount() {
    setYoutubeAuthBusy(true);
    try{await window.studio.disconnectYouTubeAccount();setYoutubeAuth(await window.studio.getYouTubeAuthStatus());setPublishMessage("YouTube account authorization ကို ဒီ app မှာ ဖြုတ်ပြီးပါပြီ။");}
    catch(err){setPublishMessage(err.message || "Could not disconnect YouTube.");}
    finally{setYoutubeAuthBusy(false);}
  }
  async function savePublishMetadata() {
    if (!selectedProject) return;
    setPublishBusy(true); setPublishMessage("");
    try {
      const saved = await window.studio.saveProjectPublishMetadata({projectId:selectedProject.id,...publishMeta});
      setPublishMeta(saved);
      setPublishMessage("YouTube metadata draft ကို Local SQLite ထဲတွင် သိမ်းပြီးပါပြီ။");
    } catch (err) { setPublishMessage(err.message || "Could not save publishing metadata."); }
    finally { setPublishBusy(false); }
  }
  async function uploadProjectToYouTube() {
    if (!selectedProject) return;
    setYoutubeUploadBusy(true); setPublishMessage(""); setYoutubeUploadProgress({percent:0,uploadedBytes:0,totalBytes:0});
    try {
      const result = await window.studio.uploadProjectToYouTube(selectedProject.id);
      setYoutubeUploaded(result); setYoutubeUploadProgress({percent:100,complete:true,uploadedBytes:0,totalBytes:0});
      setPublishMessage("YouTube သို့ upload ပြီးပါပြီ။ Video ID: "+result.videoId+" · Visibility: "+result.privacy_status);
    } catch (err) { setPublishMessage(err.message || "YouTube upload failed. You can retry; the resumable session is retained when possible."); }
    finally { setYoutubeUploadBusy(false); }
  }
  async function saveProjectQC() {
    if (!selectedProject) return;
    setQcBusy(true); setQcMessage("");
    try { const result = await window.studio.saveProjectQC({projectId:selectedProject.id,checks:qcChecks}); setQcChecks(result.checks || qcChecks); setQcApproved(false); setQcMessage("QC checklist ကို သိမ်းပြီးပါပြီ။"); }
    catch (err) { setQcMessage(err.message || "Could not save QC checklist."); }
    finally { setQcBusy(false); }
  }
  async function approveProjectQC() {
    if (!selectedProject) return;
    setQcBusy(true); setQcMessage("");
    try { const result = await window.studio.approveProjectQC(selectedProject.id); setQcApproved(Boolean(result.approved)); setQcMessage("လက်ရှိ MP4 ကို QC အတည်ပြုပြီးပါပြီ။ YouTube သို့ အလိုအလျောက်မတင်သေးပါ။"); }
    catch (err) { setQcMessage(err.message || "QC approval failed."); }
    finally { setQcBusy(false); }
  }
  async function openRenderedVideo() {
    if (!renderPath) return;
    try { await window.studio.openProjectVideo({filePath:renderPath}); }
    catch (err) { setRenderMessage(err.message || "Could not open rendered video."); }
  }

  async function saveProjectSubtitles() {
    if (!selectedProject || !subtitleSrt.trim()) return;
    setScriptBusy(true); setSubtitleMessage("");
    try {
      const result = await window.studio.saveProjectSubtitles({ projectId:selectedProject.id,subtitleSrt });
      setSubtitleSrt(result.subtitle_srt || "");
      setRenderPath("");
      setSubtitleMessage("Subtitle ပြင်ဆင်ချက်တွေကို project ထဲ သိမ်းပြီးပါပြီ။");
    } catch (err) { setSubtitleMessage(err.message || "Could not save subtitles."); }
    finally { setScriptBusy(false); }
  }
  async function exportProjectSubtitles() {
    if (!selectedProject || !subtitleSrt.trim()) return;
    try {
      const result = await window.studio.exportProjectSubtitles({ projectId:selectedProject.id,subtitleSrt });
      setSubtitleMessage(result.canceled ? "Export ကို ပယ်ဖျက်လိုက်ပါတယ်။" : "SRT subtitle file ကို export လုပ်ပြီးပါပြီ။");
    } catch (err) { setSubtitleMessage(err.message || "Subtitle export failed."); }
  }

  async function createProject(event) {
    event.preventDefault();
    if (!title.trim()) return;
    await window.studio.createProject(title);
    setTitle(""); setShowCreate(false); await refresh(); setPage("Projects");
  }
  function openSource(source = blankSource) {
    setError(""); setSourceDraft({ ...source }); setSourceModal(true);
  }
  async function saveSource(event) {
    event.preventDefault(); setError("");
    try {
      await window.studio.saveSource(sourceDraft);
      setSourceModal(false); setSourceDraft(blankSource); await refresh();
    } catch (err) { setError(err.message || "Could not save source."); }
  }
  async function removeSource(source) {
    if (!window.confirm(`Delete source "${source.name}"?`)) return;
    await window.studio.deleteSource(source.id); await refresh();
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Clapperboard size={21} /></div><div><strong>RECAP<span>STUDIO</span></strong><small>COUNTER-STRIKE 2</small></div></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>{navigation.map(({ label, icon: Icon }) => (
          <button key={label} className={page === label ? "nav-item active" : "nav-item"} onClick={() => setPage(label)}>
            <Icon size={17} /><span>{label}</span>{label === "Review Queue" && <i className="nav-dot" />}
          </button>
        ))}</nav>
        <div className="sidebar-bottom">
          <div className="system-card"><div className="system-heading"><span className="status-light" /> LOCAL SYSTEM</div><div className="system-row"><span>Database</span><b>{status.database || "unknown"}</b></div><div className="system-row"><span>Runtime</span><b>Electron</b></div></div>
          <div className="profile"><div className="avatar">CS</div><div><b>Studio Operator</b><small>Local workspace</small></div></div>
        </div>
      </aside>
      <main className="main-panel">
        <header className="topbar"><div className="breadcrumb">WORKSPACE <span>/</span> <b>{page.toUpperCase()}</b></div><div className="top-actions"><div className="live-pill"><span /> DEVELOPMENT MODE</div><button className="icon-button" aria-label="Notifications"><Bell size={18} /></button></div></header>
        <div className="page-content">
          <section className="welcome-row"><div><div className="eyebrow"><Sparkles size={13} /> YOUR CS2 CONTENT WORKFLOW</div><h1>{page === "Dashboard" ? "Production overview" : page}</h1><p>Collect the moments. Build the story. Create the recap.</p></div>{page !== "Sources" && page !== "Stories" && <button className="primary-button" onClick={() => setShowCreate(true)}><Plus size={17} /> New project</button>}</section>

          {page === "Dashboard" && <>
            <section className="stats-grid">
              <Stat icon={FolderKanban} label="TOTAL PROJECTS" value={String(projects.length).padStart(2, "0")} note="Saved locally" />
              <Stat icon={Radio} label="SAVED SOURCES" value={String(sources.length).padStart(2, "0")} note="Local source library" />
              <Stat icon={Clock3} label="AWAITING REVIEW" value="00" note="Approval required to publish" />
              <Stat icon={Activity} label="SYSTEM STATUS" value="READY" note="Local workspace online" />
            </section>
            <section className="content-grid">
              <div className="panel project-panel"><div className="panel-heading"><div><h2>Recent projects</h2><p>Your latest recap workspaces</p></div><button className="text-button" onClick={() => setPage("Projects")}>View all <span>↗</span></button></div>
                {projects.length === 0 ? <div className="empty-state"><div className="empty-icon"><FileVideo2 size={25} /></div><h3>No projects yet</h3><p>Create a project to start organizing matches, clips, and recap scripts.</p><button className="secondary-button" onClick={() => setShowCreate(true)}><Plus size={15} /> Create first project</button></div> : <ProjectList projects={projects} onOpen={openProject} />}
              </div>
              <div className="panel pipeline-panel"><div className="panel-heading"><div><h2>Production pipeline</h2><p>Daily recap workflow</p></div><span className="tag">PLANNED</span></div>
                <PipelineStep number="01" title="Collect sources" detail="Matches, news, demos and footage" /><PipelineStep number="02" title="Verify & analyze" detail="Cross-check facts and rank highlights" /><PipelineStep number="03" title="Script & narration" detail="Myanmar script, voice and subtitles" /><PipelineStep number="04" title="Render & review" detail="Long video and vertical Shorts" last />
                <div className="pipeline-note"><ShieldCheck size={16} /><span>Publishing stays locked until you approve the final video.</span></div>
              </div>
            </section>
            <section className="bottom-banner"><div className="banner-icon"><Upload size={19} /></div><div><b>Source library is ready</b><p>Add trusted CS2 news feeds, tournament pages, video links, and manual references.</p></div><button className="text-button banner-action" onClick={() => setPage("Sources")}>Manage sources ↗</button></section>
          </>}

          {page === "Projects" && <div className="panel full-panel"><div className="panel-heading"><div><h2>All projects</h2><p>Projects are stored in your local SQLite database.</p></div><button className="primary-button small" onClick={() => setShowCreate(true)}><Plus size={15} /> New project</button></div>{projects.length ? <ProjectList projects={projects} /> : <div className="empty-state"><div className="empty-icon"><Archive size={24} /></div><h3>Your project list is empty</h3><p>Create your first CS2 recap project.</p></div>}</div>}

          {page === "Project Workspace" && selectedProject && <div className="project-workspace">
            <button className="text-button back-button" onClick={() => setPage("Projects")}>← Back to projects</button>
            <div className="panel project-hero"><div className="project-hero-icon"><FileVideo2 size={25} /></div><div className="project-hero-copy"><div className="modal-kicker">PROJECT WORKSPACE · #{selectedProject.id}</div><h2>{selectedProject.title}</h2><p>Created {new Date(selectedProject.created_at.replace(" ", "T") + "Z").toLocaleString()}</p></div><span className="project-status">{selectedProject.status}</span></div>
            <div className="panel workspace-section project-stories-section"><div className="panel-heading"><div><h2>Selected recap stories</h2><p>Stories attached to this project for the next scripting stage.</p></div><span className="tag">{projectStories.length} SELECTED</span></div>
              {projectStories.length ? <div className="project-story-list">{projectStories.map((story,index) => <div className="project-story-item" key={story.id}><span className="project-story-rank">{String(index+1).padStart(2,"0")}</span><div><b>{story.title}</b><small>{story.category} · Priority {story.importance}/5 · {story.source_count} source(s) · {story.research_status || "not researched"}</small></div></div>)}</div> : <p className="project-story-empty">No stories attached to this project yet.</p>}</div>
            <div className="panel workspace-section script-workspace">
              <div className="panel-heading"><div><h2>Myanmar recap script</h2><p>Gemini က ရင်းမြစ်ဆောင်းပါးတွေကို ဖတ်ပြီး မြန်မာ Narration အဖြစ် ရေးသားပေးမယ်။</p></div><div className="script-actions"><button className="secondary-button" disabled={scriptBusy || narrationBusy || !projectStories.length} onClick={generateProjectScript}>{scriptBusy ? "Generating…" : "Generate with Gemini"}</button><button className="primary-button small" disabled={scriptBusy || narrationBusy || !projectScript.trim()} onClick={saveProjectScript}>Save edits</button></div></div>
              {scriptMessage && <p className="story-analysis-message">{scriptMessage}</p>}
              <textarea className="script-editor" value={projectScript} onChange={event => setProjectScript(event.target.value)} placeholder="Gemini နဲ့ ရင်းမြစ်အချက်အလက်တွေကို အခြေခံပြီး Recap Script ထုတ်ပါ။" />
              <div className="subtitle-workspace">
                <div className="subtitle-heading"><div><b>Myanmar subtitles · SRT</b><small>WAV segment durations are used after narration; timing inside each segment is estimated.</small></div><div className="script-actions"><button className="secondary-button" disabled={scriptBusy || narrationBusy || !projectScript.trim()} onClick={generateProjectSubtitles}>Generate estimated SRT</button><button className="secondary-button" disabled={scriptBusy || narrationBusy || !subtitleSrt.trim()} onClick={saveProjectSubtitles}>Save SRT</button><button className="primary-button small" disabled={!subtitleSrt.trim()} onClick={exportProjectSubtitles}>Export .srt</button></div></div>
                {subtitleMessage && <p className="story-analysis-message">{subtitleMessage}</p>}
                <textarea className="subtitle-editor" value={subtitleSrt} onChange={event => setSubtitleSrt(event.target.value)} placeholder="Generate subtitles from your edited Myanmar script." />
              </div>
              <div className="narration-panel">
                <div className="subtitle-heading"><div><b>Myanmar narration · Local TTS</b><small>Nara Mini v1 · Offline CPU inference · WAV output</small></div>
                  <div className="script-actions">
                    <select value={narrationVoice} onChange={event => setNarrationVoice(event.target.value)} disabled={narrationBusy}>
                      <option value="shoon">Shoon</option><option value="thazin">Thazin</option><option value="ko-banyar">Ko Banyar</option><option value="htet-myat">Htet Myat</option>
                    </select>
                    <button className="secondary-button" disabled={narrationBusy || scriptBusy || !projectScript.trim()} onClick={generateProjectAudio}>{narrationBusy ? "Generating audio…" : "Generate WAV narration"}</button>
                    <button className="primary-button small" disabled={!narrationPath || narrationBusy} onClick={openProjectAudio}>Play / Open WAV</button>
                  </div>
                </div>
                {narrationMessage && <p className="story-analysis-message">{narrationMessage}</p>}
                {narrationPath && <small className="narration-path">Saved audio: {narrationPath}</small>}
                <p className="narration-note">ပထမဆုံးအသုံးပြုရန် README ရှိ Nara Mini setup ကို တစ်ကြိမ်လုပ်ပါ။ CPU ပေါ်တွင် အချိန်ကြာနိုင်ပြီး WAV ဖိုင်ကို export ပြီးမှ ပြန်နားထောင်နိုင်သည်။ Script ပြောင်းလဲပါက အသံကို ပြန်ထုတ်ပါ။</p>
              </div>
              <div className="video-render-panel">
                <div className="subtitle-heading"><div><b>Video assembly · Timeline</b><small>YouTube, Twitch နဲ့ Reddit public clips တွေထဲက caption/title နဲ့ CS2 moment ကိုက်ညီမှုကို ရွေးပြီး yt-dlp + FFmpeg နဲ့ Timeline ထဲထည့်မယ်။ Visual / copyright QC ကို လူကိုယ်တိုင်လုပ်ရမယ်။</small></div><div className="script-actions"><button className="primary-button small" disabled={autoProduceBusy || scriptBusy || narrationBusy || renderBusy || visualBusy || videoSourceBusy} onClick={()=>runSurvivalProduction(false)}>{autoProduceBusy ? "Producing…" : "Produce Survival Audit"}</button><button className="secondary-button" disabled={autoProduceBusy || scriptBusy || narrationBusy || renderBusy || visualBusy || videoSourceBusy} onClick={()=>runSurvivalProduction(true)}>3-clip Dry Run</button><button className="text-button" disabled={autoProduceBusy || scriptBusy || narrationBusy || renderBusy || visualBusy || videoSourceBusy} onClick={()=>autoProduceProject("discover")}>Legacy News Recap</button>{autoProduceFailedStage && (autoProduceFailedStage.startsWith("survival") ? <button className="secondary-button" disabled={autoProduceBusy || scriptBusy || narrationBusy || renderBusy || visualBusy} onClick={()=>runSurvivalProduction(autoProduceFailedStage==="survival-dry-run")}>Retry Survival Audit</button> : <button className="secondary-button" disabled={autoProduceBusy || scriptBusy || narrationBusy || renderBusy || visualBusy} onClick={()=>autoProduceProject(autoProduceFailedStage)}>Resume from {autoProduceFailedStage==="script"?"Gemini Script":autoProduceFailedStage==="audio"?"Nara Voice / Subtitle":"Video Render"}</button>)}<button className="secondary-button" disabled={autoProduceBusy || visualBusy || renderBusy} onClick={addProjectVisuals}>{visualBusy ? "Working…" : "Import media"}</button><button className="secondary-button" disabled={visualBusy || renderBusy || !projectVisuals.length || !projectStories.length} onClick={arrangeProjectVisualsByStory}>Arrange by story</button><button className="primary-button small" disabled={renderBusy || visualBusy || !narrationPath || !subtitleSrt.trim() || !projectVisuals.length || renderPath.includes("survival-audit")} onClick={renderProjectVideo}>{renderBusy ? "Rendering MP4…" : "Render standard timeline"}</button></div></div>
                {autoProduceMessage && <p className="story-analysis-message">{autoProduceMessage}</p>}
                <div className="video-source-discovery">
                  <div className="subtitle-heading"><div><b>CS2 Moment & Video Discovery</b><small>ဒီနေ့ Survival case theme ကို ရွေးပါ။ Fail-signal query တွေနဲ့ YouTube/Twitch/Reddit မှာ candidate တွေကို အစုလိုက် harvest လုပ်ပြီး per-project sources_pool.json ထဲ queued/audited/rejected/used အဖြစ် ထိန်းထားမယ်။ Gemini Vision နဲ့ အမှားမတိုင်ခင် freeze point၊ အမှား၊ outcome နဲ့ HUD evidence ကို စစ်ပြီး Nara အသံနဲ့ case တစ်ခုချင်း render လုပ်ပါမယ်။</small></div><div className="theme-picker"><label htmlFor="recap-theme">Today’s recap theme</label><select id="recap-theme" value={recapTheme} disabled={videoSourceBusy || autoProduceBusy} onChange={event=>setRecapTheme(event.target.value)}>{recapThemes.map(theme=><option key={theme.id} value={theme.id}>{theme.label}</option>)}</select><small>{recapThemes.find(theme=>theme.id===recapTheme)?.description}</small><label className="publish-field">Render preset<select value={survivalPreset} disabled={autoProduceBusy || videoSourceBusy} onChange={event=>setSurvivalPreset(event.target.value)}><option value="clean_gameplay">Clean gameplay · keep HUD</option><option value="hide_sponsor_strip">Hide bottom sponsor strip · check HUD</option></select></label></div><button className="secondary-button" disabled={videoSourceBusy || visualBusy || autoProduceBusy} onClick={searchProjectVideoSources}>{videoSourceBusy ? "Harvesting source pool…" : "Harvest CS2 source pool"}</button></div>
                  {videoSourceMessage && <p className="story-analysis-message">{videoSourceMessage}</p>}{momentProgress && <p className="story-analysis-message">Theme video pipeline · {momentProgress.index}/{momentProgress.total} · {momentProgress.status==="completed" ? "ပြီးပြီ · "+Number(momentProgress.moments||0)+" moments" : (momentProgress.status==="downloading" || momentProgress.status==="downloading_source") ? "ရွေးထားတဲ့ Video Download လုပ်နေသည်" : momentProgress.status==="installing_downloader" ? "Downloader ပြင်ဆင်နေသည်" : momentProgress.status==="download_unavailable" ? "Download မရရှိ" : momentProgress.status==="cached" ? "Analysis cache" : momentProgress.status==="metadata_only" ? "Metadata fallback" : momentProgress.status==="survival_audit" ? "Gemini Vision Survival Audit" : momentProgress.status==="survival_render" ? "Freeze / Punishment case render" : momentProgress.status==="survival_complete" ? "Survival Audit complete" : "Gemini က Download Video ကိုကြည့်နေသည်"} · {momentProgress.title}{momentProgress.message ? " · "+momentProgress.message : ""}</p>}
                  {videoSources.length>0 && <div className="video-source-results">{videoSources.map(item=><div className="video-source-result" key={item.video_id}>{item.thumbnail_url && <img src={item.thumbnail_url} alt="" loading="lazy"/>}<div><b>{item.title}</b><small>{item.content_type||item.story_title} · {item.channel_title} · {Number(item.view_count||0).toLocaleString()} views · {Math.round(Number(item.duration_seconds||0))}s · discovery score {Number(item.moment_score||0)}</small><small>{item.description}</small><small>{item.platform==="Twitch" ? "Twitch public clip · metadata/title match only · human rights + visual review required" : item.platform==="Reddit" ? "Reddit-hosted public clip · title match only · human rights + visual review required" : "YouTube public video · not rights-cleared · human review required"}</small>{item.analysis && <small>{item.platform==="Twitch" || item.platform==="Reddit" ? "Caption/title match (not visual verification): " : "Gemini video analysis: "}{(item.analysis.moments||[]).map(moment=>moment.category+" "+moment.start_seconds+"–"+moment.end_seconds+"s · "+moment.headline_en).join(" | ") || "No clear moments detected."}</small>}{item.clip_download_error && <small>Clip download: {item.clip_download_error}</small>}{item.analysis_error && <small>Video analysis fallback: {item.analysis_error}</small>}<button className="text-button" onClick={()=>window.studio.openExternal(item.url)}>Open source ↗</button></div></div>)}</div>}
                  <p className="narration-note">YouTube မှာ Gemini က video ကို စစ်ပြီး timestamp ရှာမယ်။ Twitch မှာ game category + title/caption၊ Reddit မှာ CS2 community post + title/caption ကိုက်ညီမှုနဲ့ public clips ရွေးမယ် (Twitch/Reddit အတွက် visual analysis မဟုတ်သေးပါ)။ YouTube မှ timestamp ပါတဲ့ gameplay segment တွေ၊ Twitch မှ public clip တစ်ခုလုံးကို yt-dlp + FFmpeg နဲ့ တကယ် download လုပ်ပြီး Timeline ထဲထည့်မယ်။ အလိုအလျောက်ဖန်တီးတဲ့ PNG editorial cards မသုံးတော့ပါ။ Video မရရင် fake stills နဲ့ အစားမထိုးဘဲ download error ကိုပြမယ်။ Platform license label က copyright clearance မဟုတ်ပါ — clip တိုင်းကို လူကိုယ်တိုင်စစ်ပြီးမှ upload လုပ်ပါ။</p>
                </div>
                {visualMessage && <p className="story-analysis-message">{visualMessage}</p>}
                <div className="video-visual-list">{projectVisuals.length ? projectVisuals.map((visual,index) => <div className="video-visual-item" key={visual.id}><span>{String(index+1).padStart(2,"0")}</span><b title={visual.original_name}>{visual.media_type === "video" ? "▶ " : "▧ "}{visual.original_name}</b><label className="timeline-time-field">Story<select data-story-id defaultValue={visual.story_candidate_id == null ? "" : String(visual.story_candidate_id)} disabled={visualBusy || renderBusy}><option value="">Unassigned</option>{projectStories.map(story => <option key={story.id} value={story.id}>{story.selection_rank}. {story.title}</option>)}</select></label><label className="timeline-time-field">Transition<select data-transition-type defaultValue={visual.transition_type || "cut"} disabled={visualBusy || renderBusy}><option value="cut">Cut</option><option value="fade">Fade through black</option></select></label><label className="timeline-time-field">Start (s)<input data-timing-start type="number" min="0" max="86400" step="0.1" defaultValue={Number(visual.start_seconds || 0)} disabled={visualBusy || renderBusy || visual.media_type !== "video"} title="Video source in-point in seconds" /></label><label className="timeline-time-field">Duration (s)<input data-timing-duration type="number" min="0" max="86400" step="0.1" defaultValue={Number(visual.duration_seconds || 0)} disabled={visualBusy || renderBusy} title="0 means automatically divide remaining narration time" /></label><button className="text-button" disabled={visualBusy || renderBusy} onClick={event => saveProjectVisualTiming(visual.id,event)}>Save scene</button><button className="text-button" disabled={visualBusy || renderBusy || index===0} onClick={() => moveProjectVisual(visual.id,"up")}>↑</button><button className="text-button" disabled={visualBusy || renderBusy || index===projectVisuals.length-1} onClick={() => moveProjectVisual(visual.id,"down")}>↓</button><button className="text-button" disabled={visualBusy || renderBusy} onClick={() => removeProjectVisual(visual.id)}>Remove</button></div>) : <p className="project-story-empty">No timeline media imported. Add owned or licensed CS2 clips and images.</p>}</div>
                {renderMessage && <p className="story-analysis-message">{renderMessage}</p>}
                {renderPath && <div className="render-output"><small className="narration-path">Rendered MP4: {renderPath}</small><button className="secondary-button" onClick={openRenderedVideo}>Open rendered video</button></div>}
                <p className="narration-note">MP4 output: 1080p · 30 fps · H.264/AAC · Myanmar SRT burned in. Timeline items play in order. Set video Start (s) to choose the source in-point; set Duration (s) to choose each scene length. Duration 0 means Auto, sharing the remaining narration time equally. Custom durations must fit the narration length. Short clips loop to fill their slot. Reorder with ↑ / ↓. CPU rendering may take time.</p>
              </div>
              <div className="shorts-panel">
                 <div className="subtitle-heading"><div><b>YouTube Shorts · Vertical export</b><small>လက်ရှိ narration နဲ့ timeline ထဲက အပိုင်းတစ်ခုကို သီးခြား 9:16 MP4 အဖြစ် ထုတ်မယ်။ Long Recap ဖိုင်ကို မပြောင်းပါ။</small></div><span className="qc-state">9:16</span></div>
                 <div className="shorts-controls">
                   <label className="publish-field">Start time (seconds)<input type="number" min="0" step="1" value={shortStart} onChange={event=>setShortStart(event.target.value)} disabled={shortBusy}/></label>
                   <label className="publish-field">Duration (5–180 seconds)<input type="number" min="5" max="180" step="1" value={shortDuration} onChange={event=>setShortDuration(event.target.value)} disabled={shortBusy}/></label>
                 </div>
                 <div className="script-actions"><button className="primary-button small" disabled={shortBusy || renderBusy || visualBusy || !narrationPath || !subtitleSrt.trim() || !projectVisuals.length || !Number.isFinite(Number(shortStart)) || !Number.isFinite(Number(shortDuration)) || Number(shortStart)<0 || Number(shortDuration)<5 || Number(shortDuration)>180} onClick={renderProjectShort}>{shortBusy ? "Rendering Short…" : "Render vertical Short"}</button>{shortPath && <button className="secondary-button" onClick={openRenderedShort}>Open Short</button>}</div>
                 {shortMessage && <p className="story-analysis-message">{shortMessage}</p>}
                 {shortPath && <small className="narration-path">Short MP4: {shortPath}</small>}
                 <p className="narration-note">Short duration သည် ၅–၁၈၀ စက္ကန့်ဖြစ်ရမည်။ Start time သည် narration/timeline အတွင်းရှိရမည်။ Myanmar subtitles ကို ရွေးထားသောအချိန်နှင့်ကိုက်ညီအောင် ပြန်ညှိပြီး burn-in လုပ်မည်။ Vertical crop သည် 9:16 ဖြစ်သည်။ ဒီ export က QC-approved Long MP4 ကို မထိခိုက်စေပါ။</p>
               </div>
               <div className="script-source-list"><b>Linked source references · {scriptSources.length}</b>{scriptSources.length ? scriptSources.map((source,index) => <div key={index}><span>{source.story_title} · {source.source_name} {source.fetched ? "· Full article" : "· RSS / metadata"}</span><button className="text-button" onClick={() => window.studio.openExternal(source.url)}>Open ↗</button></div>) : <small>Generate a draft to populate source references.</small>}</div>
               <div className="qc-panel">
                 <div className="subtitle-heading"><div><b>Final video QC · Approval gate</b><small>လက်ရှိ MP4 ကို စစ်ဆေးပြီးမှ Approve လုပ်ပါ။ ပြန် Render လုပ်လျှင် ယခင် approval မသက်ဆိုင်တော့ပါ။</small></div><span className={qcApproved ? "qc-state approved" : "qc-state"}>{qcApproved ? "APPROVED" : "NOT APPROVED"}</span></div>
                 <div className="qc-checklist">{[["facts","သတင်းအချက်အလက်နှင့် score များကို ရင်းမြစ်နှင့် တိုက်စစ်ပြီးပြီ"],["narration","Narration အသံကို နားထောင်စစ်ပြီးပြီ"],["subtitles","စာတန်းနှင့် timing ကို စစ်ပြီးပြီ"],["visuals","Visual နှင့် Story ချိတ်ဆက်မှုကို စစ်ပြီးပြီ"],["rights","Media အသုံးပြုခွင့်ရှိကြောင်း အတည်ပြုပြီးပြီ"],["full_playback","နောက်ဆုံး MP4 ကို အစမှအဆုံး ကြည့်ပြီးပြီ"]].map(([key,label]) => <label key={key} className="qc-check"><input type="checkbox" checked={Boolean(qcChecks[key])} disabled={qcBusy} onChange={event => {setQcChecks(current => ({...current,[key]:event.target.checked}));setQcApproved(false);}}/><span>{label}</span></label>)}</div>
                 <div className="script-actions"><button className="secondary-button" disabled={qcBusy} onClick={saveProjectQC}>Save QC checklist</button><button className="primary-button small" disabled={qcBusy || !renderPath || !Object.values(qcChecks).every(Boolean)} onClick={approveProjectQC}>Approve final MP4</button></div>
                 {qcMessage && <p className="story-analysis-message">{qcMessage}</p>}
                 <p className="narration-note">Approval သည် လက်ရှိ MP4 အတွက်သာ ဖြစ်သည်။ ဤအဆင့်တွင် YouTube upload/publish မလုပ်ပါ။</p>
               </div>
               <div className="publish-panel">
                 <div className="publish-auth-row">
                   <div><b>Google / YouTube account</b><small>{youtubeAuth.connected ? "Account connected · refresh token encrypted by Windows secure storage" : youtubeAuth.configured ? "OAuth credentials ready · connect your channel" : "OAuth client credentials not configured"}</small></div>
                   <div className="script-actions">{youtubeAuth.connected ? <button className="secondary-button" disabled={youtubeAuthBusy} onClick={disconnectYouTubeAccount}>Disconnect</button> : <button className="primary-button small" disabled={youtubeAuthBusy || !youtubeAuth.configured || !youtubeAuth.secureStorage} onClick={connectYouTubeAccount}>{youtubeAuthBusy ? "Connecting…" : "Connect YouTube account"}</button>}</div>
                 </div>
                 {!youtubeAuth.configured && <p className="narration-note">Google Cloud မှ OAuth Client ID / Client Secret ကို ရယူပြီး project root .env ထဲတွင် GOOGLE_CLIENT_ID နှင့် GOOGLE_CLIENT_SECRET ဖြည့်ကာ app ကို restart လုပ်ပါ။ YouTube Data API v3 ကိုလည်း Enable လုပ်ထားရပါမယ်။</p>}
                 {!youtubeAuth.secureStorage && <p className="story-analysis-message">Windows secure storage မရနိုင်သေးပါ။ Token ကို plain text မသိမ်းပါ၊ account ချိတ်ဆက်ခြင်းကို ပိတ်ထားပါတယ်။</p>}

                 <div className="subtitle-heading"><div><b>YouTube publishing · Metadata draft</b><small>QC အတည်ပြုပြီးသော MP4 အတွက်သာ နောက်ပိုင်း upload လုပ်နိုင်မည်။ အခု metadata ကိုသာ ပြင်ဆင်သိမ်းဆည်းမည်။</small></div><span className="qc-state">DRAFT</span></div>
                 <label className="publish-field">Video title <input maxLength={100} value={publishMeta.title} onChange={event=>setPublishMeta(current=>({...current,title:event.target.value}))} placeholder="CS2 Weekly Recap — ..." /></label>
                 <label className="publish-field">Description <textarea rows={5} maxLength={5000} value={publishMeta.description} onChange={event=>setPublishMeta(current=>({...current,description:event.target.value}))} placeholder="ဒီ recap ထဲမှာ ပါဝင်တဲ့ သတင်းများ၊ source links နှင့် credits..." /></label>
                 <label className="publish-field">Tags <input value={(publishMeta.tags || []).join(", ")} onChange={event=>setPublishMeta(current=>({...current,tags:event.target.value.split(",").map(tag=>tag.trim()).filter(Boolean).slice(0,30)}))} placeholder="Counter-Strike 2, CS2, esports" /></label>
                 <label className="publish-field">Visibility <select value={publishMeta.privacy_status} onChange={event=>setPublishMeta(current=>({...current,privacy_status:event.target.value}))}><option value="private">Private (default)</option><option value="unlisted">Unlisted</option></select></label>
                 <div className="script-actions"><button className="secondary-button" disabled={publishBusy || !publishMeta.title.trim()} onClick={savePublishMetadata}>{publishBusy ? "Saving…" : "Save metadata draft"}</button></div>
                 {publishMessage && <p className="story-analysis-message">{publishMessage}</p>}
                 <div className="script-actions"><button className="primary-button small" disabled={youtubeUploadBusy || Boolean(youtubeUploaded) || !youtubeAuth.connected || !qcApproved || !renderPath || !publishMeta.title.trim()} onClick={uploadProjectToYouTube}>{youtubeUploadBusy ? "Uploading…" : youtubeUploaded ? "Uploaded successfully" : "Upload QC-approved MP4 to YouTube"}</button>{youtubeUploaded?.url && <a className="text-button" href={youtubeUploaded.url} onClick={event=>{event.preventDefault();window.studio.openExternal(youtubeUploaded.url);}}>Open uploaded video ↗</a>}</div>
                 {youtubeUploadProgress && <div className="upload-progress"><div className="upload-progress-label"><b>{youtubeUploadProgress.complete ? "Upload complete" : "Upload progress"}</b><span>{youtubeUploadProgress.percent || 0}%</span></div><div className="upload-progress-track"><span style={{width:(youtubeUploadProgress.percent||0)+"%"}} /></div>{youtubeUploadProgress.totalBytes > 0 && <small>{(youtubeUploadProgress.uploadedBytes/1048576).toFixed(1)} / {(youtubeUploadProgress.totalBytes/1048576).toFixed(1)} MB</small>}</div>}
                 <p className="narration-note">Upload သည် လက်ရှိ QC-approved Long Recap MP4 ကိုသာ အသုံးပြုသည်။ Private ကို default ထားပြီး Unlisted ကို ရွေးနိုင်သည်။ Public upload မရှိပါ။ မအောင်မြင်လျှင် ပြန်နှိပ်၍ resumable session မှ ဆက်လုပ်နိုင်သည်။</p>
               </div>
              <p className="script-disclaimer">ဒီဇာတ်ညွှန်းကို Gemini က ရင်းမြစ်စာသားများအပေါ် အခြေခံပြီး ရေးသားထားခြင်းဖြစ်သည်။ Score၊ ရလဒ်၊ quote၊ roster နှင့် player အချက်အလက်များကို မူရင်းရင်းမြစ်များနှင့် ထပ်မံစစ်ဆေးပြီးမှ အသုံးပြုပါ။</p>
            </div>
            <div className="project-workspace-grid"><div className="panel workspace-section"><div className="panel-heading"><div><h2>Project overview</h2><p>Workspace information</p></div></div><div className="detail-line"><span>Content type</span><b>{selectedProject.content_type}</b></div><div className="detail-line"><span>Project status</span><b>{selectedProject.status}</b></div><div className="detail-line"><span>Last updated</span><b>{new Date(selectedProject.updated_at.replace(" ", "T") + "Z").toLocaleString()}</b></div></div><div className="panel workspace-section"><div className="panel-heading"><div><h2>Production stages</h2><p>Project-specific workflow will appear here</p></div><span className="tag">NOT STARTED</span></div><PipelineStep number="01" title="Collect match sources" detail="News, match links, teams and players" /><PipelineStep number="02" title="Add footage & demo" detail="Owned or licensed media only" /><PipelineStep number="03" title="Build recap" detail="Verified facts, Myanmar script and voice" /><PipelineStep number="04" title="Review & render" detail="Approve before publishing" last /></div></div>
          </div>}

          {page === "Stories" && <div className="panel full-panel source-panel">
            <div className="panel-heading"><div><h2>Collected story inbox</h2><p>Local triage checks CS2 relevance and priority. Uncertain items stay in Review.</p></div><div className="story-toolbar"><button className="secondary-button" onClick={recommendStories}>Recommend top 5</button><button className="primary-button small" disabled={!selectedStoryIds.length || selectionBusy} onClick={createProjectFromSelection}>{selectionBusy ? "Creating…" : "Create recap project ("+selectedStoryIds.length+")"}</button><button className="secondary-button" onClick={refresh}>Refresh</button><button className="secondary-button" disabled={storyResearchBusy || !stories.length} onClick={researchStories}>{storyResearchBusy ? "Researching…" : "Research evidence"}</button><button className="primary-button small" disabled={storyAnalysisBusy || !stories.length} onClick={analyzeStories}>{storyAnalysisBusy ? "Analyzing…" : "Analyze stories"}</button></div></div>
            <div className="source-summary"><div><b>{stories.length}</b><span>UNIQUE STORIES</span></div><div><b>{stories.filter(item => Number(item.source_count) > 1).length}</b><span>CROSS-SOURCE MATCHES</span></div><div><b>{stories.filter(item => item.relevance === "relevant").length}</b><span>CS2 RELEVANT</span></div><div><b>{stories.filter(item => item.relevance === "review" || item.relevance === "pending").length}</b><span>NEEDS REVIEW</span></div></div>
            {storyAnalysisMessage && <p className="story-analysis-message">{storyAnalysisMessage}</p>}{storyResearchMessage && <p className="story-analysis-message">{storyResearchMessage}</p>}{selectionMessage && <p className="story-analysis-message">{selectionMessage}</p>}
            <div className="story-filters">{[["all","All"],["relevant","CS2 relevant"],["review","Needs review"],["irrelevant","Filtered out"]].map(([value,label]) => <button key={value} className={storyFilter === value ? "story-filter active" : "story-filter"} onClick={() => setStoryFilter(value)}>{label}</button>)}</div>
            {stories.length === 0 ? <div className="empty-state"><div className="empty-icon"><FileVideo2 size={24} /></div><h3>No collected stories yet</h3><p>Run RSS collection from Settings or collect a feed from the Sources page.</p></div> :
              <div className="source-list">{stories.filter(story => storyFilter === "all" || (storyFilter === "review" ? story.relevance === "review" || story.relevance === "pending" : story.relevance === storyFilter)).map(story => <div className="source-row story-row" key={story.id}><label className="story-select"><input type="checkbox" checked={selectedStoryIds.includes(story.id)} disabled={story.relevance === "irrelevant"} onChange={event => setSelectedStoryIds(current => event.target.checked ? [...current,story.id] : current.filter(id => id !== story.id))} /><span>Select</span></label><div className="source-symbol"><FileVideo2 size={17} /></div><div className="source-info"><div className="source-title"><b>{story.title}</b><span className="source-state active">{story.source_count} source{Number(story.source_count) === 1 ? "" : "s"}</span><span className={"story-state " + (story.relevance || "pending")}>{story.relevance || "pending"}</span></div><small>{story.category || "Unclassified"} · {story.published_at || "Publication date unavailable"} · {story.source_names || "Unknown source"}</small>{story.description && <p>{story.description.slice(0, 420)}{story.description.length > 420 ? "…" : ""}</p>}{story.research_summary && <p className="research-summary">{story.research_summary}</p>}
                  <StoryEvidence evidenceJson={story.evidence_json} />{story.claims_json && <div className="story-claims">{(() => { try { const claims = JSON.parse(story.claims_json); return claims.length ? claims.map((claim, index) => <span key={index}>Possible score: {claim.value} · {claim.source_count} article domain(s)</span>) : null; } catch { return null; } })()}</div>}<div className="story-meta"><span>Priority {story.importance || "—"}/5</span><span>Confidence: {story.confidence || "—"}</span><span>Evidence: {story.research_status || "not researched"}</span><span>Signals: {(() => { try { return JSON.parse(story.matched_terms || "[]").slice(0,5).join(", ") || "none"; } catch { return "unavailable"; } })()}</span></div><small>{story.canonical_url}</small></div><div className="source-actions"><button className="icon-button" title="Open story" onClick={() => window.studio.openExternal(story.canonical_url)}><ExternalLink size={15} /></button></div></div>)}</div>}
          </div>}
          {page === "Sources" && <div className="panel full-panel source-panel">
            <div className="panel-heading"><div><h2>Source library</h2><p>Keep track of the references used for CS2 recaps. Saved locally on this PC.</p></div><button className="primary-button small" onClick={() => openSource()}><Plus size={15} /> Add source</button></div>
            <div className="source-summary"><div><b>{sources.length}</b><span>TOTAL SOURCES</span></div><div><b>{sources.filter(s => s.status === "active").length}</b><span>ACTIVE</span></div><div><b>{sources.filter(s => s.status === "paused").length}</b><span>PAUSED</span></div></div>
            {sources.length === 0 ? <div className="empty-state"><div className="empty-icon"><Radio size={24} /></div><h3>No sources added yet</h3><p>Add official tournament sites, news pages, YouTube links, or your own reference URLs.</p><button className="secondary-button" onClick={() => openSource()}><Plus size={15} /> Add your first source</button></div> :
              <div className="source-list">{sources.map(source => <div className="source-row" key={source.id}><div className="source-symbol"><Radio size={17} /></div><div className="source-info"><div className="source-title"><b>{source.name}</b><span className={source.status === "active" ? "source-state active" : "source-state paused"}>{source.status}</span></div><small>{source.source_type}{source.url ? " · " + source.url : ""}</small>{source.notes && <p>{source.notes}</p>}</div><div className="source-actions"><SourceFeed source={source} />{source.url && <button className="icon-button" title="Open source" onClick={() => window.studio.openExternal(source.url)}><ExternalLink size={15} /></button>}<button className="icon-button" title={source.status === "active" ? "Edit / pause" : "Edit / activate"} onClick={() => openSource(source)}>{source.status === "active" ? <Pause size={15} /> : <Play size={15} />}</button><button className="icon-button" title="Edit source" onClick={() => openSource(source)}><Pencil size={15} /></button><button className="icon-button danger-button" title="Delete source" onClick={() => removeSource(source)}><Trash2 size={15} /></button></div></div>)}</div>}
          </div>}

          {page === "Settings" && <div className="panel full-panel automation-settings">
            <div className="panel-heading"><div><h2>Automation controls</h2><p>Background collection runs locally while this desktop app is open.</p></div><span className="tag">LOCAL AUTOMATION</span></div>
            <form onSubmit={saveAutomationSettings}>
              <label className="automation-toggle"><input type="checkbox" checked={automationSettings.auto_collect} onChange={e => setAutomationSettings({ ...automationSettings, auto_collect: e.target.checked })} /><span><b>Enable automatic RSS collection</b><small>Fetch active RSS / Atom sources automatically after startup and on the selected interval.</small></span></label>
              <label className="automation-field">COLLECTION INTERVAL
                <select value={automationSettings.collect_interval_minutes} onChange={e => setAutomationSettings({ ...automationSettings, collect_interval_minutes: Number(e.target.value) })}>
                  <option value={5}>Every 5 minutes</option><option value={10}>Every 10 minutes</option><option value={15}>Every 15 minutes</option><option value={30}>Every 30 minutes</option><option value={60}>Every hour</option><option value={180}>Every 3 hours</option><option value={360}>Every 6 hours</option><option value={720}>Every 12 hours</option><option value={1440}>Once a day</option>
                </select>
              </label>
              <div className="automation-actions"><button className="primary-button" type="submit">Save automation settings</button><button className="secondary-button" type="button" disabled={automationBusy} onClick={runCollectionNow}>{automationBusy ? "Collecting…" : "Run collection now"}</button></div>
            </form>
            {automationMessage && <p className="automation-message">{automationMessage}</p>}
            <div className="automation-footnote"><ShieldCheck size={16} /> This stage only collects and deduplicates feed entries. It does not publish anything. QC approval remains mandatory for publishing.</div>
          </div>}
          {page === "Review Queue" && <div className="panel placeholder-panel"><div className="empty-icon"><ShieldCheck size={25} /></div><h2>Human QC review</h2><p>All generated content will wait here for your review. Nothing will be published until you approve it.</p></div>}
          {page !== "Dashboard" && page !== "Projects" && page !== "Sources" && page !== "Stories" && page !== "Settings" && page !== "Review Queue" && <div className="panel placeholder-panel"><div className="empty-icon"><Radio size={25} /></div><h2>{page} module</h2><p>This module will be added in its own implementation stage. Existing project and database foundations remain intact.</p></div>}
        </div>
      </main>
      {showCreate && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowCreate(false)}><form className="modal" onSubmit={createProject}><div className="modal-kicker">NEW WORKSPACE</div><h2>Create a recap project</h2><p>Start a workspace for a tournament, match, player story, or daily CS2 recap.</p><label htmlFor="project-title">PROJECT NAME</label><input id="project-title" autoFocus value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. BLAST Premier — Daily Recap" /><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowCreate(false)}>Cancel</button><button className="primary-button" type="submit" disabled={!title.trim()}>Create project</button></div></form></div>}
      {sourceModal && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setSourceModal(false)}><form className="modal source-modal" onSubmit={saveSource}><div className="modal-kicker">{sourceDraft.id ? "EDIT SOURCE" : "SOURCE LIBRARY"}</div><h2>{sourceDraft.id ? "Update source" : "Add a source"}</h2><p>Save a source reference. This does not automatically download or reuse its media.</p>
        <label htmlFor="source-name">SOURCE NAME</label><input id="source-name" autoFocus value={sourceDraft.name} onChange={e => setSourceDraft({ ...sourceDraft, name: e.target.value })} placeholder="e.g. HLTV" />
        <label htmlFor="source-type">SOURCE TYPE</label><select id="source-type" value={sourceDraft.source_type} onChange={e => setSourceDraft({ ...sourceDraft, source_type: e.target.value })}><option>News</option><option>Tournament</option><option>Team / Player</option><option>YouTube / Video</option><option>Official Announcement</option><option>RSS / Atom Feed</option><option>Community</option><option>Other</option></select>
        <label htmlFor="source-url">URL (OPTIONAL)</label><input id="source-url" value={sourceDraft.url} onChange={e => setSourceDraft({ ...sourceDraft, url: e.target.value })} placeholder="https://..." />
        <label htmlFor="source-notes">NOTES (OPTIONAL)</label><textarea id="source-notes" rows="3" value={sourceDraft.notes} onChange={e => setSourceDraft({ ...sourceDraft, notes: e.target.value })} placeholder="What information can be found here?" />
        <label htmlFor="source-status">STATUS</label><select id="source-status" value={sourceDraft.status} onChange={e => setSourceDraft({ ...sourceDraft, status: e.target.value })}><option value="active">Active</option><option value="paused">Paused</option></select>
        {error && <div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setSourceModal(false)}>Cancel</button><button className="primary-button" type="submit" disabled={!sourceDraft.name.trim()}>Save source</button></div>
      </form></div>}
    </div>
  );
}


function StoryEvidence({ evidenceJson }) {
  let evidence = [];
  try { evidence = JSON.parse(evidenceJson || "[]"); } catch { evidence = []; }
  if (!Array.isArray(evidence) || !evidence.length) return null;
  return <details className="story-evidence">
    <summary>Source evidence · {evidence.length}</summary>
    <div className="story-evidence-list">{evidence.map((item, index) => (
      <div className="story-evidence-item" key={index}>
        <div className="story-evidence-heading">
          <b>{item.source_name || "Unknown source"}</b>
          <span className={item.video_analyzed ? "evidence-status fetched" : item.metadata_only ? "evidence-status snippet" : item.fetched ? "evidence-status fetched" : item.fetch_error ? "evidence-status failed" : "evidence-status snippet"}>
            {item.video_analyzed ? "VIDEO ANALYZED" : item.metadata_only ? "VIDEO METADATA" : item.fetched ? "FULL ARTICLE" : item.fetch_error ? "FETCH FAILED" : "RSS SNIPPET"}
          </span>
          {item.url && <button className="text-button" onClick={() => window.studio.openExternal(item.url)}>Open source ↗</button>}
        </div>
        {item.article_title && <div className="story-evidence-title">{item.article_title}</div>}
        {item.published_at && <small>{item.published_at}</small>}
        {item.fetch_error && !item.video_analyzed && !item.metadata_only && <p className="story-evidence-error">{item.fetch_error}</p>}{item.video_analyzed && <p className="story-evidence-excerpt">Gemini video analysis · AI-generated timestamps require playback review.</p>}
        {item.excerpt && <p className="story-evidence-excerpt">{item.excerpt}{item.excerpt.length >= 700 ? "…" : ""}</p>}
      </div>
    ))}</div>
    <p className="story-evidence-note">Collected source text is supporting material only; it is not independently fact-checked.</p>
  </details>;
}

function SourceFeed({ source }) {
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState(null);
  const [message, setMessage] = useState("");
  const supported = ["RSS / Atom Feed", "RSS", "Atom"].includes(source.source_type);
  async function collect() {
    setBusy(true); setMessage("");
    try {
      const result = await window.studio.collectSource(source.id);
      const rows = await window.studio.listSourceItems(source.id);
      setItems(rows);
      setMessage(`+${result.added} new · ${result.duplicates} duplicates`);
    } catch (err) { setMessage(err.message || "Feed collection failed."); }
    finally { setBusy(false); }
  }
  async function loadItems() {
    try { setItems(await window.studio.listSourceItems(source.id)); setMessage(""); }
    catch (err) { setMessage(err.message || "Could not load feed items."); }
  }
  if (!supported) return null;
  return <div className="feed-tools">
    <button className="feed-button" disabled={busy || source.status !== "active" || !source.url} onClick={collect}>{busy ? "Collecting…" : "Collect feed"}</button>
    <button className="feed-view-button" onClick={items === null ? loadItems : () => setItems(null)}>{items === null ? "Items" : "Hide"}</button>
    {message && <small className="feed-message">{message}</small>}
    {items !== null && <div className="feed-items">{items.length ? items.map(item => <div className="feed-item" key={item.id}><a href="#" onClick={e => { e.preventDefault(); window.studio.openExternal(item.url); }}>{item.title}</a><small>{item.published_at || item.collected_at}</small>{item.description && <p>{item.description}</p>}</div>) : <small>No collected items yet.</small>}</div>}
  </div>;
}

function Stat({ icon: Icon, label, value, note }) { return <div className="stat-card"><div className="stat-top"><span>{label}</span><Icon size={17} /></div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>; }
function PipelineStep({ number, title, detail, last }) { return <div className={last ? "pipeline-step last" : "pipeline-step"}><div className="step-number">{number}</div><div><b>{title}</b><small>{detail}</small></div><span className="step-state">NOT STARTED</span></div>; }
function ProjectList({ projects, onOpen }) { return <div className="project-list">{projects.map(project => <div className="project-row" key={project.id}><div className="project-symbol"><FileVideo2 size={18} /></div><div className="project-info"><b>{project.title}</b><small>Created {new Date(project.created_at.replace(" ", "T") + "Z").toLocaleDateString()}</small></div><span className="project-status">{project.status}</span><button className="open-project-button" onClick={() => onOpen(project)}>Open project <span>↗</span></button></div>)}</div>; }
