import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createLiveHandler} from '../supabase/functions/sportshub-live/index.js';
import {parseFlashscore as relay} from '../supabase/functions/sportshub-live/flashscore.js';
import {parseFlashscore} from '../dist/flashscore.js';
import {GBL_WIDGET} from '../dist/gbl-scores.js';

test('Greek short names and women markers match only one oriented fixture in the correct league',()=>{
 const date='2026-12-19';
 for(const [competition,path,home,away,first,second] of [
  ['volley-w','volleyball/greece/a1-women','Α.Σ. Άρης','Π.Α.Ο.Κ. F&U','Άρης Γ','ΠΑΟΚ Γ'],
  ['volley-w','volleyball/greece/a1-women','Ολυμπιακός Σ.Φ.Π.','Α.Ο. Μαρκοπούλου Revoil','Ολυμπιακός Γ','Μαρκόπουλο Γ'],
  ['volley-m','volleyball/greece/volley-league','Ν.Ο.Π.Ε.Ρεθύμνου','Α.Ο.Καλαμάτα Affidea V.C','Ρέθυμνο','Καλαμάτα'],
  ['gbl','basketball/greece/basket-league','ΜΥΚΟΝΟΣ Betsson BC','ΚΑΡΔΙΤΣΑ ΙΑΠΩΝΙΚΗ','Μύκονος','Καρδίτσα'],
  ['gbl','basketball/greece/basket-league','VIKOS ΦALCONS','ΠΕΡΙΣΤΕΡΙ Betsson','Βίκος Ιωαννίνων','Περιστέρι']
 ]){
  const sport=competition==='gbl'?3:12,m={id:competition,competition,home,away,date};
  const feed='SA÷'+sport+'¬~ZA÷league¬ZL÷/'+path+'/¬~AA÷test¬AD÷'+Date.parse(date+'T13:00Z')/1000+'¬AB÷2¬AC÷18¬AE÷'+first+'¬AF÷'+second+'¬AG÷1¬AH÷0¬';
  for(const parse of [parseFlashscore,relay]){
   assert.equal(parse(feed,[m],{date,sport}).entries[0]?.scoreState,'live');
   assert.equal(parse(feed,[{...m,home:away,away:home}],{date,sport}).entries.length,0);
   assert.equal(parse(feed,[m,m],{date,sport}).entries.length,0);
   assert.equal(parse(feed,[{...m,competition:'other'}],{date,sport}).entries.length,0);
  }
 }
});
test('Official GBL live scores survive unavailable multisport source, with real widget age',async()=>{
 const date='2026-10-24',time=Date.parse(date+'T15:00Z');
 const matches=JSON.parse(await readFile('dist/snapshots/gbl-2026-27.json')).matches.map(m=>({...m,competition:'gbl',score:null,scoreState:null}));
 const widget=await readFile('tests/fixtures/gbl-widget.js.txt','utf8');
 const h=createLiveHandler({now:()=>time,fetchImpl:async url=>{
  if(url.includes('daily-'))return Response.json({season:'2026-27',matches});
  if(url===GBL_WIDGET)return new Response(widget,{headers:{age:'12'}});
  return new Response('',{status:503});
 }});
 const res=await h(new Request('https://example.test/?date='+date+'&sports=3'));
 assert.equal(res.status,200);
 const p=await res.json(),m=p.entries.find(x=>x.id==='gbl-8645D767');
 assert.equal(m.scoreState,'live');assert.equal(Date.parse(m.scoreCheckedAt),time-12000);
 assert.equal(p.entries.length,5);
});
