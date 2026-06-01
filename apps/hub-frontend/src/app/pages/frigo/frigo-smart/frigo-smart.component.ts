import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { FrigoProduct, FrigoService } from '../../../core/frigo/frigo.service';

type RecipeSuggestion = { title: string; description: string; ingredients: string[]; missing: string[]; score: number };

@Component({
  selector: 'app-frigo-smart',
  standalone: true,
  imports: [CommonModule, DatePipe, DecimalPipe],
  template: `
  <section class="smart-page">
    <header class="hero">
      <div>
        <p class="eyebrow">Frigo Smart</p>
        <h1>Scadenze, sprechi e suggerimenti automatici</h1>
        <p>Una vista operativa per consumare prima quello che scade, generare la lista spesa e trovare idee rapide con gli ingredienti già presenti.</p>
      </div>
      <button type="button" class="primary" (click)="load()">Aggiorna</button>
    </header>

    <div class="stats-grid">
      <article><span>{{products().length}}</span><small>prodotti totali</small></article>
      <article><span>{{expired().length}}</span><small>scaduti</small></article>
      <article><span>{{expiringSoon().length}}</span><small>in scadenza</small></article>
      <article><span>{{shoppingItems().length}}</span><small>da comprare</small></article>
    </div>

    <div class="grid two">
      <article class="panel urgent">
        <h2>Priorità consumo</h2>
        <p class="muted">Prodotti scaduti o con scadenza entro 7 giorni.</p>
        <ul class="item-list" *ngIf="priorityProducts().length; else noExpiry">
          <li *ngFor="let p of priorityProducts()">
            <div>
              <strong>{{p.name}}</strong>
              <small>{{p.category || 'Senza categoria'}} · {{p.location}} · {{p.quantity}} {{p.unit}}</small>
            </div>
            <span class="pill" [class.bad]="p.daysToExpiry < 0">{{expiryLabel(p)}}</span>
          </li>
        </ul>
        <ng-template #noExpiry><div class="empty">Nessuna urgenza: il frigo è sotto controllo.</div></ng-template>
      </article>

      <article class="panel">
        <h2>Lista spesa intelligente</h2>
        <p class="muted">Include prodotti sotto scorta o già marcati nella lista spesa.</p>
        <ul class="item-list" *ngIf="shoppingItems().length; else noShopping">
          <li *ngFor="let p of shoppingItems()">
            <div>
              <strong>{{p.name}}</strong>
              <small>Scorta {{p.quantity}}/{{p.minQuantity || 1}} {{p.unit}}</small>
            </div>
            <span class="pill">{{p.lowStock ? 'sotto scorta' : 'segnato'}}</span>
          </li>
        </ul>
        <ng-template #noShopping><div class="empty">Nessun prodotto da aggiungere alla spesa.</div></ng-template>
      </article>
    </div>

    <article class="panel">
      <h2>Ricette svuota-frigo</h2>
      <p class="muted">Suggerimenti statici calcolati sugli ingredienti presenti. In futuro puoi collegare una API ricette.</p>
      <div class="recipes">
        <article *ngFor="let r of recipes()" class="recipe">
          <div class="recipe-head">
            <h3>{{r.title}}</h3>
            <span class="score">{{r.score | number:'1.0-0'}}%</span>
          </div>
          <p>{{r.description}}</p>
          <small>Ingredienti trovati: {{r.ingredients.join(', ') || 'nessuno'}}</small>
          <small *ngIf="r.missing.length">Da comprare: {{r.missing.join(', ')}}</small>
        </article>
      </div>
    </article>

    <article class="panel">
      <h2>Stima anti-spreco</h2>
      <div class="waste-box">
        <strong>{{wasteRisk()}}</strong>
        <span>prodotti a rischio spreco entro una settimana</span>
      </div>
      <p class="muted">Consiglio: consuma prima i prodotti nella sezione priorità e sposta automaticamente in lista spesa quelli sotto scorta.</p>
    </article>
  </section>
  `,
  styles: [`
    .smart-page{display:grid;gap:1.25rem;padding:1rem;max-width:1180px;margin:0 auto;color:var(--text,#102033)}
    .hero{display:flex;gap:1rem;justify-content:space-between;align-items:flex-start;padding:1.25rem;border-radius:24px;background:linear-gradient(135deg,rgba(34,197,94,.16),rgba(14,165,233,.10));border:1px solid rgba(15,23,42,.08)}
    .hero h1{margin:.15rem 0;font-size:clamp(1.8rem,4vw,3rem)} .hero p{max-width:760px;margin:.25rem 0;color:var(--muted,#526070)} .eyebrow{text-transform:uppercase;letter-spacing:.12em;font-weight:800;color:#15803d}
    .primary{border:0;border-radius:999px;padding:.8rem 1rem;font-weight:800;background:#16a34a;color:#fff;box-shadow:0 10px 24px rgba(22,163,74,.25);cursor:pointer}
    .stats-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.75rem}.stats-grid article,.panel{background:var(--surface,#fff);border:1px solid rgba(15,23,42,.08);border-radius:22px;box-shadow:0 12px 32px rgba(15,23,42,.07)}
    .stats-grid article{padding:1rem}.stats-grid span{display:block;font-size:2rem;font-weight:900}.stats-grid small,.muted{color:var(--muted,#64748b)}
    .grid.two{display:grid;grid-template-columns:1fr 1fr;gap:1rem}.panel{padding:1.1rem}.panel h2{margin:0 0 .25rem}.urgent{border-color:rgba(249,115,22,.25)}
    .item-list{display:grid;gap:.65rem;padding:0;margin:1rem 0 0;list-style:none}.item-list li{display:flex;justify-content:space-between;gap:.75rem;align-items:center;padding:.75rem;border-radius:16px;background:rgba(148,163,184,.10)}
    .item-list strong,.item-list small{display:block}.pill,.score{white-space:nowrap;border-radius:999px;padding:.35rem .55rem;font-weight:800;background:rgba(34,197,94,.14);color:#166534}.pill.bad{background:rgba(239,68,68,.14);color:#991b1b}.empty{padding:1rem;border-radius:16px;background:rgba(148,163,184,.10);color:var(--muted,#64748b)}
    .recipes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.75rem}.recipe{padding:.9rem;border-radius:18px;background:rgba(15,23,42,.04)}.recipe-head{display:flex;justify-content:space-between;gap:.5rem}.recipe h3{margin:0}.recipe small{display:block;color:var(--muted,#64748b);margin-top:.25rem}.waste-box{display:flex;align-items:baseline;gap:.75rem}.waste-box strong{font-size:2.4rem;color:#ea580c}
    @media (max-width:900px){.hero,.grid.two{display:block}.hero .primary{margin-top:1rem}.stats-grid{grid-template-columns:repeat(2,1fr)}.recipes{grid-template-columns:1fr}.smart-page{padding:.75rem}.item-list li{align-items:flex-start;flex-direction:column}}
  `]
})
export class FrigoSmartComponent implements OnInit {
  private api = inject(FrigoService);
  products = signal<FrigoProduct[]>([]);
  expired = computed(() => this.products().filter(p => p.daysToExpiry < 0 || p.status === 'expired'));
  expiringSoon = computed(() => this.products().filter(p => p.daysToExpiry >= 0 && p.daysToExpiry <= 7));
  priorityProducts = computed(() => [...this.expired(), ...this.expiringSoon()].sort((a,b) => a.daysToExpiry - b.daysToExpiry).slice(0, 10));
  shoppingItems = computed(() => this.products().filter(p => p.lowStock || p.inShoppingList));
  wasteRisk = computed(() => this.products().filter(p => p.daysToExpiry >= 0 && p.daysToExpiry <= 7 && (p.quantity || 0) > 0).length);
  recipes = computed<RecipeSuggestion[]>(() => this.buildRecipes(this.products()));
  ngOnInit(){ this.load(); }
  load(){ this.api.getDashboard().subscribe(r => this.products.set(r.products || [])); }
  expiryLabel(p: FrigoProduct){ if(p.daysToExpiry < 0) return `scaduto da ${Math.abs(p.daysToExpiry)}g`; if(p.daysToExpiry === 0) return 'scade oggi'; return `${p.daysToExpiry}g`; }
  private buildRecipes(products: FrigoProduct[]): RecipeSuggestion[]{
    const names = products.map(p => `${p.name} ${p.category}`.toLowerCase());
    const recipes = [
      {title:'Pasta svuota-frigo', description:'Base veloce per verdure, formaggi o conserve da finire.', need:['pasta','pomodoro','formaggio','zucchina','verdura']},
      {title:'Frittata anti-spreco', description:'Ottima per consumare uova, verdure e piccoli avanzi.', need:['uova','formaggio','verdura','zucchina','patata']},
      {title:'Bowl dispensa', description:'Piatto unico con cereali, legumi e ingredienti freschi vicini alla scadenza.', need:['riso','legumi','insalata','tonno','mais']},
    ];
    return recipes.map(r => {
      const found = r.need.filter(i => names.some(n => n.includes(i)));
      const missing = r.need.filter(i => !found.includes(i)).slice(0, 3);
      return {title:r.title, description:r.description, ingredients:found, missing, score: Math.round((found.length / r.need.length) * 100)};
    }).sort((a,b)=>b.score-a.score);
  }
}
