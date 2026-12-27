import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SanremoAdvancedApiService } from '../../../core/sanremo/sanremo-advanced-api.service';
import { SanremoRankingTableComponent } from '../components/ranking-table/sanremo-ranking-table.component';
import { SanremoRankingSnapshot } from '../../../core/sanremo/sanremo-advanced.models';

@Component({ standalone: true, imports: [CommonModule, FormsModule, SanremoRankingTableComponent], templateUrl: './sanremo-rankings-advanced.component.html', styleUrls: ['./sanremo-rankings-advanced.component.css'] })
export class SanremoRankingsAdvancedComponent implements OnInit {
  private api = inject(SanremoAdvancedApiService);
  editionYear = new Date().getFullYear();
  snapshot: SanremoRankingSnapshot | null = null;
  ngOnInit() { this.load(); }
  load() { this.api.latestRanking(this.editionYear, 'final').subscribe(r => this.snapshot = r.snapshot); }
}
