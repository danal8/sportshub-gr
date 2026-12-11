// Confirmed corrections for this season while aggregate feeds catch up.
// Keep original IDs to preserve favorites and avoid creating duplicate matches.
const lfp='https://ligue1.com/en/articles/l1_article_5979-programmation-tv-de-la-j13-a-la-j18';
const olympiacos='https://www.olympiacos.org/en/vathmologies/super-league/';
const dates={
 europa:[['6','NK Celje','Olympiakos Piräus','2026-12-10','2026-12-10','19:45','https://www.uefa.com/uefaeuropaleague/news/02aa-21f3c41db477-46d985fb7724-1000--change-of-kick-off-time-for-celje-vs-olympiacos/']],
 seriea:[
  ['15','Udinese Calcio','Frosinone Calcio','2026-12-13','2026-12-11','21:45','https://www.legaseriea.it/serie-a/news/inter-a-frosinone-per-non-perdere-terreno'],
  ['14','Venezia FC','US Sassuolo Calcio','2026-12-06','2026-12-07','19:30','https://www.legaseriea.it/serie-a/news/le-designazioni-arbitrali-della-14a'],
  ['14','ACF Fiorentina','Cagliari Calcio','2026-12-06','2026-12-07','21:45','https://www.legaseriea.it/serie-a/news/le-designazioni-arbitrali-della-14a'],
 ],
 laliga:[['16','Elche CF','Sevilla FC','2026-12-13','2026-12-11','22:00','https://www.laliga.com/laliga-easports/resultados/2026-27/jornada-16'],['15','Sevilla FC','Málaga CF','2026-12-06','2026-12-07','22:00','https://www.laliga.com/laliga-easports/resultados/2026-27/jornada-15']],
 ligue1:[
  ['14','AJ Auxerre','Toulouse FC','2026-12-12','2026-12-11','21:45',lfp],
  ['13','ES Troyes AC','Olympique Lyonnais','2026-12-05','2026-12-06','16:00',lfp],
  ['13','Stade Rennais FC 1901','Stade Brestois 29','2026-12-05','2026-12-06','18:15',lfp],
  ['13','Olympique de Marseille','OGC Nice','2026-12-05','2026-12-06','21:45',lfp],
 ],
 sl:[['13','Olympiakos Piraeus','AEK','2026-12-05','2026-12-23','20:00',olympiacos]],
};
const volley=[
 ['Ν.Ο.Π.Ε.Ρεθύμνου','Ο.Φ.Η.',[3,2],'https://www.ofivolleyball.gr/el/νεα-59/αυτοκτονία-του-οφη-στο-ρέθυμνο-προηγήθηκε-με-0-2-και-τελικά-έχασε-το-παιχνίδι-με-3-2-9074','ΟΦΗ'],
 ['Α.Ο.Φλοίσβος Members Paron','Π.Α.Ο.Κ.',[3,1],'https://acpaok.gr/δεν-κατάφερε-να-φύγει-με-τη-νίκη-από-το/','Α.Σ. ΠΑΟΚ'],
 ['Παναθηναϊκός Α.Ο.','Πανιώνιος Betsson',[3,2],'https://www.pao1908.com/nea/nikise-ton-panionio-kai-synexizei-aittitos/','Παναθηναϊκός Α.Ο.'],
];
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
  if(id==='volley-m'&&m.date==='2026-12-05'&&m.scoreState!=='final'){
   const found=volley.find(([home,away])=>pair(m,'7',home,away));
   if(found){const [,,score,scoreSource,scoreProvider]=found;return [{...m,score:[...score],scoreSource,scoreProvider,scoreState:'final',scoreClock:null}];}
  }
  return [m];
 });
}
