import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RegaliAdvancedService, RegaliUser, GiftEvent, Wishlist } from '../../../core/regali/regali-advanced.service';

@Component({
  selector: 'app-regali-user-lists',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, CurrencyPipe],
  template: `
  <section class="gift-lists-page">
    <header class="hero-card">
      <div>
        <p class="eyebrow">Regali personali</p>
        <h1>{{ selectedUser()?.isMe ? 'La tua lista' : 'La lista di ' + shortName(selectedUser()?.email) }}</h1>
        <p>Ogni utente ha la propria schermata. Puoi vedere le liste condivise dagli altri e gestire le tue.</p>
      </div>
      <button class="primary" type="button" (click)="selectMe()">La tua lista</button>
    </header>

    <nav class="user-tabs" aria-label="Liste utenti">
      <button *ngFor="let u of users()" type="button" [class.active]="u._id === selectedUserId()" (click)="selectUser(u)">
        {{ u.isMe ? 'La tua lista' : 'La lista di ' + shortName(u.email) }}
      </button>
    </nav>

    <div class="grid two">
      <article class="panel" *ngIf="selectedUser()?.isMe">
        <h2>Nuovo evento</h2>
        <label>Nome<input [(ngModel)]="draftEvent.name" placeholder="Compleanno, Natale, Laurea"></label>
        <label>Data<input type="date" [(ngModel)]="draftEvent.date"></label>
        <label>Budget<input type="number" [(ngModel)]="draftEvent.budget"></label>
        <label>Visibilità<select [(ngModel)]="draftEvent.visibility"><option value="private">Privata</option><option value="shared">Condivisa</option></select></label>
        <label>Note<textarea [(ngModel)]="draftEvent.notes"></textarea></label>
        <button class="primary" type="button" [disabled]="!draftEvent.name || !draftEvent.date" (click)="createEvent()">Salva evento</button>
      </article>

      <article class="panel" *ngIf="selectedUser()?.isMe">
        <h2>Nuova lista</h2>
        <label>Titolo<input [(ngModel)]="draftWishlist.title" placeholder="Lista Natale"></label>
        <label>Visibilità<select [(ngModel)]="draftWishlist.visibility"><option value="private">Privata</option><option value="shared">Condivisa</option></select></label>
        <button class="primary" type="button" [disabled]="!draftWishlist.title" (click)="createWishlist()">Salva lista</button>
      </article>
    </div>

    <div class="summary-grid">
      <article><strong>{{ events().length }}</strong><span>eventi visibili</span></article>
      <article><strong>{{ wishlists().length }}</strong><span>liste visibili</span></article>
      <article><strong>{{ sharedCount() }}</strong><span>elementi condivisi</span></article>
    </div>

    <div class="grid two">
      <article class="panel">
        <h2>Eventi</h2>
        <div class="empty" *ngIf="!events().length">Nessun evento visibile per questo utente.</div>
        <ul class="list">
          <li *ngFor="let event of events()">
            <div><strong>{{ event.name }}</strong><small>{{ event.date | date:'dd/MM/yyyy' }} · {{ event.budget || 0 | currency:'EUR' }}</small><p>{{ event.notes }}</p></div>
            <span class="visibility">{{ event.visibility || 'private' }}</span>
          </li>
        </ul>
      </article>

      <article class="panel">
        <h2>Wishlist</h2>
        <div class="empty" *ngIf="!wishlists().length">Nessuna lista visibile per questo utente.</div>
        <ul class="list">
          <li *ngFor="let wishlist of wishlists()">
            <div><strong>{{ wishlist.title }}</strong><small>{{ wishlist.items?.length || 0 }} idee</small></div>
            <span class="visibility">{{ wishlist.visibility || 'private' }}</span>
          </li>
        </ul>
      </article>
    </div>
  </section>
  `,
  styles: [`
    .gift-lists-page{display:grid;gap:1rem;max-width:1180px;margin:0 auto;padding:1rem;color:var(--text,#102033)}
    .hero-card,.panel,.summary-grid article{background:var(--surface,#fff);border:1px solid rgba(15,23,42,.08);border-radius:24px;box-shadow:0 14px 40px rgba(15,23,42,.08)}
    .hero-card{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start;padding:1.25rem;background:linear-gradient(135deg,rgba(34,197,94,.14),rgba(14,165,233,.10))}.hero-card h1{margin:.15rem 0;font-size:clamp(1.9rem,5vw,3.1rem)}.hero-card p{color:var(--muted,#64748b)}.eyebrow{font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:#15803d}
    .user-tabs{display:flex;gap:.5rem;overflow:auto;padding:.35rem}.user-tabs button{white-space:nowrap;border:1px solid rgba(15,23,42,.10);background:var(--surface,#fff);border-radius:999px;padding:.7rem 1rem;font-weight:900;color:var(--text,#102033);cursor:pointer}.user-tabs button.active{background:#16a34a;color:white;border-color:#16a34a}.grid.two{display:grid;grid-template-columns:1fr 1fr;gap:1rem}.panel{padding:1rem}.panel h2{margin-top:0}label{display:grid;gap:.35rem;margin:.65rem 0;font-weight:800}input,select,textarea{width:100%;box-sizing:border-box;border:1px solid rgba(15,23,42,.16);border-radius:14px;padding:.75rem;background:#fff;color:#102033}textarea{min-height:88px}.primary{border:0;border-radius:999px;background:#16a34a;color:#fff;font-weight:900;padding:.8rem 1rem;cursor:pointer}.primary:disabled{opacity:.5}.summary-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.75rem}.summary-grid article{padding:1rem}.summary-grid strong{display:block;font-size:2rem}.summary-grid span{color:var(--muted,#64748b)}.list{list-style:none;margin:0;padding:0;display:grid;gap:.65rem}.list li{display:flex;justify-content:space-between;gap:.75rem;padding:.85rem;border-radius:16px;background:rgba(15,23,42,.045)}.list strong,.list small{display:block}.list p{margin:.3rem 0 0;color:var(--muted,#64748b)}.visibility{align-self:flex-start;border-radius:999px;background:rgba(34,197,94,.13);padding:.35rem .6rem;font-weight:900;color:#166534}.empty{padding:1rem;border-radius:16px;background:rgba(148,163,184,.10);color:var(--muted,#64748b)}
    @media(max-width:840px){.hero-card,.list li{flex-direction:column}.grid.two,.summary-grid{grid-template-columns:1fr}.gift-lists-page{padding:.75rem}}
  `]
})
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
