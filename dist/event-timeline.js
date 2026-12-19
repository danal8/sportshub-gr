import{escapeHTML as e}from'./core.js?v=77';
const svg=(body,cls='')=>'<svg class="'+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
const card=svg('<g transform="rotate(12 12 12)"><rect x="5.6" y="2.6" width="12.8" height="18.8" rx="2.1" fill="currentColor" stroke="none"/><path d="M8 5h8" stroke="#fff" opacity=".45"/></g>');
const icons={
 goal:svg('<path d="M2 19V5h20v14M2 16h7m11 0h2M7 5v11m5-11v4m5-4v4M2 10h8"/><circle cx="14.8" cy="15.7" r="5.1" fill="currentColor" stroke="none"/><path d="m12.5 15.7 1.5 1.6 3.2-3.3" stroke="#102737" stroke-width="1.7"/>','goal-ball'),
 yellow:card,red:card,
 substitution:svg('<path d="M7 18V4M2.8 8.3 7 4l4.2 4.3" stroke="#54e1ad" stroke-width="2.4"/><path d="M17 6v14m-4.2-4.3L17 20l4.2-4.3" stroke="#ff8892" stroke-width="2.4"/>')
};
export function eventTimeline(events=[],score=null,teams={}){
 const rows=events.filter(p=>Object.hasOwn(icons,p.kind)).slice().sort((a,b)=>a.order-b.order);
 if(!rows.length)return '<p class="detail-empty">Δεν έχουν δημοσιευτεί γκολ, κάρτες ή αλλαγές.</p>';
 const goals=rows.filter(p=>p.kind==='goal');
 const totals=['home','away'].map(side=>goals.filter(p=>p.side===side).length);
 const canCount=Array.isArray(score)&&score.length===2&&goals.every(p=>p.order&&p.side&&p.label!=='Αυτογκόλ')&&totals.every((n,i)=>n===score[i]);
 let period=null;const running=[0,0];
 return '<ol class="event-timeline" aria-label="Γκολ, κάρτες και αλλαγές">'+rows.map(p=>{
  const divider=p.period&&p.period!==period?'<li class="event-period">'+e(p.period===1?'1ο ημίχρονο':p.period===2?'2ο ημίχρονο':p.period===3?'Παράταση':p.period===4?'Παράταση · 2ο μέρος':'Πέναλτι')+'</li>':'';
  period=p.period||period;
  const people=p.participants||[],incoming=people.find(x=>/^(replacement|in)$/i.test(x.role)),outgoing=people.find(x=>/^(replaced|out)$/i.test(x.role));
  const main=p.kind==='substitution'&&incoming?incoming.name:people.filter(x=>!/assist/i.test(x.role)).map(x=>x.name).join(' · ')||p.players||p.label;
  const secondary=p.kind==='substitution'&&outgoing?'↓ '+outgoing.name:people.filter(x=>/assist/i.test(x.role)).map(x=>'Ασίστ · '+x.name).join(' · ');
  const goal=p.kind==='goal';
  if(goal&&canCount)running[Number(p.side==='away')]++;
  const result=goal&&canCount?'<b class="goal-step">'+running.join('–')+'</b>':'';
  const label=goal&&p.label!=='Γκολ'?'<small>'+e(p.label)+'</small>':'';
  const side=['home','away'].includes(p.side)?p.side:'unknown';
  const club=teams[side]||p.team||'';
  const content='<span class="event-person">'+(club?'<span class="event-club">'+e(club)+'</span>':'')+'<span class="event-main">'+(incoming?'<b class="event-in" aria-label="Μπήκε">↑ </b>':'')+e(main)+'</span>'+label+(secondary?'<small class="'+(outgoing?'event-out':'event-assist')+'">'+e(secondary)+'</small>':'')+'</span>'+result+'<span class="event-icon event-'+p.kind+'" role="img" aria-label="'+e(p.label)+'" title="'+e(p.label)+'">'+icons[p.kind]+'</span>';
  return divider+'<li class="event-row event-side-'+side+(goal?' scoring-row':'')+'"><div class="event-home">'+(side==='home'?content:'')+'</div><time>'+e(p.clock||'—')+'</time><div class="event-away">'+(side!=='home'?content:'')+'</div></li>';
 }).join('')+'</ol>';
}
