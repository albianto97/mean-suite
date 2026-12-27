import { Injectable, computed, signal } from '@angular/core';
import { FrigoLocation, FrigoProduct } from './frigo.service';

type FrigoStats = {
    total: number;
    expired: number;
    expiring: number;
    shoppingList: number;
    lowStock: number;
};

export type FrigoStatusFilter = 'all' | 'ok' | 'expiring' | 'expired';
export type FrigoShoppingFilter = 'all' | 'only-shopping' | 'not-shopping';
export type FrigoSort =
    | 'expiry-asc'
    | 'expiry-desc'
    | 'name-asc'
    | 'name-desc'
    | 'category-asc'
    | 'location-asc';

@Injectable({ providedIn: 'root' })
export class FrigoStore {
    private _products = signal<FrigoProduct[]>([]);
    private _loaded = signal(false);

    private _search = signal('');
    private _category = signal('all');
    private _status = signal<FrigoStatusFilter>('all');
    private _shopping = signal<FrigoShoppingFilter>('all');
    private _location = signal<'all' | FrigoLocation>('all');
    private _sort = signal<FrigoSort>('expiry-asc');

    products = computed(() => this._products());
    loaded = computed(() => this._loaded());

    search = computed(() => this._search());
    category = computed(() => this._category());
    status = computed(() => this._status());
    shopping = computed(() => this._shopping());
    location = computed(() => this._location());
    sort = computed(() => this._sort());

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
        const location = this._location();
        const sort = this._sort();

        if (search) {
            items = items.filter((p) => {
                const haystack = [
                    p.name,
                    p.description,
                    p.category,
                    p.notes,
                    p.location,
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

        if (location !== 'all') {
            items = items.filter((p) => p.location === location);
        }

        items.sort((a, b) => {
            switch (sort) {
                case 'expiry-asc':
                    return new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime();
                case 'expiry-desc':
                    return new Date(b.expiryDate).getTime() - new Date(a.expiryDate).getTime();
                case 'name-asc':
                    return a.name.localeCompare(b.name);
                case 'name-desc':
                    return b.name.localeCompare(a.name);
                case 'category-asc':
                    return (a.category || '').localeCompare(b.category || '');
                case 'location-asc':
                    return a.location.localeCompare(b.location);
                default:
                    return 0;
            }
        });

        return items;
    });

    stats = computed<FrigoStats>(() => {
        const products = this._products();
        return {
            total: products.length,
            expired: products.filter((p) => p.status === 'expired').length,
            expiring: products.filter((p) => p.status === 'expiring').length,
            shoppingList: products.filter((p) => p.inShoppingList).length,
            lowStock: products.filter((p) => p.lowStock).length,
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

    lowStockItems = computed(() =>
        this._products().filter((p) => p.lowStock)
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

    setLocation(value: 'all' | FrigoLocation) {
        this._location.set(value);
    }

    setSort(value: FrigoSort) {
        this._sort.set(value);
    }

    resetFilters() {
        this._search.set('');
        this._category.set('all');
        this._status.set('all');
        this._shopping.set('all');
        this._location.set('all');
        this._sort.set('expiry-asc');
    }

    clear() {
        this._products.set([]);
        this._loaded.set(false);
        this.resetFilters();
    }
}
