import{athensDay,shiftDay}from'./core.js?v=92';
import{broadcastDetails}from'./tv-meta.js?v=92';
const key='sh-tv-guide-2026-27';
let cached,loadedAt=0;
try{cached=JSON.parse(localStorage.getItem(key));}catch{}
// The broadcaster sometimes recycles its Scottish Premiership subtitle with an old season.
export function normalizeTVListing(m){
 if(/^William Hill Scottish Premier(?:ship)?(?: +20\d{2}[-–/]\d{2})?$/i.test(m.competitionLabel?.trim()||''))return{...m,sportLabel:'Ποδόσφαιρο',competitionLabel:'William Hill Premiership'};
 if(/Super\s*League|ACB Liga Endesa|Eredivisie|Cyprus League/i.test(m.competitionLabel||'')&&m.id?.startsWith('nova-'))return {...m,...broadcastDetails(m.competitionLabel)};
 return m;
}
export function selectTVGuide(payload,date,competition='all-tv'){
 const day=payload?.season==='2026-27'&&payload.days?.[date];
 if(!day||!Array.isArray(day.matches)||!Array.isArray(day.sources))return null;
 return{date,matches:day.matches.map(normalizeTVListing).map(m=>/EuroLeague|EuroCup|Bundesliga|Championship|Liga Portugal/i.test(m.competitionLabel||'')?{...m,...broadcastDetails(m.competitionLabel)}:m).filter(m=>m.date===date&&m.live&&m.time&&m.channel&&(competition==='all-tv'||m.competition===competition)),sources:day.sources.map(s=>({...s,...(payload.fallback?{fallback:payload.fallback}:{})}))};
}
const downloads=new Map();
async function download(name){
 if(!downloads.has(name)){
  const request=fetch('./snapshots/'+name+'.json',{cache:'no-store',signal:AbortSignal.timeout(6000)}).then(async r=>{
   if(!r.ok)throw Error('TV guide unavailable');
   const p=await r.json();
   if(p.season!=='2026-27'||!p.days||typeof p.days!=='object')throw Error('Invalid TV guide');
   return p;
  }).finally(()=>downloads.delete(name));
  downloads.set(name,request);
 }
 return downloads.get(name);
}
export async function loadTVGuide(date,{competition='all-tv',force=false}={}){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Invalid TV date');
 if(!force&&Date.now()-loadedAt<60000&&cached?.days?.[date])return selectTVGuide(cached,date,competition);
 const recent=date>=shiftDay(athensDay(),-2)&&date<=shiftDay(athensDay(),7);
 let failure;
 for(const file of recent?['tv-recent','tv-guide-2026-27']:['tv-guide-2026-27']){
  try{
   const p=await download(file),day=selectTVGuide(p,date,competition);
   if(!day)continue;
   // Only retain a small rolling window on the device, plus a requested archive day.
   const days=Object.fromEntries(Object.entries({...cached?.days,...p.days}).filter(([d])=>d===date||d>=shiftDay(athensDay(),-2)&&d<=shiftDay(athensDay(),7)));
   cached={season:p.season,days};loadedAt=Date.now();
   try{localStorage.setItem(key,JSON.stringify(cached));}catch{}
   return day;
  }catch(error){failure=error;}
 }
 if(cached?.days?.[date])return selectTVGuide({...cached,fallback:failure?.message||'TV guide unavailable'},date,competition);
 if(failure)throw failure;
 return null;
}
