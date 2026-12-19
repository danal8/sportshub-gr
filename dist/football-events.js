const list=value=>Array.isArray(value)?value:[];
function participants(p,kind,raw,type){
 const people=list(p.participants).map(x=>{
  const role=x.type?.text||x.type?.name||x.type?.type||x.role?.text||x.role||x.type||'';
  return {name:x.athlete?.displayName||x.athlete?.fullName||'',role:typeof role==='string'?role:'',id:x.athlete?.id};
 }).filter(x=>x.name);
 const text=[p.text,p.shortText].filter(Boolean).join(' ').toLowerCase();
 if(people.length===2){
  if(kind==='substitution'){
   const roster=list(raw.rosters).flatMap(t=>list(t.roster));
   let incoming=people.findIndex(x=>/^(replacement|in|subbedin|substitute in)$/i.test(x.role));
   const out=people.findIndex(x=>/^(replaced|out|subbedout|substitute out)$/i.test(x.role));
   if(incoming<0&&out>=0)incoming=1-out;
   if(incoming<0)incoming=people.findIndex(x=>text.includes(x.name.toLowerCase()+' replaces '));
   if(incoming<0)incoming=people.findIndex(x=>x.id&&roster.some(r=>String(r.athlete?.id)===String(x.id)&&r.subbedIn&&!r.subbedOut));
   if(incoming<0&&list(raw.keyEvents).includes(p))incoming=0;
   if(incoming>=0){people[incoming].role='replacement';people[1-incoming].role='replaced';}
  }
  if(kind==='goal'&&!/own goal|penalty/i.test(type)&&!people.some(x=>/assist/i.test(x.role))){
   let scorer=people.findIndex(x=>/^(scorer|goal|goalscorer)$/i.test(x.role));
   if(scorer<0)scorer=people.findIndex(x=>text.includes(x.name.toLowerCase()+' goal')||text.startsWith(x.name.toLowerCase()+' ('));
   if(scorer<0&&list(raw.keyEvents).includes(p))scorer=0;
   if(scorer>=0){people[scorer].role='scorer';people[1-scorer].role='assist';}
  }
 }
 return people.map(({name,role})=>({name,role}));
}
export function footballEvents(raw){
 const competitors=raw.header?.competitions?.[0]?.competitors||[];
 const sources=[...list(raw.keyEvents),...list(raw.plays),...list(raw.header?.competitions?.[0]?.details),...list(raw.commentary).map(c=>({...c.play,text:c.play?.text||c.text}))],events=new Map(),identities=new Map();
 for(const p of sources){
  const type=String(p.type?.text||p.type?.name||p.type?.description||''),text=String(p.text||p.shortText||'');
  const kind=p.redCard===true||/red card|second yellow|yellow.*red/i.test(type)?'red':p.yellowCard===true||/yellow card|booking/i.test(type)?'yellow':/substitut/i.test(type)?'substitution':p.scoringPlay===true||/^(goal|own goal|penalty - scored)$/i.test(type)?'goal':null;
  if(!kind||p.shootout===true)continue;
  const names=participants(p,kind,raw,type);
  const clock=String(p.clock?.displayValue||p.displayClock||''),minute=clock.match(/(\d+)(?:\s*['′]?\s*\+\s*(\d+))?/),order=minute?Number(minute[1])*100+Number(minute[2]||0):0;
  const label=({red:'Κόκκινη κάρτα',yellow:'Κίτρινη κάρτα',substitution:'Αλλαγή',goal:/own goal/i.test(type)?'Αυτογκόλ':/penalty/i.test(type)?'Γκολ με πέναλτι':'Γκολ'})[kind];
  const players=names.map(n=>(/replaced|out/i.test(n.role)?'Βγήκε: ':/replacement|in/i.test(n.role)?'Μπήκε: ':'')+n.name).join(' · ');
  const teamID=String(p.team?.id||''),competitor=competitors.find(c=>teamID&&String(c.team?.id)===teamID),team=p.team?.displayName||p.team?.name||competitor?.team?.displayName||'';
  const named=competitors.filter(c=>team&&[c.team?.displayName,c.team?.name,c.team?.shortDisplayName].includes(team)),side=competitor?.homeAway||(named.length===1?named[0].homeAway:null);
  const principal=names.filter(n=>!/assist/i.test(n.role)).map(n=>n.name.trim().toLocaleLowerCase()).sort().join('|');
  // ESPN also repeats a key event in commentary with identical names but no roles.
  // Match both the scorer and the complete participant set, never just the minute.
  const all=names.map(n=>n.name.trim().toLocaleLowerCase()).sort().join('|');
  const keys=clock&&principal?[...new Set([principal,all])].map(group=>[kind,order,side||teamID||team,group].join('|')):[];
  if(p.id)keys.push(kind+'|id|'+p.id);
  const key=keys.map(k=>identities.get(k)).find(Boolean)||keys[0]||[kind,clock,side||teamID,players||text].join('|');
  const previous=events.get(key);
  for(const identity of keys)identities.set(identity,key);
  if(previous){
   const info=a=>a.length+a.filter(x=>/assist|replacement|replaced/i.test(x.role)).length*2;
   if(info(previous.participants)>info(names)||info(previous.participants)===info(names)&&previous.text.length>=text.length+players.length)continue;
  }
  events.set(key,{kind,label,clock,order,side,teamId:teamID,participants:names,period:p.period?.number||previous?.period||null,players,team,text:[players,text].filter(Boolean).join(' — ')});
 }
 return [...events.values()].sort((a,b)=>b.order-a.order);
}
