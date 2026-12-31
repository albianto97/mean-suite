import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SanremoApiService } from '../../../core/sanremo/sanremo-api.service';
import { RankingRow } from '../../../core/sanremo/sanremo.models';

@Component({
  selector: 'app-sanremo-rankings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sanremo-rankings.component.html',
  styleUrls: ['./sanremo-rankings.component.css'],
})
export class SanremoRankingsComponent implements OnInit {
  private readonly api = inject(SanremoApiService);

  night: number | null = null;
  ranking: RankingRow[] = [];
  errorMessage = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.errorMessage = '';
    this.api.ranking(this.night || undefined).subscribe({
      next: (r) => (this.ranking = r.ranking.filter(row => row.artist.active).map((row,i) => ({...row,position:i+1}))),
      error: (err) => (this.errorMessage = err?.error?.message || 'Errore caricamento classifiche.'),
    });
  }
}
