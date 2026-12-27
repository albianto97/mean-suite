import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongTournament } from '../../../core/pingpong/pingpong.models';

@Component({
  selector: 'app-pingpong-tournaments',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  templateUrl: './pingpong-tournaments.component.html',
  styleUrls: ['./pingpong-tournaments.component.css'],
})
export class PingpongTournamentsComponent implements OnInit {
  private readonly api = inject(PingpongApiService);
  tournaments = signal<PingpongTournament[]>([]);

  ngOnInit() {
    this.api.listTournaments().subscribe({ next: r => this.tournaments.set(r.tournaments) });
  }
}
