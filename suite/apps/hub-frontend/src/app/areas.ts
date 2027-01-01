import {Component,Input,ViewEncapsulation,inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {catalog} from './core/projects/catalog';
import {ProjectKey} from './core/projects/project.config';
import {AuthService} from './core/auth/auth.service';
import {single} from './launch';

export type Area={id:string,name:string,group:string,keys:ProjectKey[],extra?:'famiglia'|'calendario'};
export const areas:Area[]=[
 {id:'cucina',name:'Cucina',group:'Casa',keys:['frigo','ricette','lista']},
 {id:'finanze',name:'Finanze',group:'Personale',keys:['spese','abbonamenti','obiettivi']},
 {id:'casa-famiglia',name:'Persone e gruppi',group:'Casa',keys:['casa'],extra:'famiglia'},
 {id:'sala-giochi',name:'Sala giochi',group:'Giochi',keys:['segnapunti','dadi','tombola','pingpong']},
 {id:'agenda',name:'Agenda',group:'Personale',keys:['appunti'],extra:'calendario'},
 {id:'conti-amici',name:'Viaggi e conti tra amici',group:'Gruppi',keys:['valigia','dividi','prestiti']}
];
export const areaOf=(key:string)=>areas.find(a=>a.extra===key||a.keys.some(k=>k===key));
export const extraName=(a:Area)=>a.extra==='famiglia'?'Gruppi e amici':'Calendario';
export const sectionNames=(a:Area)=>[...a.keys.map(k=>catalog[k].name),...(a.extra?[extraName(a)]:[])];

@Component({standalone:true,selector:'albi-area',imports:[RouterLink],encapsulation:ViewEncapsulation.ShadowDom,
template:`@if(area;as a){
<nav [attr.aria-label]="a.name">
 <a class="parent" routerLink="/" [queryParams]="{area:a.id}">{{a.name}} ‹</a>
 @for(k of a.keys;track k){
  @if(allowed(k)){<a [routerLink]="['/',k]" [attr.aria-current]="current===k?'page':null">{{labels[k].name}}</a>}
 }
 @if(a.extra){<a [routerLink]="['/',a.extra]" [attr.aria-current]="current===a.extra?'page':null">{{extraName(a)}}</a>}
</nav>}`,
styles:[`:host{display:block;min-width:0}nav{display:flex;flex-wrap:wrap;gap:6px;max-width:880px;margin:6px auto 10px;padding:0 12px;align-items:center}
a{border-radius:16px;text-decoration:none;background:var(--suite-inset);color:var(--suite-text);padding:10px 12px;font:650 14px/1.35 system-ui}
.parent{background:transparent;text-decoration:underline;text-underline-offset:4px}
a[aria-current]{background:var(--suite-action);color:var(--suite-surface)}
a:focus-visible{outline:2px solid var(--suite-action);outline-offset:2px}`]})
export class AreaNav{
 @Input({required:true}) current='';
 labels=catalog;extraName=extraName;
 auth=inject(AuthService);
 get area(){return single?undefined:areaOf(this.current)}
 allowed(k:string){const u=this.auth.user();return u?.role==='admin'||u?.allowedProjects?.includes(k)}
}
