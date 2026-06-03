import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, of, Subject, switchMap } from 'rxjs';
import { HubApiService, GlobalSearchResult } from '../../../core/hub/hub-api.service';
import { PROJECTS } from '../../../core/projects/project.config';

@Component({
  selector: 'app-global-search',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
  <section class="search-page card panel">
    <div class="head">
      <p class="badge">Ricerca globale</p>
      <h1>Cerca in tutta ALBI</h1>
      <p class="small">Un campo unico per spese, frigo, regali, viaggi, ping pong e Sanremo. I risultati rispettano i permessi del tuo utente.</p>
    </div>

    <div class="search-row">
      <input class="search-input" [(ngModel)]="query" (ngModelChange)="changed($event)" placeholder="Cerca almeno 2 caratteri...">
      <button class="btn" type="button" (click)="clear()" *ngIf="query">Pulisci</button>
    </div>

    <div class="filters" *ngIf="results().length">
      <button class="chip" [class.active]="activeProject()===''" type="button" (click)="activeProject.set('')">Tutti</button>
      <button class="chip" *ngFor="let p of visibleProjects()" [class.active]="activeProject()===p" type="button" (click)="activeProject.set(p)">{{ projectLabel(p) }}</button>
    </div>

    <div class="results">
      <a class="result" *ngFor="let r of filteredResults()" [routerLink]="r.route" [attr.data-project]="r.projectKey">
        <span class="project">{{ projectLabel(r.projectKey) }}</span>
        <strong>{{ r.title }}</strong>
        <small>{{ r.type }} · {{ r.subtitle || 'Apri risultato' }}</small>
      </a>
      <p class="empty" *ngIf="query.length >= 2 && !results().length">Nessun risultato trovato.</p>
    </div>
  </section>
  `,
  styles: [`
    .search-page{max-width:980px;margin:0 auto}.head h1{margin:.2rem 0;font-size:clamp(2rem,5vw,3.4rem)}.search-row{display:grid;grid-template-columns:1fr auto;gap:.7rem;margin:1rem 0}.search-input{width:100%;box-sizing:border-box;border:1px solid var(--field-border);border-radius:20px;padding:1rem 1.1rem;font-size:1.05rem;background:var(--field-bg);color:var(--field-text)}.filters{display:flex;gap:.5rem;flex-wrap:wrap}.chip{border:1px solid var(--border-soft);border-radius:999px;background:var(--surface-white);color:var(--text-on-white);font-weight:900;padding:.55rem .8rem;cursor:pointer}.chip.active{background:var(--project-accent,var(--accent));color:#fff;border-color:transparent}.results{display:grid;gap:.7rem;margin-top:1rem}.result{display:grid;gap:.2rem;text-decoration:none;color:var(--text-on-white);padding:1rem;border-radius:18px;background:var(--surface-white);border:1px solid var(--border-soft);box-shadow:0 8px 26px rgba(15,23,42,.07)}.result:hover{transform:translateY(-1px);border-color:color-mix(in srgb,var(--project-accent,var(--accent)) 45%,transparent)}.project{justify-self:start;text-transform:uppercase;font-weight:900;font-size:.7rem;letter-spacing:.1em;border-radius:999px;padding:.25rem .5rem;background:color-mix(in srgb,var(--project-accent,var(--accent)) 14%,white);color:var(--project-accent,var(--accent))}.result small,.empty{color:var(--muted-on-white)}.result[data-project='sanremo']{--project-accent:#7c5cff}.result[data-project='regali']{--project-accent:#ec4899}.result[data-project='spese']{--project-accent:#3b82f6}.result[data-project='pingpong']{--project-accent:#f59e0b}.result[data-project='frigo']{--project-accent:#ef4444}.result[data-project='valigia']{--project-accent:#eab308}@media(max-width:720px){.search-row{grid-template-columns:1fr}.search-row .btn{justify-content:center}}`]
})
export class GlobalSearchComponent {
  private api = inject(HubApiService);
  private terms = new Subject<string>();
  query = '';
  results = signal<GlobalSearchResult[]>([]);
  activeProject = signal('');
  visibleProjects = computed(() => Array.from(new Set(this.results().map(r => r.projectKey))));
  filteredResults = computed(() => this.activeProject() ? this.results().filter(r => r.projectKey === this.activeProject()) : this.results());
  constructor(){ this.terms.pipe(debounceTime(250), distinctUntilChanged(), switchMap(q => q.trim().length < 2 ? of({results: []}) : this.api.search(q))).subscribe((r) => { this.results.set(r.results || []); this.activeProject.set(''); }); }
  changed(value: string){ this.terms.next(value); }
  clear(){ this.query=''; this.results.set([]); this.activeProject.set(''); }
  projectLabel(key: string){ return PROJECTS.find(p => p.key === key)?.label || key; }
}
