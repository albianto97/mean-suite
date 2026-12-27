// Bradley–Terry with a quadratic penalty (lambda = 1). Only aggregates
// matter, so identical results have the same weight in any playing order.
export function weightedRanking(matches) {
  const players = new Map();
  function player(id) {
    if (!players.has(id)) players.set(id, {
      id, played:0, wins:0, strength:0, rivals:new Map(), weight:0
    });
    return players.get(id);
  }
  for (const m of matches) {
    const ids = m.type === 'double' ? [m.pair1,m.pair2] : [m.player1,m.player2];
    if (!ids[0] || !ids[1] || String(ids[0]) === String(ids[1])) continue;
    const [a,b] = ids.map(id=>player(String(id)));
    for (const [p,q,won] of [[a,b,m.winnerSide==='side1'],[b,a,m.winnerSide==='side2']]) {
      const duel = p.rivals.get(q) || {games:0,wins:0};
      p.played++;
      duel.games++;
      if (won) { p.wins++; duel.wins++; }
      p.rivals.set(q,duel);
    }
  }
  const all = [...players.values()];
  for (const p of all) for (const d of p.rivals.values()) {
    d.weight = Math.min(3,d.games);
    p.weight += d.weight;
  }
  const logistic = x=>1/(1+Math.exp(-x));
  // Simultaneous gradient steps. The row sum of absolute Hessian entries
  // is bounded by 1 + weighted degree / 2.
  for (let step=0; step<200; step++) {
    let change=0;
    for (const p of all) {
      let gradient = -p.strength;
      for (const [q,d] of p.rivals) {
        gradient += d.weight*(d.wins/d.games-logistic(p.strength-q.strength));
      }
      const delta=gradient/(1+p.weight/2);
      p.next=p.strength+delta;
      change=Math.max(change,Math.abs(delta));
    }
    for (const p of all) p.strength=p.next;
    if (change<1e-9) break;
  }
  // With no chain of shared opponents there is no evidence for a joint ranking.
  const groups=[];
  for (const first of all) {
    if (first.group) continue;
    const group=[first];
    first.group=groups.push(group);
    for (const p of group) for (const q of p.rivals.keys()) {
      if (!q.group) { q.group=first.group;group.push(q); }
    }
  }
  return groups.map(group=>group.map(p=>({
    id:p.id, played:p.played, wins:p.wins, opponents:p.rivals.size,
    provisional:p.played<5 || p.rivals.size<3,
    index:Math.round(1000*logistic(p.strength))/10,
    average:3*p.wins/p.played
  })));
}
