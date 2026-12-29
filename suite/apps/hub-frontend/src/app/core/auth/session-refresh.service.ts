import { Injectable, inject } from '@angular/core';
import { HttpBackend, HttpClient } from '@angular/common/http';
import { Observable, timeout, finalize, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TokenStore } from './token-store.service';
import { AppUser, UserStore } from './user-store.service';

type RefreshResponse = {
  accessToken: string;
  user: {
    sub: string;
    email: string;
    role: string;
    allowedProjects: string[];
  };
};

function normalizeUser(user: RefreshResponse['user']): AppUser {
  return {
    sub: String(user?.sub || ''),
    email: String(user?.email || ''),
    role: user?.role === 'admin' ? 'admin' : 'user',
    allowedProjects: Array.isArray(user?.allowedProjects) ? user.allowedProjects.map(String) : [],
  };
}

@Injectable({ providedIn: 'root' })
export class SessionRefreshService {
  private http = new HttpClient(inject(HttpBackend));
  private tokenStore = inject(TokenStore);
  private userStore = inject(UserStore);
  private inFlight$: Observable<RefreshResponse> | null = null;

  refreshOnce(): Observable<RefreshResponse> {
    if (!this.inFlight$) {
      this.inFlight$ = this.http.post<RefreshResponse>(
        `${environment.apiBaseUrl}/api/auth/refresh`,
        this.tokenStore.get()?{sid:this.tokenStore.sid()}:{},
        { withCredentials: true },
      ).pipe(
        timeout(45000),
        tap((response) => {
          this.tokenStore.set(response.accessToken);
          this.userStore.set(normalizeUser(response.user));
        }),
        finalize(() => { this.inFlight$ = null; }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.inFlight$;
  }
}
