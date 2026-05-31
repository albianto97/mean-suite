import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { PROJECTS, ProjectConfig } from '../../core/projects/project.config';
import { AccessRequest, AccessRequestsService } from '../../core/access-requests/access-requests.service';
import { ToastService } from '../../ui/toast/toast.service';

@Component({
  selector: 'app-hub',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './hub.component.html',
  styleUrls: ['./hub.component.css'],
})
export class HubComponent {
  private auth = inject(AuthService);
  private accessRequests = inject(AccessRequestsService);
  private toast = inject(ToastService);

  projects = PROJECTS;
  user = this.auth.user;
  isAdmin = this.auth.isAdmin;

  requests = signal<AccessRequest[]>([]);
  requesting = signal<Record<string, boolean>>({});

  projectCards = computed(() => {
    const user = this.user();
    const allowed = new Set(user?.allowedProjects || []);

    return this.projects.map((project) => ({
      ...project,
      available: user?.role === 'admin' || allowed.has(project.key),
      requestStatus: this.latestRequestStatus(project.key),
    }));
  });

  ngOnInit() {
    this.loadRequests();
  }

  canOpen(project: ProjectConfig): boolean {
    const user = this.user();
    return user?.role === 'admin' || !!user?.allowedProjects?.includes(project.key);
  }

  latestRequestStatus(projectKey: string) {
    return this.requests().find((r) => r.projectKey === projectKey)?.status || null;
  }

  statusLabel(status: string | null): string {
    if (status === 'pending') return 'Richiesta inviata';
    if (status === 'approved') return 'Approvata';
    if (status === 'rejected') return 'Rifiutata';
    return 'Richiedi accesso';
  }

  requestAccess(project: ProjectConfig) {
    if (this.canOpen(project) || this.latestRequestStatus(project.key) === 'pending') return;

    this.requesting.update((v) => ({ ...v, [project.key]: true }));

    this.accessRequests.create(project.key).subscribe({
      next: (res) => {
        this.requests.update((items) => [res.request, ...items.filter((r) => r._id !== res.request._id)]);
        this.toast.success(`Richiesta inviata per ${project.label}`, 'Accesso progetto');
        this.requesting.update((v) => ({ ...v, [project.key]: false }));
      },
      error: (e) => {
        this.toast.error(e?.error?.error || 'Invio richiesta fallito', 'Accesso progetto');
        this.requesting.update((v) => ({ ...v, [project.key]: false }));
      },
    });
  }

  private loadRequests() {
    if (!this.user()) return;

    this.accessRequests.mine().subscribe({
      next: (res) => this.requests.set(res.requests || []),
      error: () => this.requests.set([]),
    });
  }
}
