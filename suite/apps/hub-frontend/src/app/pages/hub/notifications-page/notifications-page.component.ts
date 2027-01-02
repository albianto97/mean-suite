import {Wellbeing} from '../../../wellbeing';
import {Alerts} from '../alerts';
import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NotificationsApiService, AppNotification } from '../../../shared/notifications/notifications-api.service';
import { AuthService } from '../../../core/auth/auth.service';

@Component({selector:'app-notifications-page',standalone:true,imports:[Wellbeing,Alerts,CommonModule,FormsModule,DatePipe],templateUrl: './notifications-page.component.html',styleUrls: ['./notifications-page.component.css']})
export class NotificationsPageComponent implements OnInit{onlyNew=false;state='Caricamento…'; get unread(){return this.notifications().filter(n=>!n.read).length}
  query=''; app=''; start=''; end='';
  get filtered(){return !!(this.query.trim()||this.app||this.start||this.end)}
  get reversed(){return !!(this.start&&this.end&&this.start>this.end)}
  party(n:AppNotification){
    const path=n.meta?.route||'';
    return n.projectKey==='serate'&&/^\/serate\?lista=[a-f0-9]{24}$/.test(path)?path:''
  }
  source(n:AppNotification){
    return n.projectKey|| (n.meta?.route==='/famiglia'?'famiglia':n.meta?.route==='/regali/secret-santa'?'regali':n.meta?.route==='/profilo'?'profilo':'Suite')
  }
  get apps(){return Array.from(new Set([...this.notifications().map(n=>this.source(n)),this.app].filter(Boolean))).sort((a,b)=>a.localeCompare(b,'it'))}
  reset(){this.query=this.app=this.start=this.end=''}
  groupApp=false;
  groupLabel(n:AppNotification){return this.groupApp?this.source(n):new Date(n.createdAt).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
  get shown(){
    const clean=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const words=clean(this.query).split(/\s+/).filter(Boolean);
    return this.notifications().filter(n=>{
      if(this.reversed||(this.onlyNew&&n.read)||(this.app&&this.source(n)!==this.app))return false;
      if(this.start||this.end){
        const date=new Date(n.createdAt);
        const day=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
        if(!Number.isFinite(date.getTime())||(this.start&&day<this.start)||(this.end&&day>this.end))return false;
      }
      const text=clean(n.title+' '+n.message);
      return words.every(w=>text.includes(w))
    }).sort((a,b)=>(this.groupApp?this.source(a).localeCompare(this.source(b),'it'):0)||Date.parse(b.createdAt)-Date.parse(a.createdAt))
  }
  private api=inject(NotificationsApiService);auth=inject(AuthService);notifications=signal<AppNotification[]>([]);title='';message='';@HostListener('window:albi-note') onNote(){this.load()} ngOnInit(){this.load();}load(){this.api.list().subscribe({next:r=>{this.state='';this.notifications.set(r.notifications||[])},error:()=>this.state='Caricamento non riuscito. Riprova.'});}markAll(){this.api.markAllRead().subscribe(()=>this.load());}remove(id:string){this.api.delete(id).subscribe(()=>this.notifications.update(v=>v.filter(n=>n._id!==id)));}scan(){this.api.scan().subscribe(()=>this.load());}broadcast(){this.api.broadcast(this.title,this.message).subscribe(()=>{this.title='';this.message='';this.load();});}}
