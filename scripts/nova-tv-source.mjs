import { novaURL, parseNova } from '../dist/tv.js';

export const NOVA_PUBLIC_TV = 'https://www.novasports.gr/tv-program/';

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
   return { ...p, source, matches: p.matches.map(m => ({ ...m, source })) };
  } catch (e) {
   failures.push(new URL(source).hostname + ': ' + (e.cause?.code || e.message));
  }
 }
 throw Error('Nova: ' + failures.join(' / '));
}
