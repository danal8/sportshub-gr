import test from 'node:test';
import assert from 'node:assert/strict';
import {withVerifiedBroadcast} from '../scripts/build-tv-guide.mjs';
test('the official ERT2 broadcast only applies to the matching Elite fixture and kickoff',()=>{
 const fixture={id:'elite-12-ΓΣ ΛΑΥΡΙΟΥ - AΦΟΙ ΛΙΟΣΑΤΟΥ-KRONOS BC PLASIS',date:'2026-12-14',time:'19:00'};
 const verified=withVerifiedBroadcast('elite',fixture);
 assert.equal(verified.channel,'ΕΡΤ2 ΣΠΟΡ');
 assert.equal(verified.broadcastSource,'https://program.ert.gr/tvsports.asp');
 assert.equal(withVerifiedBroadcast('elite',{...fixture,time:'20:00'}).channel,undefined);
 assert.equal(withVerifiedBroadcast('elite',{...fixture,date:'2026-12-15'}).channel,undefined);
 assert.equal(withVerifiedBroadcast('gbl',fixture).channel,undefined);
 assert.equal(withVerifiedBroadcast('elite',{...fixture,channel:'Existing official channel'}).channel,'Existing official channel');
});

test('overnight Philadelphia NBA broadcast belongs only to Christmas-week Friday',async()=>{
 const {reconcileVerifiedNovaDay}=await import('../scripts/nova-tv-source.mjs');
 const [m]=reconcileVerifiedNovaDay('2026-12-18',[]);
 assert.deepEqual([m.date,m.time,m.channel],['2026-12-18','02:00','Magenta Sport 4']);
 assert.deepEqual(reconcileVerifiedNovaDay('2026-12-18',[m]),[m]);
 assert.deepEqual(reconcileVerifiedNovaDay('2026-12-17',[]),[]);
});
