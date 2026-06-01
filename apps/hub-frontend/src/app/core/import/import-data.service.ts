import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type ImportResult = { rows: number; created?: unknown; errors?: { row: number; error: string }[] };

@Injectable({ providedIn: 'root' })
export class ImportDataService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;

  uploadCsv(projectKey: string, file: File): Observable<ImportResult> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<ImportResult>(`${this.base}/api/import/${projectKey}/csv`, form);
  }

  uploadRows(projectKey: string, rows: Record<string, unknown>[]): Observable<ImportResult> {
    return this.http.post<ImportResult>(`${this.base}/api/import/${projectKey}/json`, { rows });
  }
}
