import {computed,effect,inject,Injectable,signal,untracked} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';
import {environment} from '../environments/environment';
import {UserStore} from './core/auth/user-store.service';
import {ThemeService,AppTheme} from './core/preferences/theme.service';

export interface Personal {
 firstName:string;lastName:string;nickname:string;image:string;birth:string;
 greetings:boolean;theme:AppTheme;color:string;revision:number;
}
@Injectable({providedIn:'root'})
export class ProfileStore {
 readonly url=environment.apiBaseUrl+'/api/profile';
 private http=inject(HttpClient);
 private themes=inject(ThemeService);
 user=inject(UserStore).user;
 uid=computed(()=>this.user()?.sub);
 profile=signal<Personal|null>(null);
 error=signal('');
 initials=computed(()=>{
   const p=this.profile();
   return ((p?.nickname||p?.firstName||this.user()?.email||'A')[0]+(p?.lastName?.[0]||'')).toUpperCase()
 });
 constructor(){effect(()=>{const id=this.uid();untracked(()=>this.load(id))})}
 palette(){return {theme:this.themes.theme(),color:localStorage.getItem('albi.color')||'#cde7fa'}}
 async load(id=this.uid()){
   this.profile.set(null);this.error.set('');
   if(!id)return;
   try{
     let {profile}=await firstValueFrom(this.http.get<{profile:Personal|null}>(this.url));
     if(id!==this.uid())return;
     const key='albi.home.'+id;
     let old:any;
     try{old=JSON.parse(localStorage.getItem(key)||'{}')}catch{old={}}
     if(!profile){
       profile={firstName:'',lastName:'',nickname:old?.nickname||'',image:old?.image||'',birth:'',greetings:true,revision:0,...this.palette()};
       if(profile.nickname||profile.image){
         profile=await this.write(profile);
         if(id!==this.uid())return;
       }
     }
     if(old?.nickname||old?.image){
       try{localStorage.setItem(key,JSON.stringify({order:old.order||[]}))}catch{}
     }
     if(profile.theme==='custom')this.themes.custom(profile.color);
     else this.themes.setTheme(profile.theme);
     this.profile.set(profile)
   }catch{if(id===this.uid())this.error.set('Profilo non disponibile. Riprova.')}
 }
 async write(data:Personal){
   const {profile}=await firstValueFrom(this.http.put<{profile:Personal}>(this.url,data));
   return profile
 }
}
