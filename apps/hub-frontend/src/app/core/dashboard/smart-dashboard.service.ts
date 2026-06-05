import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export type SmartDashboardItem = {
  projectKey: string;
  type: string;
  title: string;
  message: string;
  date?: string;
  route?: string;
  severity?: 'info' | 'warning' | 'danger' | 'success';
};

@Injectable({ providedIn: 'root' })
export class SmartDashboardService {
  private http = inject(HttpClient);
  summary() { return this.http.get<{ stats: Record<string, any>; items: SmartDashboardItem[] }>(`${environment.apiBaseUrl}/api/dashboard/summary`); }
}
