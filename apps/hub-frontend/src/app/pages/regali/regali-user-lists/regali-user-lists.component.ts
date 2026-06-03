import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RegaliAdvancedService, RegaliUser, GiftEvent, Wishlist } from '../../../core/regali/regali-advanced.service';

@Component({
  selector: 'app-regali-user-lists',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, CurrencyPipe],
  templateUrl: './regali-user-lists.component.html',
  styleUrls: ['./regali-user-lists.component.css']})
export class RegaliUserListsComponent implements OnInit {
  private api = inject(RegaliAdvancedService);
  users = signal<RegaliUser[]>([]); selectedUserId = signal<string>(''); events = signal<GiftEvent[]>([]); wishlists = signal<Wishlist[]>([]);
  selectedUser = computed(() => this.users().find(u => u._id === this.selectedUserId()) || this.users()[0]);
  sharedCount = computed(() => [...this.events(), ...this.wishlists()].filter(x => x.visibility === 'shared').length);
  draftEvent: GiftEvent = { name: '', date: new Date().toISOString().slice(0,10), budget: 0, visibility: 'private', notes: '' };
  draftWishlist: Wishlist = { title: '', visibility: 'private', items: [] };
  ngOnInit(){ this.api.users().subscribe(r => { this.users.set(r.users || []); const me = this.users().find(u=>u.isMe) || this.users()[0]; if(me) this.selectUser(me); }); }
  selectMe(){ const me = this.users().find(u=>u.isMe); if(me) this.selectUser(me); }
  selectUser(user: RegaliUser){ this.selectedUserId.set(user._id); this.load(user._id); }
  load(userId: string){ this.api.events(userId).subscribe(r=>this.events.set(r.events || [])); this.api.wishlists(userId).subscribe(r=>this.wishlists.set(r.wishlists || [])); }
  createEvent(){ this.api.createEvent(this.draftEvent).subscribe(r=>{ this.events.update(v=>[...v,r.event]); this.draftEvent={ name:'', date:new Date().toISOString().slice(0,10), budget:0, visibility:'private', notes:'' }; }); }
  createWishlist(){ this.api.createWishlist(this.draftWishlist).subscribe(r=>{ this.wishlists.update(v=>[...v,r.wishlist]); this.draftWishlist={ title:'', visibility:'private', items:[] }; }); }
  shortName(email?: string){ return (email || '').split('@')[0] || 'utente'; }
}
