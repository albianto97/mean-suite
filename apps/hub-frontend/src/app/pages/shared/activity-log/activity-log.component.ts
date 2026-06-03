import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HubApiService, ActivityLog } from '../../../core/hub/hub-api.service';
import { PROJECTS } from '../../../core/projects/project.config';

@Component({
  selector:'app-activity-log',
  standalone:true,
  imports:[CommonModule,FormsModule,DatePipe],
  template:`
    <section class="activity card panel">
      <div class="head">
        <div>
          <p class="badge">Centro attività</p>
          <h1>Timeline operativa</h1>
          <p class="small">Una cronologia leggibile di creazioni, modifiche ed eliminazioni su tutti i progetti.</p>
        </div>
        <select [(ngModel)]="projectKey" (ngModelChange)="load()">
          <option value="">Tutti i progetti</option>
          <option *ngFor="let p of projects" [value]="p.key">{{p.label}}</option>
        </select>
      </div>

      <div class="summary albi-stat-grid">
        <div class="albi-stat"><strong>{{ logs().length }}</strong><span>Azioni</span><small>Risultati caricati</small></div>
        <div class="albi-stat"><strong>{{ createCount() }}</strong><span>Create</span><small>Nuovi record</small></div>
        <div class="albi-stat"><strong>{{ updateCount() }}</strong><span>Modifiche</span><small>Aggiornamenti</small></div>
        <div class="albi-stat"><strong>{{ deleteCount() }}</strong><span>Delete</span><small>Rimozioni</small></div>
      </div>

      <div class="timeline">
        <article *ngFor="let log of logs()" [attr.data-project]="log.projectKey">
          <div class="dot"></div>
          <div class="body">
            <strong>{{log.message || readableAction(log.action)}}</strong>
            <small>{{projectLabel(log.projectKey)}} · {{log.email || 'utente'}} · {{log.createdAt | date:'short'}}</small>
          </div>
        </article>
        <p class="empty" *ngIf="!logs().length">Nessuna attività tracciata.</p>
      </div>
    </section>
  `,
  styles:[`
    .activity{max-width:1040px;margin:0 auto}.head{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start}.head h1{margin:.2rem 0;font-size:clamp(2rem,5vw,3.3rem)}select{border:1px solid var(--field-border);border-radius:14px;padding:.7rem;background:var(--field-bg);color:var(--field-text)}.summary{margin:1rem 0}.timeline{display:grid;gap:0;margin-top:1rem}.timeline article{position:relative;display:grid;grid-template-columns:30px 1fr;gap:.85rem;padding:.4rem 0 1rem}.timeline article:not(:last-child)::before{content:'';position:absolute;left:14px;top:30px;bottom:0;width:2px;background:var(--border)}.dot{width:16px;height:16px;border-radius:999px;margin:8px auto 0;background:var(--project-accent,var(--accent));box-shadow:0 0 0 5px color-mix(in srgb,var(--project-accent,var(--accent)) 18%,transparent)}.body{padding:1rem;border-radius:18px;background:var(--surface-white);color:var(--text-on-white);border:1px solid var(--border-soft)}.body strong,.body small{display:block}.body small,.empty{color:var(--muted-on-white);margin-top:.35rem}.timeline article[data-project='sanremo']{--project-accent:#7c5cff}.timeline article[data-project='regali']{--project-accent:#ec4899}.timeline article[data-project='spese']{--project-accent:#3b82f6}.timeline article[data-project='pingpong']{--project-accent:#f59e0b}.timeline article[data-project='frigo']{--project-accent:#ef4444}.timeline article[data-project='valigia']{--project-accent:#eab308}@media(max-width:760px){.head{flex-direction:column}.timeline article{grid-template-columns:22px 1fr}.timeline article:not(:last-child)::before{left:10px}.dot{width:12px;height:12px}}
  `]
})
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
