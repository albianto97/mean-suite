import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  PackingItem,
  ShareRole,
  TripAnswers,
  ValigiaEstimate,
  ValigiaPreset,
  ValigiaSettings,
  ValigiaTrip,
} from './valigia.models';

@Injectable({ providedIn: 'root' })
export class ValigiaApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/valigia`;

  generateTrip(answers: TripAnswers): Observable<{ items: PackingItem[]; estimate?: ValigiaEstimate; weatherHint?: string; weatherInfo?: any }> {
    return this.http.post<{ items: PackingItem[]; estimate?: ValigiaEstimate; weatherHint?: string; weatherInfo?: any }>(`${this.baseUrl}/trips/generate`, answers);
  }

  createTrip(answers: TripAnswers): Observable<{ trip: ValigiaTrip; estimate?: ValigiaEstimate }> {
    return this.http.post<{ trip: ValigiaTrip; estimate?: ValigiaEstimate }>(`${this.baseUrl}/trips`, answers);
  }

  listTrips(): Observable<{ trips: ValigiaTrip[] }> {
    return this.http.get<{ trips: ValigiaTrip[] }>(`${this.baseUrl}/trips`);
  }

  getTrip(id: string): Observable<{ trip: ValigiaTrip; estimate?: ValigiaEstimate }> {
    return this.http.get<{ trip: ValigiaTrip; estimate?: ValigiaEstimate }>(`${this.baseUrl}/trips/${id}`);
  }

  updateTrip(id: string, payload: Partial<{ answers: TripAnswers; notes: string; regenerate: boolean }>): Observable<{ trip: ValigiaTrip; estimate?: ValigiaEstimate }> {
    return this.http.put<{ trip: ValigiaTrip; estimate?: ValigiaEstimate }>(`${this.baseUrl}/trips/${id}`, payload);
  }

  updateItems(id: string, items: PackingItem[]): Observable<{ trip: ValigiaTrip; estimate?: ValigiaEstimate }> {
    return this.http.patch<{ trip: ValigiaTrip; estimate?: ValigiaEstimate }>(`${this.baseUrl}/trips/${id}/items`, { items });
  }

  checkItem(id: string, itemId: string, checked: boolean): Observable<{ trip: ValigiaTrip; estimate?: ValigiaEstimate }> {
    return this.http.patch<{ trip: ValigiaTrip; estimate?: ValigiaEstimate }>(`${this.baseUrl}/trips/${id}/check`, { itemId, checked });
  }

  duplicateTrip(id: string): Observable<{ trip: ValigiaTrip; estimate?: ValigiaEstimate }> {
    return this.http.post<{ trip: ValigiaTrip; estimate?: ValigiaEstimate }>(`${this.baseUrl}/trips/${id}/duplicate`, {});
  }

  deleteTrip(id: string): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.baseUrl}/trips/${id}`);
  }

  shareTrip(id: string, identifier: string, role: ShareRole = 'editor'): Observable<{ trip: ValigiaTrip }> {
    return this.http.post<{ trip: ValigiaTrip }>(`${this.baseUrl}/trips/${id}/share`, { identifier, role });
  }

  unshareTrip(id: string, userId: string): Observable<{ trip: ValigiaTrip }> {
    return this.http.delete<{ trip: ValigiaTrip }>(`${this.baseUrl}/trips/${id}/share/${userId}`);
  }

  exportTripJson(id: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/trips/${id}/export.json`, { responseType: 'blob' });
  }

  getSettings(): Observable<{ settings: ValigiaSettings }> {
    return this.http.get<{ settings: ValigiaSettings }>(`${this.baseUrl}/settings`);
  }

  updateSettings(settings: ValigiaSettings): Observable<{ settings: ValigiaSettings }> {
    return this.http.put<{ settings: ValigiaSettings }>(`${this.baseUrl}/settings`, settings);
  }

  listPresets(): Observable<{ presets: ValigiaPreset[] }> {
    return this.http.get<{ presets: ValigiaPreset[] }>(`${this.baseUrl}/presets`);
  }

  createPreset(payload: Pick<ValigiaPreset, 'name' | 'description' | 'items'>): Observable<{ preset: ValigiaPreset }> {
    return this.http.post<{ preset: ValigiaPreset }>(`${this.baseUrl}/presets`, payload);
  }

  deletePreset(id: string): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.baseUrl}/presets/${id}`);
  }
}
