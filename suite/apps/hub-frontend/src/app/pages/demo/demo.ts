import {Component,ViewEncapsulation,inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {UserStore} from '../../core/auth/user-store.service';
import {generate,profiles,Example,Row} from './examples';

@Component({
  standalone:true,imports:[RouterLink],encapsulation:ViewEncapsulation.ShadowDom,
  templateUrl:'./demo.html',styleUrl:'./demo.css'
})
export class Demo {
  readonly names=profiles;
  person=[...(inject(UserStore).get()?.sub||'')].reduce((sum,c)=> (sum*8+c.charCodeAt(0))>>>0,0)%profiles.length;
  apps=generate(this.person);
  selected?:Example;
  draws=24;
  limit=12;
  change(i:number){
    const key=this.selected?.key;
    this.person=i;this.apps=generate(i);this.open(this.apps.find(a=>a.key===key));
  }
  open(app?:Example){
    this.selected=app;this.limit=12;this.draws=24;window.scrollTo(0,0);
  }
  checked(app:Example){return app.rows.filter(r=>r.done).length}
  toggle(r:Row){r.done=!r.done}
  state(app:Example,r:Row){
    return app.key==='regali'?(r.done?'Prenotato':'Disponibile'):app.key==='valigia'?(r.done?'In valigia':'Da mettere'):(r.done?'Fatto':'Da fare');
  }
}
