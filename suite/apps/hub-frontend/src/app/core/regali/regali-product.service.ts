import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {environment} from "../../../environments/environment";
import {RegaliProduct, RegaliProductsResponse} from "./regali-models";


@Injectable({ providedIn: 'root' })
export class RegaliProductService {
    private http = inject(HttpClient);
    private apiUrl = `${environment.apiBaseUrl}/api/regali/products`;

    getProducts(page = 1, limit = 6): Observable<RegaliProductsResponse> {
        return this.http.get<RegaliProductsResponse>(`${this.apiUrl}?page=${page}&limit=${limit}`);
    }

    getProduct(id: string): Observable<RegaliProduct> {
        return this.http.get<RegaliProduct>(`${this.apiUrl}/${id}`);
    }

    createProduct(product: RegaliProduct): Observable<RegaliProduct> {
        return this.http.post<RegaliProduct>(this.apiUrl, product);
    }

    updateProduct(id: string, product: RegaliProduct): Observable<RegaliProduct> {
        return this.http.put<RegaliProduct>(`${this.apiUrl}/${id}`, product);
    }

    deleteProduct(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

    updateQuantity(id: string, stock: number): Observable<RegaliProduct> {
        return this.http.patch<RegaliProduct>(`${this.apiUrl}/${id}/quantity`, { stock });
    }
}