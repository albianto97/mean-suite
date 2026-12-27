import { Injectable, inject } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { TokenStore } from '../../core/auth/token-store.service';
import { ProjectKey, RealtimeEventMap, RealtimeEventName } from './realtime-events';

@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private tokenStore = inject(TokenStore);
  private socket: Socket | null = null;

  connect() {
    if (this.socket?.active || this.socket?.connected) return;
    const token = this.tokenStore.get();
    if (!token) return;
    this.socket = io(environment.socketBaseUrl, {
      transports: ['websocket', 'polling'],
      auth: { token },
      withCredentials: false,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 500,
    });
  }

  disconnect() { this.socket?.disconnect(); this.socket = null; }

  joinProject(projectKey: ProjectKey) { this.connect(); this.socket?.emit('joinProject', projectKey); }
  leaveProject(projectKey: ProjectKey) { this.socket?.emit('leaveProject', projectKey); }

  on<K extends RealtimeEventName>(eventName: K, cb: (payload: RealtimeEventMap[K]) => void) {
    this.connect();
    const socket = this.socket;
    socket?.on(eventName, cb as any);
    return () => {socket?.off(eventName, cb as any);};
  }

  off<K extends RealtimeEventName>(eventName: K, cb?: (payload: RealtimeEventMap[K]) => void) {
    this.socket?.off(eventName, cb as any);
  }

  emit(eventName: string, payload?: unknown) {
    this.connect();
    this.socket?.emit(eventName, payload);
  }
}
