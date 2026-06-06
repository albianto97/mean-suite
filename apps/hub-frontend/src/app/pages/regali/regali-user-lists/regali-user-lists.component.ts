import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RegaliAdvancedService, RegaliUser, GiftEvent, Wishlist, WishlistItem } from '../../../core/regali/regali-advanced.service';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({
  selector: 'app-regali-user-lists',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, CurrencyPipe],
  templateUrl: './regali-user-lists.component.html',
  styleUrls: ['./regali-user-lists.component.css']})
export class RegaliUserListsComponent implements OnInit {
  private api = inject(RegaliAdvancedService);
  private toast = inject(ToastService);
  users = signal<RegaliUser[]>([]); selectedUserId = signal<string>(''); events = signal<GiftEvent[]>([]); wishlists = signal<Wishlist[]>([]);
  selectedUser = computed(() => this.users().find(u => u._id === this.selectedUserId()) || this.users()[0]);
  sharedCount = computed(() => [...this.events(), ...this.wishlists()].filter(x => x.visibility === 'shared').length);
  draftEvent: GiftEvent = { name: '', date: new Date().toISOString().slice(0,10), budget: 0, visibility: 'public', notes: '' };
  draftWishlist: Wishlist = { title: '', visibility: 'public', items: [] };
  itemDrafts: Record<string, WishlistItem> = {};
  reservationQuantities: Record<string, number> = {};
  ngOnInit(){ this.api.users().subscribe(r => { this.users.set(r.users || []); const me = this.users().find(u=>u.isMe) || this.users()[0]; if(me) this.selectUser(me); }); }
  selectMe(){ const me = this.users().find(u=>u.isMe); if(me) this.selectUser(me); }
  selectUser(user: RegaliUser){ this.selectedUserId.set(user._id); this.load(user._id); }
  load(userId: string){ this.api.events(userId).subscribe(r=>this.events.set(r.events || [])); this.api.wishlists(userId).subscribe(r=>this.wishlists.set(r.wishlists || [])); }
  createEvent(){ this.api.createEvent(this.draftEvent).subscribe(r=>{ this.events.update(v=>[...v,r.event]); this.draftEvent={ name:'', date:new Date().toISOString().slice(0,10), budget:0, visibility:'public', notes:'' }; }); }
  createWishlist(){ this.api.createWishlist(this.draftWishlist).subscribe(r=>{ this.wishlists.update(v=>[...v,r.wishlist]); this.draftWishlist={ title:'', visibility:'public', items:[] }; }); }
  draftFor(wishlist: Wishlist): WishlistItem {
    const id = wishlist._id || 'new';
    if (!this.itemDrafts[id]) this.itemDrafts[id] = { name: '', description: '', url: '', imageUrl: '', price: 0, quantity: 1, notes: '' };
    return this.itemDrafts[id];
  }
  addItem(wishlist: Wishlist){
    if (!wishlist._id) return;
    const draft = this.draftFor(wishlist);
    if (!draft.name?.trim()) return;
    this.api.addWishlistItem(wishlist._id, draft).subscribe(r => {
      this.wishlists.update(list => list.map(w => w._id === wishlist._id ? r.wishlist : w));
      this.itemDrafts[wishlist._id!] = { name: '', description: '', url: '', imageUrl: '', price: 0, quantity: 1, notes: '' };
    });
  }
  deleteItem(wishlist: Wishlist, item: WishlistItem){
    if (!wishlist._id || !item._id) return;
    this.api.deleteWishlistItem(wishlist._id, item._id).subscribe(r => {
      this.wishlists.update(list => list.map(w => w._id === wishlist._id ? r.wishlist : w));
    });
  }
  reserveItem(wishlist: Wishlist, item: WishlistItem){
    if (!wishlist._id || !item._id || this.canEdit(wishlist)) return;
    this.api.reserveWishlistItem(wishlist._id, item._id, this.reserveQty(item)).subscribe(r => {
      this.wishlists.update(list => list.map(w => w._id === wishlist._id ? r.wishlist : w));
    });
  }
  buyItem(wishlist: Wishlist, item: WishlistItem){
    if (!wishlist._id || !item._id || this.canEdit(wishlist)) return;
    this.api.buyWishlistItem(wishlist._id, item._id, { amount: item.price || 0, quantity: this.reserveQty(item), description: 'Regalo' }).subscribe(r => {
      this.wishlists.update(list => list.map(w => w._id === wishlist._id ? r.wishlist : w));
      this.toast.success(r.expenseCreated ? 'Prenotato e spesa registrata' : 'Prenotato. Spesa non registrata perché non hai accesso a Spese');
    });
  }
  unreserveItem(wishlist: Wishlist, item: WishlistItem){
    if (!wishlist._id || !item._id) return;
    this.api.unreserveWishlistItem(wishlist._id, item._id).subscribe(r => {
      this.wishlists.update(list => list.map(w => w._id === wishlist._id ? r.wishlist : w));
    });
  }
  canEdit(wishlist: Wishlist){ const me = this.users().find(u=>u.isMe); return !!me && (wishlist.owner === me._id || wishlist.createdBy === me._id || wishlist.userId === me._id); }
  isAdmin(){ return !!this.users().find(u=>u.isMe && u.role === 'admin'); }
  reserveKey(item: WishlistItem){ return item._id || item.name; }
  setReserveQty(item: WishlistItem, value: number){ this.reservationQuantities[this.reserveKey(item)] = Number(value || 1); }
  reserveQty(item: WishlistItem){ const key = this.reserveKey(item); return Math.max(1, Math.min(Number(item.availableQuantity ?? item.quantity ?? 1), Number(this.reservationQuantities[key] || 1))); }
  maxForReservation(item: WishlistItem){ return Math.max(0, Number(item.availableQuantity ?? item.quantity ?? 1)); }
  isReservedByMe(item: WishlistItem){ return !!item.isReservedByMe || Number(item.myReservedQuantity || 0) > 0; }
  isReserved(item: WishlistItem){ return Number(item.availableQuantity ?? item.quantity ?? 1) <= 0 || item.status === 'reserved' || !!item.reservedBy; }
  stockLabel(item: WishlistItem){ return `Stock ${item.quantity || 1}`; }
  availableLabel(item: WishlistItem){ return `Disponibili ${item.availableQuantity ?? item.quantity ?? 1}`; }
  reservedLabel(item: WishlistItem){ return `Prenotati ${item.reservedQuantity || 0}`; }
  shortName(email?: string){ return (email || '').split('@')[0] || 'utente'; }
}

