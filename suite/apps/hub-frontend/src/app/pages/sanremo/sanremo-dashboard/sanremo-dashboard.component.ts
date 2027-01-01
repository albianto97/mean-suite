import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SanremoApiService } from '../../../core/sanremo/sanremo-api.service';
import { SanremoNight } from '../../../core/sanremo/sanremo.models';

@Component({
  selector: 'app-sanremo-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sanremo-dashboard.component.html',
  styleUrls: ['./sanremo-dashboard.component.css'],
})
export class SanremoDashboardComponent implements OnInit {
  private readonly api = inject(SanremoApiService);

  get live(){return this.nights.filter(n=>n.status==='open')}
  nights: SanremoNight[] = [];
  dashboard: any;
  errorMessage = '';

  timer?:ReturnType<typeof setInterval>;
  ngOnDestroy(){clearInterval(this.timer)}
  ngOnInit(): void {
    this.timer=setInterval(()=>{if(!document.hidden)this.api.listNights().subscribe(r=>this.nights=r.nights)},30000);
    this.api.listNights().subscribe({
      next: (r) => (this.nights = r.nights),
      error: (err) => (this.errorMessage = err?.error?.message || 'Errore caricamento serate.'),
    });

    this.api.dashboard().subscribe({
      next: (r) => (this.dashboard = { ...r, votes: r.votes.filter((v:any) => v.artistId?.active) }),
      error: () => {},
    });
  }
}
