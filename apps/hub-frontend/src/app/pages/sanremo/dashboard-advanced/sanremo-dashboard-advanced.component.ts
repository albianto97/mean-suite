import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { SanremoAdvancedApiService } from '../../../core/sanremo/sanremo-advanced-api.service';
import { SanremoBadgeListComponent } from '../components/badge-list/sanremo-badge-list.component';

@Component({ standalone: true, imports: [CommonModule, SanremoBadgeListComponent], templateUrl: './sanremo-dashboard-advanced.component.html', styleUrls: ['./sanremo-dashboard-advanced.component.css'] })
export class SanremoDashboardAdvancedComponent implements OnInit {
  private api = inject(SanremoAdvancedApiService);
  data: any;
  ngOnInit() { this.api.dashboard(new Date().getFullYear()).subscribe(r => this.data = r); }
}
