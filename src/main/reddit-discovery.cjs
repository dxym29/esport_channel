"use strict";
const https = require("node:https");
function getJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { "User-Agent": "CS2RecapStudio/1.0 (public clip discovery)", "Accept": "application/json" }, timeout: 20000 }, res => {
      const chunks=[]; let size=0;
      res.on("data",chunk=>{size+=chunk.length;if(size>3*1024*1024){req.destroy(new Error("Reddit response exceeded 3 MB."));return;}chunks.push(chunk);});
      res.on("end",()=>resolve({status:res.statusCode||0,body:Buffer.concat(chunks).toString("utf8")}));
    });
    req.on("timeout",()=>req.destroy(new Error("Reddit discovery timed out.")));req.on("error",reject);
  });
}
async function discoverRedditCS2Videos(){
  const queries=["CS2 throw OR biggest whiff OR fail OR misplay","Counter-Strike 2 teamkill OR TK OR choke OR overtime throw","CS2 bad peek OR overpeek OR economy mistake OR low HP","CS2 silver moments OR cringe OR clutch fail","CS2 Nuke fail OR missed easy shot OR lost 1v5"];
  const all=[];const failures=[];
  for(const query of queries){
    const url=new URL("https://www.reddit.com/r/GlobalOffensive+cs2/search.json");
    url.searchParams.set("q",query);url.searchParams.set("restrict_sr","1");url.searchParams.set("sort","new");url.searchParams.set("t","month");url.searchParams.set("limit","50");
    try{
      const response=await getJson(url.toString());
      if(response.status<200||response.status>=300)throw new Error("Reddit HTTP "+response.status);
      const data=JSON.parse(response.body||"{}");
      for(const child of data.data?.children||[]){
        const post=child.data||{};const media=post.secure_media?.reddit_video||post.media?.reddit_video;
        const duration=Number(media?.duration||0);
        if(!post.id||!post.is_video||!media||duration<15||duration>45)continue;
        const title=String(post.title||"");
        if(!/cs2|counter.?strike|clutch|ace|highlight|funny|wtf|fail|throw|whiff|team.?kill|choke|overpeek|misplay|mistake|economy|silver|cringe|tournament|pro play/i.test(title+" "+String(post.subreddit||"")))continue;
        const permalink="https://www.reddit.com"+String(post.permalink||"");
        all.push({video_id:"reddit_"+String(post.id),platform:"Reddit",story_id:null,story_title:"Reddit CS2 Community Clips",content_type:"Reddit Community Moment",moment_kind:"Gameplay / Community Moment",title,channel_title:String(post.author||"Reddit user"),description:String(post.selftext||"").slice(0,1000),published_at:new Date(Number(post.created_utc||0)*1000).toISOString(),thumbnail_url:String(post.thumbnail||"").startsWith("http")?String(post.thumbnail):"",duration_seconds:duration,fail_signal:/fail|throw|whiff|team.?kill|choke|overpeek|misplay|mistake|economy|silver|cringe|nuke/i.test(title),view_count:Number(post.ups||0),like_count:0,tags:[],youtube_license:"not_applicable",rights_verified:false,license:"Reddit-hosted public video — not rights-cleared; human review required",url:permalink,query,moment_score:Math.round(Math.min(30,Math.log10(Math.max(1,Number(post.ups||0)))*5)+(/fail|throw|whiff|team.?kill|choke|overpeek|misplay|mistake|economy|silver|cringe|nuke/i.test(title)?50:8)),analysis:{model:"Reddit caption/title matcher",video_summary:"Public Reddit-hosted video discovered through CS2 community post metadata; visual event not independently analyzed.",moments:[{start_seconds:0,end_seconds:Math.min(30,duration),category:"Community Clip",headline_en:title.slice(0,180),description_en:"Title-matched Reddit-hosted CS2 clip. Inspect the actual video before using it.",players:[],confidence:"medium",evidence:"Reddit post title, subreddit and engagement metadata only; no visual verification."}],analyzed_at:new Date().toISOString(),processing:"metadata-caption-match"}});
      }
    }catch(error){failures.push(String(error.message||error));}
  }
  const unique=[...new Map(all.map(item=>[item.video_id,item])).values()].sort((a,b)=>b.moment_score-a.moment_score).slice(0,40);
  return {items:unique,failed:failures.length,errors:failures};
}
module.exports={discoverRedditCS2Videos};
