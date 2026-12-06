import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mergeOfficialMenSchedule} from '../scripts/men-volley-schedule.mjs';
const baseline=JSON.parse(readFileSync(new URL('../dist/snapshots/volley-m-2026-27.json',import.meta.url))).matches.map(m=>({...m,time:null,channel:null}));
const source=`<div class="itemFullText"><p><strong>NOVIBET VOLLEY LEAGUE 2026-27</strong></p>
<div><strong>7η αγωνιστική</strong><br/><strong>Παρασκευή 4 Δεκεμβρίου 2026</strong><br/>
Γυμναστήριο Μίκρας, 17.00 (ΕΡΤ-2 ΣΠΟΡ): Α.Σ. Άρης - Α.Ο.Π. Κηφισιάς</div>
<p><strong>Σάββατο 5 Δεκεμβρίου 2026</strong><br/>
Γυμναστήριο Ρέντη, <span>16.00</span> (Live Streaming ESAP T.V.): Ολυμπιακός Σ.Φ.Π. ΟΝΕΧ - Α.Ο. Φοίνικας Σύρου<br/>
Γυμναστήριο Μετς, 16.45 (ΕΡΤ-2 ΣΠΟΡ): Παναθηναϊκός Α.Ο. - Πανιώνιος Betsson<br/>
Γυμναστήριο Ρεθύμνου, 19.30 (ΕΡΤ-2 ΣΠΟΡ): Ν.Ο.Π. Ρεθύμνου - Ο.Φ.Η.<br/>
Γυμναστήριο Φαλήρου, 17.00 (Live Streaming ESAP T.V.): Α.Ο. Φλοίσβος Members Paron - Π.Α.Ο.Κ. MATECO<br/>
Γυμναστήριο Παραλίας, 18.00 (Live Streaming ESAP T.V.): Α.Ο. Καλαμάτα 80 Affidea - Α.Ο.Ν.Σ. Μίλων</p>
<table><tr><td>irrelevant standings</td></tr></table>
<p>8η αγωνιστική<br/>12/12/2026 – 19:30 (ΠΑΟΚ) <strong>(ΕΡΤ-2 Σπορ)</strong>: Π.Α.Ο.Κ. MATECO- Παναθηναϊκός Α.Ο.</p>`;
test('applies both official fixture formats without replacing ids, scores, or provisional fixtures',()=>{
 const aris=baseline.find(m=>m.round==7&&m.home.includes('Άρης'));
 const old=baseline.map(m=>m===aris?{...m,score:[0,3],scoreState:'final'}:m);
 const out=mergeOfficialMenSchedule(source,old);
 assert.equal(out.length,132);
 assert.deepEqual(out.map(m=>m.id),old.map(m=>m.id));
 assert.deepEqual(out.find(m=>m.id===aris.id),{...old.find(m=>m.id===aris.id),date:'2026-12-04',time:'17:00',channel:'ΕΡΤ-2 ΣΠΟΡ',provisional:false});
 assert.equal(out.find(m=>m.round==7&&m.home.includes('Ολυμπιακός')).time,'16:00');
 assert.equal(out.find(m=>m.round==8&&m.home==='Π.Α.Ο.Κ.').time,'19:30');
 assert.deepEqual(out.find(m=>m.round==22),old.find(m=>m.round==22));
});
test('conflicting explicit dates do not overwrite existing data',()=>{
 const html=source+'<p>7η αγωνιστική<br/>05/12/2026 – 22:00: Α.Σ. Άρης - Α.Ο.Π. Κηφισιάς</p>';
 const out=mergeOfficialMenSchedule(html,baseline);
 const aris=baseline.find(m=>m.round==7&&m.home.includes('Άρης'));
 assert.deepEqual(out.find(m=>m.id===aris.id),aris);
 assert.throws(()=>mergeOfficialMenSchedule('<div class="itemFullText">NOVIBET VOLLEY LEAGUE 2026-27</div>',baseline),/Incomplete/);
});
