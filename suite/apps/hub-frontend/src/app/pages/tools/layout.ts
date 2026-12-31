import {Component} from '@angular/core';
import {inject} from '@angular/core';import {ActivatedRoute,RouterOutlet} from '@angular/router';
import {TopbarComponent} from '../../ui/topbar/topbar/topbar.component';
import {getProjectByKey} from '../../core/projects/project.config';

@Component({
  standalone:true,imports:[TopbarComponent,RouterOutlet],
  template:`<div class="shell">
    <app-topbar [project]="project" [links]="links" (homeClick)="closeEditor(outlet)"/>
    <div class="content-container"><router-outlet #outlet="outlet"/></div>
  </div>`
})
export class ToolLayout{
  project=getProjectByKey(inject(ActivatedRoute).snapshot.data['key'])!;
  links=[{label:'Impostazioni',route:this.project.route+'/settings'}];
  closeEditor(outlet:RouterOutlet){
    const page=outlet.isActivated?outlet.component:null;
    if(page && 'home' in page && typeof page.home==='function')page.home();
  }
}
