import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import { PROJECTS, getProjectLabel } from '../../core/projects/project.config';
import { AccessRequest, AccessRequestsService } from '../../core/access-requests/access-requests.service';
import { SocketService } from '../../core/socket/socket.service';
import { ToastService } from '../../ui/toast/toast.service';

type UserRow = {
  _id: string;
  email: string;
  role: 'user' | 'admin' | string;
  allowedProjects: string[];
  createdAt: string;
  mustChangePassword?: boolean;
  passwordResetStatus?: 'none' | 'pending' | 'resolved';
  passwordResetRequestedAt?: string | null;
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
  private accessRequests = inject(AccessRequestsService);
  private socket = inject(SocketService);
  private toast = inject(ToastService);

  users: UserRow[] = [];
  requests: AccessRequest[] = [];
  passwordResetRequests: UserRow[] = [];
  loading = false;
  requestsLoading = false;
  error = '';
  projectSavingUsers = new Set<string>();

  projects = PROJECTS.map((p) => ({ key: p.key, label: p.label }));

  ngOnInit() {
    this.load();
    this.loadRequests();
    this.loadPasswordResetRequests();
    this.socket.onAccessRequestCreated((payload) => {
      const request = payload.request as AccessRequest;
      this.requests = [request, ...this.requests.filter((r) => r._id !== request._id)];
    });
    this.socket.onAccessRequestReviewed((payload) => {
      const request = payload.request as AccessRequest;
      this.requests = this.requests.map((r) => r._id === request._id ? request : r);
    });
  }

  get isAdmin(): boolean {
    return this.auth.getUser()?.role === 'admin';
  }

  get pendingRequests() {
    return this.requests.filter((r) => r.status === 'pending');
  }

  get pendingPasswordResetRequests() {
    return this.passwordResetRequests.filter((u) => u.passwordResetStatus === 'pending');
  }


  getProjectLabel(key: string) {
    return getProjectLabel(key);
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

  loadRequests() {
    this.requestsLoading = true;
    this.accessRequests.list().subscribe({
      next: (res) => {
        this.requests = res.requests || [];
        this.requestsLoading = false;
      },
      error: () => {
        this.requestsLoading = false;
      },
    });
  }


  loadPasswordResetRequests() {
    this.http.get<{ requests: UserRow[] }>(`${environment.apiBaseUrl}/api/admin/password-reset-requests`).subscribe({
      next: (res) => {
        this.passwordResetRequests = res.requests || [];
      },
      error: () => {
        this.passwordResetRequests = [];
      },
    });
  }

  resetPassword(u: UserRow) {
    const newPassword = window.prompt(`Nuova password temporanea per ${u.email}. Minimo 8 caratteri.`);
    if (!newPassword) return;

    this.http.post<{ ok: true }>(`${environment.apiBaseUrl}/api/admin/users/${u._id}/reset-password`, { newPassword }).subscribe({
      next: () => {
        this.toast.success('Password temporanea impostata. Al prossimo login l\'utente dovrà cambiarla.');
        this.load();
        this.loadPasswordResetRequests();
      },
      error: (e) => this.toast.error(e?.error?.error || 'Reset password fallito'),
    });
  }

  hasProject(u: UserRow, key: string) {
    return (u.allowedProjects || []).includes(key);
  }

  isSavingProjects(u: UserRow) {
    return this.projectSavingUsers.has(u._id);
  }

  toggleProject(u: UserRow, key: string) {
    if (this.isSavingProjects(u)) return;
    this.projectSavingUsers.add(u._id);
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
        this.projectSavingUsers.delete(u._id);
      },
      error: () => {
        u.allowedProjects = prev;
        this.projectSavingUsers.delete(u._id);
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

  reviewRequest(request: AccessRequest, status: 'approved' | 'rejected') {
    this.accessRequests.review(request._id, status).subscribe({
      next: (res) => {
        this.requests = this.requests.map((r) => r._id === request._id ? res.request : r);
        if (status === 'approved') this.load();
        this.toast.success(status === 'approved' ? 'Richiesta approvata' : 'Richiesta rifiutata');
      },
      error: (e) => this.toast.error(e?.error?.error || 'Operazione fallita'),
    });
  }
}
