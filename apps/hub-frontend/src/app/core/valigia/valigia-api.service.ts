import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PackingItem, TripAnswers, ValigiaTrip } from './valigia.models';

@Injectable({ providedIn: 'root' })
export class ValigiaApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/valigia`;
  private readonly noCacheHeaders = new HttpHeaders({
    'Cache-Control': 'no-cache',
    Pragma: 'no-cache',
  });

  private noCacheUrl(url: string): string {
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}_=${Date.now()}`;
  }

  generateTrip(answers: TripAnswers): Observable<{ items: PackingItem[] }> {
    return this.http.post<{ items: PackingItem[] }>(`${this.baseUrl}/trips/generate`, answers);
  }

  createTrip(answers: TripAnswers): Observable<{ trip: ValigiaTrip }> {
    return this.http.post<{ trip: ValigiaTrip }>(`${this.baseUrl}/trips`, answers);
  }

  listTrips(): Observable<{ trips: ValigiaTrip[] }> {
    return this.http.get<{ trips: ValigiaTrip[] }>(this.noCacheUrl(`${this.baseUrl}/trips`), {
      headers: this.noCacheHeaders,
    });
  }

  getTrip(id: string): Observable<{ trip: ValigiaTrip } | ValigiaTrip> {
    return this.http.get<{ trip: ValigiaTrip } | ValigiaTrip>(this.noCacheUrl(`${this.baseUrl}/trips/${id}`), {
      headers: this.noCacheHeaders,
    });
  }

  updateTrip(
    id: string,
    payload: Partial<{ answers: TripAnswers; notes: string; regenerate: boolean }>
  ): Observable<{ trip: ValigiaTrip }> {
    return this.http.put<{ trip: ValigiaTrip }>(`${this.baseUrl}/trips/${id}`, payload);
  }

  updateItems(id: string, items: PackingItem[]): Observable<{ trip: ValigiaTrip }> {
    return this.http.patch<{ trip: ValigiaTrip }>(`${this.baseUrl}/trips/${id}/items`, { items });
  }

  checkItem(id: string, itemId: string, checked: boolean): Observable<{ trip: ValigiaTrip }> {
    return this.http.patch<{ trip: ValigiaTrip }>(`${this.baseUrl}/trips/${id}/check`, { itemId, checked });
  }

  duplicateTrip(id: string): Observable<{ trip: ValigiaTrip }> {
    return this.http.post<{ trip: ValigiaTrip }>(`${this.baseUrl}/trips/${id}/duplicate`, {});
  }

  deleteTrip(id: string): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.baseUrl}/trips/${id}`);
  }
}
