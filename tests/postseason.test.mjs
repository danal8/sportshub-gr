import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {complete,regular,stageOf,tagMatch,tiesFor,seasonPayload,matchNote,withHistory} from '../dist/postseason.js';
import {controls,bracket,zone} from '../dist/postseason-view.js';
import {standingsCoverage} from '../dist/standings-health.js';
import {projectMatchStandings} from '../dist/match-standings.js';
import {euroGames} from '../dist/direct.js';
import {applyLiveScores,parseLiveScoreboard} from '../dist/live-scores.js';
import {mergeSchedule,restoreOpening,upcomingUEFA} from '../scripts/uefa-schedule.mjs';

const match=(date,home,away,score,competition='cl')=>({date:'2027-'+date,id:date,home,away,score,competition,scoreState:score?'final':null});
const first=match('04-27','Paris','Bayern',[5,4]),second=match('05-05','Bayern','Paris',[1,1]);
test('Replay 2025/26 semifinal and final scores in the 2026/27 calendar',()=>{
 const final={...match('06-05','Paris','Arsenal',[1,1]),penalties:[4,3]};
 const [semi,cup]=tiesFor([second,first,final],'cl');
 assert.deepEqual(semi.score,[6,5]);assert.equal(semi.winner,0);
 assert.deepEqual(cup.score,[1,1]);assert.equal(cup.winner,0);
 assert.match(matchNote(second,[first]),/Σύνολο 5–6.*Paris/);
 assert.match(bracket('cl',[first,second,final],[],'','2027-06-05',()=>0),/Paris → Arsenal/);
 assert.equal(tiesFor([{...final,penalties:null}],'cl')[0].winner,null);
});
test('Two legs, reversed shootout, no away-goal tiebreaker and no premature winner',()=>{
 for(const id of ['cl','europa','conference']){
  const a=match('02-18','A','B',[2,1],id),b=match('02-25','B','A',[1,0],id);
  assert.equal(tiesFor([a],id)[0].winner,null);
  assert.equal(tiesFor([b],id)[0].score,null);
  assert.equal(tiesFor([a,b],id)[0].winner,null);
  const c={...b,penalties:[5,4],extraTime:true};
  assert.equal(tiesFor([a,c],id)[0].winner,1);
  assert.match(matchNote(withHistory([a,c],id)[1],[]),/Σύνολο 2–2.*Παράταση.*5–4.*Πρόκριση · B/);
  const live={...b,scoreState:'live',score:[2,0],checkedAt:new Date().toISOString()};
  assert.deepEqual(tiesFor([a,live],id)[0].score,[2,3]);assert.equal(tiesFor([a,live],id)[0].winner,null);
  assert.equal(tiesFor([a,{...live,checkedAt:'2000-01-01'}],id)[0].score,null);
 }
});
test('Official EuroLeague importer includes Play-In, decider, series and Final Four, leaving EuroCup alone',()=>{
 const dates=['04-16','04-20','04-23','04-27','05-28','05-30'];
 const data=dates.map((d,i)=>({gameCode:380+i,round:38+i,phaseType:{code:['RS','PI','PI','PO','FF','FF'][i]},season:{code:'E2026'},local:{club:{name:'A'},score:87},road:{club:{name:'B'},score:78},played:true,confirmedDate:true,confirmedHour:true,utcDate:'2027-'+d+'T17:00:00Z'}));
 const games=euroGames({data,total:6},'E','2026');
 assert.deepEqual(games.map(m=>m.round),['38','pi','decider','po','sf','final']);
 assert.equal(games.filter(m=>regular(m)).length,1);
 assert.equal(euroGames({data:data.slice(1),total:5},'U','2026').length,0);
 assert.equal(tiesFor(games,'el').length,5);
 assert.equal(stageOf(games[0]),null);
});
test('EuroLeague series counted by wins, home changes, dead games and daily history',()=>{
 const series=['04-27','04-29','05-04','05-06','05-12'].map((d,i)=>match(d,...(i===2||i===3?['B','A']:['A','B']),[[80,81],[80,82],[78,80],[80,83],[81,64]][i],'el'));
 assert.deepEqual(tiesFor(series,'el')[0].score,[3,2]);
 assert.equal(tiesFor(series.slice(0,4),'el')[0].winner,null);
 assert.match(matchNote(withHistory(series,'el')[4],[]),/Game 5 · Σειρά 3–2 · Πρόκριση · A/);
 const sweep=series.map((m,i)=>({...m,score:i===2?[70,80]:[80,70]}));
 assert.equal(tiesFor(sweep,'el')[0].games.length,3);
 assert.equal(tiesFor(sweep,'el')[0].winner,0);
});
test('Archive is protected from knockout results and live standings projection',()=>{
 for(const id of ['cl','europa','conference','el']){
  const rows=Array.from({length:id==='el'?20:36},(_,i)=>({rank:i+1,team:'Team '+i,played:id==='el'?38:id==='conference'?6:8}));
  const m=match(id==='el'?'04-20':'02-18','Team 1','Team 2',[1,0],id);
  assert.ok(complete(id,rows));assert.equal(regular(m),false);
  assert.equal(standingsCoverage([m],rows).confirmedGames,0);
  assert.equal(projectMatchStandings({id,sport:'football'},{payload:{standings:rows},matches:[]},[{...m,scoreState:'live',checkedAt:new Date().toISOString()}]).live,false);
  assert.deepEqual(seasonPayload({matches:[m],standings:[]},id,{standings:rows}).standings,rows);
  assert.equal(zone(id,rows[0]),'zone-direct');assert.equal(zone(id,rows[8]),'zone-play');
  assert.match(controls(id,false,rows),/Τελική κατάταξη/);
  assert.match(bracket(id,[],rows,'','2026-12-19',()=>0),id==='el'?/Final Four/:/Πιθανοί αντίπαλοι/);
 }
});
test('Conference opening restored once and all 36 clubs have six games',async()=>{
 const p=JSON.parse(await readFile('dist/snapshots/conference-2026-27.json','utf8'));
 const base=p.matches.filter(m=>m.date!=='2026-10-15');
 const restored=restoreOpening(base,p.standings);
 assert.equal(restoreOpening(restored,p.standings).length,restored.length);
 const league=restored.filter(m=>m.date>='2026-10-15'&&m.date<='2026-12-17');
 assert.equal(league.length,108);
 for(const r of p.standings){
  const games=league.filter(m=>[m.homeIDs?.espn,m.awayIDs?.espn].includes(r.sourceTeamID));
  assert.equal(games.length,6,r.team);
  assert.equal(games.filter(m=>m.homeIDs.espn===r.sourceTeamID).length,3,r.team);
  const pts=games.reduce((sum,m)=>{const i=Number(m.awayIDs.espn===r.sourceTeamID);return sum+(m.score[i]>m.score[1-i]?3:m.score[0]===m.score[1]?1:0);},0);
  assert.equal(pts,r.points,r.team);
 }
 assert.equal(league.filter(m=>m.date==='2026-10-15').length,18);
 assert.ok(league.some(m=>m.date==='2026-10-15'&&m.homeIDs?.espn==='443'&&m.score.join('-')==='2-1'));
});
test('Future ESPN fixtures are validated, merged once, and retain shootout data',async()=>{
 const raw={leagues:[{slug:'uefa.champions',season:{year:2026}}],events:[{id:'7',date:'2027-06-05T19:00Z',competitions:[{status:{type:{state:'pre'}},competitors:['home','away'].map((homeAway,i)=>({homeAway,team:{displayName:['A','B'][i],id:String(i+1)},score:'1'}))}]}]};
 const pre=await upcomingUEFA('cl',[],'2027-01-29',async()=>raw);
 assert.equal(pre.matches.length,1);assert.equal(pre.matches[0].score,null);
 assert.equal(mergeSchedule(pre.matches,raw,'cl').matches.length,1);
 assert.throws(()=>mergeSchedule([],raw,'conference'));
 const g=raw.events[0].competitions[0];g.status.type={name:'STATUS_FINAL_PEN',completed:true};g.competitors[0].shootoutScore=4;g.competitors[1].shootoutScore=3;
 const final=applyLiveScores(pre.matches,parseLiveScoreboard(raw,'cl'));
 assert.deepEqual(final[0].penalties,[4,3]);assert.equal(tiesFor(final,'cl')[0].winner,0);
 assert.equal(seasonPayload({matches:[]},'cl',pre).matches.length,1);
});

test('Play-In winners and loser progress before the next games have a confirmed time',()=>{
 const rows=Array.from({length:20},(_,i)=>({rank:i+1,played:38,team:'Club '+(i+1)}));
 const upper=match('04-20','Club 7','Club 8',[67,75],'el');
 const lower={...match('04-20','Club 9','Club 10',[78,71],'el'),id:'lower'};
 const last=match('04-23','Club 7','Club 9',[98,72],'el');
 const html=bracket('el',[upper,lower],rows,'','2027-04-21',()=>1);
 assert.match(html,/Club 7<\/span><small>↔<\/small><span>Club 9/);
 const decided=bracket('el',[upper,lower,last],rows,'','2027-04-24',()=>1);
 assert.match(decided,/Club 1<\/span><small>↔<\/small><span>Club 7/);
 assert.match(decided,/Club 2<\/span><small>↔<\/small><span>Club 8/);
});
