import test from'node:test';import assert from'node:assert/strict';import{readFile}from'node:fs/promises';
import{parseCupSchedule,parseCupResult,refreshGreekCup,cupSeedURL,cupNewsURL}from'../scripts/refresh-greek-cup.mjs';
import{broadcastDetails}from'../dist/tv-meta.js';import{competitions}from'../dist/data.js';import{orderedCompetitions}from'../dist/competition-order.js';import{dailySelection}from'../dist/daily-schedule.js';import{selectTVGuide}from'../dist/tv-guide.js';
const html='<h1>Κύπελλο Ελλάδας: η ώρα της 4ης αγωνιστικής</h1><h5>Τετάρτη 28 Οκτωβρίου 2026</h5><ul><li>17:30, ΟΑΚΑ: Παναθηναϊκός – Άρης (ΣΚΑΪ / ΣΠΟΡ FM TV 1)</li></ul>';
test('Greek Cup is separate from Super League 2 and has schedule/TV filters without an invented table',()=>{
 for(const label of['Superbet Κύπελλο Ελλάδας','Superbet Κυπέλλου Ελλάδος','ΚΥΠΕΛΛΟ ΕΛΛΑΔΑΣ','Greek Cup'])assert.equal(broadcastDetails(label).competition,'greek-cup');assert.equal(broadcastDetails('Superbet').competition,'other');assert.equal(broadcastDetails('Super League 2').competition,'sl2');
 for(const tab of['football','tv','matches'])assert.ok(orderedCompetitions(competitions,tab).some(c=>c.id==='greek-cup'));assert.ok(!orderedCompetitions(competitions,'standings').some(c=>c.id==='greek-cup'));
});
test('EPO schedule requires explicit date, time, oriented teams, channel and the current season',()=>{
 const [m]=parseCupSchedule(html,cupSeedURL);assert.equal(m.date,'2026-10-28');assert.equal(m.home,'Παναθηναϊκός');assert.equal(m.away,'Άρης');assert.equal(m.channel,'ΣΚΑΪ / ΣΠΟΡ FM TV 1');assert.equal(m.score,null);
 for(const bad of[html.replace('2026','2025'),html.replace('ΣΚΑΪ / ΣΠΟΡ FM TV 1',''),html.replace('17:30','27:99'),html.replace('Κύπελλο Ελλάδας','Super League')])assert.equal(parseCupSchedule(bad,cupSeedURL).length,0);
});
test('Cup results require the article date and Cup context, and cannot infer a score from the programme',()=>{
 const result='<h1>Παναθηναϊκός - Άρης 2-1</h1><p class="epo-cta">28 / 10 / 2026</p><div class="field--name-field-intro">Στο Κύπελλο Ελλάδας</div>';
 assert.deepEqual(parseCupResult(result,'url').score,[2,1]);assert.equal(parseCupResult(result.replace('Κύπελλο Ελλάδας','Πρωτάθλημα'),'url'),null);assert.equal(parseCupResult(html,'url'),null);
});
test('Cup refresh discovers newly published schedules and keeps verified fixtures during an outage',async()=>{
 const url='https://www.epo.gr/el/arthra/kypello-programma-5is',news='<a href="/el/arthra/kypello-programma-5is">Πρόγραμμα</a>';
 const p=await refreshGreekCup({fetchText:async u=>u===cupNewsURL?news:u===url?html.replace('4ης','5ης').replace('28 Οκτωβρίου','4 Νοεμβρίου'):html});
 assert.equal(p.matches.length,2);assert.ok(p.matches.some(m=>m.date==='2026-11-04'));const offline=await refreshGreekCup({previous:p,fetchText:async()=>{throw Error('offline');}});assert.deepEqual(offline.matches,p.matches);assert.equal(offline.sections.matches.status,'failed');assert.equal(offline.sections.matches.lastSuccessAt,p.sections.matches.lastSuccessAt);
});
test('Cup fixtures remain in season and TV archives; daily coverage follows its rolling range',async()=>{
 const daily=JSON.parse(await readFile('docs/snapshots/daily-2026-27.json','utf8')),tv=JSON.parse(await readFile('docs/snapshots/tv-guide-2026-27.json','utf8')),season=JSON.parse(await readFile('docs/snapshots/greek-cup-2026-27.json','utf8'));
 for(const [date,n]of[['2026-10-28',5],['2026-10-29',1]]){
  const full=season.matches.filter(m=>m.date===date),d=dailySelection(daily,{season:'2026-27',date,competitionIDs:['greek-cup']}),t=selectTVGuide(tv,date,'greek-cup');
  assert.equal(full.length,n);assert.equal(t.matches.length,n);assert.ok(t.matches.every(m=>m.channel&&m.live&&!('score'in m)));
  if(date>=daily.start&&date<=daily.end){assert.ok(d,'A date inside the daily window must be selectable');assert.equal(d.matches.length,n);}else assert.equal(d,null,'Archive dates fall back to the season schedule');
  if(n===5)assert.ok(full.every(m=>m.scoreState==='final'));
 }
 for(const m of season.matches.filter(m=>m.date>=daily.start&&m.date<=daily.end)){const d=dailySelection(daily,{season:'2026-27',date:m.date,competitionIDs:['greek-cup']});assert.ok(d.matches.some(x=>x.id===m.id),'Every Cup fixture inside the rolling range is published');}
});
test('EPO shared kickoff programme feeds all fifth-round matches into daily and TV views',async()=>{
 const source='https://www.epo.gr/el/arthra/i-megali-ora-tis-league-phase-toy-superbet-kypelloy-elladas';
 const article='<h1>Η μεγάλη ώρα του Superbet Κυπέλλου Ελλάδας</h1><p class="epo-cta">30 / 11 / 2026</p><div class="field--name-field-paragraph-text"><p>Αναλυτικά το πρόγραμμα της 5ης αγωνιστικής και οι τηλεοπτικές μεταδόσεις:</p><p><strong>Τετάρτη 2 Δεκεμβρίου | 19:00</strong></p><p><span>Ολυμπιακός – Παναθηναϊκός</span><br><span>«Γ. Καραϊσκάκης» | ΣΚΑΪ &amp; ΣΠΟΡ FM TV 4</span></p></div>';
 const [derby]=parseCupSchedule(article,source);
 assert.deepEqual([derby.date,derby.time,derby.round,derby.channel],['2026-12-02','19:00','League Phase · 5','ΣΚΑΪ & ΣΠΟΡ FM TV 4']);
 const daily=JSON.parse(await readFile('docs/snapshots/daily-2026-27.json','utf8'));
 const tv=JSON.parse(await readFile('docs/snapshots/tv-guide-2026-27.json','utf8'));
 const broadcasts=selectTVGuide(tv,derby.date,'greek-cup').matches;
 assert.equal(broadcasts.length,8);
 assert.ok(broadcasts.some(m=>m.id==='tv-'+derby.id&&m.channel===derby.channel));
 if(derby.date>=daily.start&&derby.date<=daily.end){
  const games=dailySelection(daily,{season:'2026-27',date:derby.date,competitionIDs:['greek-cup']}).matches;
  assert.equal(games.length,8);
  assert.deepEqual(games.map(m=>m.id).sort(),broadcasts.map(m=>m.id.replace(/^tv-/,'')).sort());
 }
});

const roundResultsURL='https://www.epo.gr/el/arthra/superbet-kypello-elladas-i-proti-tetrada-tis-league-phase';
const expectedRound5=[
 ['Ολυμπιακός','Παναθηναϊκός',3,0],['ΑΕΚ','Αστέρας AKTOR',1,0],['Καλαμάτα','ΠΑΟΚ',2,2],
 ['Ατρόμητος','Νέστος Χρυσούπολης',5,0],['Άρης','Πανσερραϊκός',2,0],['ΟΦΗ','Βόλος',2,1],
 ['Κηφισιά','ΑΕΛ',1,0],['Νίκη Βόλου','Μαρκό',2,1],
];
const summaryArticle=(rows=expectedRound5)=>'<h1>Superbet Κύπελλο Ελλάδας: τελική κατάταξη</h1><p class="epo-cta">02 / 12 / 2026</p><div class="field--name-field-paragraph-text"><p><strong>Τα αποτελέσματα της 5ης και τελευταίας αγωνιστικής της League Phase:</strong></p>'+rows.map(([h,a,x,y])=>'<p>'+h+' -'+a+' '+x+'-'+y+'</p>').join('')+'</div>';
const baseRound5=expectedRound5.map(([h,a],i)=>({id:'r5-'+i,home:h==='Κηφισιά'?'Κηφισιά TUTU DEALS':h,away:a==='ΑΕΛ'?'ΑΕΛ Novibet':a==='Βόλος'?'Βόλος Elabet':a,date:'2026-12-02',time:'19:00',round:'League Phase · 5',channel:'ΣΠΟΡ FM TV '+(i+1),score:null,scoreState:null}));
const refreshWithSummary=(previous,rows)=>refreshGreekCup({previous:{matches:previous},fetchText:async u=>u===roundResultsURL?summaryArticle(rows):u===cupNewsURL?'':html});
test('Official round recap fills all eight fifth-round scores without altering fixture IDs, times or channels',async()=>{
 const p=await refreshWithSummary(baseRound5);
 const round=p.matches.filter(m=>m.round==='League Phase · 5');
 assert.equal(round.length,8);assert.equal(p.sections.matches.status,'ok');
 for(const [i,m] of round.entries()){
  assert.deepEqual([m.id,m.date,m.time,m.channel],[baseRound5[i].id,baseRound5[i].date,baseRound5[i].time,baseRound5[i].channel]);
  assert.deepEqual(m.score,expectedRound5[i].slice(2));
  assert.equal(m.scoreState,'final');assert.equal(m.scoreSource,roundResultsURL);
 }
});
test('Incomplete or ambiguous round results are flagged without creating fixtures or overwriting conflicting scores',async()=>{
 const p=await refreshWithSummary([...baseRound5.slice(0,7),{...baseRound5[7],score:[1,1],scoreState:'final'}]);
 assert.equal(p.sections.matches.status,'failed');assert.match(p.sections.matches.error,/7\/8/);
 assert.deepEqual(p.matches.find(m=>m.id==='r5-7').score,[1,1]);
 const missingFixture=await refreshWithSummary(baseRound5.slice(0,7));
 assert.equal(missingFixture.sections.matches.status,'failed');assert.match(missingFixture.sections.matches.error,/Δεν αντιστοιχίστηκε/);
 assert.equal(missingFixture.matches.filter(m=>m.round==='League Phase · 5').length,7);
});
test('A partial official recap cannot be reported as a successful refresh',async()=>{
 const p=await refreshWithSummary(baseRound5,expectedRound5.slice(0,7));
 assert.equal(p.sections.matches.status,'failed');assert.match(p.sections.matches.error,/7\/8/);
 assert.equal(p.matches.find(m=>m.id==='r5-7').score,null);
});
