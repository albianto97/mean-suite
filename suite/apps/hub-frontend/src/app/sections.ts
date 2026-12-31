import {keys} from './pages/tools/data';
import {Injectable,inject,signal} from '@angular/core';
import {UserStore} from './core/auth/user-store.service';
type Item={route:string,label:string};
@Injectable({providedIn:'root'})
export class Sections{
 private user=inject(UserStore);
 private key(app:string){return 'albi.sections.'+this.user.user()?.sub+'.'+app}
 private revision=signal(0);
 private links=new Map<string,Item[]>();
 register(app:string,links:Item[]){
   this.links.set(app,links.filter(x=>!x.route.endsWith('/settings')&&!x.route.endsWith('/settings-ui')));
 }
 items(app:string){
   if(keys.some(k=>k===app))return [{route:'Riepilogo',label:'Riepilogo'}];
   if(app==='segnapunti')return ['Storico','Statistiche','Tornei'].map(label=>({label,route:label}));
   if(app==='appunti')return ['In agenda','Scaduti','Conclusi','Tutti'].map(label=>({label,route:label}));
   const items=this.links.get(app)||[];
   return app==='tombola'?[...items,{label:'Richiama cartella',route:'cards'},{label:'Tabellone',route:'board'}]:items;
 }
 hidden(app:string):string[]{
   this.revision();
   try{const a=JSON.parse(localStorage.getItem(this.key(app))||'[]');return Array.isArray(a)?a:[]}catch{return []}
 }
 show(app:string,path:string){return !this.hidden(app).includes(path)}
 toggle(app:string,path:string){
   const next=new Set(this.hidden(app));
   if(!next.delete(path))next.add(path);
   localStorage.setItem(this.key(app),JSON.stringify([...next]));
   this.revision.update(n=>n+1);
 }
}
