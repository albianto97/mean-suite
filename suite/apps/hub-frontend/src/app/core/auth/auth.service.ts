import { Injectable, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { TokenStore } from './token-store.service';
import { UserStore, AppUser } from './user-store.service';
import { SocketInitService } from '../socket/socket-init.service';

type LoginResponse = {
    accessToken: string;
    user: {
        email: string;
        role: string;
        allowedProjects: string[];
        sub: string;
    };
};

type MeResponse = {
    user: {
        email: string;
        role: string;
        allowedProjects: string[];
        sub: string;
    };
};

function isRole(v: any): v is AppUser['role'] {
    return v === 'user' || v === 'admin';
}

function normalizeUser(u: any): AppUser {
    return {
        sub: String(u?.sub ?? ''),
        email: String(u?.email ?? ''),
        role: isRole(u?.role) ? u.role : 'user',
        allowedProjects: Array.isArray(u?.allowedProjects) ? u.allowedProjects.map(String) : [],
    };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
    private http = inject(HttpClient);
    private tokenStore = inject(TokenStore);
    private userStore = inject(UserStore);
    private socketInit = inject(SocketInitService);

    user = this.userStore.user;
    isAdmin = this.userStore.isAdmin;
    allowedProjects = this.userStore.allowedProjects;
    isLoggedInSignal = computed(() => !!this.tokenStore.get());

    login(email: string, password: string) {
        return this.http
            .post<LoginResponse>(
                `${environment.apiBaseUrl}/api/auth/login`,
                { email, password },
                { withCredentials: true }
            )
            .pipe(
                tap((res) => {
                    this.tokenStore.set(res.accessToken);
                    this.userStore.set(normalizeUser(res.user));
                    this.socketInit.initOnce();
                    this.socketInit.afterLogin();
                })
            );
    }

    register(email: string, password: string) {
        return this.http.post(`${environment.apiBaseUrl}/api/auth/register`, { email, password });
    }

    changePassword(currentPassword: string, newPassword: string) {
        return this.http.post<{ ok: true }>(`${environment.apiBaseUrl}/api/auth/change-password`, {
            currentPassword,
            newPassword,
        });
    }

    completeReset(token:string,password:string){return this.http.post(environment.apiBaseUrl+"/api/auth/complete-reset",{token,password})}
    requestPasswordReset(email: string) {
        return this.http.post<{ ok: true; message: string }>(`${environment.apiBaseUrl}/api/auth/request-password-reset`, { email });
    }

    loadMe() {
        return this.http
            .get<MeResponse>(`${environment.apiBaseUrl}/api/auth/me`)
            .pipe(
                tap((res) => {
                    this.userStore.set(normalizeUser(res.user));
                })
            );
    }

    logout() {
        return this.http
            .post(`${environment.apiBaseUrl}/api/auth/logout`, {}, { withCredentials: true })
            .pipe(
                tap(() => {
                    this.tokenStore.clear();
                    this.userStore.clear();
                    this.socketInit.afterLogout();
                })
            );
    }

    isLoggedIn() {
        return this.tokenStore.isLoggedIn();
    }

    getToken() {
        return this.tokenStore.get();
    }

    getUser(): AppUser | null {
        return this.userStore.get();
    }
}