import { Injectable, inject } from '@angular/core';
import { SocketService } from './socket.service';
import { ToastService } from '../../ui/toast/toast.service';
import { UserStore, AppUser } from '../auth/user-store.service';
import { getProjectLabel } from '../projects/projects.config';

function normalizeRole(role: any): 'user' | 'admin' {
    return role === 'admin' ? 'admin' : 'user';
}

function normalizeUser(u: any): AppUser {
    return {
        sub: String(u?.sub ?? ''),
        email: String(u?.email ?? ''),
        role: normalizeRole(u?.role),
        allowedProjects: Array.isArray(u?.allowedProjects) ? u.allowedProjects.map(String) : [],
    };
}

@Injectable({ providedIn: 'root' })
export class SocketInitService {
    private sockets = inject(SocketService);
    private toast = inject(ToastService);
    private userStore = inject(UserStore);
    private inited = false;

    initOnce() {
        if (this.inited) return;
        this.inited = true;

        this.sockets.onError((e) => {
            this.toast.error(e.message, 'Socket');
        });

        this.sockets.onConnect(() => {
            this.toast.success('Connessione attiva', 'Socket');
        });

        this.sockets.onDisconnect(() => {
            this.toast.warning('Connessione interrotta', 'Socket');
        });

        this.sockets.onUserProjectsUpdated((payload) => {
            const user = normalizeUser(payload.user);
            this.userStore.update(user);

            if (payload.addedProjects?.length) {
                for (const key of payload.addedProjects) {
                    this.toast.success(`Ti è stata aggiunta ${getProjectLabel(key)}`, 'Permessi aggiornati');
                }
            }

            if (payload.removedProjects?.length) {
                for (const key of payload.removedProjects) {
                    this.toast.warning(`Ti è stato rimosso ${getProjectLabel(key)}`, 'Permessi aggiornati');
                }
            }
        });

        this.sockets.onUserRoleUpdated((payload) => {
            const user = normalizeUser(payload.user);
            this.userStore.update(user);

            this.toast.info(`Il tuo ruolo è ora: ${payload.role}`, 'Ruolo aggiornato');
        });
    }

    afterLogin() {
        this.sockets.reconnectWithLatestToken();
    }

    afterLogout() {
        this.sockets.disconnect();
    }
}