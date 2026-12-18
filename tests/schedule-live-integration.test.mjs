import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {applyKickoffs} from '../scripts/fixture-times.mjs';
import {attachChannels} from '../scripts/build-daily-schedule.mjs';
import {broadcastDetails} from '../dist/tv-meta.js';
import {filterMatches} from '../dist/core.js';
import {selectTVGuide} from '../dist/tv-guide.js';
import {loadLiveScores,isFreshLive} from '../dist/live-scores.js';
import {loadFlashScores} from '../dist/flashscore.js';
import {preserveConfirmedResults} from '../dist/result-reconciliation.js';

const date='2026-12-19',season='2026-27',fixture={id:'season-1',home:'AC Milan',away:'Como 1907',competition:'seriea',date:'2026-12-20'};
const event={...fixture,date,provider:'ESPN',id:'espn-123',time:'19:00',startsAt:date+'T17:00Z'};

test('Kickoffs move the unique home/away pairing while retaining its ID, even after a calendar refresh',()=>{
 const next=applyKickoffs('seriea',[fixture],[event]);
 assert.equal(next[0].date,date);
 assert.equal(next[0].time,'19:00');
 assert.equal(next[0].id,fixture.id);
 assert.deepEqual(applyKickoffs('seriea',next,[event]),next);
 const saved=preserveConfirmedResults({matches:[fixture]},{matches:next},'seriea');
 assert.equal(saved.matches[0].date,date);
 assert.equal(saved.matches[0].time,'19:00');
 for(const bad of [{time:'17:00'},{date:'2026-12-20'},{provider:'unknown'},{competition:'sl'},{kickoffConfirmed:false},{home:event.away,away:event.home}]){
  assert.deepEqual(applyKickoffs('seriea',[fixture],[{...event,...bad}]),[fixture]);
 }
 for(const change of [{scoreState:'final',score:[2,0]},{time:'17:45'},{date:'2026-12-01'}]){
  const m={...fixture,...change};assert.deepEqual(applyKickoffs('seriea',[m],[event]),[m]);
 }
 const two=[fixture,{...fixture,id:'season-2'}];
 assert.deepEqual(applyKickoffs('seriea',two,[event]),two);
 assert.deepEqual(applyKickoffs('seriea',[fixture],[event,{...event,id:'espn-124'}]),[fixture]);
});
test('Season year does not select Division 2 and foreign basketball never becomes Greek football',()=>{
 assert.equal(broadcastDetails('Super League 2026/27').competition,'sl');
 assert.equal(broadcastDetails('Super League 2 2026/27').competition,'sl2');
 assert.equal(broadcastDetails('Turkish Basketball Super League').competition,'other');
 const m={id:'nova-x',date,live:true,channel:'Novasports',time:'19:30',home:'Asteras AKTOR',away:'ΠΑΟΚ',competitionLabel:'Super League 2026/27',competition:'sl2'};
 const guide={season,days:{[date]:{matches:[m],sources:[]}}};
 assert.equal(selectTVGuide(guide,date,'sl').matches.length,1);
 assert.equal(selectTVGuide(guide,date,'sl2').matches.length,0);
 const game={competition:'sl',date,time:'19:30',home:'Asteras Tripolis',away:'PAOK'};
 const rows=[game,{...game,time:'20:30',home:'Other'}];
 attachChannels(rows,guide);
 assert.equal(game.channel,'Novasports');
 assert.equal(rows[1].channel,undefined);
 assert.deepEqual(filterMatches(rows,{search:'nova'}),[game]);
 for(const change of [{date:'2026-12-20'},{time:'20:30'},{competition:'sl2'},{home:game.away,away:game.home}]){
  const copy={...game,...change,channel:null};attachChannels([copy],guide);assert.equal(copy.channel,null);
 }
});
test('Compact guide has identical days to the archive and contains no scores',async()=>{
 const get=async name=>JSON.parse(await readFile('docs/snapshots/'+name+'.json'));
 const recent=await get('tv-recent'),archive=await get('tv-guide-2026-27');
 const days=Object.entries(recent.days);assert.ok(days.length&&days.length<=10);
 for(const [date,day] of days){
  assert.deepEqual(day,archive.days[date]);
  assert.ok(day.matches.every(m=>!('score'in m)&&!('scoreState'in m)));
 }
});
test('The ESPN scoreboard is usable before a slow relay and a slow Flashscore request finish',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.parse(date+'T18:00Z')});
 let release,delivered=false;
 const gate=new Promise(resolve=>release=resolve);
 const raw={leagues:[{season:{year:2026}}],events:[{id:'123',date:event.startsAt,status:{displayClock:'60',type:{state:'in'}},competitions:[{competitors:[{homeAway:'home',team:{displayName:event.home},score:'2'},{homeAway:'away',team:{displayName:event.away},score:'1'}]}]}]};
 t.mock.method(globalThis,'fetch',async url=>{
  if(String(url).includes('/ita.1/'))return Response.json(raw);
  await gate;throw Error('offline');
 });
 const game={...fixture,date};
 const pending=loadLiveScores([game],date,{force:true,onUpdate:p=>{delivered=p.entries.some(m=>isFreshLive(m)&&m.score.join('-')==='2-1');}});
 await new Promise(resolve=>setImmediate(resolve));
 release();assert.ok(delivered);
 const report=await pending;assert.equal(report.entries.length,1);assert.equal(report.entries[0].provider,'ESPN');
});
test('A relay final prevails over a delayed direct live score and maps to the requesting view',async t=>{
 const now=Date.parse(date+'T18:00Z');t.mock.timers.enable({apis:['Date'],now});
 const game={...fixture,date},end={...game,score:[3,1],scoreState:'final',scoreCheckedAt:new Date(now).toISOString()};
 const feed='SA÷1¬~ZA÷Serie A¬ZL÷/football/italy/serie-a/¬~AA÷abc¬AD÷'+Date.parse(event.startsAt)/1000+'¬AB÷2¬AC÷13¬AE÷AC Milan¬AF÷Como 1907¬AG÷2¬AH÷1¬';
 const fetchImpl=async url=>url.includes('flashscore.ninja')?new Response(feed):Response.json({season,provider:'SportsHub live relay',entries:[end]});
 const results=await Promise.all(['tv-1','season-1'].map(id=>loadFlashScores([{...game,id}],date,{fetchImpl})));
 assert.deepEqual(results.map(r=>r.entries.map(m=>[m.id,m.scoreState,m.score])),[[['tv-1','final',[3,1]]],[['season-1','final',[3,1]]]]);
});

import {parseFlashscore} from '../dist/flashscore.js';
import {parseFlashscore as parseRelay} from '../supabase/functions/sportshub-live/flashscore.js';
test('All five unmatched spellings from the 17–18 December relay resolve in the browser and on the server',()=>{
 for(const [competition,sport,path,home,away,first,second] of [
  ['el',3,'basketball/europe/euroleague','Crvena Zvezda Meridianbet Belgrade','Besiktas Fuzul Istanbul','Ερυθρός Αστέρας','Μπεσικτάς'],
  ['el',3,'basketball/europe/euroleague','LDLC ASVEL Villeurbanne','Dubai Basketball','Βιλλερμπάν','Ντουμπάι'],
  ['elite',3,'basketball/greece/elite-league','ΑΕ ΨΥΧΙΚΟΥ','Α.Ε. ΓΛΑΥΚΟΥ ΕΣΠΕΡΟΥ','Ψυχικό','Γλαύκος Έσπερος'],
  ['volley-m',12,'volleyball/greece/volley-league','Πανιώνιος Betsson','Π.Α.Ο.Κ.','Πανιώνιος','ΠΑΟΚ'],
  ['conference',1,'football/europe/conference-league','Universitatea Craiova','F.C. København','Ουνιβερσιτάτεα Κραϊόβα','Κοπεγχάγη']
 ]){
  const m={id:competition,competition,home,away,date};
  const feed='SA÷'+sport+'¬~ZA÷league¬ZL÷/'+path+'/¬~AA÷abc¬AD÷'+Date.parse(event.startsAt)/1000+'¬AB÷2¬AC÷13¬AE÷'+first+'¬AF÷'+second+'¬AG÷1¬AH÷0¬';
  for(const parse of [parseFlashscore,parseRelay]){
   assert.equal(parse(feed,[m],{date,sport}).entries[0]?.id,m.id,home);
   assert.equal(parse(feed,[{...m,home:away,away:home}],{date,sport}).entries.length,0);
   assert.equal(parse(feed,[m,{...m,id:'duplicate'}],{date,sport}).entries.length,0);
  }
 }
});
test('Nova searches match Latin and mixed Greek TV labels',()=>{
 const rows=[{channel:'ΝovasportsStart'},{channel:'Novasports Εxtra1'},{channel:'Magenta Sport 2'}];
 for(const search of ['Nova','nova sports','Novasports'])assert.deepEqual(filterMatches(rows,{search}),rows.slice(0,2));
 assert.deepEqual(filterMatches(rows,{search:'extra'}),[rows[1]]);
});

import {catalogRoster} from '../dist/detail-data.js';
test('Panathinaikos has a local EuroLeague roster and portrait when the live club endpoint is unavailable',async()=>{
 const p=JSON.parse(await readFile('docs/rosters/el.json','utf8'));
 const team=catalogRoster(p,'Panathinaikos AKTOR Athens',{id:'el',sport:'basketball'});
 assert.ok(team?.players?.length>=5);
 assert.ok(team.players.some(p=>p.photo?.startsWith('https://')));
});
