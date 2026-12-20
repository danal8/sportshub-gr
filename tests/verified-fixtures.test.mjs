import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reconcileVerifiedFixtures} from '../dist/verified-fixtures.js';
import {volleyStandings} from '../dist/volley-standings.js';
const snapshot=id=>JSON.parse(readFileSync(new URL('../dist/snapshots/'+id+'-2026-27.json',import.meta.url))).matches;
test('schedule corrections preserve identities and prefer an upstream rescheduled fixture',()=>{
 for(const [id,home,away,date,time] of [
  ['ligue1','ES Troyes AC','Olympique Lyonnais','2026-12-06','16:00'],
  ['ligue1','Stade Rennais FC 1901','Stade Brestois 29','2026-12-06','18:15'],
  ['ligue1','Olympique de Marseille','OGC Nice','2026-12-06','21:45'],
  ['sl','Olympiakos Piraeus','AEK','2026-12-23','20:00'],
 ]){
  const old={id:'old',round:13,home,away,date:'2026-12-05',time:null};
  const fixed=reconcileVerifiedFixtures(id,[old])[0];
  assert.deepEqual([fixed.id,fixed.date,fixed.time],['old',date,time]);
  assert.deepEqual(reconcileVerifiedFixtures(id,[old,{...fixed,id:'upstream'}]).map(m=>m.id),['upstream']);
  assert.deepEqual(reconcileVerifiedFixtures(id,[{...old,round:14}])[0].date,old.date);
 }
});
test('all six verified volleyball finals update standings without overriding confirmed scores',()=>{
 const old=snapshot('volley-m').filter(m=>Number(m.round)<=7).map(m=>[37,39,40].some(n=>m.id==='volley-m-7-'+n)?{...m,scoreState:null,score:null}:m);
 const matches=reconcileVerifiedFixtures('volley-m',old),round=matches.filter(m=>String(m.round)==='7');
 assert.equal(round.length,6);
 assert.ok(round.every(m=>m.scoreState==='final'));
 assert.equal(volleyStandings(matches).find(t=>t.team==='Παναθηναϊκός Α.Ο.').played,7);
 assert.deepEqual(reconcileVerifiedFixtures('volley-m',[{...round.find(m=>m.id==='volley-m-7-40'),score:[3,1]}])[0].score,[3,1]);
 assert.deepEqual(reconcileVerifiedFixtures('volley-m',matches),matches);
});
test('Monday kickoffs do not appear in the Sunday results denominator',()=>{
 for(const [id,round,home,away,time] of [
  ['seriea',14,'Venezia FC','US Sassuolo Calcio','19:30'],
  ['seriea',14,'ACF Fiorentina','Cagliari Calcio','21:45'],
  ['laliga',15,'Sevilla FC','Málaga CF','22:00'],
 ]){
  const old={id:'fixture',round,home,away,date:'2026-12-06',time:null};
  const fixed=reconcileVerifiedFixtures(id,[old])[0];
  assert.deepEqual([fixed.id,fixed.date,fixed.time],['fixture','2026-12-07',time]);
  const final={...old,scoreState:'final',score:[2,0]};
  assert.deepEqual(reconcileVerifiedFixtures(id,[final]),[final]);
 }
});
test('official same-day kickoff survives collection of the Celje final',()=>{
 const old={id:'europa-87865',round:'6',home:'NK Celje',away:'Olympiakos Piräus',date:'2026-12-10',time:'22:00',score:[1,1],scoreState:'final',scoreProvider:'ESPN'};
 const [fixed]=reconcileVerifiedFixtures('europa',[old]);
 assert.deepEqual(fixed,{...old,time:'19:45',scheduleSource:'https://www.uefa.com/uefaeuropaleague/news/02aa-21f3c41db477-46d985fb7724-1000--change-of-kick-off-time-for-celje-vs-olympiacos/',provisional:false});
 assert.deepEqual(reconcileVerifiedFixtures('europa',[fixed]),[fixed]);
 assert.deepEqual(reconcileVerifiedFixtures('europa',[{...old,round:'7'}]),[{...old,round:'7'}]);
});
test('official Friday kickoffs replace provisional round dates without duplicates',()=>{
 for(const [id,round,home,away,wrong,time] of [
  ['seriea',15,'Udinese Calcio','Frosinone Calcio','2026-12-13','21:45'],
  ['laliga',16,'Elche CF','Sevilla FC','2026-12-13','22:00'],
  ['ligue1',14,'AJ Auxerre','Toulouse FC','2026-12-12','21:45'],
 ]){
  const old={id:'fixture',round,home,away,date:wrong,time:null};
  const fixed=reconcileVerifiedFixtures(id,[old])[0];
  assert.deepEqual([fixed.id,fixed.date,fixed.time,fixed.provisional],['fixture','2026-12-11',time,false]);
  assert.deepEqual(reconcileVerifiedFixtures(id,[old,fixed]),[fixed]);
 }
});
test('11 December final updates require exact match and update the volleyball table',()=>{
 const rows=snapshot('volley-m').filter(m=>m.date<='2026-12-11');
 const fixture=rows.find(m=>m.id==='volley-m-8-44');
 const blank={...fixture,score:null,scoreState:null};
 const fixed=reconcileVerifiedFixtures('volley-m',[blank])[0];
 assert.deepEqual(fixed.score,[3,1]);
 assert.equal(fixed.scoreState,'final');
 assert.equal(reconcileVerifiedFixtures('volley-m',[{...blank,date:'2026-12-12'}])[0].scoreState,null);
 const table=volleyStandings(rows.map(m=>m.id===fixture.id?fixed:m));
 assert.deepEqual(table.filter(t=>[fixture.home,fixture.away].includes(t.team)).map(t=>[t.played,t.points]),[[8,11],[8,7]]);
 const ownFinal={...fixture,score:[3,2],scoreState:'final'};
 assert.deepEqual(reconcileVerifiedFixtures('volley-m',[ownFinal]),[ownFinal]);
});
test('provisional Saturday league games move to official Athens dates and times',()=>{
 const games=[['seriea','15','Cagliari Calcio','Venezia FC','2026-12-13','2026-12-12','16:00'],['laliga','16','Málaga CF','FC Barcelona','2026-12-13','2026-12-12','19:30'],['ligue1','14','FC Lorient','Lille OSC','2026-12-12','2026-12-13','16:00']];
 for(const [id,round,home,away,wrong,date,time] of games){
  const [m]=reconcileVerifiedFixtures(id,[{id:'m',round,home,away,date:wrong,time:null}]);
  assert.deepEqual([m.id,m.date,m.time],['m',date,time]);
 }
});

test('verified Serie A matchday 15 supplies Sunday times and moves the two Monday matches',()=>{
 for(const [home,away,day,time] of [
  ['SS Lazio','AS Roma','13','13:30'],
  ['FC Internazionale Milano','Torino FC','13','16:00'],
  ['Parma Calcio 1913','ACF Fiorentina','13','19:00'],
  ['SSC Napoli','AC Milan','13','21:45'],
  ['Atalanta BC','Genoa CFC','14','19:30'],
  ['Juventus FC','AC Monza','14','21:45'],
 ]){
  const original={id:home,round:15,home,away,date:'2026-12-13',time:null};
  const fixed=reconcileVerifiedFixtures('seriea',[original])[0];
  assert.deepEqual([fixed.id,fixed.date,fixed.time,fixed.provisional],[home,'2026-12-'+day,time,false]);
  assert.deepEqual(reconcileVerifiedFixtures('seriea',[fixed]),[fixed]);
 }
});

test('official Friday Serie A round 16 kickoffs replace provisional Sunday slots',()=>{
 for(const [home,away,time] of [
  ['Frosinone Calcio','SS Lazio','19:30'],
  ['US Lecce','FC Internazionale Milano','21:45'],
 ]){
  const old={id:'saved',home,away,round:'16',date:'2026-12-20',time:null};
  const fixed=reconcileVerifiedFixtures('seriea',[old])[0];
  assert.deepEqual([fixed.id,fixed.date,fixed.time,fixed.provisional],['saved','2026-12-18',time,false]);
  assert.deepEqual(reconcileVerifiedFixtures('seriea',[old,{...fixed,id:'upstream'}]).map(m=>m.id),['upstream']);
 }
});

test('December 19 verified men’s volleyball finals restore the table',()=>{
 const rows=snapshot('volley-m');
 const ids=['volley-m-9-48','volley-m-9-51'];
 const stale=rows.map(m=>ids.includes(m.id)?{...m,score:null,scoreState:null}:m);
 const fixed=reconcileVerifiedFixtures('volley-m',stale);
 assert.deepEqual(ids.map(id=>fixed.find(m=>m.id===id).score),[[3,0],[2,3]]);
 assert.equal(fixed.filter(m=>m.date==='2026-12-19'&&m.scoreState==='final').length,3);
 const table=volleyStandings(fixed.filter(m=>m.date<='2026-12-19'));
 assert.equal(table[0].team,'Παναθηναϊκός Α.Ο.');
 assert.equal(table[0].points,24);
});
