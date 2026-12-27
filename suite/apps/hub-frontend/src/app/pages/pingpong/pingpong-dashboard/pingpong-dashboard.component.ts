import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongMatch, PingpongPlayer } from '../../../core/pingpong/pingpong.models';

@Component({
  selector: 'app-pingpong-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './pingpong-dashboard.component.html',
  styleUrls: ['./pingpong-dashboard.component.css'],
})
export class PingpongDashboardComponent implements OnInit {
  side(m: PingpongMatch,n:number){return m.type==="double"?(n===1?m.team1Players:m.team2Players)?.map(p=>p.username).join(" + "):(n===1?m.player1:m.player2)?.username}
  private readonly api = inject(PingpongApiService);

  me = signal<PingpongPlayer | null>(null);
  matches = signal<PingpongMatch[]>([]);
  username = '';
  loading = false;

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.api.me().subscribe({ next: r => { this.me.set(r.player); this.username = r.player.username; } });
    this.api.listMatches().subscribe({ next: r => { this.matches.set(r.matches.slice(0, 5)); this.loading = false; }, error: () => this.loading = false });
  }

  saveUsername() {
    if (!this.username.trim()) return;
    this.api.updateMe(this.username.trim()).subscribe({ next: r => this.me.set(r.player) });
  }
}
