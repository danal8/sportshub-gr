import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCupSchedule} from '../scripts/refresh-greek-cup.mjs';
test('official Greek Cup playoff schedule does not require or fabricate broadcasters',()=>{
 const html='<h1>Superbet Κύπελλο Ελλάδας: Το πρόγραμμα των play-offs</h1><div class="field--name-field-paragraph-text"><p><strong>Τετάρτη 23 Δεκεμβρίου 2026</strong></p><p><span>15:00: Άρης – Νίκη Βόλου (Novibet Stadium «Κλεάνθης Βικελίδης»).</span></p><p>17:00: ΟΦΗ – Asteras AKTOR (Παγκρήτιο Στάδιο).</p><p>25:00: Α – Β (Αλλού).</p></div>';
 assert.deepEqual(parseCupSchedule(html,'official').map(m=>[m.home,m.away,m.date,m.time,m.channel]),[['Άρης','Νίκη Βόλου','2026-12-23','15:00',null],['ΟΦΗ','Asteras AKTOR','2026-12-23','17:00',null]]);
 assert.equal(parseCupSchedule(html.replace('play-offs','League Phase'),'official').length,0);
});
