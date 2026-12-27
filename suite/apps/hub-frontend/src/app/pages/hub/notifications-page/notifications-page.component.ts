import {Alerts} from '../alerts';
import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NotificationsApiService, AppNotification } from '../../../shared/notifications/notifications-api.service';
import { AuthService } from '../../../core/auth/auth.service';

@Component({selector:'app-notifications-page',standalone:true,imports:[Alerts,CommonModule,FormsModule,DatePipe],templateUrl: './notifications-page.component.html',styleUrls: ['./notifications-page.component.css']})
export class NotificationsPageComponent implements OnInit{private api=inject(NotificationsApiService);auth=inject(AuthService);notifications=signal<AppNotification[]>([]);title='';message='';@HostListener('window:albi-note') onNote(){this.load()} ngOnInit(){this.load();}load(){this.api.list().subscribe(r=>this.notifications.set(r.notifications||[]));}markAll(){this.api.markAllRead().subscribe(()=>this.load());}remove(id:string){this.api.delete(id).subscribe(()=>this.notifications.update(v=>v.filter(n=>n._id!==id)));}scan(){this.api.scan().subscribe(()=>this.load());}broadcast(){this.api.broadcast(this.title,this.message).subscribe(()=>{this.title='';this.message='';this.load();});}}
