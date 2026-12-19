import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveEvent,parseMatchSummary,loadMatchDetails} from '../dist/detail-data.js';
import {eventTimeline} from '../dist/event-timeline.js';
import {footballEvents} from '../dist/football-events.js';
const date='2026-12-19';
const fixture={competition:'laliga',date,id:'laliga-2026-12-20-Valencia CF-RCD Espanyol de Barcelona-163',home:'Valencia CF',away:'RCD Espanyol de Barcelona',homeIDs:{espn:'94'},awayIDs:{espn:'88'},homeAliases:['Valencia'],awayAliases:['Espanyol'],eventIDs:{espn:'401882757'}};
const game={date:date+'T15:15:00Z',status:{type:{state:'in'},displayClock:"84'"},competitors:[
 {homeAway:'home',team:{id:'94',displayName:'Valencia'},score:'0'},
 {homeAway:'away',team:{id:'88',displayName:'Espanyol'},score:'2'}]};
const header={id:'401882757',season:{year:2026},league:{slug:'esp.1'},competitions:[game]};
test('La Liga cards use the verified event ID directly, including corrected fixture dates',async()=>{
 const fetch=globalThis.fetch,urls=[];
 try{
  globalThis.fetch=async url=>{urls.push(url);return {ok:true,json:async()=>({header})};};
  const d=await loadMatchDetails(fixture,{force:true});
  assert.equal(urls.length,1);assert.match(urls[0],/esp\.1\/summary\?.*event=401882757/);
  assert.deepEqual(d.score,[0,2]);assert.equal(d.scoreState,'live');
 }finally{globalThis.fetch=fetch;}
});
test('Verified ESPN IDs and fixture aliases resolve short Spanish names without accepting other teams',()=>{
 for(const [full,short] of [['RCD Espanyol de Barcelona','Espanyol'],['Real Racing Club de Santander','Racing Santander'],['Real Sociedad de Fútbol','Real Sociedad']]){
  const m={...fixture,away:full,awayIDs:{},awayAliases:[short]};
  const g=structuredClone(game);g.competitors[1].team.displayName=short;
  const event={...header,date:g.date,competitions:[g]};
  assert.equal(resolveEvent([event],m),header.id);
  assert.deepEqual(parseMatchSummary({header:event},m).score,[0,2]);
  assert.throws(()=>resolveEvent([event,event],m));
 }
 for(const m of [{...fixture,homeIDs:{espn:'88'}},{...fixture,awayIDs:{espn:'83'}},{...fixture,date:'2026-12-20'}]){
  assert.throws(()=>parseMatchSummary({header},m));
  assert.throws(()=>resolveEvent([{...header,date:game.date}],m));
 }
 assert.throws(()=>parseMatchSummary({header:{...header,league:{slug:'eng.1'}}},fixture));
});
test('A stale event ID falls back to one verified match on the Athens day',async()=>{
 const fetch=globalThis.fetch;
 try{
  globalThis.fetch=async url=>({ok:true,json:async()=>url.includes('scoreboard')?{leagues:[{season:{year:2026}}],events:[{...header,date:game.date}]}:{header}});
  const d=await loadMatchDetails({...fixture,eventIDs:{espn:'123'}},{force:true});
  assert.deepEqual(d.score,[0,2]);
 }finally{globalThis.fetch=fetch;}
});
test('Two-name ESPN plays are legible, deduplicated and only show reconciled running scores',()=>{
 const player=displayName=>({athlete:{displayName}});
 const goal={id:'a',team:{id:'94'},type:{text:'Goal'},clock:{displayValue:"42'"},participants:[player('Scorer'),player('Helper')]};
 const sub={id:'b',team:{id:'88'},type:{text:'Substitution'},clock:{displayValue:"60'"},participants:[player('New'),player('Old')],text:'New replaces Old'};
 const events=footballEvents({header,keyEvents:[goal,sub],plays:[{...goal,id:'c',participants:[player('Scorer')]}],commentary:[{play:{...goal,id:'second-provider-no-roles',text:'Goal at 42'}}]});
 assert.equal(events.length,2);
 const html=eventTimeline(events,[1,0]);
 assert.match(html,/Ασίστ · Helper/);assert.match(html,/↓ Old/);assert.match(html,/goal-step">1–0/);
 assert.doesNotMatch(eventTimeline(events,[2,0]),/goal-step/);
 assert.doesNotMatch(html,/▰|⇄/);
});
