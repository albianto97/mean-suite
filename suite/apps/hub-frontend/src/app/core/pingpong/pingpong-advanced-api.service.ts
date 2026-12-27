import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
@Injectable({providedIn:'root'})
export class PingpongAdvancedApiService{private http=inject(HttpClient); private base=`${environment.apiBaseUrl}/api/pingpong/advanced`; stats(id:string){return this.http.get<{stats:any}>(`${this.base}/stats/${id}`)} clubs(){return this.http.get<{clubs:any[]}>(`${this.base}/clubs`)} schedule(tid:string){return this.http.get<{schedule:any[]}>(`${this.base}/schedule/${tid}`)}}
