import { Injectable } from '@angular/core';

export type AppUser = {
  sub: string;
  email: string;
  role: 'user' | 'admin';
  allowedProjects: string[];
};

const KEY = 'user_v1';

@Injectable({ providedIn: 'root' })
export class UserStore {
  get(): AppUser | null {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AppUser) : null;
  }

  set(user: AppUser) {
    localStorage.setItem(KEY, JSON.stringify(user));
  }

  update(user: AppUser) {
    this.set(user);
  }

  clear() {
    localStorage.removeItem(KEY);
  }
}