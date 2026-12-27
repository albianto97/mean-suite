import { Injectable } from '@angular/core';
const KEY = 'access_token_v1';

@Injectable({ providedIn: 'root' })
export class TokenStore {
  get(): string | null { return sessionStorage.getItem(KEY); }
  set(token: string) { sessionStorage.setItem(KEY, token); }
  clear() { sessionStorage.removeItem(KEY); }
  isLoggedIn(): boolean { return !!this.get(); }
}
