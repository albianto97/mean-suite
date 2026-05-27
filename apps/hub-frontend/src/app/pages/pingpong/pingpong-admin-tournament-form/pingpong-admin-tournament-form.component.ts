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
  selected = new Set<string>();
  bestOf: 1 | 3 = 3;
  pointsToWin: 11 | 21 = 11;
  error = '';

  ngOnInit() { this.api.listPlayers().subscribe({ next: r => this.players.set(r.players) }); }

  toggle(id: string, checked: boolean) {
    checked ? this.selected.add(id) : this.selected.delete(id);
  }

  submit() {
    this.error = '';
    this.api.createTournament({ name: this.name, playerIds: Array.from(this.selected), rules: { bestOf: this.bestOf, pointsToWin: this.pointsToWin } }).subscribe({
      next: r => this.router.navigateByUrl(`/pingpong/tournaments/${r.tournament._id}`),
      error: err => this.error = err?.error?.message || 'Errore creazione torneo',
    });
  }
}
