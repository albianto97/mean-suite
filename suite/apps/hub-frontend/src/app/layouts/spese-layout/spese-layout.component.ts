import {Component,inject} from '@angular/core';
import {RouterOutlet} from '@angular/router';
import {TopbarComponent} from '../../ui/topbar/topbar/topbar.component';
import {SocketService} from '../../core/socket/socket.service';
import {getProjectByKey} from '../../core/projects/project.config';
import {UserStore} from '../../core/auth/user-store.service';

@Component({
 selector:'app-spese-layout',standalone:true,imports:[RouterOutlet,TopbarComponent],
 templateUrl:'./spese-layout.component.html',styleUrl:'./spese-layout.component.css'
})
export class SpeseLayoutComponent {
 private sockets=inject(SocketService);
 project=getProjectByKey('spese')!;
 user=inject(UserStore);
 private key='albi.spese.menu.'+this.user.user()?.sub;
 options=[
 ['Dashboard',''],['Movimenti','movimenti'],['Nuovo movimento','movimenti/new'],['Legenda','legenda'],
 ['Analisi','analysis'],['Patrimonio · Conti e investimenti','conti'],['Riepilogo annuale','summary'],
 ['Budget','budget'],['Budget avanzato','budget-advanced'],['Ricorrenti','ricorrenti'],['Importa','import'],
 ['Preferenze progetto','preferenze']
 ].map(([label,path])=>({label,route:'/spese'+(path?'/'+path:''),enabled:true}));
 get links(){
   return [...this.options.filter(x=>x.enabled),...(this.user.isAdmin()||this.user.allowedProjects().includes('appunti')?[{label:'Appunti',route:'/appunti'}]:[]),{label:'Impostazioni',route:'/spese/settings'}];
 }
 ngOnInit(){
   this.sockets.joinProject('spese');
   try{
     const saved=JSON.parse(localStorage.getItem(this.key)||'[]') as {route:string,enabled:boolean}[];
     const idx=(route:string)=>saved.findIndex(x=>x.route===route);
     for(const x of this.options)x.enabled=saved[idx(x.route)]?.enabled!==false;
     this.options.sort((a,b)=>(idx(a.route)<0?999:idx(a.route))-(idx(b.route)<0?999:idx(b.route)));
   }catch{}
 }
 save(){localStorage.setItem(this.key,JSON.stringify(this.options));}
 move(i:number,by:number){const [x]=this.options.splice(i,1);this.options.splice(i+by,0,x);this.save()}
 ngOnDestroy(){this.sockets.leaveProject('spese');}
}
