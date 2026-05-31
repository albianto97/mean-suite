import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
@Injectable({providedIn:'root'})
export class SanremoSocialApiService{
  private http=inject(HttpClient); private base=`${environment.apiBaseUrl}/api/sanremo/social`;
  editions(){return this.http.get<{editions:any[]}>(`${this.base}/editions`)}
  activity(){return this.http.get<{activity:any[]}>(`${this.base}/activity`)}
  snapshots(params:any={}){return this.http.get<{snapshots:any[]}>(`${this.base}/rankings/snapshots`,{params})}
  createSnapshot(payload:any){return this.http.post<{snapshot:any}>(`${this.base}/admin/rankings/snapshot`,payload)}
}
