import {Component} from '@angular/core';
import {RouterOutlet} from '@angular/router';
import {TopbarComponent} from '../../ui/topbar/topbar/topbar.component';
import {getProjectByKey} from '../../core/projects/project.config';

@Component({
  standalone:true,imports:[TopbarComponent,RouterOutlet],
  template:`<div class="shell">
    <app-topbar [project]="project" [links]="links" (homeClick)="closeEditor(outlet)"/>
    <div class="content-container"><router-outlet #outlet="outlet"/></div>
  </div>`
})
export class ScoreLayout{
  project=getProjectByKey('segnapunti')!;
  links=[{label:'Impostazioni',route:'/segnapunti/settings'}];
  closeEditor(outlet:RouterOutlet){
    const page=outlet.isActivated?outlet.component:null;
    if(page && 'home' in page && typeof page.home==='function')page.home();
  }
}
