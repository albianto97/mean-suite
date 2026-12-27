import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { SpeseMovement, SpeseRecurringMovement } from './spese.models';

@Injectable({ providedIn: 'root' })
export class SpeseRecurringService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/spese/recurring`;

  list() {
    return this.http.get<{ recurring: SpeseRecurringMovement[] }>(this.baseUrl);
  }

  create(payload: Partial<SpeseRecurringMovement>) {
    return this.http.post<{ recurring: SpeseRecurringMovement }>(this.baseUrl, payload);
  }

  update(id: string, payload: Partial<SpeseRecurringMovement>) {
    return this.http.patch<{ recurring: SpeseRecurringMovement }>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: string) {
    return this.http.delete<{ ok: true }>(`${this.baseUrl}/${id}`);
  }

  generate(year: number, month: number) {
    return this.http.post<{ created: SpeseMovement[]; skipped: { recurringId: string; reason: string }[] }>(`${this.baseUrl}/generate`, { year, month });
  }
}
