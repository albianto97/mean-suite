import {single} from '../../launch';
import { Injectable, effect, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UserStore } from './user-store.service';
import { ToastService } from '../../ui/toast/toast.service';
import {PROJECTS} from "../projects/project.config";

@Injectable({ providedIn: 'root' })
export class ProjectAccessSyncService {
    private router = inject(Router);
    private userStore = inject(UserStore);
    private toast = inject(ToastService);

    private projectKeys = PROJECTS.map(p => p.key);
    private started = false;

    start() {
        if (this.started) return;
        this.started = true;

        effect(() => {
            const user = this.userStore.user();
            const currentUrl = this.router.url;

            if (!user) return;
            if (user.role === 'admin') return;

            const currentProjectKey = this.extractProjectKey(currentUrl);
            if (!currentProjectKey) return;

            const allowed = user.allowedProjects || [];
            const stillAllowed = allowed.includes(currentProjectKey);

            if (!stillAllowed) {
                this.toast.warning(
                    `Non hai più accesso al progetto: ${this.getProjectLabel(currentProjectKey)}`,
                    'Permesso rimosso'
                );

                this.router.navigateByUrl(single?'/no-access':'/');
            }
        });
    }

    private extractProjectKey(url: string): string | null {
        const clean = url.split('?')[0].split('#')[0];
        const firstSegment = clean.split('/').filter(Boolean)[0] || null;

        if (!firstSegment) return null;
        return this.projectKeys.includes(firstSegment as any) ? firstSegment : null;
    }

    private getProjectLabel(key: string): string {
        return PROJECTS.find(p => p.key === key)?.label || key;
    }
}
