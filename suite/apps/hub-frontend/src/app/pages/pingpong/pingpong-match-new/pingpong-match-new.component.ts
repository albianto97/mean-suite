import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongPlayer, PingpongSet } from '../../../core/pingpong/pingpong.models';

@Component({
  selector: 'app-pingpong-match-new',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './pingpong-match-new.component.html',
  styleUrls: ['./pingpong-match-new.component.css'],
})
export class PingpongMatchNewComponent implements OnInit {
  private readonly api = inject(PingpongApiService);
  private readonly router = inject(Router);

  players = signal<PingpongPlayer[]>([]);
  player1Id = '';
  player2Id = '';
  bestOf: 1 | 3 = 3;
  pointsToWin: 11 | 21 = 11;
  sets: PingpongSet[] = [{ p1: 0, p2: 0 }, { p1: 0, p2: 0 }, { p1: 0, p2: 0 }];
  error = '';

  ngOnInit() {
    this.api.listPlayers().subscribe({ next: r => this.players.set(r.players) });
  }

  setBestOf(value: string) {
    this.bestOf = Number(value) as 1 | 3;
    this.sets = this.bestOf === 1 ? [{ p1: 0, p2: 0 }] : [{ p1: 0, p2: 0 }, { p1: 0, p2: 0 }, { p1: 0, p2: 0 }];
  }

  submit() {
    this.error = '';
    const usedSets = this.sets.filter(s => Number(s.p1) > 0 || Number(s.p2) > 0);
    this.api.createSingleMatch({
      player1Id: this.player1Id,
      player2Id: this.player2Id,
      bestOf: this.bestOf,
      pointsToWin: this.pointsToWin,
      sets: usedSets,
    }).subscribe({
      next: () => this.router.navigateByUrl('/pingpong/matches'),
      error: err => this.error = err?.error?.message || 'Errore salvataggio partita',
    });
  }
}
