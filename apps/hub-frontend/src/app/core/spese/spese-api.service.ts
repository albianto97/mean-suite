import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';
import { SpeseLegend, SpeseMovement, SpesePriority, SpeseSummaryResponse } from './spese.models';

export type MovementFilters = {
  year?: number;
  month?: number;
  description?: string;
  category?: string;
  priority?: SpesePriority | '';
  from?: string;
  to?: string;
};

@Injectable({ providedIn: 'root' })
export class SpeseApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/spese`;

  private params(filters: Record<string, any> = {}) {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, String(value));
    });
    return params;
  }

  dashboard(year = new Date().getFullYear()): Observable<{ stats: any; recent: SpeseMovement[] }> {
    return this.http.get<{ stats: any; recent: SpeseMovement[] }>(`${this.baseUrl}/dashboard`, { params: this.params({ year }) });
  }

  listMovements(filters: MovementFilters = {}): Observable<{ movements: SpeseMovement[] }> {
    return this.http.get<{ movements: SpeseMovement[] }>(`${this.baseUrl}/movements`, { params: this.params(filters) });
  }

  createMovement(payload: { description: string; amount: number; date: string; notes?: string }): Observable<{ movement: SpeseMovement }> {
    return this.http.post<{ movement: SpeseMovement }>(`${this.baseUrl}/movements`, payload);
  }

  updateMovement(id: string, payload: Partial<{ description: string; amount: number; date: string; notes: string }>): Observable<{ movement: SpeseMovement }> {
    return this.http.patch<{ movement: SpeseMovement }>(`${this.baseUrl}/movements/${id}`, payload);
  }

  deleteMovement(id: string): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.baseUrl}/movements/${id}`);
  }

  listLegends(): Observable<{ legends: SpeseLegend[]; canManage: boolean }> {
    return this.http.get<{ legends: SpeseLegend[]; canManage: boolean }>(`${this.baseUrl}/legends`);
  }

  createLegend(payload: { description: string; category: string; priority: SpesePriority; color: string }): Observable<{ legend: SpeseLegend }> {
    return this.http.post<{ legend: SpeseLegend }>(`${this.baseUrl}/legends`, payload);
  }

  updateLegend(id: string, payload: Partial<{ description: string; category: string; priority: SpesePriority; color: string }>): Observable<{ legend: SpeseLegend }> {
    return this.http.patch<{ legend: SpeseLegend }>(`${this.baseUrl}/legends/${id}`, payload);
  }

  deleteLegend(id: string): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.baseUrl}/legends/${id}`);
  }

  summary(year = new Date().getFullYear()): Observable<SpeseSummaryResponse> {
    return this.http.get<SpeseSummaryResponse>(`${this.baseUrl}/summary`, { params: this.params({ year }) });
  }
}
