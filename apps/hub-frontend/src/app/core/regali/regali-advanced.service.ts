import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type RegaliUser = { _id: string; email: string; role: string; isMe?: boolean };
export type GiftEvent = { _id?: string; name: string; date: string; budget?: number; visibility?: 'public'|'private'|'shared'; notes?: string; userId?: string; owner?: string; createdBy?: string };
export type WishlistItem = { _id?: string; name: string; description?: string; url?: string; imageUrl?: string; price?: number; quantity?: number; reservedQuantity?: number; availableQuantity?: number; myReservedQuantity?: number; isReservedByMe?: boolean; status?: 'wanted'|'reserved'|'received'|'archived'|string; reservedBy?: string | null; reservations?: { quantity: number; status?: string }[]; notes?: string };
export type Wishlist = { _id?: string; title: string; eventId?: string; visibility?: 'public'|'private'|'shared'; items?: WishlistItem[]; userId?: string; owner?: string; createdBy?: string };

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
  updateEvent(id: string, event: Partial<GiftEvent>): Observable<{ event: GiftEvent }> { return this.http.patch<{ event: GiftEvent }>(`${this.base}/events/${id}`, event); }
  deleteEvent(id: string): Observable<{ ok: true }> { return this.http.delete<{ ok: true }>(`${this.base}/events/${id}`); }
  wishlists(userId?: string): Observable<{ wishlists: Wishlist[]; ownerId: string }> {
    const params = userId ? new HttpParams().set('userId', userId) : undefined;
    return this.http.get<{ wishlists: Wishlist[]; ownerId: string }>(`${this.base}/wishlists`, { params });
  }
  createWishlist(wishlist: Wishlist): Observable<{ wishlist: Wishlist }> { return this.http.post<{ wishlist: Wishlist }>(`${this.base}/wishlists`, wishlist); }
  updateWishlist(id: string, wishlist: Partial<Wishlist>): Observable<{ wishlist: Wishlist }> { return this.http.patch<{ wishlist: Wishlist }>(`${this.base}/wishlists/${id}`, wishlist); }
  deleteWishlist(id: string): Observable<{ ok: true }> { return this.http.delete<{ ok: true }>(`${this.base}/wishlists/${id}`); }
  addWishlistItem(id: string, item: WishlistItem): Observable<{ wishlist: Wishlist; item: WishlistItem }> { return this.http.post<{ wishlist: Wishlist; item: WishlistItem }>(`${this.base}/wishlists/${id}/items`, item); }
  updateWishlistItem(id: string, itemId: string, item: Partial<WishlistItem>): Observable<{ wishlist: Wishlist }> { return this.http.patch<{ wishlist: Wishlist }>(`${this.base}/wishlists/${id}/items/${itemId}`, item); }
  deleteWishlistItem(id: string, itemId: string): Observable<{ ok: true; wishlist: Wishlist }> { return this.http.delete<{ ok: true; wishlist: Wishlist }>(`${this.base}/wishlists/${id}/items/${itemId}`); }
  reserveWishlistItem(id: string, itemId: string, quantity = 1): Observable<{ wishlist: Wishlist }> { return this.http.post<{ wishlist: Wishlist }>(`${this.base}/wishlists/${id}/items/${itemId}/reserve`, { quantity }); }
  unreserveWishlistItem(id: string, itemId: string): Observable<{ wishlist: Wishlist }> { return this.http.delete<{ wishlist: Wishlist }>(`${this.base}/wishlists/${id}/items/${itemId}/reserve`); }
  buyWishlistItem(id: string, itemId: string, payload: { amount?: number; quantity?: number; description?: string; date?: string; notes?: string } = {}): Observable<{ wishlist: Wishlist; expenseCreated: boolean }> { return this.http.post<{ wishlist: Wishlist; expenseCreated: boolean }>(`${this.base}/wishlists/${id}/items/${itemId}/buy`, payload); }
}

