import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongTournament } from '../../../core/pingpong/pingpong.models';

@Component({
  selector: 'app-pingpong-tournament-detail',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pingpong-tournament-detail.component.html',
  styleUrls: ['./pingpong-tournament-detail.component.css'],
})
export class PingpongTournamentDetailComponent implements OnInit {
  private readonly api = inject(PingpongApiService);
  private readonly route = inject(ActivatedRoute);
  tournament = signal<PingpongTournament | null>(null);

  ngOnInit() { this.load(); }

  load() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.api.getTournament(id).subscribe({ next: r => this.tournament.set(r.tournament) });
  }

  generate() {
    const id = this.tournament()?._id;
    if (!id) return;
    this.api.generateRoundRobin(id).subscribe({ next: () => this.load() });
  }
}
