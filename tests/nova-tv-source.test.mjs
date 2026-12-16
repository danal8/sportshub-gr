import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchNovaSchedule, NOVA_PUBLIC_TV } from '../scripts/nova-tv-source.mjs';
const date = '2026-12-03';
const html = stamp => `<input name="match-center-date" value="${stamp}"><div class="channel-title">Novasports4HD</div><div class="tv-broadcast"><div class="time">21:45</div><div class="title">Ρεάλ Μαδρίτης – Μπαρτσελόνα (Ζ)</div><div class="subtitle">EuroLeague</div></div>`;

test('Use the official public page for today and attribute the actual source', async () => {
 const p = await fetchNovaSchedule(date, { today: date, fetchImpl: async url => {
  assert.equal(url, NOVA_PUBLIC_TV);
  return new Response(html('03-12-2026'));
 } });
 assert.equal(p.source, NOVA_PUBLIC_TV);
 assert.equal(p.matches[0].source, NOVA_PUBLIC_TV);
 assert.equal(p.matches[0].time, '21:45');
});

test('Reject yesterday’s public page and fall back only to a date-specific request', async () => {
 const calls = [];
 const p = await fetchNovaSchedule(date, { today: date, fetchImpl: async url => {
  calls.push(url);
  return new Response(html(url === NOVA_PUBLIC_TV ? '02-12-2026' : '03-12-2026'));
 } });
 assert.equal(calls.length, 2);
 assert.equal(p.source, calls[1]);
 assert.ok(calls[1].endsWith('dt=' + date));
});

test('For 16 December, replace the next-day Boston listing with the independently dated Cleveland broadcast',async()=>{
 const{reconcileVerifiedNovaDay}=await import('../scripts/nova-tv-source.mjs');
 const late={competition:'nba',time:'02:00',home:'Μπόστον Σέλτικς',away:'Ουίζαρντς'};
 const other={competition:'el',time:'21:15',home:'Παναθηναϊκός'};
 const corrected=reconcileVerifiedNovaDay('2026-12-16',[late,other]);
 assert.deepEqual(corrected.map(x=>[x.home,x.time]),[['Παναθηναϊκός','21:15'],['Κλίβελαντ Καβαλίερς','03:00']]);
 assert.deepEqual(reconcileVerifiedNovaDay('2026-12-16',corrected),corrected);
 assert.deepEqual(reconcileVerifiedNovaDay('2026-12-17',[late]),[late]);
});
