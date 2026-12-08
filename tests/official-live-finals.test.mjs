import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiveHandler} from '../supabase/functions/sportshub-live/index.js';
import {readFile} from 'node:fs/promises';
const date='2026-12-07', now=()=>Date.parse(date+'T18:45:00Z');
const sl2={id:'sl2-100',competition:'sl2',date,time:'15:00',home:'ΠΥΡΓΟΣ',away:'ATHENS KALLITHEA'};
const elite={id:'elite-11-ΑΣΑ ΚΟΡΟΙΒΟΣ-ΑΣΑ ΑΝΑΓΕΝΝΗΣΗ',competition:'elite',date,time:'14:30',home:'ΑΣΑ ΚΟΡΟΙΒΟΣ',away:'ΑΣΑ ΑΝΑΓΕΝΝΗΣΗ'};
const fixtures=[sl2,elite,{...sl2,id:'sl2-101',time:'22:00'},{...sl2,id:'sl2-102',away:'OTHER'},{...sl2,id:'sl2-103',away:'IN PROGRESS'},{...sl2,id:'sl2-104',away:'WRONG DATE'}];
const rows=Array.from({length:240},(_,i)=>({id:String(100+i),date:i===4?'2026-12-08':date,competition_slug:'sl2-2627',status:i===3?'live':'finished',home_team:{name_el:sl2.home},away_team:{name_el:({3:'IN PROGRESS',4:'WRONG DATE'})[i]||sl2.away},home_score:1,away_score:1}));
const block=(round,teams,h,a)=>`<div class="page-schedule" data-round="${round}η Αγωνιστική" data-teams="${teams}"><div class="info">7 Δεκεμβρίου 2026, 14:30</div><div class="points">${h}</div><div class="points">${a}</div></div>`;
const html=block(11,elite.home+'|'+elite.away,101,81)+Array.from({length:239},(_,i)=>block(i%30+1,'H'+i+'|A'+i,0,0)).join('');
test('official same-day finals reach the live endpoint even when Flashscore is down',async()=>{
 const calls=[];const handle=createLiveHandler({now,fetchImpl:async url=>{
  calls.push(url);if(url.includes('daily-'))return Response.json({season:'2026-27',matches:fixtures});
  if(url.includes('sl2.gr'))return Response.json(rows);
  if(url.includes('eliteleague.gr'))return new Response(html);
  return new Response('',{status:503});
 }});
 const first=await handle(new Request('https://example.test/?date='+date+'&sports=1,3'));
 assert.equal(first.status,200);const payload=await first.json();
 assert.deepEqual(payload.entries.map(x=>[x.id,x.score,x.scoreState]).sort(),[[elite.id,[101,81],'final'],[sl2.id,[1,1],'final']]);
 assert.equal(payload.errors.length,2);
 const second=await handle(new Request('https://example.test/?date='+date+'&sports=3,1'));
 assert.equal(second.status,200);
 assert.equal(calls.filter(x=>x.includes('sl2.gr')).length,1);assert.equal(calls.filter(x=>x.includes('eliteleague.gr')).length,1);
});
test('deployed Elite parser and repository schedule parser are synced',async()=>{
 const parser=await readFile(new URL('../dist/feeds.js',import.meta.url),'utf8');
 const edge=await readFile(new URL('../supabase/functions/sportshub-live/elite-parser.js',import.meta.url),'utf8');
 assert.equal(edge.trim(),parser.split('\n').filter(l=>/^const clean=|^export function parseEliteSchedule\(/.test(l)).join('\n').trim());
});
