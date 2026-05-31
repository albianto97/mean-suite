import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PackingItem, TripAnswers, ValigiaSharedUser, ValigiaTrip } from './valigia.models';

@Injectable({ providedIn: 'root' })
export class ValigiaApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/valigia`;

  generateTrip(answers: TripAnswers): Observable<{ items: PackingItem[] }> {
    return this.http.post<{ items: PackingItem[] }>(`${this.baseUrl}/trips/generate`, answers);
  }

  createTrip(answers: TripAnswers): Observable<{ trip: ValigiaTrip }> {
    return this.http.post<{ trip: ValigiaTrip }>(`${this.baseUrl}/trips`, answers);
  }

  listTrips(): Observable<{ trips: ValigiaTrip[] }> {
    return this.http.get<{ trips: ValigiaTrip[] }>(`${this.baseUrl}/trips`, {
      params: { _: String(Date.now()) },
    });
  }

  getTrip(id: string): Observable<{ trip: ValigiaTrip }> {
    return this.http.get<{ trip: ValigiaTrip }>(`${this.baseUrl}/trips/${id}`, {
      params: { _: String(Date.now()) },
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

  shareTrip(id: string, username: string): Observable<{ trip: ValigiaTrip; sharedWith: ValigiaSharedUser[] }> {
    return this.http.post<{ trip: ValigiaTrip; sharedWith: ValigiaSharedUser[] }>(`${this.baseUrl}/trips/${id}/share`, {
      username,
    });
  }

  unshareTrip(id: string, userId: string): Observable<{ trip: ValigiaTrip; sharedWith: ValigiaSharedUser[] }> {
    return this.http.delete<{ trip: ValigiaTrip; sharedWith: ValigiaSharedUser[] }>(
      `${this.baseUrl}/trips/${id}/share/${userId}`
    );
  }

  deleteTrip(id: string): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.baseUrl}/trips/${id}`);
  }
}
