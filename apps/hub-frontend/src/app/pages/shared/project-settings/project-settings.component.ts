import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { PROJECTS, ProjectKey, getProjectByKey } from '../../../core/projects/project.config';
import { ThemeService, AppTheme } from '../../../core/preferences/theme.service';
import { ProjectPreferences, UserPreferencesService } from '../../../core/preferences/user-preferences.service';

@Component({
  selector: 'app-project-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
  <section class="card panel settings-page">
    <p class="badge">Impostazioni</p>
    <h1 class="h1">{{ project?.label || 'Progetto' }}</h1>
    <p class="small">Preferenze salvate nel browser dell'utente: tema, notifiche, modalità compatta e filtri predefiniti.</p>

    <div class="hr"></div>

    <div class="albi-form-row">
      <label> Tema globale
        <select [ngModel]="theme()" (ngModelChange)="setTheme($event)">
          <option value="dark">Scuro</option>
          <option value="light">Chiaro</option>
        </select>
      </label>
      <label> Ordinamento predefinito
        <select [(ngModel)]="prefs.defaultSort" (ngModelChange)="save()">
          <option value="recent">Più recenti</option>
          <option value="name">Nome</option>
          <option value="priority">Priorità</option>
          <option value="expiry">Scadenza</option>
          <option value="amount">Importo</option>
        </select>
      </label>
      <label> Filtro rapido
        <input [(ngModel)]="prefs.defaultFilter" (ngModelChange)="save()" placeholder="es. mese corrente, aperti, scadenza" />
      </label>
      <label> Notifiche progetto
        <select [(ngModel)]="prefs.notifications" (ngModelChange)="save()">
          <option [ngValue]="true">Attive</option>
          <option [ngValue]="false">Disattive</option>
        </select>
      </label>
      <label> Modalità compatta
        <select [(ngModel)]="prefs.compactMode" (ngModelChange)="save()">
          <option [ngValue]="false">Normale</option>
          <option [ngValue]="true">Compatta</option>
        </select>
      </label>
    </div>

    <div class="hr"></div>
    <div class="albi-actions">
      <button class="btn primary" type="button" (click)="save()">Salva impostazioni</button>
      <button class="btn" type="button" (click)="reset()">Ripristina default</button>
      <button class="btn danger" type="button" (click)="deleteSavedFilters()">Elimina filtri preferiti</button>
      <span class="small" *ngIf="saved()">{{ feedback() }}</span>
    </div>
  </section>
  `,
  styles: [`
    .settings-page{ max-width:900px; margin:0 auto; }
  `]
})
export class ProjectSettingsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private prefService = inject(UserPreferencesService);
  private themeService = inject(ThemeService);

  projectKey: ProjectKey = 'spese';
  project = getProjectByKey(this.projectKey);
  prefs: ProjectPreferences = {};
  saved = signal(false);
  feedback = signal('Salvato.');
  theme = this.themeService.theme;

  ngOnInit(): void {
    const key = this.route.snapshot.data['projectKey'] as ProjectKey | undefined;
    this.projectKey = key && PROJECTS.some(p => p.key === key) ? key : 'spese';
    this.project = getProjectByKey(this.projectKey);
    this.prefs = { notifications: true, compactMode: false, defaultSort: 'recent', ...this.prefService.get(this.projectKey) };
  }

  setTheme(theme: AppTheme): void { this.themeService.setTheme(theme); }

  save(): void {
    this.prefService.save(this.projectKey, this.prefs);
    this.feedback.set('Salvato.');
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 1800);
  }

  reset(): void {
    this.prefs = { notifications: true, compactMode: false, defaultSort: 'recent', defaultFilter: '' };
    this.save();
  }

  deleteSavedFilters(): void {
    const removed = this.prefService.deleteAllFilters(this.projectKey);
    this.prefs.defaultFilter = '';
    this.prefService.save(this.projectKey, this.prefs);
    this.feedback.set(removed ? `Eliminati ${removed} filtri salvati.` : 'Nessun filtro salvato da eliminare.');
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 2200);
  }
}

