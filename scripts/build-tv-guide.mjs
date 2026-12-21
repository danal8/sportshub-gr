import{broadcastDetails}from'../dist/tv-meta.js';
import{readFile,writeFile,readdir}from'node:fs/promises';import{fileURLToPath}from'node:url';import path from'node:path';
import{competitions}from'../dist/data.js';
import{setBadgeCatalog,badgeSources}from'../dist/badges.js';
import{applyTVDetails}from'../dist/tv-details.js';
const root=fileURLToPath(new URL('../dist/',import.meta.url)),folder=path.join(root,'snapshots'),ids=['greece-football','greece-basket','elite','gbl','sl2','volley-w','volley-m','greek-cup'];
const eliteBroadcasts = new Map([
 ['elite-13-ΠΑΝΕΡΥΘΡΑΙΚΟΣ ΑΣ-ΑΕΟ ΠΡΩΤΕΑΣ ΒΟΥΛΑΣ', {
  date:'2026-12-23', time:'17:00', channel:'ΕΡΤ2 ΣΠΟΡ',
  broadcastSource:'https://www.eliteleague.gr/elite-league-oi-allages-sto-programma-kai-oi-tileoptikes-metadoseis-apo-ti-13i-eos-ti-18i-agonistiki/',
 }],
 ['elite-12-ΓΣ ΛΑΥΡΙΟΥ - AΦΟΙ ΛΙΟΣΑΤΟΥ-KRONOS BC PLASIS', {
  date:'2026-12-14', time:'19:00', channel:'ΕΡΤ2 ΣΠΟΡ',
  broadcastSource:'https://program.ert.gr/tvsports.asp',
 }],
]);
// Match IDs and kickoff times from EPO; channels from the rights holder's dated guide.
const cupBroadcasts = new Map([
 ['greek-cup-playoffs-αρης-νικηβολου',['15:00','ΣΠΟΡ FM TV 1']],
 ['greek-cup-playoffs-οφη-asteras',['17:00','ΣΠΟΡ FM TV 2']],
 ['greek-cup-playoffs-κηφισια-καλαματαπς',['17:00','ΣΠΟΡ FM TV 3']],
 ['greek-cup-playoffs-παοκ-αελαρισας',['19:00','ΣΠΟΡ FM TV 1']],
]);
export function withVerifiedBroadcast(id, match){
 if(match.channel)return match;
 if(id==='greek-cup'&&match.date==='2026-12-23'){
  const verified=cupBroadcasts.get(match.id);
  if(verified&&match.time===verified[0])return {...match,channel:verified[1],broadcastSource:'https://www.sport-fm.gr/tv/1027436'};
 }
 if(id==='volley-w'&&match.id==='volley-88222'&&match.date==='2026-12-20'&&match.time==='17:00')
  return {...match,channel:'ΕΡΤ2 ΣΠΟΡ',broadcastSource:'https://www.ert.gr/tv/volley-league-gynaikon-2026-2027/'};
 if(id!=='elite')return match;
 const verified=eliteBroadcasts.get(match.id);
 if(!verified || match.date!==verified.date || match.time!==verified.time)return match;
 return {...match,...verified};
}
// Date-specific live listings from the broadcaster's published MagentaTV schedule.
const magentaNotice='https://www.topontiki.gr/2026/12/18/magentatv-advertorial-plousio-podosferiko-theama-me-ta-ntermpi-olimpiakos-aek-roma-giouventous-ke-milan-komo/';
const magentaDays={
 '2026-12-18':[
  ['19:30','5','seriea','Φροζινόνε','Λάτσιο'],
  ['21:45','2','seriea','Λέτσε','Ίντερ'],
 ],
 '2026-12-19':[
  ['15:00','3 League','laliga','Σεβίλη','Ράσινγκ Σανταντέρ'],
  ['17:00','2 League','sl','Βόλος','Λεβαδειακός'],
  ['17:15','4 League','laliga','Βαλένθια','Εσπανιόλ'],
  ['19:30','3 League','laliga','Οσασούνα','Βιγιαρεάλ'],
  ['20:00','1 League','sl','Κηφισιά','Ατρόμητος'],
  ['22:00','3 League','laliga','Μπαρτσελόνα','Ρεάλ Σοσιεδάδ'],
 ],
 '2026-12-20':[
  ['01:00','4','nba','Σάρλοτ Χόρνετς','Πόρτλαντ Τρέιλ Μπλέιζερς'],
  ['15:00','3 League','laliga','Ράγιο Βαγιεκάνο','Μάλαγα'],
  ['17:00','1 League','sl','Ολυμπιακός','Παναιτωλικός'],
  ['17:15','4 League','laliga','Θέλτα','Ατλέτικο Μαδρίτης'],
  ['18:30','2 League','sl','ΟΦΗ','Καλαμάτα'],
  ['19:30','3 League','laliga','Αλαβές','Έλτσε'],
  ['19:30','4 League','laliga','Χετάφε','Λεβάντε'],
 ],
 '2026-12-21':[
  ['22:00','3 League','laliga','Αθλέτικ Μπιλμπάο','Μπέτις'],
 ],
 '2026-12-23':[
  ['20:00','1 League','sl','Ολυμπιακός','ΑΕΚ'],
 ],
};
const tvKey=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export function addVerifiedMagenta(date,matches){
 for(const [time,number,competition,home,away] of magentaDays[date]||[]){
  const channel='Magenta Sport '+number,id='magenta-verified-'+date+'-'+time+'-'+number.replace(' ','-');
  if(matches.some(m=>m.id===id||(m.date===date&&m.time===time&&(
   tvKey(m.channel)===tvKey(channel)||
   (m.competition===competition&&tvKey(m.home).includes(tvKey(home))&&tvKey(m.away).includes(tvKey(away)))
  ))))continue;
  const competitionLabel=competitions.find(c=>c.id===competition)?.name;
  matches.push({id,date,time,channel,competition,competitionLabel,home,away,sportLabel:competition==='nba'?'Μπάσκετ':'Ποδόσφαιρο',live:true,broadcastType:'Ζωντανή μετάδοση',source:magentaNotice});
 }
 return matches;
}
export async function buildTVGuide(){
 const records=await Promise.all(ids.map(async id=>{const p=JSON.parse(await readFile(path.join(folder,id+'-2026-27.json'),'utf8'));if(p.season!=='2026-27'||!Array.isArray(p.matches))throw Error('Invalid TV source '+id);return{id,p,c:competitions.find(c=>c.id===id)};}));
 try{setBadgeCatalog(JSON.parse(await readFile(path.join(root,'badges/catalog.json'),'utf8')));}catch{}
 const dates=new Set((await readdir(folder)).filter(n=>/^tv-\d{4}-\d{2}-\d{2}\.json$/.test(n)).map(n=>n.slice(3,13)));
 for(const m of records.filter(r=>r.id==='greek-cup'||r.id==='elite'||r.id.startsWith('greece-')).flatMap(r=>r.p.matches.map(m=>withVerifiedBroadcast(r.id,m))))if(m.date&&m.time&&m.channel)dates.add(m.date);
 for(const date of Object.keys(magentaDays))dates.add(date);
 const days={};for(const date of [...dates].sort()){
  let nova;try{nova=JSON.parse(await readFile(path.join(folder,'tv-'+date+'.json'),'utf8'));}catch{}
  const validNova=nova?.date===date&&Array.isArray(nova.matches);
  const sources=validNova?[{id:'nova',source:nova.source,retrievedAt:nova.retrievedAt,sections:nova.sections}]:[],matches=(validNova?nova.matches:[]).map(m=>m.competitionLabel?{...m,...broadcastDetails(m.competitionLabel)}:m).filter(m=>m.date===date&&m.live&&m.time&&m.channel);
  for(const{id,p,c}of records){sources.push({id,source:p.source,retrievedAt:p.retrievedAt,copyright:p.copyright,terms:p.terms,sections:p.sections?{matches:p.sections.matches}:undefined});for(const m of p.matches.map(m=>withVerifiedBroadcast(id,m)).filter(m=>m.date===date&&m.time&&m.channel))matches.push({...m,id:'tv-'+m.id,competition:id,competitionLabel:c.name,sportLabel:c.sport==='football'?'Ποδόσφαιρο':c.sport==='volleyball'?'Βόλεϊ':'Μπάσκετ',live:true,source:m.broadcastSource||m.source||p.source});}
  addVerifiedMagenta(date,matches);
  if(date==='2026-12-20'&&!matches.some(m=>m.competition==='sl'&&m.time==='17:30'&&tvKey(m.home).includes('παναθηναικοσ')&&tvKey(m.away).includes('ηρακλησ')))
   matches.push({id:'verified-skai-sl-2026-12-20-1730',date,time:'17:30',home:'Παναθηναϊκός',away:'Ηρακλής',channel:'ΣΚΑΪ / SPORT FM TV 1',competition:'sl',competitionLabel:'Super League',sportLabel:'Ποδόσφαιρο',live:true,broadcastType:'Ζωντανή μετάδοση',source:'https://www.skai.gr/tv/episode/athlitika/stoiximan-super-league/2026-12-20-17'});

  let details=[];try{const p=JSON.parse(await readFile(path.join(folder,'tv-details-'+date+'.json'),'utf8'));if(p.date===date)details=p.entries||[];}catch{}
  const checked=Math.max(...sources.map(s=>Date.parse(s.retrievedAt)).filter(Number.isFinite));
  const enriched=applyTVDetails(matches,details,checked).map(m=>{const result={...m},c=competitions.find(c=>c.id===m.competition);for(const side of ['home','away']){const b=badgeSources(m[side],m[side+'Badge'],m.competition,c?.sport);if(b.src)result[side+'Badge']=b.src;else delete result[side+'Badge'];}for(const k of Object.keys(result))if(result[k]==null||/^score/.test(k)||k==='clock')delete result[k];return result;});
  days[date]={sources,matches:enriched};
 }
 const p={season:'2026-27',days};await writeFile(path.join(folder,'tv-guide-2026-27.json'),JSON.stringify(p)+'\n');return p;
}
