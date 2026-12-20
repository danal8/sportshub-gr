// Confirmed corrections for this season while aggregate feeds catch up.
// Keep original IDs to preserve favorites and avoid creating duplicate matches.
const lfp='https://ligue1.com/en/articles/l1_article_5979-programmation-tv-de-la-j13-a-la-j18';
const olympiacos='https://www.olympiacos.org/en/vathmologies/super-league/';
const serie='https://www.legaseriea.it/serie-a/calendario-risultati';
const liga='https://www.laliga.com/laliga-easports/resultados/2026-27/jornada-16';
const dates={
 europa:[['6','NK Celje','Olympiakos Piräus','2026-12-10','2026-12-10','19:45','https://www.uefa.com/uefaeuropaleague/news/02aa-21f3c41db477-46d985fb7724-1000--change-of-kick-off-time-for-celje-vs-olympiacos/']],
 seriea:[
  ['16','Frosinone Calcio','SS Lazio','2026-12-20','2026-12-18','19:30','https://www.legaseriea.it/serie-a/news/le-designazioni-arbitrali-della-16a'],
  ['16','US Lecce','FC Internazionale Milano','2026-12-20','2026-12-18','21:45','https://www.legaseriea.it/serie-a/news/le-designazioni-arbitrali-della-16a'],
  ...[
   ['SS Lazio','AS Roma','13','13:30'],
   ['FC Internazionale Milano','Torino FC','13','16:00'],
   ['Parma Calcio 1913','ACF Fiorentina','13','19:00'],
   ['SSC Napoli','AC Milan','13','21:45'],
   ['Atalanta BC','Genoa CFC','14','19:30'],
   ['Juventus FC','AC Monza','14','21:45'],
  ].map(([h,a,day,t])=>['15',h,a,'2026-12-13','2026-12-'+day,t,'https://images.legaseriea.it/image/private/fl_attachment/prd/uregsxswxv7ddacwghha.pdf#page=2']),
  ['15','Cagliari Calcio','Venezia FC','2026-12-13','2026-12-12','16:00',serie],
  ['15','US Lecce','US Sassuolo Calcio','2026-12-13','2026-12-12','19:00',serie],
  ['15','Como 1907','Bologna FC 1909','2026-12-13','2026-12-12','21:45',serie],
  ['15','Udinese Calcio','Frosinone Calcio','2026-12-13','2026-12-11','21:45','https://www.legaseriea.it/serie-a/news/inter-a-frosinone-per-non-perdere-terreno'],
  ['14','Venezia FC','US Sassuolo Calcio','2026-12-06','2026-12-07','19:30','https://www.legaseriea.it/serie-a/news/le-designazioni-arbitrali-della-14a'],
  ['14','ACF Fiorentina','Cagliari Calcio','2026-12-06','2026-12-07','21:45','https://www.legaseriea.it/serie-a/news/le-designazioni-arbitrali-della-14a'],
 ],
 laliga:[
  ...[
   ['Levante UD','Deportivo Alavés','12','15:00'],
   ['Villarreal CF','Rayo Vallecano de Madrid','12','17:15'],
   ['Málaga CF','FC Barcelona','12','19:30'],
   ['Real Betis Balompié','Real Racing Club de Santander','12','22:00'],
   ['Club Atlético de Madrid','Valencia CF','13','15:00'],
   ['RC Deportivo La Coruña','Athletic Club','13','17:15'],
   ['Real Sociedad de Fútbol','Getafe CF','13','19:30'],
   ['Real Madrid CF','CA Osasuna','13','22:00'],
   ['RCD Espanyol de Barcelona','RC Celta de Vigo','14','22:00'],
  ].map(([h,a,day,t])=>['16',h,a,'2026-12-13','2026-12-'+day,t,liga]),
  ['16','Elche CF','Sevilla FC','2026-12-13','2026-12-11','22:00','https://www.laliga.com/laliga-easports/resultados/2026-27/jornada-16'],['15','Sevilla FC','Málaga CF','2026-12-06','2026-12-07','22:00','https://www.laliga.com/laliga-easports/resultados/2026-27/jornada-15']],
 ligue1:[
  ...[
   ['Paris Saint-Germain FC','Paris FC','12','18:15'],
   ['OGC Nice','Racing Club de Lens','12','21:45'],
   ['Angers SCO','RC Strasbourg Alsace','12','21:45'],
   ['Stade Brestois 29','ES Troyes AC','12','21:45'],
   ['Le Havre AC','Le Mans FC','12','21:45'],
   ['FC Lorient','Lille OSC','13','16:00'],
   ['Stade Rennais FC 1901','AS Monaco FC','13','18:15'],
  ].map(([h,a,day,t])=>['14',h,a,'2026-12-12','2026-12-'+day,t,lfp]),
  ['14','AJ Auxerre','Toulouse FC','2026-12-12','2026-12-11','21:45',lfp],
  ['13','ES Troyes AC','Olympique Lyonnais','2026-12-05','2026-12-06','16:00',lfp],
  ['13','Stade Rennais FC 1901','Stade Brestois 29','2026-12-05','2026-12-06','18:15',lfp],
  ['13','Olympique de Marseille','OGC Nice','2026-12-05','2026-12-06','21:45',lfp],
 ],
 sl:[['7','Atromitos','AEK','2026-10-17','2026-12-16','19:00','https://www.novasports.gr/match-center/super-league-1/15219500/atromitos-aek-3/'],['13','Olympiakos Piraeus','AEK','2026-12-05','2026-12-23','20:00',olympiacos]],
};
const volley=[
 ['Ν.Ο.Π.Ε.Ρεθύμνου','Ο.Φ.Η.',[3,2],'https://www.ofivolleyball.gr/el/νεα-59/αυτοκτονία-του-οφη-στο-ρέθυμνο-προηγήθηκε-με-0-2-και-τελικά-έχασε-το-παιχνίδι-με-3-2-9074','ΟΦΗ'],
 ['Α.Ο.Φλοίσβος Members Paron','Π.Α.Ο.Κ.',[3,1],'https://acpaok.gr/δεν-κατάφερε-να-φύγει-με-τη-νίκη-από-το/','Α.Σ. ΠΑΟΚ'],
 ['Παναθηναϊκός Α.Ο.','Πανιώνιος Betsson',[3,2],'https://www.pao1908.com/nea/nikise-ton-panionio-kai-synexizei-aittitos/','Παναθηναϊκός Α.Ο.'],
];
const december19Volley=[
 ['Παναθηναϊκός Α.Ο.','Α.Ο.Φοίνικας Σύρου',[3,0],'https://www.pao1908.com/nea/nikise-ton-foinika-kai-paramenei-stin-koryfi/','Παναθηναϊκός Α.Ο.'],
 ['Ν.Ο.Π.Ε.Ρεθύμνου','Α.Ο.Καλαμάτα Affidea V.C',[2,3],'https://www.tharrosnews.gr/2026/12/niki-sto-tai-breik-sto-rethimno-gia-tin-kalamata-80/','Θάρρος'],
];
const espn=id=>'https://www.espn.com/soccer/match/_/gameId/'+id;
const el='https://api-live.euroleague.net/v2/competitions/E/seasons/E2026/games';
const december11={
 'volley-m-8-44':['volley-m','Α.Ο.Π. Κηφισιάς','Ν.Ο.Π.Ε.Ρεθύμνου',[3,1],'https://www.sport-fm.gr/article/sports/volley/kifisia-rethumno-3-1-set/5166937','ΣΠΟΡ FM'],
 'bund-83269':['bund','Hamburger SV','FC Schalke 04',[1,3],'https://www.bundesliga.com/en/bundesliga/matchday/2026-2027/13/hamburger-sv-vs-fc-schalke-04/liveticker','Bundesliga'],
 'E-158':['el','Virtus Bologna','Maccabi Rapyd Tel Aviv',[100,87],el,'EuroLeague'],
 'E-159':['el','Partizan Mozzart Bet Belgrade','FC Barcelona',[83,76],el,'EuroLeague'],
 'E-160':['el','Panathinaikos AKTOR Athens','Olympiacos Piraeus',[83,76],el,'EuroLeague'],
 'seriea-2026-12-13-Udinese Calcio-Frosinone Calcio-142':['seriea','Udinese Calcio','Frosinone Calcio',[2,3],espn('401874775'),'ESPN'],
 'ligue1-2026-12-12-AJ Auxerre-Toulouse FC-124':['ligue1','AJ Auxerre','Toulouse FC',[1,1],espn('401876375'),'ESPN'],
 'laliga-2026-12-13-Elche CF-Sevilla FC-155':['laliga','Elche CF','Sevilla FC',[0,0],liga,'LaLiga'],
};
const pair=(m,round,home,away)=>String(m.round)===round&&m.home===home&&m.away===away;
export function reconcileVerifiedFixtures(id,matches){
 const corrections=dates[id]||[];
 return matches.flatMap(m=>{
  for(const [round,home,away,wrong,date,time,scheduleSource] of corrections){
   if(m.date!==wrong||!pair(m,round,home,away))continue;
   // A final locks the result, not a separately verified same-day kickoff.
   if(wrong===date){
    if(m.time===time)continue;
    return [{...m,time,scheduleSource,provisional:false}];
   }
   if(m.scoreState==='final')continue;
   if(matches.some(other=>other!==m&&pair(other,round,home,away)&&other.date===date))return [];
   return [{...m,date,time,scheduleSource,provisional:false}];
  }
  if(id==='volley-m'&&m.scoreState!=='final'){
   const rules=m.date==='2026-12-05'?volley:m.date==='2026-12-19'?december19Volley:[];
   const found=rules.find(([home,away])=>pair(m,m.date==='2026-12-05'?'7':'9',home,away));
   if(found){const [,,score,scoreSource,scoreProvider]=found;return [{...m,score:[...score],scoreSource,scoreProvider,scoreState:'final',scoreClock:null}];}
  }
  return [m];
 }).map(m=>{
  if(m.date!=='2026-12-11'||m.scoreState==='final')return m;
  const r=december11[m.id];
  if(!r||id!==r[0]||m.home!==r[1]||m.away!==r[2])return m;
  const [,,,score,scoreSource,scoreProvider]=r;
  return {...m,score:[...score],scoreSource,scoreProvider,scoreState:'final',scoreClock:null};
 });
}
