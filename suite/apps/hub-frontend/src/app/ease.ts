import {Injectable,inject,signal,effect,untracked} from '@angular/core';
import {UserStore} from './core/auth/user-store.service';
import {Router,NavigationEnd} from '@angular/router';
import {PROJECTS} from './core/projects/project.config';
export type HomeMode='Essenziale'|'Personale'|'Completa';
const defaults={mode:'Essenziale' as HomeMode,compact:false,simple:true,onlyStars:false,visits:{} as Record<string,number>,large:false,privacy:false,hidden:[] as string[],quick:['spese','appunti','lista'],recent:[] as string[]};
@Injectable({providedIn:'root'})
export class Ease{
 user=inject(UserStore).user;
 state=signal({...defaults});
 key='';
 constructor(){
   effect(()=>{
    const id=this.user()?.sub;
    untracked(()=>{
      const k=id?'albi.ease.'+id:'';
      if(k===this.key)return;
      this.key=k;
      let s={...defaults};
      try{
       const saved=k&&localStorage.getItem(k);
       if(saved){
         const old=JSON.parse(saved);
         s={...s,...old,mode:old.mode??(old.simple?'Essenziale':'Completa')};
         s.simple=s.mode==='Essenziale';
       }else if(id&&localStorage.getItem('albi.home.'+id))s={...s,simple:false,mode:'Completa'}
      }catch{}
      this.state.set(s);this.apply()
    })
   });
   inject(Router).events.subscribe(e=>{
    if(!(e instanceof NavigationEnd)||!this.user()||this.key!=='albi.ease.'+this.user()?.sub)return;
    const k=e.urlAfterRedirects.split(/[?#]/)[0].split('/')[1];
    if(PROJECTS.some(p=>p.key===k))this.update({visits:{...this.state().visits,[k]:(this.state().visits[k]||0)+1},recent:[k,...this.state().recent.filter(x=>x!==k)].slice(0,4)})
   })
 }
 readonly modes:HomeMode[]=['Essenziale','Personale','Completa'];
 selectMode(mode:HomeMode){this.update({mode,simple:mode==='Essenziale'})}
 apply(){
   document.documentElement.classList.toggle('alba-compact',this.state().compact);
   document.documentElement.classList.toggle('albi-big',this.state().large);
   document.documentElement.classList.toggle('albi-private',this.state().privacy);
 }
 update(p:Partial<typeof defaults>){
   this.state.update(s=>({...s,...p}));this.apply();
   if(this.key)try{localStorage.setItem(this.key,JSON.stringify(this.state()))}catch{}
 }
 flip(field:'quick'|'hidden',key:string){
   const values=this.state()[field];
   this.update({[field]:values.includes(key)?values.filter(k=>k!==key):[...values,key]})
 }
}
