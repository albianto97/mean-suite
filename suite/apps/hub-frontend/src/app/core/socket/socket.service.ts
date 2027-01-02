import {UserStore} from '../auth/user-store.service';
import {AppNotification, NotificationsApiService} from '../../shared/notifications/notifications-api.service';
import { ToastService } from '../../ui/toast/toast.service';
import { Injectable, inject, signal, effect } from '@angular/core';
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

type FrigoProductPayload = {
    product: any;
};

type FrigoProductDeletedPayload = {
    productId: string;
};


type ValigiaTripPayload = {
    trip: any;
    tripId?: string;
    sharedWith?: string;
};

type AccessRequestPayload = {
    request: any;
    user?: any;
};

@Injectable({ providedIn: 'root' })
export class SocketService {
    readonly connected=signal(false);
    private toast=inject(ToastService);
    private tokenStore = inject(TokenStore);
    private socket: Socket | null = null;

    private users=inject(UserStore);
    private inbox=inject(NotificationsApiService);
    private seen=new Set<string>();

    private announce(n:AppNotification,uid:string){
        if(!uid || uid!==this.users.get()?.sub || n.read || n.meta?.quiet || !['admin-broadcast','birthday','evening'].includes(n.meta?.type||'')
          || document.hidden || !this.tokenStore.get() || !n._id)return;
        const key='albi.announcements.'+uid;
        if(this.seen.has(n._id))return;
        this.seen.add(n._id);
        try{
            const ids:string[]=JSON.parse(localStorage.getItem(key)||'[]');
            if(ids.includes(n._id))return;
            localStorage.setItem(key,JSON.stringify([n._id,...ids].slice(0,80)));
        }catch{/* Private browsing can block storage. */}
        this.toast.show(n.message,{title:n.title,type:'info',durationMs:15000});
        window.dispatchEvent(new CustomEvent('albi-note'));
    }

    constructor(){
        effect(cleanup=>{
            const uid=this.users.user()?.sub;
            if(!uid||!this.tokenStore.get())return;
            const connected=this.connected();
            let pending=false;
            const recover=()=>{
                if(document.hidden||pending||!navigator.onLine)return;
                pending=true;
                this.inbox.list().subscribe({
                    next:r=>{
                        pending=false;
                        for(const n of r.notifications.filter(x=>['admin-broadcast','birthday','evening'].includes(x.meta?.type||'')&&!x.read&&Date.now()-Date.parse(x.createdAt)<86400000).slice(0,3).reverse())this.announce(n,uid);
                    },error:()=>{pending=false}
                });
            };
            recover();
            const timer=connected?undefined:window.setInterval(recover,60000);
            document.addEventListener('visibilitychange',recover);
            cleanup(()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',recover)});
        });
    }

    connect() {
        if (this.socket) return;

        const token = this.tokenStore.get();
        if (!token) return;

        this.socket = io(environment.socketBaseUrl, {
            transports: ['websocket'],
            auth: { token },
            withCredentials: false,
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
            timeout: 8000,
        });

        this.socket.on('session-ended',(sid:string)=>{if(this.tokenStore.sid()===sid){this.tokenStore.clear();sessionStorage.removeItem('user_v1');location.replace('/login')}});
        this.socket.on('notification:new', n=>{
            if(n.meta?.quiet){window.dispatchEvent(new CustomEvent('albi-note'));return}
            if(['admin-broadcast','birthday','evening'].includes(n.meta?.type||'')){
                this.announce(n,this.users.get()?.sub||'');
                return;
            }
            if(n.projectKey!=='appunti'||!this.tokenStore.get())return;
            this.toast.show(n.message,{title:n.title,type:'warning',durationMs:11000});
            window.dispatchEvent(new CustomEvent('albi-note'));
            try{
                if('Notification' in window && Notification.permission==='granted' && sessionStorage.getItem('notes-alerts')==='on'){
                    const alert=new Notification('ALBA · '+n.title,{body:'Apri Appunti per i dettagli',tag:n._id});
                    alert.onclick=()=>{window.focus();location.assign('/appunti');};
                }
            }catch{}
        });
        this.socket.on('connect', () => {
            this.connected.set(true);
            console.log('[socket] connected', this.socket?.id);
        });

        this.socket.on('disconnect', (reason) => {
            this.connected.set(false);
            console.log('[socket] disconnected', reason);
        });

        this.socket.on('connect_error', (error) => {
            this.connected.set(false);
            console.error('[socket] connect_error', error.message);
        });
    }

    retryConnection() {
        if (!this.socket) return this.connect();
        if (this.socket.connected || this.socket.active) return;
        const token=this.tokenStore.get();
        if (token) {
            this.socket.auth={token};
            this.socket.connect();
        }
    }

    reconnectWithLatestToken() {
        this.disconnect();
        this.connect();
    }

    disconnect() {
        this.connected.set(false);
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

    onConnect(cb: () => void) {
        this.connect();
        this.socket?.on('connect', cb);
    }

    onDisconnect(cb: (reason: string) => void) {
        this.connect();
        this.socket?.on('disconnect', cb);
    }

    onUserProjectsUpdated(cb: (payload: UserProjectsUpdatedPayload) => void) {
        this.connect();
        this.socket?.on('user:projects-updated', cb);
    }

    onUserRoleUpdated(cb: (payload: UserRoleUpdatedPayload) => void) {
        this.connect();
        this.socket?.on('user:role-updated', cb);
    }

    onAccessRequestCreated(cb: (payload: AccessRequestPayload) => void) {
        this.connect();
        this.socket?.on('access-request:created', cb);
    }

    onAccessRequestReviewed(cb: (payload: AccessRequestPayload) => void) {
        this.connect();
        this.socket?.on('access-request:reviewed', cb);
    }

    onFrigoProductCreated(cb: (payload: FrigoProductPayload) => void) {
        this.connect();
        this.socket?.on('frigo:product-created', cb);
    }

    onFrigoProductUpdated(cb: (payload: FrigoProductPayload) => void) {
        this.connect();
        this.socket?.on('frigo:product-updated', cb);
    }

    onFrigoProductDeleted(cb: (payload: FrigoProductDeletedPayload) => void) {
        this.connect();
        this.socket?.on('frigo:product-deleted', cb);
    }


    onValigiaTripCreated(cb: (payload: ValigiaTripPayload) => void) {
        this.connect();
        this.socket?.on('valigia:trip-created', cb);
    }

    onValigiaTripUpdated(cb: (payload: ValigiaTripPayload) => void) {
        this.connect();
        this.socket?.on('valigia:trip-updated', cb);
    }

    onValigiaTripDeleted(cb: (payload: ValigiaTripPayload) => void) {
        this.connect();
        this.socket?.on('valigia:trip-deleted', cb);
    }

    onValigiaTripShared(cb: (payload: ValigiaTripPayload) => void) {
        this.connect();
        this.socket?.on('valigia:trip-shared', cb);
    }

    ping() {
        this.connect();
        this.socket?.emit('ping');
    }

    onPong(cb: (p: any) => void) {
        this.connect();
        this.socket?.on('pong', cb);
    }

    on(eventName: string, handler: (...args: any[]) => void): void {
        this.connect();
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
