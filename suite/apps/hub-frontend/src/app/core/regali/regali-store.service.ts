import { Injectable, computed, signal } from '@angular/core';
import { RegaliProduct, RegaliReservationItem } from './regali-models';

@Injectable({ providedIn: 'root' })
export class RegaliStore {
    products = signal<RegaliProduct[]>([]);
    reservations = signal<RegaliReservationItem[]>([]);

    reservedIds = computed(() =>
        this.reservations()
            .map((r) => r.productId?._id)
            .filter((id): id is string => !!id)
    );

    isReserved(id?: string): boolean {
        return !!id && this.reservedIds().includes(id);
    }

    getAvailable(product: RegaliProduct): number {
        return Math.max(0, (product.stock || 0) - (product.reserved || 0));
    }

    setProducts(products: RegaliProduct[]): void {
        this.products.set(products);
    }

    setReservations(items: RegaliReservationItem[]): void {
        this.reservations.set(items);
    }

    clearReservations(): void {
        this.reservations.set([]);
    }

    updateProductReservation(productId: string, delta: number): void {
        this.products.update((products) =>
            products.map((p) =>
                p._id === productId
                    ? { ...p, reserved: Math.max(0, (p.reserved || 0) + delta) }
                    : p
            )
        );
    }

    removeReservationItem(productId: string): void {
        this.reservations.update((items) =>
            items.filter((item) => item.productId?._id !== productId)
        );
    }
}