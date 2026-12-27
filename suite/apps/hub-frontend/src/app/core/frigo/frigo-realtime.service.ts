import { Injectable, inject } from '@angular/core';
import { SocketService } from '../socket/socket.service';
import { FrigoStore } from './frigo.store';

@Injectable({ providedIn: 'root' })
export class FrigoRealtimeService {
    private sockets = inject(SocketService);
    private store = inject(FrigoStore);
    private started = false;

    init() {
        if (this.started) return;
        this.started = true;

        this.sockets.onFrigoProductCreated(({ product }) => {
            this.store.addProduct(product);
        });

        this.sockets.onFrigoProductUpdated(({ product }) => {
            this.store.upsertProduct(product);
        });

        this.sockets.onFrigoProductDeleted(({ productId }) => {
            this.store.removeProduct(productId);
        });
    }
}
