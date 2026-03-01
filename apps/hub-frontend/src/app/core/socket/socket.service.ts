import { Injectable, inject } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { TokenStore } from '../auth/token-store.service';

type JoinedPayload = { projectKey: string };
type ErrorMsg = { message: string; projectKey?: string };

@Injectable({ providedIn: 'root' })
export class SocketService {
    private tokenStore = inject(TokenStore);
    private socket: Socket | null = null;

    connect() {
        if (this.socket?.connected) return;

        const token = this.tokenStore.get();
        if (!token) return;

        this.socket = io(environment.apiBaseUrl, {
            transports: ['websocket', 'polling'],
            auth: { token },
            withCredentials: true,
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 400,
            timeout: 8000,
        });

        this.socket.on('connect', () => console.log('[socket] connected', this.socket?.id));
        this.socket.on('disconnect', (r) => console.log('[socket] disconnected', r));
    }

    reconnectWithLatestToken() {
        // se non esiste socket -> connect e basta
        if (!this.socket) {
            this.connect();
            return;
        }

        // se socket già connesso, aggiorniamo auth rifacendo connect pulito
        if (this.socket.connected) {
            this.socket.disconnect();
            this.socket = null;
            this.connect();
            return;
        }

        // se esiste ma non connesso (stato intermedio), non fare double-close
        this.socket = null;
        this.connect();
    }

    disconnect() {
        this.socket?.disconnect();
        this.socket = null;
    }

    joinProject(projectKey: string) {
        this.connect();
        this.socket?.emit('joinProject', projectKey);
    }

    leaveProject(projectKey: string) {
        this.socket?.emit('leaveProject', projectKey);
    }

    onJoined(cb: (p: JoinedPayload) => void) {
        this.connect();
        this.socket?.off('joinedProject'); // evita duplicati
        this.socket?.on('joinedProject', cb);
    }

    onError(cb: (e: ErrorMsg) => void) {
        this.connect();
        this.socket?.off('errorMsg'); // evita duplicati
        this.socket?.on('errorMsg', cb);
    }

    ping() {
        this.connect();
        this.socket?.emit('ping');
    }

    onPong(cb: (p: any) => void) {
        this.connect();
        this.socket?.off('pong');
        this.socket?.on('pong', cb);
    }

    onConnect(cb: () => void) {
        this.connect();
        this.socket?.off('connect');
        this.socket?.on('connect', cb);
    }

    onDisconnect(cb: (reason: string) => void) {
        this.connect();
        this.socket?.off('disconnect');
        this.socket?.on('disconnect', cb);
    }
}