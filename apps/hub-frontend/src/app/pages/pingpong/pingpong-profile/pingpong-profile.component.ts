import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { PingpongApiService } from '../../../core/pingpong/pingpong-api.service';
import { PingpongMatch, PingpongPlayer } from '../../../core/pingpong/pingpong.models';

@Component({
  selector: 'app-pingpong-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './pingpong-profile.component.html',
  styleUrls: ['./pingpong-profile.component.css'],
})
export class PingpongProfileComponent implements OnInit {
  private readonly api = inject(PingpongApiService);
  private readonly route = inject(ActivatedRoute);

  player = signal<PingpongPlayer | null>(null);
  matches = signal<PingpongMatch[]>([]);
  h2h = signal<any>(null);

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.api.profile(id).subscribe({ next: r => { this.player.set(r.player); this.matches.set(r.matches); this.h2h.set(r.h2h); } });
  }
}
