import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SanremoAdvancedApiService } from '../../../core/sanremo/sanremo-advanced-api.service';

@Component({ standalone: true, imports: [CommonModule, FormsModule], templateUrl: './sanremo-admin-rankings.component.html', styleUrls: ['./sanremo-admin-rankings.component.css'] })
export class SanremoAdminRankingsComponent {
  private api = inject(SanremoAdvancedApiService);
  editionYear = new Date().getFullYear();
  message = '';
  downloading = false;

  downloadCsv(): void {
    this.downloading = true;
    this.api.exportRankingCsv(this.editionYear).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `sanremo-${this.editionYear}-ranking.csv`;
        anchor.click();
        URL.revokeObjectURL(url);
        this.downloading = false;
      },
      error: () => {
        this.message = 'Errore durante l’esportazione CSV.';
        this.downloading = false;
      },
    });
  }
}
