import { Injectable, computed, signal } from '@angular/core';

export type AppUser = {
  sub: string;
  email: string;
  role: 'user' | 'admin';
  allowedProjects: string[];
};

const KEY = 'user_v1';

@Injectable({ providedIn: 'root' })
export class UserStore {
  private _user = signal<AppUser | null>(this.readFromStorage());

  user = computed(() => this._user());
  isAdmin = computed(() => this._user()?.role === 'admin');
  allowedProjects = computed(() => this._user()?.allowedProjects ?? []);

  private readFromStorage(): AppUser | null {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AppUser) : null;
  }

  get(): AppUser | null {
    return this._user();
  }

  set(user: AppUser) {
    sessionStorage.setItem(KEY, JSON.stringify(user));
    this._user.set(user);
  }

  update(user: AppUser) {
    this.set(user);
  }

  clear() {
    sessionStorage.removeItem(KEY);
    this._user.set(null);
  }
}