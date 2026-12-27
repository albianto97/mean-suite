import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {environment} from "../../../environments/environment";
import {RegaliReservation} from "./regali-models";


@Injectable({ providedIn: 'root' })
export class RegaliReservationService {
    private http = inject(HttpClient);
    private apiUrl = `${environment.apiBaseUrl}/api/regali/reservations`;

    getMyReservations(): Observable<RegaliReservation> {
        return this.http.get<RegaliReservation>(`${this.apiUrl}/my`);
    }

    addProduct(productId: string): Observable<any> {
        return this.http.post(`${this.apiUrl}/add/${productId}`, {});
    }

    removeProduct(productId: string): Observable<any> {
        return this.http.delete(`${this.apiUrl}/remove/${productId}`);
    }

    markPurchased(productId: string, amount: number, description?: string): Observable<any> {
        return this.http.patch(`${this.apiUrl}/purchase/${productId}`, { amount, description });
    }

    clearReservations(): Observable<any> {
        return this.http.delete(`${this.apiUrl}/clear`);
    }
}