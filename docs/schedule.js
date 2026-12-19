import{withHistory}from'./postseason.js?v=96';
export function scheduleEntries(payload,competition){return withHistory(payload.matches,competition.id).filter(m=>m.date).map(m=>({...m,competition:competition.id,competitionLabel:competition.name,sportLabel:competition.sport==='football'?'Ποδόσφαιρο':competition.sport==='volleyball'?'Βόλεϊ':'Μπάσκετ',source:m.source||payload.source}));}
export function daySchedule(matches,date){return matches.filter(m=>m.date===date).sort((a,b)=>(a.time||'99:99').localeCompare(b.time||'99:99')||a.competitionLabel.localeCompare(b.competitionLabel,'el'));}
