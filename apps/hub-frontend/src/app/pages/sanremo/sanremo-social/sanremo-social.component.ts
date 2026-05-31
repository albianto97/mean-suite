import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SanremoSocialApiService } from '../../../core/sanremo/sanremo-social-api.service';
import { RealtimeService } from '../../../shared/realtime/realtime.service';

@Component({ selector:'app-sanremo-social', standalone:true, imports:[CommonModule], template:`
<section class="page"><h1>Sanremo Social</h1><article *ngFor="let a of activity()"><strong>{{a.type}}</strong><p>{{a.message}}</p><small>{{a.createdAt | date:'short'}}</small></article></section>
`, styles:[`.page{max-width:900px;margin:24px auto}article{padding:14px;border:1px solid rgba(255,255,255,.12);border-radius:16px;margin-bottom:10px}`] })
export class SanremoSocialComponent implements OnInit{
  private api=inject(SanremoSocialApiService); private rt=inject(RealtimeService); activity=signal<any[]>([]);
  ngOnInit(){ this.api.activity().subscribe(r=>this.activity.set(r.activity)); this.rt.joinProject('sanremo'); this.rt.on('sanremo:activity', a=>this.activity.update(x=>[a,...x])); }
}
