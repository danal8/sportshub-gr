const months='ιανουαριου φεβρουαριου μαρτιου απριλιου μαιου ιουνιου ιουλιου αυγουστου σεπτεμβριου οκτωβριου νοεμβριου δεκεμβριου'.split(' ');
const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const compact=s=>fold(s).replace(/ς/g,'σ').replace(/[^\p{L}\p{N}]/gu,'');
const aliases=new Map([
 ['νοπρεθυμνου','νοπερεθυμνου'],['πανιωνιοσγσσbetsson','πανιωνιοσbetsson'],
 ['αοκαλαματα80affidea','αοκαλαματαaffideavc'],['αοκαλαματα80affideavc','αοκαλαματαaffideavc'],
 ['παοκmateco','παοκ'],['ολυμπιακοσσφπonex','ολυμπιακοσσφπονεχ'],
]);
const team=s=>{const key=compact(s);return aliases.get(key)||key;};
const keyOf=(round,home,away)=>[round,team(home),team(away)].join('|');
function day(year,month,date){
 const iso=[year,String(month).padStart(2,'0'),String(date).padStart(2,'0')].join('-');
 const d=new Date(iso);return Number.isFinite(+d)&&d.toISOString().startsWith(iso)?iso:null;
}
export function mergeOfficialMenSchedule(html,previous){
 if(previous.length!==132||new Set(previous.map(m=>String(m.round))).size!==22)throw Error('Missing complete men fixture baseline');
 const start=html.search(/class=["']itemFullText["']/i);
 if(start<0)throw Error('Missing men season article');
 // Split on structural tags but retain text that spans inline markup.
 const lines=html.slice(start).replace(/<!--[\s\S]*?-->|<table\b[\s\S]*?<\/table>/gi,'\n')
  .replace(/<\/?(?:br|p|div|h[1-6])\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,'')
  .replace(/&nbsp;|&#160;/gi,' ').split('\n').map(l=>l.trim()).filter(Boolean);
 if(!lines.some(l=>/volley league 2026-27/i.test(l)))throw Error('Missing men season');
 const baseline=new Map(previous.map(m=>[keyOf(m.round,m.home,m.away),m]));
 if(baseline.size!==previous.length)throw Error('Ambiguous men fixture baseline');
 let round,date;
 const found=new Map(), conflicts=new Set();
 for(const line of lines){
  const normalized=fold(line);
  if(/^συστημα διεξαγωγησ/u.test(normalized.replace(/ς/g,'σ')))break;
  const heading=normalized.match(/^(?:novibet volley league\s*[-–—]\s*)?(\d{1,2})η αγωνιστικη(?=\s|[:–—-]|$)/u);
  if(heading){round=Number(heading[1]);date=null;continue;}
  if(!round||round>22)continue;
  const named=normalized.match(/^(?:δευτερα|τριτη|τεταρτη|πεμπτη|παρασκευη|σαββατο|κυριακη)\s+(\d{1,2})\s+([\p{L}]+)\s+(202[67])/u);
  const dated=normalized.match(/^(?:(?:δευτερα|τριτη|τεταρτη|πεμπτη|παρασκευη|σαββατο|κυριακη)\s+)?(\d{1,2})\/(\d{1,2})\/(202[67])/u);
  if(named)date=day(named[3],months.indexOf(named[2])+1,named[1]);
  if(dated)date=day(dated[3],dated[2],dated[1]);
  const detail=line.match(/(?:^|[\s,–—-])(\d{1,2})[.:]([0-5]\d)\s*((?:\([^()]*\)\s*)*):\s*(.+)$/u);
  if(!date||!detail||Number(detail[1])>23)continue;
  const fixture=detail[4].split(/\s+[0-3]\s*[-–:]\s*[0-3](?=\s|[.(]|$)/u)[0].trim();
  const teams=fixture.split(/\s+[-–—]\s*|[-–—]\s+/u);
  if(teams.length!==2)continue;
  const key=keyOf(round,...teams);
  if(!baseline.has(key))continue;
  const labels=detail[3].replace(/EΡΤ/gi,'ΕΡΤ');
  const channel=/ΕΡΤ[\s-]*2/i.test(labels)?'ΕΡΤ-2 ΣΠΟΡ':/\bESAP\b/i.test(labels)?'ESAP TV':null;
  const next={date,time:detail[1].padStart(2,'0')+':'+detail[2],channel};
  const known=found.get(key);
  if(known&&(known.date!==next.date||known.time!==next.time||(known.channel&&channel&&known.channel!==channel)))conflicts.add(key);
  if(!known||(!known.channel&&channel))found.set(key,next);
 }
 const updates=[...found.keys()].filter(k=>!conflicts.has(k));
 if(updates.length<6)throw Error('Incomplete confirmed men schedule '+updates.length);
 return previous.map(m=>{
  const key=keyOf(m.round,m.home,m.away),next=found.get(key);
  return next&&!conflicts.has(key)?{...m,...next,channel:next.channel??m.channel??null,provisional:false}:m;
 });
}
