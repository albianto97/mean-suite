import { Injectable } from '@angular/core';
import { ProjectKey } from '../projects/project.config';

export type ProjectPreferences = {
  defaultSort?: string;
  defaultFilter?: string;
  compactMode?: boolean;
  notifications?: boolean;
};

@Injectable({ providedIn: 'root' })
export class UserPreferencesService {
  private prefix = 'albi.project.preferences.';

  get(projectKey: ProjectKey): ProjectPreferences {
    try {
      return JSON.parse(localStorage.getItem(this.prefix + projectKey) || '{}') as ProjectPreferences;
    } catch {
      return {};
    }
  }

  save(projectKey: ProjectKey, preferences: ProjectPreferences): void {
    localStorage.setItem(this.prefix + projectKey, JSON.stringify(preferences));
  }

  patch(projectKey: ProjectKey, changes: ProjectPreferences): ProjectPreferences {
    const next = { ...this.get(projectKey), ...changes };
    this.save(projectKey, next);
    return next;
  }

  getFilter<T>(projectKey: ProjectKey, pageKey: string, fallback: T): T {
    try {
      return JSON.parse(localStorage.getItem(`${this.prefix}${projectKey}.filters.${pageKey}`) || 'null') as T ?? fallback;
    } catch {
      return fallback;
    }
  }

  saveFilter<T>(projectKey: ProjectKey, pageKey: string, value: T): void {
    localStorage.setItem(`${this.prefix}${projectKey}.filters.${pageKey}`, JSON.stringify(value));
  }

  deleteFilter(projectKey: ProjectKey, pageKey: string): void {
    localStorage.removeItem(`${this.prefix}${projectKey}.filters.${pageKey}`);
  }

  deleteAllFilters(projectKey: ProjectKey): number {
    const start = `${this.prefix}${projectKey}.filters.`;
    const keys = Object.keys(localStorage).filter(key => key.startsWith(start));
    keys.forEach(key => localStorage.removeItem(key));
    return keys.length;
  }
}

