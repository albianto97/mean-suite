import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import {PROJECTS} from "../../core/projects/project.config";

type UserRow = {
  _id: string;
  email: string;
  role: 'user' | 'admin' | string;
  allowedProjects: string[];
  createdAt: string;
};

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-users.component.html',
  styleUrls: ['./admin-users.component.css'],
})
export class AdminUsersComponent {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  users: UserRow[] = [];
  loading = false;
  error = '';

  projects = PROJECTS.map((p: { key: any; label: any; }) => ({ key: p.key, label: p.label }));

  ngOnInit() {
    this.load();
  }

  get isAdmin(): boolean {
    return this.auth.getUser()?.role === 'admin';
  }

  load() {
    this.error = '';
    this.loading = true;

    this.http.get<{ users: UserRow[] }>(`${environment.apiBaseUrl}/api/admin/users`).subscribe({
      next: (res) => {
        this.users = res.users;
        this.loading = false;
      },
      error: (e) => {
        this.loading = false;
        this.error = e?.error?.error || 'Errore caricamento utenti';
      },
    });
  }

  hasProject(u: UserRow, key: string) {
    return (u.allowedProjects || []).includes(key);
  }

  toggleProject(u: UserRow, key: string) {
    const curr = new Set(u.allowedProjects || []);
    curr.has(key) ? curr.delete(key) : curr.add(key);
    const allowedProjects = Array.from(curr);

    const prev = [...u.allowedProjects];
    u.allowedProjects = allowedProjects;

    this.http.patch<{ user: UserRow }>(
        `${environment.apiBaseUrl}/api/admin/users/${u._id}/projects`,
        { allowedProjects }
    ).subscribe({
      next: (res) => {
        u.allowedProjects = res.user.allowedProjects || [];
      },
      error: () => {
        u.allowedProjects = prev;
        this.error = 'Salvataggio fallito';
      }
    });
  }

  setRole(u: UserRow, role: 'user' | 'admin') {
    const prev = u.role;
    u.role = role;

    this.http.patch<{ user: UserRow }>(
        `${environment.apiBaseUrl}/api/admin/users/${u._id}/role`,
        { role }
    ).subscribe({
      next: (res) => {
        u.role = res.user.role;
      },
      error: () => {
        u.role = prev;
        this.error = 'Cambio ruolo fallito';
      }
    });
  }
}