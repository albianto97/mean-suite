import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type SanremoActivity = { _id?: string; type: string; message: string; createdAt: string; meta?: Record<string, unknown> };
export type SanremoEdition = { _id: string; year?: number; title?: string; artists?: any[]; nights?: any[] };

@Injectable({providedIn:'root'})
export class SanremoSocialApiService{
  private http=inject(HttpClient); private base=`${environment.apiBaseUrl}/api/sanremo/social`;
  editions(){return this.http.get<{editions:SanremoEdition[]}>(`${this.base}/editions`)}
  activity(params:any={}){return this.http.get<{activity:SanremoActivity[]}>(`${this.base}/activity`,{params})}
  snapshots(params:any={}){return this.http.get<{snapshots:any[]}>(`${this.base}/rankings/snapshots`,{params})}
  createSnapshot(payload:any){return this.http.post<{snapshot:any}>(`${this.base}/admin/rankings/snapshot`,payload)}
  react(payload:{editionId?:string; targetType:'artist'|'ranking'|'prediction'; targetId:string; reaction:'like'|'wow'|'fire'|'meh'}){
    return this.http.post<{reaction:any}>(`${this.base}/reactions`,payload);
  }
}
