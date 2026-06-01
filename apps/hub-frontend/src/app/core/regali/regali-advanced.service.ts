import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type RegaliUser = { _id: string; email: string; role: string; isMe?: boolean };
export type GiftEvent = { _id?: string; name: string; date: string; budget?: number; visibility?: 'private'|'shared'; notes?: string; userId?: string };
export type Wishlist = { _id?: string; title: string; eventId?: string; visibility?: 'private'|'shared'; items?: { name: string; status: string; budget?: number }[]; userId?: string };

@Injectable({ providedIn: 'root' })
export class RegaliAdvancedService {
  private http = inject(HttpClient);
  private base = `${environment.apiBaseUrl}/api/regali/advanced`;

  users(): Observable<{ users: RegaliUser[] }> { return this.http.get<{ users: RegaliUser[] }>(`${this.base}/users`); }
  events(userId?: string): Observable<{ events: GiftEvent[]; ownerId: string }> {
    const params = userId ? new HttpParams().set('userId', userId) : undefined;
    return this.http.get<{ events: GiftEvent[]; ownerId: string }>(`${this.base}/events`, { params });
  }
  createEvent(event: GiftEvent): Observable<{ event: GiftEvent }> { return this.http.post<{ event: GiftEvent }>(`${this.base}/events`, event); }
  wishlists(userId?: string): Observable<{ wishlists: Wishlist[]; ownerId: string }> {
    const params = userId ? new HttpParams().set('userId', userId) : undefined;
    return this.http.get<{ wishlists: Wishlist[]; ownerId: string }>(`${this.base}/wishlists`, { params });
  }
  createWishlist(wishlist: Wishlist): Observable<{ wishlist: Wishlist }> { return this.http.post<{ wishlist: Wishlist }>(`${this.base}/wishlists`, wishlist); }
}
