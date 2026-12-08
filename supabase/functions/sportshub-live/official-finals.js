import {athensDay} from './core.js';
import {parseEliteSchedule} from './elite-parser.js';

// Read only the official current-season feeds, and only while a fixture can have
// finished without a published final. Share a bounded cache across sport requests.
const sources={
 sl2:{sport:1,minimum:85,url:'https://www.sl2.gr/api/sportsdata/v1/competitions/sl2-2627/matches',provider:'Super League 2'},
 elite:{sport:3,minimum:60,url:'https://www.eliteleague.gr/schedule/',provider:'Elite League'},
};
const valid=s=>Array.isArray(s)&&s.length===2&&s.every(n=>Number.isInteger(n)&&n>=0&&n<400);
export function createOfficialFinals({fetchImpl=fetch,now=Date.now}={}){
 const cache=new Map(),pending=new Map();
 function get(id,url){
  const old=cache.get(id);if(old&&now()-old.at<60000)return old.value;
  if(!pending.has(id))pending.set(id,(async()=>{
   let value;
   try{
    const r=await fetchImpl(url,{cache:'no-store',signal:AbortSignal.timeout(6000)});
    if(!r.ok)throw Error('HTTP '+r.status);
    let matches;
    if(id==='sl2'){
     const rows=await r.json();if(!Array.isArray(rows)||rows.length!==240)throw Error('Incomplete SL2 matches');
     matches=rows.filter(x=>x.competition_slug==='sl2-2627'&&x.status==='finished').map(x=>({id:'sl2-'+x.id,date:x.date,home:x.home_team?.name_el,away:x.away_team?.name_el,score:[x.home_score,x.away_score],scoreState:'final'}));
    }else matches=parseEliteSchedule(await r.text());
    if(new Set(matches.map(x=>x.id)).size!==matches.length)throw Error('Ambiguous official fixtures');
    value={matches:new Map(matches.map(x=>[x.id,x])),checkedAt:new Date(now()).toISOString()};
   }catch(e){value={error:e.message};}
   cache.set(id,{at:now(),value});return value;
  })().finally(()=>pending.delete(id)));
  return pending.get(id);
 }
 return async(fixtures,date,sports)=>{
  const t=new Date(now()),day=athensDay(t),hour=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Athens',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t);
  const local=Date.parse(day+'T'+hour+':00Z'),entries=[],errors=[];
  await Promise.all(Object.entries(sources).map(async([id,{sport,minimum,url,provider}])=>{
   if(!sports.includes(sport))return;
   const candidates=fixtures.filter(m=>{
    if(m.competition!==id||m.date!==date||m.scoreState==='final'||!/^\d{2}:\d{2}$/.test(m.time||''))return false;
    const age=(local-Date.parse(m.date+'T'+m.time+':00Z'))/60000;
    return age>=minimum&&age<=36*60;
   });
   if(!candidates.length)return;
   const p=await get(id,url);if(p.error){errors.push({competition:id,error:p.error});return;}
   for(const m of candidates){
    const x=p.matches.get(m.id);
    if(!x||x.date!==date||x.home!==m.home||x.away!==m.away||x.scoreState!=='final'||!valid(x.score)||id==='elite'&&x.score[0]===x.score[1])continue;
    entries.push({...m,score:x.score,scoreState:'final',scoreCheckedAt:p.checkedAt,checkedAt:p.checkedAt,clock:null,scoreClock:null,source:url,provider,scoreProvider:provider});
   }
  }));
  return {entries,errors};
 };
}
