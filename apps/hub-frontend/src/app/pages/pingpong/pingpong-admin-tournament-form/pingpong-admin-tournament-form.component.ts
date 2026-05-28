import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongPlayer } from '../../../core/pingpong/pingpong.models';

@Component({
  selector: 'app-pingpong-admin-tournament-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './pingpong-admin-tournament-form.component.html',
  styleUrls: ['./pingpong-admin-tournament-form.component.css'],
})
export class PingpongAdminTournamentFormComponent implements OnInit {
  private readonly api = inject(PingpongApiService);
  private readonly router = inject(Router);
  players = signal<PingpongPlayer[]>([]);
  name = '';
  type: 'single' | 'double' = 'single';
  format: 'round_robin' | 'single_elimination' = 'single_elimination';
  selected = new Set<string>();
  pairs: { a: string; b: string }[] = [{ a: '', b: '' }, { a: '', b: '' }];
  bestOf: 1 | 3 | 5 = 3;
  pointsToWin: 11 | 21 = 11;
  tournamentKFactor = 40;
  startDate = '';
  error = '';

  ngOnInit() { this.api.listPlayers().subscribe({ next: r => this.players.set(r.players) }); }
  toggle(id: string, checked: boolean) { checked ? this.selected.add(id) : this.selected.delete(id); }
  addPair() { this.pairs.push({ a: '', b: '' }); }
  removePair(i: number) { this.pairs.splice(i, 1); }

  submit() {
    this.error = '';
    const payload = {
      name: this.name,
      type: this.type,
      format: this.format,
      playerIds: this.type === 'single' ? Array.from(this.selected) : [],
      pairs: this.type === 'double' ? this.pairs.filter(p => p.a && p.b && p.a !== p.b).map(p => [p.a, p.b]) : [],
      startDate: this.startDate || null,
      rules: { bestOf: this.bestOf, pointsToWin: this.pointsToWin, tournamentKFactor: Number(this.tournamentKFactor) || 40 },
    };
    this.api.createTournament(payload).subscribe({
      next: r => this.router.navigateByUrl(`/pingpong/tournaments/${r.tournament._id}`),
      error: err => this.error = err?.error?.message || 'Errore creazione torneo',
    });
  }
}
