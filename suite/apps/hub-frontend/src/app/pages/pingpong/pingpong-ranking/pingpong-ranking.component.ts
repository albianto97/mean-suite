import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongPlayer } from '../../../core/pingpong/pingpong.models';

@Component({
  selector: 'app-pingpong-ranking',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './pingpong-ranking.component.html',
  styleUrls: ['./pingpong-ranking.component.css'],
})
export class PingpongRankingComponent implements OnInit {
  private readonly api = inject(PingpongApiService);
  ranking = signal<{ position: number; player: PingpongPlayer }[]>([]);

  ngOnInit() {
    this.api.ranking().subscribe({ next: r => this.ranking.set(r.ranking) });
  }
}
