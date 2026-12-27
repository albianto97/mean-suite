import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongMatch } from '../../../core/pingpong/pingpong.models';

@Component({
  selector: 'app-pingpong-matches',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './pingpong-matches.component.html',
  styleUrls: ['./pingpong-matches.component.css'],
})
export class PingpongMatchesComponent implements OnInit {
  side(m: PingpongMatch,n:number){return m.type==="double"?(n===1?m.team1Players:m.team2Players)?.map(p=>p.username).join(" + "):(n===1?m.player1:m.player2)?.username}
  private readonly api = inject(PingpongApiService);
  matches = signal<PingpongMatch[]>([]);

  ngOnInit() {
    this.api.listMatches().subscribe({ next: r => this.matches.set(r.matches) });
  }

  score(m: PingpongMatch): string {
    return m.sets.map(s => `${s.p1}-${s.p2}`).join(', ');
  }
}
