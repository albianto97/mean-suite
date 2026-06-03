import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { RegaliProductService } from '../../../core/regali/regali-product.service';
import { RegaliProduct } from '../../../core/regali/regali-models';

type GiftEvent = { _id?: string; name: string; date: string; budget?: number; visibility?: 'private'|'shared'; notes?: string };
type Wishlist = { _id?: string; title: string; eventId?: string; items?: { name: string; status: string; budget?: number }[] };

@Component({
  selector: 'app-regali-events',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, CurrencyPipe],
  templateUrl: './regali-events.component.html',
  styleUrls: ['./regali-events.component.css']})
export class RegaliEventsComponent implements OnInit {
  private http = inject(HttpClient);
  private productsApi = inject(RegaliProductService);
  private advancedBase = `${environment.apiBaseUrl}/api/regali/advanced`;
  events = signal<GiftEvent[]>([]); wishlists = signal<Wishlist[]>([]); products = signal<RegaliProduct[]>([]);
  wishlistTitle = '';
  draft: GiftEvent = { name: '', date: new Date().toISOString().slice(0,10), budget: 0, notes: '', visibility: 'private' };
  availableIdeas = computed(() => this.products().filter(p => this.available(p) > 0).length);
  reservedIdeas = computed(() => this.products().reduce((sum,p)=>sum+(p.reserved || 0),0));
  soldOutIdeas = computed(() => this.products().filter(p => this.available(p) <= 0).length);
  plannedCount = computed(() => Math.max(0, this.products().length - this.soldOutIdeas()));
  ngOnInit(){ this.load(); }
  load(){
    this.http.get<{events:GiftEvent[]}>(`${this.advancedBase}/events`).subscribe(r => this.events.set(r.events || []));
    this.http.get<{wishlists:Wishlist[]}>(`${this.advancedBase}/wishlists`).subscribe(r => this.wishlists.set(r.wishlists || []));
    this.productsApi.getProducts(1, 100).subscribe(r => this.products.set(r.products || []));
  }
  createEvent(){ this.http.post<{event:GiftEvent}>(`${this.advancedBase}/events`, this.draft).subscribe(r => { this.events.update(v => [...v, r.event].sort((a,b)=>+new Date(a.date)-+new Date(b.date))); this.draft = { name:'', date:new Date().toISOString().slice(0,10), budget:0, notes:'', visibility:'private' }; }); }
  createWishlist(){ this.http.post<{wishlist:Wishlist}>(`${this.advancedBase}/wishlists`, {title:this.wishlistTitle, items:[]}).subscribe(r => { this.wishlists.update(v=>[...v,r.wishlist]); this.wishlistTitle=''; }); }
  available(p: RegaliProduct){ return Math.max(0, (p.stock || p.quantity || 0) - (p.reserved || 0)); }
  daysTo(date: string){ const days = Math.ceil((+new Date(date) - Date.now()) / 86400000); if(days < 0) return 'passato'; if(days === 0) return 'oggi'; return `${days} giorni`; }
}
