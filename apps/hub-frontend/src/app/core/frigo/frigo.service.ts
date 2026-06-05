import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type FrigoLocation = 'frigo' | 'freezer' | 'dispensa';

export type FrigoProduct = {
    _id: string;
    name: string;
    description: string;
    quantity: number;
    minQuantity: number;
    unit: string;
    category: string;
    location: FrigoLocation;
    expiryDate: string;
    notes: string;
    inShoppingList: boolean;
    createdBy: string;
    owner?: string;
    visibility?: 'private' | 'shared';
    sharedWith?: { userId: string; email: string; role: 'viewer' | 'editor'; addedAt?: string }[];
    status: 'ok' | 'expiring' | 'expired';
    daysToExpiry: number;
    lowStock: boolean;
};

export type FrigoDashboardResponse = {
    stats: {
        total: number;
        expired: number;
        expiring: number;
        shoppingList: number;
        lowStock: number;
        mine?: number;
        shared?: number;
    };
    products: FrigoProduct[];
};

@Injectable({ providedIn: 'root' })
export class FrigoService {
    private http = inject(HttpClient);
    private base = `${environment.apiBaseUrl}/api/frigo`;

    getProducts() {
        return this.http.get<{ products: FrigoProduct[] }>(`${this.base}/products`);
    }

    getDashboard() {
        return this.http.get<FrigoDashboardResponse>(`${this.base}/dashboard`);
    }

    createProduct(payload: {
        name: string;
        description?: string;
        quantity?: number;
        minQuantity?: number;
        unit?: string;
        category?: string;
        location?: FrigoLocation;
        expiryDate: string;
        notes?: string;
        inShoppingList?: boolean;
    }) {
        return this.http.post<{ product: FrigoProduct }>(`${this.base}/products`, payload);
    }

    updateProduct(
        id: string,
        payload: Partial<{
            name: string;
            description: string;
            quantity: number;
            minQuantity: number;
            unit: string;
            category: string;
            location: FrigoLocation;
            expiryDate: string;
            notes: string;
            inShoppingList: boolean;
        }>
    ) {
        return this.http.patch<{ product: FrigoProduct }>(`${this.base}/products/${id}`, payload);
    }

    deleteProduct(id: string) {
        return this.http.delete<{ ok: true }>(`${this.base}/products/${id}`);
    }

    toggleShopping(id: string) {
        return this.http.patch<{ product: FrigoProduct }>(`${this.base}/products/${id}/toggle-shopping`, {});
    }

    shareProduct(id: string, email: string, role: 'viewer' | 'editor' = 'viewer') {
        return this.http.post<{ product?: FrigoProduct; products?: FrigoProduct[] }>(`${this.base}/products/${id}/share`, { email, role });
    }

    unshareProduct(id: string, userId: string) {
        return this.http.delete<{ product?: FrigoProduct; products?: FrigoProduct[] }>(`${this.base}/products/${id}/share/${userId}`);
    }

    addExpense(id: string, payload: { amount: number; description?: string; date?: string; notes?: string }) {
        return this.http.post<{ movement: any }>(`${this.base}/products/${id}/add-expense`, payload);
    }
}
