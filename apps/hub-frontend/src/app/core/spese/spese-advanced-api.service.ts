import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
@Injectable({providedIn:'root'})
export class SpeseAdvancedApiService{private http=inject(HttpClient); private base=`${environment.apiBaseUrl}/api/spese/advanced`; accounts(){return this.http.get<{accounts:any[]}>(`${this.base}/accounts`)} budgets(){return this.http.get<{budgets:any[]}>(`${this.base}/budgets`)} recurring(){return this.http.get<{items:any[]}>(`${this.base}/recurring`)} forecast(){return this.http.get<{forecast:any}>(`${this.base}/forecast`)}}
