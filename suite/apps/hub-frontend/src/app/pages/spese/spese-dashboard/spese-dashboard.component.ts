import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SpeseApiService } from '../../../core/spese/spese-api.service';

@Component({ selector: 'app-spese-dashboard', standalone: true, imports: [CommonModule, RouterLink], templateUrl: './spese-dashboard.component.html', styleUrls: ['./spese-dashboard.component.css'] })
export class SpeseDashboardComponent implements OnInit {
  private api = inject(SpeseApiService);
  year = new Date().getFullYear();
  stats: any = null;
  recent: any[] = [];
  loading = true;

  ngOnInit() { this.load(); }
  load() { this.loading = true; this.api.dashboard(this.year).subscribe({ next: r => { this.stats = r.stats; this.recent = r.recent; this.loading = false; }, error: () => this.loading = false }); }
  money(v: number) { return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(v || 0); }
}
