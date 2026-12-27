import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type GlobalSearchResult = { sourceId?:string; projectKey: string; type: string; title: string; subtitle?: string; route: string };
export type ActivityLog = { _id: string; projectKey: string; action: string; message: string; email?: string; createdAt: string };
export type HubPreferences = { onboardingCompleted?: boolean; theme?: string; favorites?: string[]; widgets?: {key:string;enabled:boolean;order:number}[]; projectFilters?: Record<string, unknown>; quickActions?: Record<string, unknown> };

@Injectable({ providedIn: 'root' })
export class HubApiService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  search(q: string): Observable<{ results: GlobalSearchResult[] }> {
    return this.http.get<{ results: GlobalSearchResult[] }>(`${this.base}/api/search`, { params: new HttpParams().set('q', q) });
  }

  preferences(): Observable<{ preferences: HubPreferences }> {
    return this.http.get<{ preferences: HubPreferences }>(`${this.base}/api/preferences`);
  }

  savePreferences(patch: HubPreferences): Observable<{ preferences: HubPreferences }> {
    return this.http.patch<{ preferences: HubPreferences }>(`${this.base}/api/preferences`, patch);
  }

  activity(projectKey?: string): Observable<{ logs: ActivityLog[] }> {
    const params = projectKey ? new HttpParams().set('projectKey', projectKey) : undefined;
    return this.http.get<{ logs: ActivityLog[] }>(`${this.base}/api/activity`, { params });
  }

  backupUrl(projectKey: string): string {
    return `${this.base}/api/backup/${projectKey}`;
  }
}
