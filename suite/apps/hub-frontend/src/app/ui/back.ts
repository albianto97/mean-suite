import {Component, Injectable, inject} from '@angular/core';
import {Location} from '@angular/common';
import {NavigationEnd, NavigationStart, Router} from '@angular/router';
import {PROJECTS} from '../core/projects/project.config';

@Injectable({providedIn:'root'})
export class SuiteHistory {
  readonly router=inject(Router);
  private location=inject(Location);
  // Only trust entries observed inside this Angular session.
  private entries:number[]=[];
  private restored?:number;
  constructor(){
    this.router.events.subscribe(event=>{
      if(event instanceof NavigationStart) this.restored=event.restoredState?.navigationId;
      if(!(event instanceof NavigationEnd)) return;
      const path=event.urlAfterRedirects.split(/[?#]/)[0];
      if(['/','/login','/register','/errore'].includes(path)) this.entries=[];
      else if(this.restored!==undefined){
        const index=this.entries.indexOf(this.restored);
        this.entries=index<0?[]:this.entries.slice(0,index);
      }else if(this.router.getCurrentNavigation()?.extras.replaceUrl) this.entries.pop();
      if(!['/login','/register','/errore'].includes(path))this.entries.push(event.id);
    });
  }
  get path(){return this.router.url.split(/[?#]/)[0]}
  back(){
    if(this.entries.length>1){this.location.back();return;}
    const project=PROJECTS.find(p=>this.path.startsWith(p.route+'/'));
    const fallback=this.path==='/regali/eventi'?'/':this.path==='/admin/users'?'/admin/dashboard':project?.route || '/';
    void this.router.navigateByUrl(fallback,{replaceUrl:true});
  }
}

@Component({
  selector:'albi-back',standalone:true,
  template:`@if(history.path!=='/'){
    <button type="button" aria-label="Indietro" title="Indietro" (click)="history.back()">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
      <span>Indietro</span>
    </button>
  }`,
  styles:[`:host:empty{display:none}button{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;min-width:44px;padding:8px 12px;border:1px solid var(--edge-line);color:var(--fg);background:var(--sheet);border-radius:15px;font-weight:750;cursor:pointer}
  button:hover,button:focus-visible{outline:2px solid var(--gold)}@media(max-width:600px){:host(.compact) span{display:none}:host(.compact) button{padding:6px}}`]
})
export class BackButton { readonly history=inject(SuiteHistory); }
