import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, Subject, switchMap } from 'rxjs';
import { HubApiService, GlobalSearchResult } from '../../../core/hub/hub-api.service';

@Component({
  selector: 'app-global-search',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <section class="search-page card panel">
    <div class="head"><p class="badge">Ricerca globale</p><h1>Cerca in tutti i progetti</h1><p class="small">Spese, prodotti frigo, regali, viaggi, partite e dati accessibili al tuo utente.</p></div>
    <input class="search-input" [(ngModel)]="query" (ngModelChange)="changed($event)" placeholder="Cerca almeno 2 caratteri...">
    <div class="results">
      <a class="result" *ngFor="let r of results()" [routerLink]="r.route">
        <span class="project">{{ r.projectKey }}</span><strong>{{ r.title }}</strong><small>{{ r.type }} · {{ r.subtitle }}</small>
      </a>
      <p class="empty" *ngIf="query.length >= 2 && !results().length">Nessun risultato trovato.</p>
    </div>
  </section>
  `,
  styles: [`.search-page{max-width:920px;margin:0 auto}.head h1{margin:.2rem 0;font-size:clamp(2rem,5vw,3rem)}.search-input{width:100%;box-sizing:border-box;border:1px solid rgba(15,23,42,.14);border-radius:20px;padding:1rem 1.1rem;font-size:1.05rem;background:#fff;color:#102033}.results{display:grid;gap:.7rem;margin-top:1rem}.result{display:grid;gap:.2rem;text-decoration:none;color:var(--text);padding:1rem;border-radius:18px;background:rgba(15,23,42,.045);border:1px solid rgba(15,23,42,.08)}.result:hover{transform:translateY(-1px)}.project{justify-self:start;text-transform:uppercase;font-weight:900;font-size:.7rem;letter-spacing:.1em;border-radius:999px;padding:.25rem .5rem;background:rgba(59,130,246,.13);color:#1d4ed8}.result small,.empty{color:var(--muted)}`]
})
export class GlobalSearchComponent {
  private api = inject(HubApiService);
  private terms = new Subject<string>();
  query = ''; results = signal<GlobalSearchResult[]>([]);
  constructor(){ this.terms.pipe(debounceTime(250), distinctUntilChanged(), switchMap(q => q.trim().length < 2 ? [{results: []}] as any : this.api.search(q))).subscribe((r: any) => this.results.set(r.results || [])); }
  changed(value: string){ this.terms.next(value); }
}
