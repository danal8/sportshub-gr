import {formats,stageOf,tagMatch} from '../dist/postseason.js';
import {liveLeagues,parseLiveScoreboard} from '../dist/live-scores.js';
import {sameResultMatch} from '../dist/result-reconciliation.js';

// Verified 15 October results, keyed to the 36 ESPN standing IDs.
// https://www.uefa.com/uefaconferenceleague/news/02a8-2174cb200f25-b94693ddff4e-1000/
const opening=[
 [7672,2290,3,2],[489,139,2,1],[21943,572,1,1],[8169,997,2,4],
 [20301,20703,2,0],[443,20710,2,1],[10834,174,1,2],[19246,2528,1,1],
 [3611,7853,1,0],[105,22281,3,1],[331,20028,4,0],[909,2994,3,0],
 [152,3024,1,0],[8089,2922,1,1],[262,3101,1,1],[936,20025,2,0],
 [126,7922,3,2],[620,17856,2,1]
];
export function restoreOpening(matches,rows=[]){
 const date='2026-10-15',byId=new Map(rows.map(r=>[String(r.sourceTeamID),r]));
 const old=matches.filter(m=>m.date===date);
 if(old.length>=18||opening.some(pair=>pair.slice(0,2).some(k=>!byId.get(String(k))?.team)))return matches;
 const out=[...matches];
 for(const [h,a,x,y] of opening){
  const home=byId.get(String(h)),away=byId.get(String(a));
  const game={id:'uefa-conf-1-'+h,competition:'conference',home:home.team,away:away.team,homeIDs:{espn:String(h)},awayIDs:{espn:String(a)},homeBadge:home.badge,awayBadge:away.badge,round:'1',date,time:null,score:[x,y],scoreState:'final',scoreProvider:'UEFA',source:'https://www.uefa.com/uefaconferenceleague/news/02a8-2174cb200f25-b94693ddff4e-1000/'};
  if(!old.some(m=>sameResultMatch({...m,competition:'conference'},game)))out.push(game);
 }
 return out.filter(m=>m.date===date).length===18?out:matches;
}
// Import scheduled fixtures as well as scores. Avoid doubling the same pairing
// if provider spellings differ or a game moves to a different day.
export function mergeSchedule(matches,raw,id){
 const league=liveLeagues[id]?.[1];
 if(!formats[id]?.draw||raw.leagues?.[0]?.slug!==league)throw Error('Incorrect UEFA competition');
 const next=[...matches],entries=[];
 for(const m of parseLiveScoreboard(raw,id)){
  if(!stageOf(m,id)||!m.homeIDs.espn||!m.awayIDs.espn||m.homeIDs.espn===m.awayIDs.espn||!m.eventIDs.espn||/^(TBD|TBC|winner |loser |to be determined)/i.test(m.home)||/^(TBD|TBC|winner |loser |to be determined)/i.test(m.away))continue;
  const candidates=next.filter(x=>x.eventIDs?.espn===m.eventIDs.espn||sameResultMatch(x,m)||x.stage===m.stage&&x.leg===m.leg&&sameResultMatch({...x,date:m.date},m));
  if(candidates.length>1)continue;
  if(!candidates.length){
   next.push({...m,scoreCheckedAt:m.checkedAt,scoreSource:m.source,scoreProvider:m.provider});
  }else{
   const x=candidates[0];
   if(x.date!==m.date&&x.scoreState==='final')continue;
   next[next.indexOf(x)]={...x,date:m.date,time:m.time||x.time,stage:m.stage,leg:m.leg,round:m.stage,countsTowardStandings:false,homeIDs:{...x.homeIDs,...m.homeIDs},awayIDs:{...x.awayIDs,...m.awayIDs},eventIDs:{...x.eventIDs,...m.eventIDs},scheduleSource:m.source};
  }
  entries.push(m);
 }
 return {matches:next,entries};
}
export async function upcomingUEFA(id,matches,today,fetchJSON){
 if(id==='conference')matches=matches.map(m=>tagMatch(m,id));
 if(!formats[id]?.draw||today<formats[id].draw||today>'2027-06-06')return {matches,entries:[]};
 const url='https://site.web.api.espn.com/apis/site/v2/sports/soccer/'+liveLeagues[id][1]+'/scoreboard?region=us&lang=en&limit=200&dates=20270212-20270606';
 return mergeSchedule(matches,await fetchJSON(url),id);
}
