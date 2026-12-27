import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { SanremoBadge, SanremoEdition, SanremoPrediction, SanremoRankingSnapshot } from './sanremo-advanced.models';

@Injectable({ providedIn: 'root' })
export class SanremoAdvancedApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/sanremo/advanced`;

  listEditions() {
    return this.http.get<{ editions: SanremoEdition[] }>(`${this.base}/editions`);
  }

  createEdition(payload: Partial<SanremoEdition>) {
    return this.http.post<{ edition: SanremoEdition }>(`${this.base}/admin/editions`, payload);
  }

  updateEdition(id: string, payload: Partial<SanremoEdition>) {
    return this.http.patch<{ edition: SanremoEdition }>(`${this.base}/admin/editions/${id}`, payload);
  }

  myPrediction(editionYear: number) {
    return this.http.get<{ prediction: SanremoPrediction | null }>(`${this.base}/predictions/me`, { params: { editionYear } });
  }

  savePrediction(payload: SanremoPrediction) {
    return this.http.post<{ prediction: SanremoPrediction }>(`${this.base}/predictions`, payload);
  }

  latestRanking(editionYear: number, type: 'night' | 'final' = 'final', nightNumber?: number) {
    const params: any = { editionYear, type };
    if (nightNumber) params.nightNumber = nightNumber;
    return this.http.get<{ snapshot: SanremoRankingSnapshot | null }>(`${this.base}/rankings/latest`, { params });
  }

  snapshotRanking(payload: Partial<SanremoRankingSnapshot>) {
    return this.http.post<{ snapshot: SanremoRankingSnapshot }>(`${this.base}/admin/rankings/snapshot`, payload);
  }

  dashboard(editionYear: number) {
    return this.http.get<{ stats: any; prediction: SanremoPrediction | null; badges: SanremoBadge[] }>(`${this.base}/dashboard/me`, { params: { editionYear } });
  }

  exportRankingCsv(editionYear: number, type: 'night' | 'final' = 'final') {
    return this.http.get(`${this.base}/rankings/export.csv`, {
      params: { editionYear, type },
      responseType: 'blob',
    });
  }

  exportRankingCsvUrl(editionYear: number, type: 'night' | 'final' = 'final') {
    return `${this.base}/rankings/export.csv?editionYear=${editionYear}&type=${type}`;
  }
}
