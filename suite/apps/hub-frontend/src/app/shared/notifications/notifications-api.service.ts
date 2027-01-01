import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type AppNotification = {
  meta?:{quiet?:boolean,type?:string,noteId?:string,route?:string};
  _id: string;
  title: string;
  message: string;
  projectKey?: string;
  read: boolean;
  createdAt: string;
};

@Injectable({ providedIn: 'root' })
export class NotificationsApiService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/api/notifications`;
  list() { return this.http.get<{ notifications: AppNotification[] }>(this.base); }
  markAllRead() { return this.http.patch<{ ok: true }>(`${this.base}/read-all`, {}); }
  scan() { return this.http.post<{ ok: true; created: number }>(`${this.base}/scan`, {}); }
  delete(id: string) { return this.http.delete<{ ok: true }>(`${this.base}/${id}`); }
  broadcast(title: string, message: string) {
    return this.http.post<{ ok: true; count: number }>(`${this.base}/broadcast`, { title, message });
  }
}
