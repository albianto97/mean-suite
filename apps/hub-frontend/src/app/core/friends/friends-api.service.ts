import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export type FriendRow = { _id: string; status: string; incoming: boolean; otherUser: { _id: string; email: string } };

@Injectable({ providedIn: 'root' })
export class FriendsApiService {
  private http = inject(HttpClient);
  list() { return this.http.get<{ friends: FriendRow[] }>(`${environment.apiBaseUrl}/api/friends`); }
  accepted() { return this.http.get<{ users: { _id: string; email: string }[] }>(`${environment.apiBaseUrl}/api/friends/accepted`); }
  request(email: string) { return this.http.post<{ friend: FriendRow }>(`${environment.apiBaseUrl}/api/friends/request`, { email }); }
  accept(id: string) { return this.http.post<{ friend: FriendRow }>(`${environment.apiBaseUrl}/api/friends/${id}/accept`, {}); }
  reject(id: string) { return this.http.post<{ friend: FriendRow }>(`${environment.apiBaseUrl}/api/friends/${id}/reject`, {}); }
  remove(id: string) { return this.http.delete<{ ok: true }>(`${environment.apiBaseUrl}/api/friends/${id}`); }
}
