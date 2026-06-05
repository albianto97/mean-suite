import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export type CalendarEvent = { projectKey: string; title: string; date: string; route?: string; sourceId?: string };

@Injectable({ providedIn: 'root' })
export class CalendarApiService {
  private http = inject(HttpClient);
  events(from?: string, to?: string) {
    const params: Record<string, string> = {};
    if (from) params['from'] = from;
    if (to) params['to'] = to;
    return this.http.get<{ events: CalendarEvent[] }>(`${environment.apiBaseUrl}/api/calendar/events`, { params });
  }
}
