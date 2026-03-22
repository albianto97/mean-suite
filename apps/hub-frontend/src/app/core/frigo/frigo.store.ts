import { Injectable, computed, signal } from '@angular/core';
import { FrigoProduct } from './frigo.service';

type FrigoStats = {
    total: number;
    expired: number;
    expiring: number;
    shoppingList: number;
};

export type FrigoStatusFilter = 'all' | 'ok' | 'expiring' | 'expired';
export type FrigoShoppingFilter = 'all' | 'only-shopping' | 'not-shopping';

@Injectable({ providedIn: 'root' })
export class FrigoStore {
    private _products = signal<FrigoProduct[]>([]);
    private _loaded = signal(false);

    private _search = signal('');
    private _category = signal('all');
    private _status = signal<FrigoStatusFilter>('all');
    private _shopping = signal<FrigoShoppingFilter>('all');

    products = computed(() => this._products());
    loaded = computed(() => this._loaded());

    search = computed(() => this._search());
    category = computed(() => this._category());
    status = computed(() => this._status());
    shopping = computed(() => this._shopping());

    categories = computed(() => {
        const values = this._products()
            .map((p) => (p.category || '').trim())
            .filter(Boolean);

        return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
    });

    filteredProducts = computed(() => {
        let items = [...this._products()];

        const search = this._search().trim().toLowerCase();
        const category = this._category();
        const status = this._status();
        const shopping = this._shopping();

        if (search) {
            items = items.filter((p) => {
                const haystack = [
                    p.name,
                    p.description,
                    p.category,
                    p.notes,
                ]
                    .join(' ')
                    .toLowerCase();

                return haystack.includes(search);
            });
        }

        if (category !== 'all') {
            items = items.filter((p) => (p.category || '').trim() === category);
        }

        if (status !== 'all') {
            items = items.filter((p) => p.status === status);
        }

        if (shopping === 'only-shopping') {
            items = items.filter((p) => p.inShoppingList);
        }

        if (shopping === 'not-shopping') {
            items = items.filter((p) => !p.inShoppingList);
        }

        return items;
    });

    stats = computed<FrigoStats>(() => {
        const products = this._products();
        return {
            total: products.length,
            expired: products.filter((p) => p.status === 'expired').length,
            expiring: products.filter((p) => p.status === 'expiring').length,
            shoppingList: products.filter((p) => p.inShoppingList).length,
        };
    });

    expiringSoon = computed(() =>
        this._products().filter((p) => p.status === 'expiring')
    );

    expired = computed(() =>
        this._products().filter((p) => p.status === 'expired')
    );

    shoppingListItems = computed(() =>
        this._products().filter((p) => p.inShoppingList)
    );

    setProducts(products: FrigoProduct[]) {
        this._products.set([...products]);
        this._loaded.set(true);
    }

    addProduct(product: FrigoProduct) {
        const curr = this._products();
        const exists = curr.some((p) => p._id === product._id);
        if (exists) {
            this.upsertProduct(product);
            return;
        }

        this._products.set([product, ...curr]);
    }

    upsertProduct(product: FrigoProduct) {
        const curr = this._products();
        const index = curr.findIndex((p) => p._id === product._id);

        if (index === -1) {
            this._products.set([product, ...curr]);
            return;
        }

        const copy = [...curr];
        copy[index] = product;
        this._products.set(copy);
    }

    removeProduct(productId: string) {
        this._products.set(this._products().filter((p) => p._id !== productId));
    }

    setSearch(value: string) {
        this._search.set(value);
    }

    setCategory(value: string) {
        this._category.set(value || 'all');
    }

    setStatus(value: FrigoStatusFilter) {
        this._status.set(value);
    }

    setShopping(value: FrigoShoppingFilter) {
        this._shopping.set(value);
    }

    resetFilters() {
        this._search.set('');
        this._category.set('all');
        this._status.set('all');
        this._shopping.set('all');
    }

    clear() {
        this._products.set([]);
        this._loaded.set(false);
        this.resetFilters();
    }
}
