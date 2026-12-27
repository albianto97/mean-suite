import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongRealtimeService } from '../../../core/pingpong/pingpong-realtime.service';
import { PingpongScheduledMatch, PingpongSet, PingpongTournament } from '../../../core/pingpong/pingpong.models';

@Component({
  selector: 'app-pingpong-tournament-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './pingpong-tournament-detail.component.html',
  styleUrls: ['./pingpong-tournament-detail.component.css'],
})
export class PingpongTournamentDetailComponent implements OnInit, OnDestroy {
  private readonly api = inject(PingpongApiService);
  private readonly realtime = inject(PingpongRealtimeService);
  private readonly route = inject(ActivatedRoute);
  tournament = signal<PingpongTournament | null>(null);
  selectedMatch = signal<PingpongScheduledMatch | null>(null);
  sets: PingpongSet[] = [{ p1: 11, p2: 9 }];
  error = '';

  rounds = computed(() => {
    const t = this.tournament();
    if (!t) return [];
    const map = new Map<number, PingpongScheduledMatch[]>();
    for (const m of t.matches) map.set(m.round, [...(map.get(m.round) || []), m]);
    return [...map.entries()].sort((a,b)=>a[0]-b[0]).map(([round, matches]) => ({ round, matches: matches.sort((a,b)=>a.order-b.order) }));
  });

  sortedStandings = computed(() => [...(this.tournament()?.standings || [])].sort((a,b)=> b.wins-a.wins || (b.setsWon-b.setsLost)-(a.setsWon-a.setsLost) || (b.pointsFor-b.pointsAgainst)-(a.pointsFor-a.pointsAgainst)));

  ngOnInit() {
    this.realtime.join();
    this.realtime.onTournamentLive(p => { if (p.tournamentId === this.route.snapshot.paramMap.get('id')) this.load(); });
    this.load();
  }
  ngOnDestroy() { this.realtime.leave(); }
  load() { const id = this.route.snapshot.paramMap.get('id')!; this.api.getTournament(id).subscribe({ next: r => this.tournament.set(r.tournament) }); }
  start() { const id = this.tournament()?._id; if (id) this.api.startTournament(id).subscribe({ next: () => this.load() }); }
  regenerate() { const id = this.tournament()?._id; if (id) this.api.regenerateSchedule(id).subscribe({ next: () => this.load() }); }
  openResult(m: PingpongScheduledMatch) { if (!m.side1 || !m.side2 || m.completed) return; this.error=''; this.selectedMatch.set(m); this.sets = [{ p1: 11, p2: 9 }]; }
  addSet() { this.sets.push({ p1: 11, p2: 9 }); }
  removeSet(i: number) { this.sets.splice(i, 1); }

  submitResult() {
    const t = this.tournament(); const m = this.selectedMatch();
    if (!t || !m || !m.side1 || !m.side2) return;
    const side1Id = this.participantRawId(m.side1); const side2Id = this.participantRawId(m.side2);
    const common = { bestOf: t.rules.bestOf, pointsToWin: t.rules.pointsToWin, sets: this.sets, tournamentId: t._id, scheduledMatchId: m._id };
    const request = t.type === 'single'
      ? this.api.createSingleMatch({ ...common, player1Id: side1Id, player2Id: side2Id })
      : this.api.createDoubleMatch({ ...common, team1PlayerIds: this.pairPlayerIds(m.side1), team2PlayerIds: this.pairPlayerIds(m.side2) });
    request.subscribe({ next: () => { this.selectedMatch.set(null); this.load(); }, error: err => this.error = err?.error?.message || 'Errore salvataggio risultato' });
  }

  participantName(p: any): string {
    if (!p) return 'Da definire';
    const player = typeof p.playerId === 'object' ? p.playerId : null;
    if (player?.username) return `#${p.seed} ${player.username}`;
    const pair = typeof p.pairId === 'object' ? p.pairId : null;
    if (pair?.players?.length) return `#${p.seed} ${pair.players.map((x:any)=>x.username).join(' / ')}`;
    return `Seed #${p.seed}`;
  }
  participantRawId(p: any): string { const v = p.participantType === 'pair' ? p.pairId : p.playerId; return typeof v === 'string' ? v : v?._id; }
  pairPlayerIds(p: any): string[] { const pair = typeof p.pairId === 'object' ? p.pairId : null; return pair?.players?.map((x:any)=>x._id) || []; }
}
