import {readFile} from 'node:fs/promises';
import {sameResultMatch} from '../dist/result-reconciliation.js';
import {athensDay,shiftDay} from '../dist/core.js';

const leagues=new Set(['sl','seriea','laliga','ligue1']);
const timeInAthens=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Athens',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});

// Reuse the dated scoreboards, including games without a TV channel. An
// undated round slot is not evidence that the game starts on that Sunday.
export function applyKickoffs(id,matches,entries){
 if(!leagues.has(id))return matches;
 const games=entries.filter(x=>{
  const start=new Date(x.startsAt);
  return x.competition===id&&x.provider==='ESPN'&&/^espn-\d+$/.test(x.id)&&x.kickoffConfirmed!==false&&
   Number.isFinite(+start)&&athensDay(start)===x.date&&timeInAthens.format(start)===x.time&&
   x.date>='2026-07-01'&&x.date<'2027-07-01'&&x.home&&x.away;
 });
 const samePair=(m,x)=>sameResultMatch({...m,competition:id,date:x.date},{...x,eventIDs:{espn:x.id.slice(5)}});
 return matches.map(m=>{
  if(!m.date||m.scoreState==='final'||m.scoreState==='live'||m.score||m.time&&!m.kickoffEvent)return m;
  const hits=games.filter(x=>Math.abs(Date.parse(m.date)-Date.parse(x.date))<=3*86400000&&samePair(m,x));
  if(hits.length!==1)return m;
  const x=hits[0];
  if(m.kickoffEvent&&m.kickoffEvent!==x.id||matches.filter(other=>samePair(other,x)).length!==1)return m;
  return {...m,date:x.date,time:x.time,provisional:false,kickoffEvent:x.id,scheduleSource:'https://www.espn.com/soccer/match/_/gameId/'+x.id.slice(5)};
 });
}

// Derive the window from the saved source, so rebuilding a commit is deterministic.
export async function publishedKickoffs(folder,anchor){
 const days=Array.from({length:8},(_,i)=>shiftDay(anchor,i-1));
 const batches=await Promise.all(days.map(async date=>{
  try{
   const p=JSON.parse(await readFile(new URL('tv-details-'+date+'.json',folder)));
   if(p.date===date&&Array.isArray(p.entries))return p.entries.filter(x=>x?.date===date);
  }catch{}
  return [];
 }));
 return batches.flat();
}
