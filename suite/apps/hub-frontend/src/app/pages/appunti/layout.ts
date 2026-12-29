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
export class AppuntiLayout{
  project=getProjectByKey('appunti')!;
  links=[{label:'Avvisi',route:'/notifiche'},{label:'Impostazioni',route:'/appunti/settings'}];
  closeEditor(outlet:RouterOutlet){
    const page=outlet.isActivated?outlet.component:null;
    if(page && 'editing' in page)page.editing=false;
  }
}
