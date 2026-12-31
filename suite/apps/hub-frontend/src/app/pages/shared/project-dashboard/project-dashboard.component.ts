import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { PROJECTS, ProjectKey, getProjectByKey } from '../../../core/projects/project.config';
import { UserPreferencesService } from '../../../core/preferences/user-preferences.service';
import { HubApiService } from '../../../core/hub/hub-api.service';

type Stat = { label: string; value: string | number; hint: string };

@Component({
  selector: 'app-project-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './project-dashboard.component.html',
  styleUrls: ['./project-dashboard.component.css']})
export class ProjectDashboardComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);
  private prefs = inject(UserPreferencesService);
  private hubApi = inject(HubApiService);

  projectKey: ProjectKey = 'spese';
  project = getProjectByKey(this.projectKey);
  stats = signal<Stat[]>([]);
  favorites = signal<string[]>([]);
  actions: { label: string; route: string; hint: string }[] = [];

  ngOnInit(): void {
    const key = this.route.snapshot.data['projectKey'] as ProjectKey | undefined;
    this.projectKey = key && PROJECTS.some(p => p.key === key) ? key : 'spese';
    this.project = getProjectByKey(this.projectKey);
    this.actions = this.makeActions(this.projectKey);
    this.hubApi.preferences().subscribe(r => this.favorites.set(r.preferences?.favorites || []));
    this.loadStats();
  }

  private loadStats(): void {
    const base = environment.apiBaseUrl;
    const preferences = this.prefs.get(this.projectKey);
    const defaults: Stat[] = [
      { label: 'Preferenze', value: preferences.defaultSort || 'recent', hint: 'Ordinamento predefinito' },
      { label: 'Filtro salvato', value: preferences.defaultFilter || 'Nessuno', hint: 'Filtro rapido utente' },
      { label: 'Notifiche', value: preferences.notifications === false ? 'Off' : 'On', hint: 'Preferenza progetto' },
      { label: 'Layout', value: preferences.compactMode ? 'Compatto' : 'Normale', hint: 'Densità interfaccia' },
    ];

    if (this.projectKey === 'spese') {
      forkJoin({
        movements: this.http.get<any[]>(`${base}/api/spese/movimenti`).pipe(catchError(() => of([]))),
        budgets: this.http.get<any[]>(`${base}/api/spese/budgets`).pipe(catchError(() => of([]))),
      }).subscribe(({ movements, budgets }) => this.stats.set([
        { label: 'Movimenti', value: movements.length, hint: 'Totale registrati' },
        { label: 'Budget', value: budgets.length, hint: 'Budget configurati' },
        ...defaults.slice(0, 2),
      ]));
      return;
    }

    if (this.projectKey === 'frigo') {
      this.http.get<any[]>(`${base}/api/frigo/products`).pipe(catchError(() => of([]))).subscribe(products => this.stats.set([
        { label: 'Prodotti', value: products.length, hint: 'Elementi nel frigo' },
        { label: 'In scadenza', value: products.filter((p: any) => p.expiryDate).length, hint: 'Con data scadenza' },
        ...defaults.slice(0, 2),
      ]));
      return;
    }

    if (this.projectKey === 'regali') {
      forkJoin({
        users: this.http.get<any>(`${base}/api/regali/advanced/users`).pipe(catchError(() => of({users: []}))),
        events: this.http.get<any>(`${base}/api/regali/advanced/events`).pipe(catchError(() => of({events: []}))),
        wishlists: this.http.get<any>(`${base}/api/regali/advanced/wishlists`).pipe(catchError(() => of({wishlists: []}))),
      }).subscribe(({ users, events, wishlists }) => this.stats.set([
        { label: 'Utenti con lista', value: users.users?.length || 0, hint: 'Liste consultabili' },
        { label: 'Eventi', value: events.events?.length || 0, hint: 'Eventi regalo personali' },
        { label: 'Wishlist', value: wishlists.wishlists?.length || 0, hint: 'Liste create o condivise' },
        ...defaults.slice(0, 1),
      ]));
      return;
    }

    if (this.projectKey === 'pingpong') {
      forkJoin({
        players: this.http.get<any[]>(`${base}/api/pingpong/players`).pipe(catchError(() => of([]))),
        matches: this.http.get<any[]>(`${base}/api/pingpong/matches`).pipe(catchError(() => of([]))),
      }).subscribe(({ players, matches }) => this.stats.set([
        { label: 'Giocatori', value: players.length || 0, hint: 'Profili attivi' },
        { label: 'Partite', value: matches.length || 0, hint: 'Match registrati' },
        ...defaults.slice(0, 2),
      ]));
      return;
    }

    if (this.projectKey === 'sanremo') {
      forkJoin({
        social: this.http.get<any>(`${base}/api/sanremo/social/snapshot`).pipe(catchError(() => of({activities: [], reactions: []}))),
      }).subscribe(({ social }) => this.stats.set([
        { label: 'Attività social', value: social.activities?.length || 0, hint: 'Post e commenti' },
        { label: 'Reaction', value: social.reactions?.length || 0, hint: 'Like e votazioni rapide' },
        ...defaults.slice(0, 2),
      ]));
      return;
    }

    if (this.projectKey === 'valigia') {
      this.http.get<any[]>(`${base}/api/valigia/trips`).pipe(catchError(() => of([]))).subscribe(trips => this.stats.set([
        { label: 'Viaggi', value: trips.length || 0, hint: 'Checklist create' },
        { label: 'Preset', value: 'Attivi', hint: 'Modelli riutilizzabili' },
        ...defaults.slice(0, 2),
      ]));
      return;
    }

    this.stats.set(defaults);
  }

  backupUrl(): string { return this.hubApi.backupUrl(this.projectKey); }
  isFavorite(): boolean { return this.favorites().includes(this.projectKey); }
  toggleFavorite(): void {
    const next = this.isFavorite() ? this.favorites().filter(k => k !== this.projectKey) : [...this.favorites(), this.projectKey];
    this.favorites.set(next);
    this.hubApi.savePreferences({ favorites: next }).subscribe();
  }

  private makeActions(projectKey: ProjectKey): { label: string; route: string; hint: string }[] {
    const map: Record<ProjectKey, { label: string; route: string; hint: string }[]> = {
      dividi: [{label:'Dividi spese',route:'/dividi',hint:'Chi ha pagato, quote e rimborsi.'}],
      garage: [{label:'Garage',route:'/garage',hint:'Rifornimenti, costi e scadenze dei veicoli.'}],
      casa: [{label:'Casa',route:'/casa',hint:'Turni, bollette e manutenzioni.'}],
      abbonamenti: [{label:'Abbonamenti',route:'/abbonamenti',hint:'Rinnovi, disdette e costo annuo.'}],
      ricette: [{label:'Ricettario',route:'/ricette',hint:'Ingredienti in frigo e menu della settimana.'}],
      serate: [{label:'Organizza serata',route:'/serate',hint:'Proponi date, raccogli voti e scegli un gioco.'}],
      obiettivi: [{label:'Obiettivi',route:'/obiettivi',hint:'Risparmio, abitudini e progressi.'}],
      prestiti: [{label:'Prestiti',route:'/prestiti',hint:'Libri, oggetti e soldi da restituire.'}],
      fantagruppo: [{label:'Fantagruppo',route:'/fantagruppo',hint:'Sfide, pronostici e classifica tra amici.'}],
      dadi: [{label:'Giochi da tavolo',route:'/dadi',hint:'Dadi, squadre casuali, timer e primo turno.'}],
      lista: [{label:'Lista della spesa',route:'/lista',hint:'Prodotti, prezzi e supermercati a confronto.'}],
      segnapunti: [{label:'Partite',route:'/segnapunti',hint:'Gioca e consulta lo storico'}],
      tombola: [{label:'Partita',route:'/tombola',hint:'Cartelle, estrazioni e tabellone'},{label:'Impostazioni',route:'/tombola/settings',hint:'Preferenze Tombola'}],
      appunti: [{label:'Appunti',route:'/appunti',hint:'Note personali e promemoria'}],
      spese: [
        { label: 'Movimenti', route: '/spese/movimenti', hint: 'Gestisci entrate e uscite' },
        { label: 'Budget', route: '/spese/budget', hint: 'Controlla soglie e categorie' },
        { label: 'Ricorrenti', route: '/spese/ricorrenti', hint: 'Netflix, abbonamenti e rate' },
      ],
      frigo: [
        { label: 'Prodotti', route: '/frigo', hint: 'Vedi cosa hai in frigo' },
        { label: 'Lista spesa', route: '/frigo/shopping-list', hint: 'Elementi da comprare' },
        { label: 'Smart', route: '/frigo/smart', hint: 'Suggerimenti intelligenti' },
      ],
      sanremo: [
        { label: 'Social', route: '/sanremo/social', hint: 'Voti, commenti e reazioni' },
        { label: 'Classifiche', route: '/sanremo/classifiche', hint: 'Classifiche per serata' },
        { label: 'Previsioni', route: '/sanremo/previsioni', hint: 'Pronostici utenti' },
      ],
      regali: [
        { label: 'Prodotti', route: '/regali/prodotti', hint: 'Catalogo idee regalo' },
        { label: 'Prenotazioni', route: '/regali/prenotazioni', hint: 'Carrello e riserve' },
        { label: 'Eventi', route: '/regali/events', hint: 'Compleanni e occasioni' },
      ],
      pingpong: [
        { label: 'Ranking', route: '/pingpong/ranking', hint: 'Classifica giocatori' },
        { label: 'Partite', route: '/pingpong/matches', hint: 'Storico match' },
        { label: 'Tornei', route: '/pingpong/tournaments', hint: 'Gestione tornei' },
      ],
      valigia: [
        { label: 'Nuovo viaggio', route: '/valigia/new', hint: 'Genera checklist' },
        { label: 'Preset', route: '/valigia/presets', hint: 'Modelli riutilizzabili' },
        { label: 'Impostazioni', route: '/valigia/settings', hint: 'Preferenze valigia' },
      ],
    };
    return map[projectKey];
  }
}
