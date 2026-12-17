import {parseLiveScoreboard} from '../dist/live-scores.js';
import {sameResultMatch} from '../dist/result-reconciliation.js';
const date='2026-12-17';
const schedule='https://www.uefa.com/uefaconferenceleague/news/02a8-2174cb200f25-b94693ddff4e-1000--2026-27-conference-league-all-the-league-phase-fixtures/';
// The final league-phase round is simultaneous. Use a complete, verified
// 18-match scoreboard or leave the archived programme untouched.
export function mergeConferenceFinalRound(matches,raw,standings){
 if(raw?.leagues?.[0]?.slug!=='uefa.europa.conf')return matches;
 const entries=parseLiveScoreboard(raw,'conference').filter(m=>m.date===date);
 const teams=new Set(standings.map(r=>String(r.sourceTeamID)));
 const takingPart=new Set(entries.flatMap(m=>[m.homeIDs.espn,m.awayIDs.espn]));
 if(entries.length!==18||new Set(entries.map(m=>m.id)).size!==18||
    takingPart.size!==36||teams.size!==36||[...takingPart].some(id=>!id||!teams.has(id))||
    entries.some(m=>m.time!=='22:00'||!m.eventIDs.espn))return matches;
 return [...matches,...entries.filter(e=>!matches.some(m=>m.id===e.id||sameResultMatch(m,e))).map(e=>({...e,round:'6',scheduleSource:schedule}))];
}
