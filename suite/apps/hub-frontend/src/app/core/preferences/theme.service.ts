import { Injectable, signal } from '@angular/core';

export type AppTheme = 'dark' | 'light';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly key = 'albi.theme';
  readonly theme = signal<AppTheme>(this.readInitialTheme());

  constructor() {
    this.apply(this.theme());
  }

  setTheme(theme: AppTheme): void {
    localStorage.setItem(this.key, theme);
    this.theme.set(theme);
    this.apply(theme);
  }

  toggle(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  private readInitialTheme(): AppTheme {
    const saved = localStorage.getItem(this.key);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  private apply(theme: AppTheme): void {
    document.documentElement.dataset['theme'] = theme;
  }
}
