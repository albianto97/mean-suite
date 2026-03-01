import { Injectable, inject } from '@angular/core';
import { SocketService } from './socket.service';
import { ToastService } from '../../ui/toast/toast.service';

@Injectable({ providedIn: 'root' })
export class SocketInitService {
    private sockets = inject(SocketService);
    private toast = inject(ToastService);
    private inited = false;

    initOnce() {
        if (this.inited) return;
        this.inited = true;

        this.sockets.onError((e) => {
            this.toast.error(e.message, 'Socket');
        });
    }

    afterLogin() {
        this.sockets.reconnectWithLatestToken();
    }

    afterLogout() {
        this.sockets.disconnect();
    }
}