import{standingsTable}from'./standings-table.js?v=99';
import{loadMatchStandings,projectMatchStandings,pointsAdjustment}from'./match-standings.js?v=99';
import{sameTeam}from'./detail-data.js?v=99';
import{tvOnlyCompetitions}from'./tv-meta.js?v=77';
import{sameResultMatch,synchronizeDetailScore,mergeResultUpdates}from'./result-reconciliation.js?v=96';
import{eventTimeline}from'./event-timeline.js?v=99';
import{loadMatchHighlights}from'./highlights.js?v=77';
import{escapeHTML as e,athensDay}from'./core.js?v=77';
import{competitions}from'./data.js?v=96';
import{displayTeamName}from'./team-display.js?v=77';
import{teamMarkup}from'./team-view.js?v=77';
import{badgeSources}from'./badges.js?v=86';
import{loadTeamOverview,loadTeamRoster,loadMatchDetails}from'./detail-data.js?v=99';
import{matchNote}from'./postseason.js?v=96';
const symbols={
 overview:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 15v-3m5 3V8m5 7v-5"/>',
 players:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6m2 3q4 1 4 6"/>',
 events:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
 standings:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1"/>',
 refresh:'<path d="M20 5v6h-6M4 19v-6h6M5 9a8 8 0 0 1 14-2l1 4M4 13l1 4a8 8 0 0 0 14-2"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',back:'<path d="m15 5-7 7 7 7"/>',
 venue:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
 date:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/>'
};
const icon=k=>symbols[k]?'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+symbols[k]+'</svg>':'';
const $=id=>document.getElementById(id);
const day=d=>d?new Intl.DateTimeFormat('el-GR',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Athens'}).format(new Date(d+'T12:00:00Z')):'Δεν έχει οριστεί';
const stamp=d=>{try{return new Intl.DateTimeFormat('el-GR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Athens'}).format(new Date(d));}catch{return '—';}};
function sourceLink(url,label='Πηγή'){try{const u=new URL(url);if(u.protocol!=='https:'||u.hostname.endsWith('.pvt')||u.username||u.password)return e(label);return '<a target="_blank" rel="noopener" href="'+e(u.href)+'">'+e(label)+' ↗</a>';}catch{return e(label);}}
const blank=text=>'<p class="detail-empty">'+e(text)+'</p>';
const value=v=>v===null||v===undefined||v===''?'—':e(v);
const name=n=>displayTeamName(n);
const visual=(n,c,badge)=>teamMarkup(name(n),/^\.\/badges\/[a-f0-9]{24}\.(?:png|svg|jpe?g|webp|gif)$/i.test(badge)?{src:badge}:badgeSources(n,badge,c.id,c.sport));
function playerAvatar(player){
 const photos=[...new Set([player.photo,...player.photos||[]].filter(Boolean))];
 const initials=String(player.name).replace(/,/g,' ').trim().split(/\s+/).filter(Boolean).slice(0,2).map(s=>[...s][0]).join('').toLocaleUpperCase('el');
 return '<span class="player-avatar" aria-hidden="true"><span class="player-initials">'+e(initials)+'</span>'+(photos.length?'<img class="player-photo" data-photo-fallbacks="'+e(JSON.stringify(photos.slice(1)))+'" src="'+e(photos[0])+'" alt="" width="36" height="36" loading="lazy" decoding="async" referrerpolicy="no-referrer">':'')+'</span>';
}
const position=(p,sport)=>({Goalkeeper:'Τερματοφύλακας',Defender:'Αμυντικός',Midfielder:'Μέσος',Forward:sport==='football'?'Επιθετικός':'Φόργουορντ',Guard:'Γκαρντ',Center:'Σέντερ','Guard-Forward':'Γκαρντ / Φόργουορντ','Forward-Center':'Φόργουορντ / Σέντερ'})[p]||p;
export function createDetailPanels({getSeed=()=>[],getMatches=()=>[]}={}){
 const dialog=$('detail-dialog'),body=$('detail-body');
 for(const k of ['refresh','close','back'])$('detail-'+k).innerHTML=icon(k);
 dialog.addEventListener('error',event=>{const img=event.target;if(!img?.classList?.contains('player-photo'))return;let next=[];try{next=JSON.parse(img.dataset.photoFallbacks||'[]');}catch{}const url=next.shift();img.dataset.photoFallbacks=JSON.stringify(next);if(url)img.src=url;else img.hidden=true;},true);let current=null,history=[],generation=0,games=[];
 // One browser entry for the whole modal, including nested team/match navigation.
 let browserToken=null,backPending=false;
 const ownsEntry=()=>browserToken&&window.history.state?.sportshubDetail===browserToken;
 function closeDetails(){
  if(!dialog.open||backPending)return;
  if(ownsEntry()){backPending=true;window.history.back();}
  else{resetCard();dialog.close();}
 }
 function openDialog(){
  if(!dialog.open){
   browserToken=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
   try{window.history.pushState({...window.history.state,sportshubDetail:browserToken},'',window.location.href);}catch{browserToken=null;}
   backPending=false;dialog.showModal();
  }
  document.body.classList.add('detail-open');
 }
 window.addEventListener('popstate',()=>{
  if(!dialog.open||ownsEntry())return;
  browserToken=null;backPending=false;resetCard();dialog.close();
 });
 dialog.addEventListener('cancel',event=>{event.preventDefault();closeDetails();});
 document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||!dialog.open)return;
  event.preventDefault();event.stopImmediatePropagation();closeDetails();
 },true);
 function headers(){
 dialog.classList.toggle('match-detail',current.type==='match');
 $('detail-back').hidden=!history.length;$('detail-refresh').disabled=!!current?.loading||!!current?.rosterLoading;
 if(current?.type==='team')$('detail-title').innerHTML=visual(current.team,current.competition);else $('detail-title').textContent=current.tab==='standings'?name(current.match.home)+' – '+name(current.match.away):current.competition.name;
 const tabs=current?.type==='team'?[['overview','Σύνοψη'],['roster','Ρόστερ'],['games','Αγώνες']]:[['overview',current?.competition.sport==='football'?'Σύνοψη':'Στατιστικά'],['players',current?.competition.sport==='football'?'Συνθέσεις':'Παίκτες'],['events','Εξέλιξη'],['standings','Βαθμολογία']];
 $('detail-tabs').innerHTML=tabs.map(([key,label])=>'<button type="button" data-detail-tab="'+key+'" aria-pressed="'+(current.tab===key)+'">'+(current.type==='match'?icon(key):'')+label+'</button>').join('');
 }
 function footer(){
 if(current?.type==='team'){const sources=current.overview?.sources||[];$('detail-source').innerHTML='<details><summary>Πηγές και ενημέρωση</summary>'+sources.map(s=>'<p>'+sourceLink(s.url,s.competition)+' · '+e(stamp(s.checkedAt))+'</p>').join('')+'</details>';}
 else{const d=current?.data;$('detail-source').innerHTML=d?sourceLink(d.source,d.provider)+(d.checkedAt?' · Έλεγχος '+e(stamp(d.checkedAt)):'')+(d.scoreState==='live'?' · Ανανέωση ανά 30″':''):sourceLink(current?.competition.url?.includes('/wp-admin/')?'https://www.novasports.gr/tv-program/':current?.competition.url,'Πρόγραμμα / πηγή');}
 }
 function gameList(matches,title){
 if(!matches.length)return '<section><h3>'+e(title)+'</h3>'+blank('Δεν υπάρχουν διαθέσιμοι αγώνες σε αυτή τη λίστα.')+'</section>';
 return '<section><h3>'+e(title)+'</h3><div class="detail-games">'+matches.map(m=>{const index=games.push(m)-1;return '<button type="button" class="detail-game" data-detail-game="'+index+'"><span class="detail-game-date">'+e(day(m.date))+' · '+e(m.time||'Ώρα μη ορισμένη')+'</span><span>'+e(name(m.home))+' <span class="muted">–</span> '+e(name(m.away))+'</span><span class="detail-game-meta">'+e(m.competitionLabel||'')+(m.channel?' · '+e(m.channel):'')+'</span>'+(Array.isArray(m.score)?'<strong>'+e(m.score.join(' – '))+(m.scoreState==='final'?' · Τελικό':'')+'</strong>':'')+'</button>';}).join('')+'</div></section>';
 }
 function teamBody(card){
 const d=card.overview;if(!d)return blank(card.loading?'Φόρτωση προγράμματος και αποτελεσμάτων…':card.error||'Δεν ανακτήθηκαν διαθέσιμα στοιχεία.')+(!card.loading?'<button type="button" class="outline" data-detail-retry>Δοκίμασε ξανά</button>':'');
 const c=card.competition;
 if(card.tab==='roster'){
 if(card.rosterLoading)return blank('Φόρτωση επαληθευμένου ρόστερ…');
 if(card.rosterError)return blank(card.rosterError)+'<button type="button" class="outline" data-detail-retry>Δοκίμασε ξανά</button>';
 const roster=card.roster;if(!roster)return blank('Άνοιξε ξανά το ρόστερ για ενημέρωση.');const hasAge=roster.players.some(p=>Number.isFinite(p.age));
 return '<p class="detail-meta">'+e(roster.season)+' · '+roster.players.length+' παίκτες · Φωτογραφίες '+roster.players.filter(p=>p.photo).length+'/'+roster.players.length+' · '+e(roster.provider)+' · '+e(stamp(roster.checkedAt))+'</p>'+(roster.staff.length?'<p class="detail-meta">'+roster.staff.map(p=>e(name(p.name))+' <span class="muted">('+e(p.role)+')</span>').join(' · ')+'</p>':'')+(roster.players.length?'<div class="detail-roster"><table><caption>'+e(name(card.team))+' · Ρόστερ πηγής</caption><thead><tr><th>#</th><th>Παίκτης</th><th>Θέση</th>'+(hasAge?'<th>Ηλικία</th>':'')+'</tr></thead><tbody>'+roster.players.map(p=>'<tr><td>'+value(p.jersey)+'</td><td><div class="roster-person">'+playerAvatar(p)+'<div class="roster-name">'+e(name(p.name))+(p.country?'<small>'+e(p.country)+'</small>':'')+'</div></div></td><td>'+e(position(p.position,c.sport))+'</td>'+(hasAge?'<td>'+value(p.age)+'</td>':'')+'</tr>').join('')+'</tbody></table></div>':blank('Η πηγή δεν επέστρεψε παίκτες.'))+'<p class="detail-meta">'+sourceLink(roster.source,roster.provider)+(roster.photoSource?' · Φωτογραφίες: '+sourceLink(roster.photoSource,'Επίσημη ομάδα'):'')+'</p>';
 }
 if(card.tab==='games')return gameList(d.recent.slice(0,15),'Πρόσφατα αποτελέσματα')+gameList(d.upcoming.slice(0,15),'Επόμενοι αγώνες')+(d.undated?blank(d.undated+' αγώνες δεν έχουν ακόμα ορισμένη ημερομηνία.'):'');
 const form=d.form.length?'<div class="team-form" aria-label="Φόρμα τελευταίων αγώνων">'+d.form.map(m=>'<span class="form-'+m.outcome+'" title="'+e(day(m.date)+' · '+m.home+' – '+m.away+' '+m.score.join('–'))+'">'+({W:'Ν',D:'Ι',L:'Η'})[m.outcome]+'</span>').join('')+'</div><p class="detail-meta">Τελευταίοι 5 διαθέσιμοι τελικοί αγώνες · Πιο πρόσφατος πρώτος.</p>':blank('Δεν υπάρχουν ακόμα επιβεβαιωμένα τελικά αποτελέσματα για φόρμα.');
 const standings=d.standings.length?'<div class="detail-ranks">'+d.standings.map(r=>'<div><span>'+e(r.competitionLabel)+(r.group?' · '+e(r.group):'')+'</span><strong>'+value(r.rank)+'η</strong><small>'+value(r.played)+' αγ. · '+value(r.wins)+' νίκες'+(r.points!==null&&r.points!==undefined?' · '+value(r.points)+' βαθ.'+(pointsAdjustment(r,{id:r.competition})?' ('+pointsAdjustment(r,{id:r.competition})+' από προσαρμογή πηγής)':''):'')+'</small></div>').join('')+'</div>':'';
 return '<p class="detail-meta">'+e(c.name)+' · '+(c.id==='volley-w'?'Γυναικών':c.sport==='volleyball'?'Ανδρών':'2026–27')+'</p>'+standings+'<section><h3>Φόρμα</h3>'+form+'</section>'+gameList(d.upcoming.slice(0,3),'Επόμενοι αγώνες')+gameList(d.recent.slice(0,3),'Τελευταία αποτελέσματα')+(d.errors.length?'<p class="detail-meta">Μερική κάλυψη: δεν ανακτήθηκαν όλα τα προγράμματα του τμήματος.</p>':'');
 }
 function compareStat(s){
 const a=Number.parseFloat(s.home),b=Number.parseFloat(s.away);
 const numeric=v=>/^\d+(?:\.\d+)?%?$/.test(String(v));
 const split=numeric(s.home)&&numeric(s.away)&&a+b>0;
 const bar=split?'<span class="stat-track" aria-hidden="true"><i style="width:'+Math.round(100*a/(a+b))+'%"></i></span>':'';
 return '<tr><td>'+value(s.home)+'</td><th scope="row">'+e(s.label)+bar+'</th><td>'+value(s.away)+'</td></tr>';
 }
 function playerTables(d){
 if(d.lineups.length)return d.lineups.map(t=>'<section><h3>'+e(name(t.team))+(t.formation?' · '+e(t.formation):'')+'</h3><div class="detail-lineups">'+t.rows.map(p=>'<div><span class="detail-jersey">'+value(p.jersey)+'</span><span>'+e(name(p.name))+'<small>'+e(position(p.position,'football'))+' · '+(p.starter?'Βασικός':p.subbedIn?'Αλλαγή':'Πάγκος')+(p.subbedOut?' · Αντικαταστάθηκε':'')+'</small>'+(p.stats.length?'<small>'+p.stats.map(s=>e(s.label)+': '+value(s.value)).join(' · ')+'</small>':'')+'</span></div>').join('')+'</div></section>').join('');
 if(d.players.length)return d.players.map(t=>'<section><h3>'+e(name(t.team))+'</h3><div class="detail-boxscroll" tabindex="0" aria-label="Στατιστικά παικτών '+e(name(t.team))+'"><table class="detail-box"><thead><tr><th>Παίκτης</th>'+t.labels.map(l=>'<th>'+e(l)+'</th>').join('')+'</tr></thead><tbody>'+t.rows.map(p=>'<tr><td>'+e(name(p.name))+(p.starter?' <small>Βασικός</small>':'')+'</td>'+p.values.map(v=>'<td>'+value(p.dnp?null:v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></section>').join('');
 return blank('Δεν έχουν δημοσιευτεί διαθέσιμες συνθέσεις ή στατιστικά παικτών από την πηγή.');
 }
 function highlightLink(card){
 const final=card.data?card.data.scoreState==='final':card.match.scoreState==='final',h=card.highlight;
 if(!final)return '';if(!h)return card.hlError?'<p class="detail-empty">'+e(card.hlError)+'</p>':card.hlPending?blank('Έλεγχος highlights…'):card.hlLoaded?blank('Δεν βρέθηκε επαληθευμένο βίντεο για αυτόν τον αγώνα.'):' ';
 return '<div class="detail-highlight"><a href="'+e(h.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+e((h.label||'Highlights')+': '+name(card.match.home)+' – '+name(card.match.away)+' · '+h.provider)+'">▶ '+e(h.label||'Highlights')+' <span aria-hidden="true">↗</span></a><small>'+e(h.provider)+(h.chapter!==null?' · Στο σημείο του συγκεκριμένου αγώνα':'')+'</small></div>';
 }
 async function highlights(card,force=false){
 if(card.hlPending||card.hlLoaded&&!force)return;
 const m=card.data?mergeResultUpdates([card.match],[{...card.match,scoreState:card.data.scoreState,score:card.data.score,checkedAt:card.data.scoreCheckedAt||card.data.checkedAt}])[0]:card.match;
 if(m.scoreState!=='final')return;
 card.hlPending=true;card.hlLoaded=true;const gen=generation;
 try{card.hlError='';card.highlight=await loadMatchHighlights(m,{force});}catch(e){card.hlError=e.message;card.hlLoaded=false;}finally{card.hlPending=false;if(current===card&&generation===gen)render();}
 }

 function standingsBody(card){
  const c=card.competition;
  if(c.noStandings)return '<section class="match-standings"><h3>Βαθμολογία · '+e(c.name)+'</h3>'+blank('Δεν υπάρχει βαθμολογία για αυτή τη διοργάνωση κυπέλλου.')+'</section>';
  if(!card.ranking)return '<section class="match-standings"><h3>Βαθμολογία · '+e(c.name)+'</h3>'+blank(card.rankingLoading?'Φόρτωση βαθμολογίας…':card.rankingError||'Δεν υπάρχει διαθέσιμη βαθμολογία για αυτή τη διοργάνωση.')+'</section>';
  const updates=[...getMatches().filter(m=>!sameResultMatch(m,card.match)),{...card.match,...(card.data?.score?{score:card.data.score,scoreState:card.data.scoreState,scoreCheckedAt:card.data.scoreCheckedAt||card.data.checkedAt}:{}),competition:c.id}];
  const table=projectMatchStandings(c,card.ranking,updates),football=c.sport==='football',percent=['el','eurocup','nba'].includes(c.id);
  const sides=table.rows.filter(r=>sameTeam(r.team,card.match.home)||sameTeam(r.team,card.match.away));
  const draw=rows=>standingsTable(rows,c,{rowClass:r=>sides.includes(r)?'standing-current':'',teamCell:r=>{
   const game=card.ranking.matches.find(m=>sameTeam(r.team,m.home)||sameTeam(r.team,m.away));
   const badge=r.badge||(game&&(sameTeam(r.team,game.home)?game.homeBadge:game.awayBadge));
   return '<span class="standing-team"><button type="button" class="team-open" data-detail-team="'+e(r.team)+'" data-detail-competition="'+e(c.id)+'">'+visual(r.team,c,badge)+'</button></span>';
  }});
  return '<section class="match-standings"><h3>'+(table.live?'● LIVE βαθμολογία':'Βαθμολογία')+' · '+e(c.name)+'</h3>'+draw(table.rows)+(card.ranking.payload.computed?'<p class="detail-meta">Ενδεικτική κατάταξη από επιβεβαιωμένα αποτελέσματα.</p>':'')+(table.reason?'<p class="detail-meta">'+e(table.reason)+'</p>':'')+'<p class="detail-meta">'+sourceLink(card.ranking.source,'Πηγή βαθμολογίας')+(card.ranking.checkedAt?' · '+e(stamp(card.ranking.checkedAt)):'')+'</p></section>';
 }
 async function rankings(card,force=false){
  if(card.rankingLoading)return;card.rankingLoading=true;const gen=generation;render();
  try{card.ranking=await loadMatchStandings(card.competition,{seed:getSeed(),force});card.rankingError='';}catch{card.rankingError='Η βαθμολογία δεν είναι διαθέσιμη αυτή τη στιγμή.';}finally{card.rankingLoading=false;if(current===card&&generation===gen)render();}
 }
 function matchBody(card){
 const m=card.match,d=card.data,c=card.competition;
 if(card.tab==='standings')return standingsBody(card);
 const source=d?.score?d:m;
 const age=Date.now()-Date.parse(source.scoreCheckedAt||source.checkedAt);
 const live=source.scoreState==='live'&&age>=-60000&&age<90000;
 const clock=source.scoreClock||source.clock;
 const scored=Array.isArray(source.score)&&source.score.length===2;
 const status=source.scoreState==='final'?'Τελικό':live?'LIVE'+(clock?' · '+clock:''):scored?'Τελευταίο σκορ':'Έναρξη';
 const side=k=>'<button type="button" class="score-club" data-detail-team="'+e(m[k])+'" data-detail-competition="'+e(c.id)+'">'+visual(m[k],c,m[k+'Badge'])+'</button>';
 const score='<div class="detail-score'+(live?' score-live':'')+(!scored?' score-scheduled':'')+'"><strong>'+e(scored?source.score.join(' – '):m.time||'—')+'</strong><span>'+e(status)+'</span></div>';
 const meta='<div class="match-facts"><span>'+icon('date')+e(day(m.date))+(scored&&m.time?' · '+e(m.time):'')+'</span>'+(d?.venue?'<span>'+icon('venue')+e(d.venue)+'</span>':'')+'</div>';
 const note=matchNote({...m,competition:c.id,score:source.score,scoreState:source.scoreState,scoreCheckedAt:source.scoreCheckedAt||source.checkedAt},getMatches());
 const hero='<div class="match-hero"><div class="detail-match-teams">'+side('home')+score+side('away')+'</div>'+meta+(note?'<div class="phase-note">'+e(note)+'</div>':'')+'</div>';
 if(!d)return hero+(card.highlight?highlightLink(card):'')+blank(card.loading?'Φόρτωση αναλυτικών στατιστικών…':card.error||'Δεν υπάρχουν διαθέσιμα στοιχεία.')+(!card.loading?'<button type="button" class="outline" data-detail-retry>Δοκίμασε ξανά</button>':'');
 const head=hero+(card.error?'<p class="detail-empty" role="status">'+e(card.error)+' Τα προηγούμενα στοιχεία παραμένουν ορατά.</p>':'')+(card.highlight?highlightLink(card):'');
 const timeline=()=>eventTimeline(d.events,source.score,{home:name(m.home),away:name(m.away)});
 if(card.tab==='players')return head+playerTables(d);
 if(card.tab==='events'&&c.sport==='football')return head+timeline();
 if(card.tab==='events')return head+(d.events.length?'<ol class="detail-events">'+d.events.slice(0,card.eventCount||40).map(p=>'<li><span>'+e([p.label,p.period?p.period+'η περ.':'',p.clock].filter(Boolean).join(' · '))+'</span><p>'+e(p.text)+'</p></li>').join('')+'</ol>'+(d.events.length>(card.eventCount||40)?'<button type="button" class="outline" data-more-events>Περισσότερες φάσεις</button>':''):blank('Δεν έχει δημοσιευτεί διαθέσιμη εξέλιξη φάσεων.'));
 const periods=d.periods.length?'<section><h3>Ανά περίοδο</h3><div class="detail-periods">'+d.periods.map(p=>'<div><span>'+e(p.label)+'</span><strong>'+value(p.home)+' – '+value(p.away)+'</strong></div>').join('')+'</div></section>':'';
 if(d.unsupported)return head+blank('Δεν παρέχονται αναλυτικά στατιστικά για αυτή τη διοργάνωση.');
 return head+(c.sport==='football'?timeline():'')+periods+(d.stats.length?'<section><h3>Ομαδικά στατιστικά</h3><table class="detail-compare"><thead><tr><th>'+e(name(m.home))+'</th><th>Στατιστικό</th><th>'+e(name(m.away))+'</th></tr></thead><tbody>'+d.stats.map(compareStat).join('')+'</tbody></table></section>':blank(d.scoreState?'Δεν έχουν δημοσιευτεί επιπλέον ομαδικά στατιστικά.':d.scheduled?'Ο αγώνας δεν έχει αρχίσει. Τα στατιστικά θα εμφανιστούν όταν δημοσιευτούν από την πηγή.':'Τα στατιστικά και οι συνθέσεις θα εμφανιστούν όταν δημοσιευτούν από την πηγή.'));
 }
 function render(){if(!current||!dialog.open)return;const y=body.scrollTop;games=[];headers();body.innerHTML=current.type==='team'?teamBody(current):matchBody(current)+(!current.highlight&&current.tab==='overview'?highlightLink(current):'');body.scrollTop=y;footer();}
 async function roster(card,force=false){
 if(card.rosterLoading||!card.overview)return;card.rosterLoading=true;card.rosterError='';render();const gen=generation;
 try{card.roster=await loadTeamRoster(card.team,card.competition,card.overview,{force});}catch(err){card.rosterError=err.message.startsWith('Δεν ')?err.message:'Η πηγή ρόστερ δεν είναι διαθέσιμη αυτή τη στιγμή.';}finally{card.rosterLoading=false;if(current===card&&generation===gen)render();}
 }
 async function fetchCard(card,force=false){
 const gen=generation;card.loading=true;card.error='';render();if(card.type==='match'){void highlights(card,force);if(card.tab==='standings'||card.ranking)void rankings(card,force);}
 try{if(card.type==='team')card.overview=await loadTeamOverview(card.team,card.competition,{seed:getSeed(),force});else card.data=synchronizeDetailScore(await loadMatchDetails(card.match,{force}),card.match);}
 catch(err){card.error=err.message.startsWith('Δεν ')||err.message.startsWith('Τα ')?err.message:'Η πηγή δεν είναι διαθέσιμη αυτή τη στιγμή.';}
 finally{card.loading=false;if(current===card&&generation===gen){render();if(card.type==='team'&&card.tab==='roster')void roster(card,force);if(card.type==='match')void highlights(card);}}
 }
 function show(card,push=true){if(current&&push)history.push(current);current=card;generation++;openDialog();body.scrollTop=0;render();if(!card.overview&&!card.data)void fetchCard(card);}
 function openTeam(team,competition){const c=competitions.find(c=>c.id===competition);if(!c)return;show({type:'team',team,competition:c,tab:'overview'});}
 function openMatch(match){const c=[...competitions,...tvOnlyCompetitions].find(c=>c.id===match.competition)||{id:match.competition,name:match.competitionLabel||'Αγώνας',sport:match.sportLabel==='Μπάσκετ'?'basketball':match.sportLabel==='Ποδόσφαιρο'?'football':'other',url:match.source||''};show({type:'match',match,competition:c,tab:'overview'});}
 $('detail-close').onclick=closeDetails;$('detail-back').onclick=()=>{const prior=history.pop();if(prior)show(prior,false);};
 $('detail-refresh').onclick=()=>{if(!current)return;if(current.type==='team'&&current.tab==='roster')void roster(current,true);else void fetchCard(current,true);};
 function resetCard(){generation++;current=null;history=[];document.body.classList.remove('detail-open');}
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  resetCard();
  // Also consume our entry if another caller closes the native dialog.
  if(ownsEntry()&&!backPending){backPending=true;window.history.back();}
  browserToken=null;
 });
 dialog.addEventListener('click',event=>{
 const target=event.target.closest('button');if(!target)return;
 if(target.dataset.detailTab){current.tab=target.dataset.detailTab;body.scrollTop=0;render();if(current.type==='match'&&current.tab==='standings'&&!current.ranking&&!current.rankingLoading)void rankings(current);if(current.type==='team'&&current.tab==='roster'&&!current.roster&&!current.rosterError)void roster(current);return;}
 if(target.dataset.detailGame!==undefined){const m=games[Number(target.dataset.detailGame)];if(m)openMatch(m);return;}
 if(target.dataset.detailTeam){openTeam(target.dataset.detailTeam,target.dataset.detailCompetition);return;}
 if(target.hasAttribute('data-detail-retry')){if(current.type==='team'&&current.tab==='roster')void roster(current,true);else void fetchCard(current,true);}
 if(target.hasAttribute('data-more-events')){current.eventCount=(current.eventCount||40)+40;render();}
 });
 setInterval(()=>{if(document.hidden||!dialog.open||!current||current.type!=='match'||current.loading||(current.data?.scoreState||current.match.scoreState)!=='live')return;void fetchCard(current,true);},30000);
 function updateMatches(matches){
  for(const card of [current,...history]){if(card?.type!=='match')continue;const hits=matches.filter(m=>sameResultMatch({...card.match,competition:card.competition.id},m));if(hits.length!==1)continue;card.match={...card.match,...hits[0]};card.data=synchronizeDetailScore(card.data,card.match);}
  if(current?.type==='match'){render();void highlights(current);}
 }
 return{openTeam,openMatch,updateMatches};
}


