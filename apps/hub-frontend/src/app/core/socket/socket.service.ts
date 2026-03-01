import { Injectable, inject } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

type JoinedPayload = { projectKey: string };
type ErrorMsg = { message: string; projectKey?: string };

@Injectable({ providedIn: 'root' })
export class SocketService {
    private auth = inject(AuthService);
    private socket: Socket | null = null;

    connect() {
        if (this.socket?.connected) return;

        const token = this.auth.getToken();
        if (!token) return;

        this.socket = io(environment.apiBaseUrl, {
            transports: ['websocket'],
            auth: { token },
            withCredentials: true,
        });

        // base listeners
        this.socket.on('connect', () => console.log('[socket] connected', this.socket?.id));
        this.socket.on('disconnect', (r) => console.log('[socket] disconnected', r));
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
        this.socket?.on('joinedProject', cb);
    }

    onError(cb: (e: ErrorMsg) => void) {
        this.connect();
        this.socket?.on('errorMsg', cb);
    }

    ping() {
        this.connect();
        this.socket?.emit('ping');
    }

    onPong(cb: (p: any) => void) {
        this.connect();
        this.socket?.on('pong', cb);
    }
}