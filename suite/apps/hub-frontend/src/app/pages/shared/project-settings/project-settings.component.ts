import {StatusComponent} from '../../../runtime';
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
  imports: [StatusComponent,CommonModule, FormsModule],
  templateUrl: './project-settings.component.html',
  styleUrls: ['./project-settings.component.css']})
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

