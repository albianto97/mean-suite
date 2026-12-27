import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HubApiService, ActivityLog } from '../../../core/hub/hub-api.service';
import { PROJECTS } from '../../../core/projects/project.config';

@Component({
  selector:'app-activity-log',
  standalone:true,
  imports:[CommonModule,FormsModule,DatePipe],
  templateUrl: './activity-log.component.html',
  styleUrls: ['./activity-log.component.css']})
export class ActivityLogComponent implements OnInit {
  private api=inject(HubApiService);
  projects=PROJECTS;
  projectKey='';
  logs=signal<ActivityLog[]>([]);
  createCount=computed(()=>this.logs().filter(l=>String(l.action).includes('create')).length);
  updateCount=computed(()=>this.logs().filter(l=>String(l.action).includes('update')).length);
  deleteCount=computed(()=>this.logs().filter(l=>String(l.action).includes('delete')).length);
  ngOnInit(){this.load();}
  load(){this.api.activity(this.projectKey || undefined).subscribe(r=>this.logs.set(r.logs||[]));}
  projectLabel(key:string){return this.projects.find(p=>p.key===key)?.label || key || 'Hub';}
  readableAction(action:string){return action === 'create' ? 'Creazione record' : action === 'update' ? 'Modifica record' : action === 'delete' ? 'Eliminazione record' : action;}
}
