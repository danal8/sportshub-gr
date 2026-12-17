import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeConferenceFinalRound} from '../scripts/conference-fixtures.mjs';
test('adds only the complete Conference League final round and preserves existing scores',()=>{
 const standings=Array.from({length:36},(_,i)=>({sourceTeamID:String(i+1)}));
 const teams=standings.map(r=>({id:r.sourceTeamID,displayName:'Team '+r.sourceTeamID}));
 const date='2026-12-17T20:00:00Z';
 const events=Array.from({length:18},(_,i)=>({id:String(i+1),date,competitions:[{competitors:[{homeAway:'home',team:teams[i*2]},{homeAway:'away',team:teams[i*2+1]}]}]}));
 const raw={leagues:[{slug:'uefa.europa.conf',season:{year:2026}}],events};
 const result=mergeConferenceFinalRound([],raw,standings);
 assert.equal(result.length,18);
 assert.ok(result.every(x=>x.date==='2026-12-17'&&x.round==='6'&&x.time==='22:00'&&!x.score));
 const saved=[{...result[0],scoreState:'final',score:[2,0]}];
 assert.deepEqual(mergeConferenceFinalRound(saved,raw,standings)[0],saved[0]);
 assert.deepEqual(mergeConferenceFinalRound(result,raw,standings),result);
 assert.deepEqual(mergeConferenceFinalRound([], {...raw,events:events.slice(1)},standings),[]);
 assert.deepEqual(mergeConferenceFinalRound([], {...raw,events:[...events.slice(0,17),events[0]]},standings),[]);
});
