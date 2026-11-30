export function volleyStandings(matches) {
  const teams = new Map();
  for (const {home, away} of matches) {
    for (const team of [home, away]) {
      if (!teams.has(team)) teams.set(team, {team, played: 0, wins: 0, losses: 0, points: 0, setsFor: 0, setsAgainst: 0});
    }
  }
  for (const {home, away, score, scoreState} of matches) {
    if (scoreState !== 'final' || !Array.isArray(score) || score.length !== 2 ||
        !score.every(Number.isInteger) || Math.max(...score) !== 3 ||
        Math.min(...score) < 0 || Math.min(...score) > 2) continue;
    for (const [team, won, lost] of [[home, ...score], [away, score[1], score[0]]]) {
      const row = teams.get(team);
      row.played++;
      row.setsFor += won;
      row.setsAgainst += lost;
      if (won === 3) {
        row.wins++;
        row.points += lost === 2 ? 2 : 3;
      } else {
        row.losses++;
        if (won === 2) row.points++;
      }
    }
  }
  const rows = [...teams.values()];
  if (!rows.some(row => row.played)) return [];
  const ratio = row => row.setsAgainst ? row.setsFor / row.setsAgainst : row.setsFor ? Infinity : 0;
  return rows.sort((a,b) => b.points-a.points || b.wins-a.wins || ratio(b)-ratio(a) || a.team.localeCompare(b.team,'el'))
    .map((row,i) => ({...row, rank:i+1}));
}
