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
  template: `
  <section class="events-page">
    <header class="hero">
      <div><p class="eyebrow">Regali Eventi</p><h1>Eventi, wishlist e stato acquisti</h1><p>Organizza compleanni, Natale e occasioni speciali collegando budget, idee regalo e prodotti disponibili.</p></div>
    </header>

    <div class="grid main">
      <article class="panel form-panel">
        <h2>Nuovo evento</h2>
        <label>Nome evento<input [(ngModel)]="draft.name" placeholder="Compleanno Marta"></label>
        <label>Data<input type="date" [(ngModel)]="draft.date"></label>
        <label>Budget indicativo<input type="number" [(ngModel)]="draft.budget" placeholder="80"></label>
        <label>Note<textarea [(ngModel)]="draft.notes" placeholder="Idee, partecipanti, preferenze..."></textarea></label>
        <button type="button" class="primary" (click)="createEvent()" [disabled]="!draft.name || !draft.date">Crea evento</button>
      </article>

      <article class="panel">
        <h2>Prossimi eventi</h2>
        <ul class="event-list" *ngIf="events().length; else noEvents">
          <li *ngFor="let e of events()">
            <div><strong>{{e.name}}</strong><small>{{e.date | date:'dd/MM/yyyy'}} · budget {{(e.budget || 0) | currency:'EUR'}}</small><p *ngIf="e.notes">{{e.notes}}</p></div>
            <span class="pill">{{daysTo(e.date)}}</span>
          </li>
        </ul>
        <ng-template #noEvents><div class="empty">Nessun evento salvato. Crea il primo per iniziare.</div></ng-template>
      </article>
    </div>

    <div class="stats-grid">
      <article><span>{{events().length}}</span><small>eventi</small></article>
      <article><span>{{products().length}}</span><small>idee/prodotti</small></article>
      <article><span>{{availableIdeas()}}</span><small>disponibili</small></article>
      <article><span>{{reservedIdeas()}}</span><small>prenotati</small></article>
    </div>

    <div class="grid two">
      <article class="panel">
        <h2>Wishlist rapide</h2>
        <div class="wishlist-form">
          <input [(ngModel)]="wishlistTitle" placeholder="Wishlist Natale famiglia">
          <button type="button" (click)="createWishlist()" [disabled]="!wishlistTitle.trim()">Aggiungi</button>
        </div>
        <ul class="chips" *ngIf="wishlists().length; else noWishlists"><li *ngFor="let w of wishlists()">{{w.title}}</li></ul>
        <ng-template #noWishlists><div class="empty">Nessuna wishlist ancora creata.</div></ng-template>
      </article>

      <article class="panel">
        <h2>Pipeline acquisti</h2>
        <div class="pipeline">
          <div><strong>{{plannedCount()}}</strong><span>idee</span></div>
          <div><strong>{{reservedIdeas()}}</strong><span>prenotati</span></div>
          <div><strong>{{soldOutIdeas()}}</strong><span>esauriti</span></div>
        </div>
      </article>
    </div>

    <article class="panel">
      <h2>Idee regalo dal catalogo</h2>
      <div class="products">
        <article *ngFor="let p of products()" class="product">
          <h3>{{p.name}}</h3><p>{{p.description}}</p>
          <small>Disponibili {{available(p)}} su {{p.stock || p.quantity || 0}}</small>
          <a *ngIf="p.link" [href]="p.link" target="_blank" rel="noreferrer">Apri link</a>
        </article>
      </div>
    </article>
  </section>
  `,
  styles: [`
    .events-page{display:grid;gap:1.25rem;padding:1rem;max-width:1180px;margin:0 auto;color:var(--text,#102033)}.hero{padding:1.25rem;border-radius:24px;background:linear-gradient(135deg,rgba(168,85,247,.16),rgba(236,72,153,.10));border:1px solid rgba(15,23,42,.08)}.hero h1{margin:.15rem 0;font-size:clamp(1.8rem,4vw,3rem)}.hero p{color:var(--muted,#64748b);max-width:760px}.eyebrow{font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#7e22ce}
    .grid.main,.grid.two{display:grid;grid-template-columns:1fr 1fr;gap:1rem}.panel,.stats-grid article{background:var(--surface,#fff);border:1px solid rgba(15,23,42,.08);border-radius:22px;box-shadow:0 12px 32px rgba(15,23,42,.07)}.panel{padding:1.1rem}.panel h2{margin:0 0 .75rem}.form-panel{display:grid;gap:.75rem}label{display:grid;gap:.35rem;font-weight:700}input,textarea{width:100%;box-sizing:border-box;border:1px solid rgba(15,23,42,.16);border-radius:14px;padding:.75rem;background:#fff;color:#102033}textarea{min-height:90px}.primary,.wishlist-form button{border:0;border-radius:999px;background:#9333ea;color:#fff;font-weight:900;padding:.8rem 1rem;cursor:pointer}.primary:disabled,.wishlist-form button:disabled{opacity:.5;cursor:not-allowed}
    .event-list{display:grid;gap:.65rem;padding:0;margin:0;list-style:none}.event-list li{display:flex;justify-content:space-between;gap:.75rem;padding:.8rem;border-radius:16px;background:rgba(148,163,184,.10)}.event-list strong,.event-list small{display:block}.event-list p{margin:.35rem 0 0;color:var(--muted,#64748b)}.pill{white-space:nowrap;border-radius:999px;padding:.35rem .55rem;background:rgba(168,85,247,.14);color:#6b21a8;font-weight:900}.empty{padding:1rem;border-radius:16px;background:rgba(148,163,184,.10);color:var(--muted,#64748b)}
    .stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:.75rem}.stats-grid article{padding:1rem}.stats-grid span{display:block;font-size:2rem;font-weight:900}.stats-grid small{color:var(--muted,#64748b)}.wishlist-form{display:flex;gap:.5rem}.chips{display:flex;gap:.5rem;flex-wrap:wrap;padding:0;margin:.75rem 0 0;list-style:none}.chips li{padding:.45rem .7rem;border-radius:999px;background:rgba(168,85,247,.12);font-weight:800}.pipeline{display:grid;grid-template-columns:repeat(3,1fr);gap:.75rem}.pipeline div{padding:1rem;border-radius:16px;background:rgba(15,23,42,.04)}.pipeline strong{display:block;font-size:2rem}.pipeline span{color:var(--muted,#64748b)}.products{display:grid;grid-template-columns:repeat(3,1fr);gap:.75rem}.product{padding:.9rem;border-radius:18px;background:rgba(15,23,42,.04)}.product h3{margin:0}.product p{color:var(--muted,#64748b)}.product a{font-weight:900;color:#7e22ce}
    @media(max-width:900px){.grid.main,.grid.two,.products{grid-template-columns:1fr}.stats-grid{grid-template-columns:repeat(2,1fr)}.wishlist-form,.event-list li{flex-direction:column;display:flex}.events-page{padding:.75rem}}
  `]
})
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
