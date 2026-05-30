import { Injectable, inject } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { TokenStore } from '../auth/token-store.service';

type JoinedPayload = { projectKey: string };
type ErrorMsg = { message: string; projectKey?: string };

type UserPayload = {
  sub: string;
  email: string;
  role: 'user' | 'admin' | string;
  allowedProjects: string[];
};

type UserProjectsUpdatedPayload = {
  user: UserPayload;
  addedProjects: string[];
  removedProjects: string[];
};

type UserRoleUpdatedPayload = {
  user: UserPayload;
  role: 'user' | 'admin' | string;
};

type FrigoProductPayload = { product: any };
type FrigoProductDeletedPayload = { productId: string };

@Injectable({ providedIn: 'root' })
export class SocketService {
  private readonly tokenStore = inject(TokenStore);
  private socket: Socket | null = null;

  connect(): void {
    if (this.socket) return;

    const token = this.tokenStore.get();
    if (!token) return;

    this.socket = io(environment.apiBaseUrl, {
      transports: ['websocket'],
      auth: { token },
      withCredentials: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
    });

    this.socket.on('connect', () => {
      console.log('[socket] connected', this.socket?.id);
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[socket] disconnected', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.error('[socket] connect_error', error.message);
    });
  }

  reconnectWithLatestToken(): void {
    this.disconnect();
    this.connect();
  }

  disconnect(): void {
    this.socket?.removeAllListeners();
    this.socket?.disconnect();
    this.socket = null;
  }

  joinProject(projectKey: string): void {
    this.connect();
    this.socket?.emit('joinProject', projectKey);
  }

  leaveProject(projectKey: string): void {
    this.socket?.emit('leaveProject', projectKey);
  }

  onJoined(cb: (p: JoinedPayload) => void): void {
    this.on('joinedProject', cb);
  }

  onError(cb: (e: ErrorMsg) => void): void {
    this.on('errorMsg', cb);
  }

  onConnect(cb: () => void): void {
    this.on('connect', cb);
  }

  onDisconnect(cb: (reason: string) => void): void {
    this.on('disconnect', cb);
  }

  onUserProjectsUpdated(cb: (payload: UserProjectsUpdatedPayload) => void): void {
    this.on('user:projects-updated', cb);
  }

  onUserRoleUpdated(cb: (payload: UserRoleUpdatedPayload) => void): void {
    this.on('user:role-updated', cb);
  }

  onFrigoProductCreated(cb: (payload: FrigoProductPayload) => void): void {
    this.on('frigo:product-created', cb);
  }

  onFrigoProductUpdated(cb: (payload: FrigoProductPayload) => void): void {
    this.on('frigo:product-updated', cb);
  }

  onFrigoProductDeleted(cb: (payload: FrigoProductDeletedPayload) => void): void {
    this.on('frigo:product-deleted', cb);
  }

  ping(): void {
    this.connect();
    this.socket?.emit('ping');
  }

  onPong(cb: (p: any) => void): void {
    this.on('pong', cb);
  }

  on(eventName: string, handler: (...args: any[]) => void): void {
    this.connect();
    this.socket?.off(eventName, handler);
    this.socket?.on(eventName, handler);
  }

  off(eventName: string, handler?: (...args: any[]) => void): void {
    if (handler) {
      this.socket?.off(eventName, handler);
      return;
    }

    this.socket?.off(eventName);
  }
}
