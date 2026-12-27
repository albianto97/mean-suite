import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type AdminOverview = {
  cards: { usersTotal: number; adminsTotal: number; normalUsers: number; unreadNotifications: number };
  modules: { label: string; value: number | null }[];
  projectAccess: { projectKey: string; users: number }[];
  recentUsers: any[];
  recentActivity: any[];
};

@Injectable({ providedIn: 'root' })
export class AdminDashboardService {
  private http = inject(HttpClient);
  private base = environment.apiBaseUrl;
  overview(): Observable<AdminOverview> {
    return this.http.get<AdminOverview>(`${this.base}/api/admin/dashboard/overview`);
  }
}
