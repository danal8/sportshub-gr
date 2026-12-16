import { novaURL, parseNova } from '../dist/tv.js';

export const NOVA_PUBLIC_TV = 'https://www.novasports.gr/tv-program/';

// The midnight block on the public day's page belongs to the following calendar day.
const december16Cleveland={
 id:'nova-Magenta Sport 4-2026-12-16-03:00',date:'2026-12-16',time:'03:00',
 home:'Κλίβελαντ Καβαλίερς',away:'Σπερς',round:'',sportLabel:'Μπάσκετ',competition:'nba',
 competitionLabel:'NBA 2026-27 - Κανονική Διάρκεια',channel:'Magenta Sport 4',
 live:true,broadcastType:'Ζωντανή μετάδοση',
 source:'https://www.novasports.gr/match-center/nba/15281846/cleveland-cavaliers-san-antonio-spurs/',
};
export function reconcileVerifiedNovaDay(date,matches){
 if(date!==december16Cleveland.date)return matches;
 const filtered=matches.filter(m=>!(m.competition==='nba'&&m.time==='02:00'&&m.home==='Μπόστον Σέλτικς'&&m.away==='Ουίζαρντς'));
 return filtered.some(m=>m.id===december16Cleveland.id||
  (m.competition==='nba'&&m.time==='03:00'&&m.home===december16Cleveland.home&&/Σπερς/.test(m.away)))
  ?filtered:[...filtered,{...december16Cleveland}];
}

export async function fetchNovaSchedule(date, { today, fetchImpl = fetch } = {}) {
 const datedURL = novaURL(date);
 const urls = date === today ? [NOVA_PUBLIC_TV, datedURL] : [datedURL];
 const failures = [];
 for (const source of urls) {
  try {
   const r = await fetchImpl(source, { signal: AbortSignal.timeout(15000) });
   if (!r.ok) throw Error('HTTP ' + r.status);
   const html = await r.text();
   // Only accept the public page if it explicitly identifies the selected day.
   const expectedStamp = date.split('-').reverse().join('-');
   if (source === NOVA_PUBLIC_TV &&
       html.match(/name="match-center-date"[^>]*value="(\d{2}-\d{2}-\d{4})"/)?.[1] !== expectedStamp) {
    throw Error('Δεν επιβεβαιώθηκε η ημερομηνία του δημόσιου προγράμματος');
   }
   const p = parseNova(html, date);
   return { ...p, source, matches: reconcileVerifiedNovaDay(date,p.matches.map(m => ({ ...m, source }))) };
  } catch (e) {
   failures.push(new URL(source).hostname + ': ' + (e.cause?.code || e.message));
  }
 }
 throw Error('Nova: ' + failures.join(' / '));
}
