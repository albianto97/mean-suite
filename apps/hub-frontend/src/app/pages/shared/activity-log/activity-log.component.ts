import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HubApiService, ActivityLog } from '../../../core/hub/hub-api.service';
import { PROJECTS } from '../../../core/projects/project.config';

@Component({selector:'app-activity-log',standalone:true,imports:[CommonModule,FormsModule,DatePipe],template:`
<section class="activity card panel"><div class="head"><p class="badge">Log attività</p><h1>Azioni recenti</h1><select [(ngModel)]="projectKey" (ngModelChange)="load()"><option value="">Tutti</option><option *ngFor="let p of projects" [value]="p.key">{{p.label}}</option></select></div>
<div class="timeline"><article *ngFor="let log of logs()"><strong>{{log.message || log.action}}</strong><small>{{log.projectKey}} · {{log.email || 'utente'}} · {{log.createdAt | date:'short'}}</small></article><p class="empty" *ngIf="!logs().length">Nessuna attività tracciata.</p></div></section>`,styles:[`.activity{max-width:980px;margin:0 auto}.head{display:flex;justify-content:space-between;gap:1rem;align-items:flex-start}.head h1{margin:.2rem 0;font-size:clamp(2rem,5vw,3rem)}select{border:1px solid rgba(15,23,42,.14);border-radius:14px;padding:.7rem;background:#fff;color:#102033}.timeline{display:grid;gap:.65rem;margin-top:1rem}.timeline article{padding:1rem;border-radius:18px;background:rgba(15,23,42,.045);border:1px solid rgba(15,23,42,.08)}.timeline strong,.timeline small{display:block}.timeline small,.empty{color:var(--muted)}@media(max-width:760px){.head{flex-direction:column}}`]})
export class ActivityLogComponent implements OnInit{private api=inject(HubApiService);projects=PROJECTS;projectKey='';logs=signal<ActivityLog[]>([]);ngOnInit(){this.load();}load(){this.api.activity(this.projectKey || undefined).subscribe(r=>this.logs.set(r.logs||[]));}}
