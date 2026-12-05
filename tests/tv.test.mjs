import test from'node:test';import assert from'node:assert/strict';import{isExplicitLive,broadcastDetails}from'../dist/tv-meta.js';
test('Basketball and volleyball Champions League never enter the football odds filter',()=>{assert.equal(broadcastDetails('FIBA Champions League 2026-27').competition,'bcl');assert.equal(broadcastDetails('FIBA Champions League 2026-27').sportLabel,'Μπάσκετ');assert.equal(broadcastDetails('CEV Champions League').competition,'cev');assert.equal(broadcastDetails('CEV Champions League').sportLabel,'Βόλεϊ');});
test('TV excludes repeats and unmarked broadcasts; accepts Greek/Latin live flags',()=>{assert.equal(isExplicitLive('Α – Β'),false);assert.equal(isExplicitLive('Α – Β (Ε)'),false);assert.equal(isExplicitLive('Α – Β (Ζ)'),true);assert.equal(isExplicitLive('Α – Β (Z)'),true);assert.equal(isExplicitLive('Α – Β',true),true);});
test('TV identifies sport and distinguishes youth football from Champions League',()=>{assert.deepEqual(broadcastDetails('UEFA Youth League 2026-27'),{sportLabel:'Ποδόσφαιρο',competition:'youth',competitionLabel:'UEFA Youth League 2026-27'});assert.equal(broadcastDetails('NBA 2026-27').sportLabel,'Μπάσκετ');assert.equal(broadcastDetails('ATP 250 2026').sportLabel,'Τένις');assert.equal(broadcastDetails('EuroCup 2026/27').competition,'eurocup');assert.equal(broadcastDetails('UEFA Champions League 2026-27').competition,'cl');assert.equal(broadcastDetails('').sportLabel,null);});
import{readFileSync}from'node:fs';
import{normalizeTVListing,selectTVGuide}from'../dist/tv-guide.js';
test('TV names the Scottish top flight without reusing the broadcaster’s stale season',()=>{
 const source=JSON.parse(readFileSync(new URL('../dist/snapshots/tv-2026-12-05.json',import.meta.url)));
 const date=source.date;
 const match=source.matches.find(m=>m.id==='nova-Magenta Sport 3-2026-12-05-19:30');
 assert.ok(match);
 const listing=selectTVGuide({season:'2026-27',days:{[date]:{matches:[match],sources:[]}}},date).matches[0];
 assert.deepEqual(listing,{...match,sportLabel:'Ποδόσφαιρο',competitionLabel:'William Hill Premiership'});
 const unrelated={competitionLabel:'William Hill Scottish Championship 2024-25'};
 assert.equal(normalizeTVListing(unrelated),unrelated);
});
