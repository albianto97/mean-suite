import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type ChatTargetType = 'global' | 'user' | 'broadcast';
export type ChatMode = 'all' | 'global' | 'private';
export type ChatMessage = {
  _id: string;
  userId: string;
  username?: string;
  email: string;
  text: string;
  targetType?: ChatTargetType;
  recipientId?: string | null;
  recipientEmail?: string | null;
  read?: boolean;
  createdAt: string;
  expiresAt: string;
};
export type ChatUser = { _id: string; email: string; role: 'user' | 'admin' | string };

@Injectable({ providedIn: 'root' })
export class ChatApiService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/api/chat`;

  list(mode: ChatMode = 'all', userId?: string) {
    const params: Record<string, string> = { mode };
    if (userId) params['userId'] = userId;
    return this.http.get<{ messages: ChatMessage[] }>(`${this.base}/messages`, { params });
  }

  users() { return this.http.get<{ users: ChatUser[] }>(`${this.base}/users`); }

  send(text: string, targetType: ChatTargetType = 'global', recipientId?: string) {
    return this.http.post<{ message: ChatMessage }>(`${this.base}/messages`, { text, targetType, recipientId });
  }

  markRead(mode: ChatMode = 'all', userId?: string) {
    return this.http.patch<{ ok: true; modified: number }>(`${this.base}/read`, { mode, userId });
  }

  delete(id: string) { return this.http.delete<{ ok: true }>(`${this.base}/messages/${id}`); }
}
