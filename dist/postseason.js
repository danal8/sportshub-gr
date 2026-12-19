// Official 2026–27 calendars. Provider round numbers can restart after the league phase.
import {sameResultMatch} from './result-reconciliation.js?v=96';
export const formats={
 cl:{start:'2026-09-08',end:'2027-01-27',draw:'2027-01-29',games:8},
 europa:{start:'2026-09-16',end:'2027-01-28',draw:'2027-01-29',games:8},
 conference:{start:'2026-10-15',end:'2026-12-17',draw:'2027-01-15',games:6},
 el:{start:'2026-09-24',end:'2027-04-16',games:38}
};
export const labels={pi:'Play-In',decider:'Play-In · 8η θέση',po:'Playoffs',r16:'Φάση των 16',qf:'Προημιτελικά',sf:'Ημιτελικά',final:'Τελικός'};
const uefa=(cl,final)=>[
 ['po','02-12','02-28','02-21',cl?'16–17 & 23–24/2':'18 & 25/2'],
 ['r16','03-05','03-24','03-14',cl?'9–10 & 16–17/3':'11 & 18/3'],
 ['qf','04-01','04-21','04-11',cl?'6–7 & 13–14/4':'8 & 15/4'],
 ['sf','04-23','05-13','05-02',cl?'27–28/4 & 4–5/5':'29/4 & 6/5'],
 ['final',final,final,null,final.slice(3)+'/'+Number(final.slice(0,2))]
];
export const calendar={
 cl:uefa(true,'06-05'),europa:uefa(false,'05-26'),conference:uefa(false,'06-02'),
 el:[['pi','04-19','04-21',null,'20/4'],['decider','04-22','04-25',null,'23/4'],
 ['po','04-26','05-16',null,'27/4 – 12/5'],['sf','05-28','05-28',null,'28/5'],['final','05-30','05-30',null,'30/5']]
};
export function stageOf(m,id=m.competition){
 if(!formats[id]||m.regularSeason===true)return null;
 const slot=calendar[id].find(([,a,b])=>m.date>='2027-'+a&&m.date<='2027-'+b);
 const stage=calendar[id].some(([s])=>s===m.stage)?m.stage:slot?.[0];
 if(!stage)return null;
 const leg=id==='el'||stage==='final'?null:[1,2].includes(m.leg)?m.leg:slot?.[3]?(m.date<'2027-'+slot[3]?1:2):null;
 return {stage,leg};
}
export function regular(m,id=m.competition){
 if(m.countsTowardStandings===false)return false;
 const f=formats[id];
 if(!f)return true;
 return !stageOf(m,id)&&m.regularSeason!==false&&(!m.date||m.date>=f.start&&(id==='el'?m.regularSeason||m.date<'2027-04-19':m.date<'2027-02-01'));
}
const conferenceDays=['10-15','10-22','11-05','11-26','12-10','12-17'];
export function tagMatch(m,id=m.competition){
 if(!formats[id])return m;
 const phase=stageOf(m,id);
 if(phase)return {...m,competition:id,...phase,round:phase.stage,countsTowardStandings:false};
 if(!regular(m,id))return {...m,competition:id,countsTowardStandings:false,round:m.date<formats[id].start?'qual':String(m.round||'')};
 const day=id==='conference'&&m.date?.startsWith('2026-')?conferenceDays.indexOf(m.date.slice(5))+1:0;
 return {...m,competition:id,round:String(day||m.round||'')};
}
export function complete(id,rows){
 return !!formats[id]&&rows?.length===(id==='el'?20:36)&&rows.every(r=>r.played===formats[id].games);
}
export function seasonPayload(p,id,old){
 if(!formats[id])return p;
 const matches=p.matches.map(m=>tagMatch(m,id));
 // Keep fixtures published by the second source between primary-feed updates.
 for(const x of old?.matches||[]){
  if(!stageOf(x,id)||!x.eventIDs?.espn||x.scoreState==='final')continue;
  const prior=tagMatch(x,id);
  if(!matches.some(m=>m.id===x.id||sameResultMatch(m,prior)||m.stage===prior.stage&&m.leg===prior.leg&&sameResultMatch({...m,date:x.date},prior)))matches.push(prior);
 }
 const locked=complete(id,old?.standings)&&!complete(id,p.standings);
 return {...p,matches,...(locked?{standings:old.standings,standingsSource:old.standingsSource,sections:{...p.sections,standings:old.sections?.standings}}:{})};
}
export function roundLabel(round,id){
 if(round==='qual')return 'Προκριματικά';
 return labels[round]?(id==='el'&&['sf','final'].includes(round)?'Final Four · ':'')+labels[round]:round?round+'η αγωνιστική':'Αγωνιστική μη ορισμένη';
}
const reverse=m=>({...m,home:m.away,away:m.home,homeAliases:m.awayAliases,awayAliases:m.homeAliases,homeIDs:m.awayIDs,awayIDs:m.homeIDs});
const same=(a,b)=>sameResultMatch({...a,date:'pair',eventIDs:{}},{...b,date:'pair',eventIDs:{}});
const valid=s=>Array.isArray(s)&&s.length===2&&s.every(n=>Number.isInteger(n)&&n>=0);
const done=m=>m?.scoreState==='final'&&valid(m.score);
const live=m=>m?.scoreState==='live'&&valid(m.score)&&Date.now()-Date.parse(m.scoreCheckedAt||m.checkedAt)<90000;
export function tiesFor(matches,id){
 const ties=[];
 const games=matches.filter(m=>(!m.competition||m.competition===id)&&stageOf(m,id)).map(m=>tagMatch(m,id)).sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'));
 for(const m of games){
  let tie=ties.find(t=>t.stage===m.stage&&(same(t.first,m)||same(t.first,reverse(m))));
  if(!tie){tie={stage:m.stage,first:m,teams:[m.home,m.away],games:[],winner:null,score:null};ties.push(tie);}
  if(tie.games.some(g=>g.m.id&&g.m.id===m.id||sameResultMatch(g.m,m)))continue;
  const flip=!same(tie.first,m);
  const orient=s=>flip?[s[1],s[0]]:s;
  tie.games.push({m,flip,score:done(m)||live(m)?orient(m.score):null,pens:valid(m.penalties)?orient(m.penalties):null});
 }
 for(const t of ties){
  const g=t.games;
  if(id==='el'&&t.stage==='po'){
   const wins=[0,0];t.score=wins;
   for(const [i,x] of g.entries()){
    if(done(x.m)&&x.score[0]!==x.score[1])wins[Number(x.score[1]>x.score[0])]++;
    x.series=[...wins];
    if(wins.includes(3)){t.winner=wins.indexOf(3);g.splice(i+1);break;}
   }
   continue;
  }
  let end=g[0];
  if(id!=='el'&&t.stage!=='final'){
   const first=g.find(x=>x.m.leg===1);
   end=g.find(x=>x.m.leg===2);
   if(g.length!==2||!first||!end||first.flip===end.flip||!done(first.m)||!end.score)continue;
   t.score=first.score.map((n,i)=>n+end.score[i]);
  }else if(g.length===1)t.score=end.score;
  if(!t.score||!done(end.m))continue;
  const decider=t.score[0]!==t.score[1]?t.score:end.pens;
  if(decider&&decider[0]!==decider[1])t.winner=Number(decider[1]>decider[0]);
  else if(['home','away'].includes(end.m.advanceSide))t.winner=Number((end.m.advanceSide==='away')!==end.flip);
 }
 return ties;
}
// Carry the first leg or earlier games into the compact, date-limited daily schedule.
export function withHistory(matches,id){
 if(!formats[id])return matches;
 const history=new Map();
 for(const t of tiesFor(matches,id)){
  const prior=[];
  for(const {m} of t.games){
   if(prior.length)history.set(m.id,[...prior]);
   const {tieHistory,...clean}=m;
   prior.push(clean);
  }
 }
 return matches.map(m=>history.has(m.id)?{...m,tieHistory:history.get(m.id)}:m);
}
export function matchNote(m,matches){
 const id=m.competition,phase=stageOf(m,id);
 if(!phase)return '';
 const {stage,leg}=phase,series=id==='el'&&stage==='po';
 const pool=[m,...(m.tieHistory||[]),...matches.filter(x=>x.competition===id&&x.id!==m.id&&stageOf(x,id)?.stage===stage)];
 const t=tiesFor(pool,id).find(t=>t.games.some(x=>x.m.id===m.id));
 const i=t?.games.findIndex(x=>x.m.id===m.id),x=t?.games[i];
 const parts=[roundLabel(stage,id)];
 if(leg)parts.push(leg===1?'1ος αγώνας':'Ρεβάνς');
 if(series&&x)parts.push('Game '+(i+1),'Σειρά '+(x.flip?[...x.series].reverse():x.series).join('–'));
 if(leg===2&&t?.score)parts.push('Σύνολο '+(x.flip?[...t.score].reverse():t.score).join('–'));
 if(m.extraTime)parts.push('Παράταση');
 if(valid(m.penalties))parts.push('Πέναλτι '+m.penalties.join('–'));
 if(x&&i===t.games.length-1&&t.winner!==null)parts.push((stage==='final'?'Τίτλος · ':stage==='pi'?'Νίκη · ':'Πρόκριση · ')+t.teams[t.winner]);
 return parts.join(' · ');
}
