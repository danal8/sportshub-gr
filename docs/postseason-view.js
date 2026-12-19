import {calendar,formats,complete,roundLabel,tiesFor} from './postseason.js?v=96';
import {escapeHTML as e,filterMatches} from './core.js?v=93';
import {displayTeamName} from './team-display.js?v=77';
import {isFreshLive} from './live-scores.js?v=96';

const date=d=>d?Number(d.slice(8))+'/'+Number(d.slice(5,7)):'Αναμονή ημερομηνίας';
const name=s=>e(displayTeamName(s));
export function zone(id,r){
 if(!formats[id])return '';
 return r.rank<=(id==='el'?6:8)?'zone-direct':r.rank<=(id==='el'?10:24)?'zone-play':'zone-out';
}
export function controls(id,show,rows){
 if(!formats[id])return '';
 const el=id==='el',buttons=[el?'Κανονική περίοδος':'League Phase',el?'Play-In & Playoffs':'Νοκ άουτ'];
 return '<div class="phase-switch">'+buttons.map((s,i)=>'<button type="button" aria-pressed="'+(!!i===show)+'" data-phase="'+i+'">'+s+'</button>').join('')+'</div>'+
 (show?'':'<div class="phase-key">'+(complete(id,rows)?'<b>Τελική κατάταξη</b>':'')+'<span class="zone-direct">'+(el?'1–6 Playoffs':'1–8 Στους 16')+'</span><span class="zone-play">'+(el?'7–10 Play-In':'9–24 Playoffs')+'</span><span class="zone-out">'+(el?'11–20':'25–36')+' Εκτός</span></div>');
}
function preview(id,stage,rows,today,ties){
 const el=id==='el',ready=complete(id,rows);
 const seed=n=>ready&&rows.find(r=>r.rank===n)?.team?name(rows.find(r=>r.rank===n).team):n+'η θέση';
 const pair=(a,b)=>'<div class="ko-route"><span>'+a+'</span><small>↔</small><span>'+b+'</span></div>';
 if(el){
  if(stage==='pi')return pair(seed(7),seed(8))+pair(seed(9),seed(10));
  const source=(a,b)=>ties.find(t=>t.stage==='pi'&&ready&&[a,b].every(n=>t.teams.includes(rows.find(r=>r.rank===n)?.team)));
  const upper=source(7,8),lower=source(9,10),last=ties.find(t=>t.stage==='decider');
  const advance=(t,fallback,loser=false)=>t&&t.winner!==null?name(t.teams[loser?1-t.winner:t.winner]):fallback;
  if(stage==='decider')return pair(advance(upper,'Ηττημένος 7–8',true),advance(lower,'Νικητής 9–10'));
  if(stage==='po')return pair(seed(1),advance(last,'Νικητής για την 8η θέση'))+pair(seed(2),advance(upper,'Νικητής 7–8'))+pair(seed(3),seed(6))+pair(seed(4),seed(5));
  if(stage==='sf'){
   const qualifiers=ties.filter(t=>t.stage==='po'&&t.winner!==null).map(t=>advance(t));
   return qualifiers.length?'Στο Final Four · '+qualifiers.join(' · '):'Οι τέσσερις νικητές των σειρών';
  }
 }
 if(stage==='final'){
  const semis=ties.filter(t=>t.stage==='sf'&&t.winner!==null);
  return semis.length===2?pair(...semis.map(t=>name(t.teams[t.winner]))):'Οι δύο νικητές των ημιτελικών';
 }
 if(stage==='po'){
  const draw=formats[id].draw;
  return '<p>'+(today<=draw?'Κλήρωση στις '+date(draw)+'/2027':'Αναμονή επιβεβαιωμένων αγώνων')+' · Πιθανοί αντίπαλοι</p>'+
  [9,11,13,15].map(n=>pair(seed(n)+' / '+seed(n+1),seed(32-n)+' / '+seed(33-n))).join('');
 }
 if(stage==='r16')return 'Οι πρώτοι οκτώ και οι οκτώ νικητές των playoffs · Κλήρωση 26/2/2027';
 return 'Αναμονή επιβεβαιωμένων ζευγαριών';
}
function card(t,id,rows,open,next){
 const el=id==='el',series=el&&t.stage==='po',single=!series&&(el||t.stage==='final');
 const title=single?'Σκορ':series?'Νίκες':'Σύνολο';
 const sides=t.teams.map((team,i)=>'<div class="ko-side'+(t.winner===i?' ko-winner':'')+'"><span>'+name(team)+'</span><strong>'+(t.score?.[i]??'–')+'</strong></div>').join('');
 const games=t.games.map(({m},i)=>{
  const live=isFreshLive(m),result=m.scoreState==='final'||live;
  const left=[date(m.date),series?'G'+(i+1):m.leg===1?'1ος':m.leg===2?'Ρεβάνς':'',live?'LIVE '+(m.scoreClock||m.clock||''):''].filter(Boolean).join(' · ');
  const right=[result&&m.score?m.score.join('–'):m.time||'—',m.extraTime?'παρ.':'',m.penalties?'πέν. '+m.penalties.join('–'):''].filter(Boolean).join(' · ');
  return '<button type="button" class="ko-game'+(live?' ko-live':'')+'" data-open-match-index="'+open(m)+'"><span>'+e(left)+'</span><span>'+name(m.home)+' – '+name(m.away)+'</span><b>'+e(right)+'</b></button>';
 }).join('');
 let status='';
 if(t.winner!==null){
  const rank=rows.find(r=>r.team===t.teams[t.winner])?.rank;
  const outcome=t.stage==='final'?'Πρωταθλήτρια':t.stage==='pi'?(rank>=9?'Στον αγώνα για την 8η θέση':rank?'7η θέση':'Νίκη'):t.stage==='decider'?'8η θέση':series?'Στο Final Four':'Πρόκριση';
  status=outcome+' · '+name(t.teams[t.winner]);
  if(next)status+=' → '+name(next);
 }else if(!single&&!series&&t.games.length===1)status=t.first.leg===2?'Λείπει το σκορ του πρώτου αγώνα':'Αναμονή ρεβάνς';
 else if(!series&&t.score&&t.score[0]===t.score[1]&&t.games.every(x=>x.m.scoreState==='final'))status='Αναμονή επιβεβαίωσης νικητή';
 return '<article class="ko-card"><small>'+title+'</small>'+sides+games+(status?'<div class="ko-status">'+status+'</div>':'')+'</article>';
}
export function bracket(id,matches,rows,query,today,open){
 const ties=tiesFor(matches,id),el=id==='el';
 const stages=calendar[id],counts=el?[2,1,4,2,1]:[8,8,4,2,1];
 const sections=stages.map(([stage,,, ,dates],i)=>{
  const all=ties.filter(t=>t.stage===stage);
  const items=all.filter(t=>!query||filterMatches(t.games.map(x=>x.m),{search:query}).length);
  if(query&&!items.length)return '';
  const cards=items.map(t=>{
   const winner=t.teams[t.winner];
   const next=winner&&ties.find(u=>stages.findIndex(x=>x[0]===u.stage)>i&&u.teams.includes(winner));
   return card(t,id,rows,open,next?.teams.find(s=>s!==winner));
  }).join('');
  return '<section class="ko-round"><h3>'+roundLabel(stage,id)+' <small>'+dates+'</small></h3>'+
   (cards?'<div class="ko-grid">'+cards+'</div>'+(!query&&all.length<counts[i]?'<p>Επιβεβαιωμένα ζευγάρια '+all.length+' από '+counts[i]+'</p>':''):'<div class="ko-preview">'+preview(id,stage,rows,today,ties)+'</div>')+'</section>';
 }).join('');
 return '<div class="ko-board"><p>'+(el?'Οι σειρές κρίνονται στις 3 νίκες. Στο Final Four οι αγώνες είναι μονοί.':'Διπλοί αγώνες μέχρι τον μονό τελικό. Οι ημερομηνίες αφορούν το 2027.')+'</p>'+(sections||'<p>Δεν βρέθηκε επιβεβαιωμένος αγώνας για αυτή την αναζήτηση.</p>')+'</div>';
}
