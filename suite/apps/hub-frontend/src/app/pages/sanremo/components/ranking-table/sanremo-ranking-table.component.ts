import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SanremoRankingRow } from '../../../../core/sanremo/sanremo-advanced.models';

@Component({
  selector: 'app-sanremo-ranking-table',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sanremo-ranking-table.component.html',
  styleUrl: './sanremo-ranking-table.component.css',
})
export class SanremoRankingTableComponent {
  @Input() rows: SanremoRankingRow[] = [];
}
