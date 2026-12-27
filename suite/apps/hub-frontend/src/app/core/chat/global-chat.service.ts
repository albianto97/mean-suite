import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type ChatMessage = { _id: string; username?: string; email: string; text: string; createdAt: string; expiresAt: string };

@Injectable({ providedIn: 'root' })
export class ChatApiService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/api/chat`;
  list() { return this.http.get<{ messages: ChatMessage[] }>(`${this.base}/messages`); }
  send(text: string) { return this.http.post<{ message: ChatMessage }>(`${this.base}/messages`, { text }); }
  delete(id: string) { return this.http.delete<{ ok: true }>(`${this.base}/messages/${id}`); }
}
