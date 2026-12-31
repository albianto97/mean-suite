import {AreaNav} from '../../../areas';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink,Router } from '@angular/router';
import { CalendarApiService, CalendarEvent } from '../../../core/calendar/calendar-api.service';

@Component({
  selector: 'app-calendar-page',
  standalone: true,
  imports:[AreaNav,CommonModule, RouterLink],
  templateUrl: './calendar-page.component.html',
  styleUrls: ['./calendar-page.component.css'],
})
export class CalendarPageComponent {
  private api = inject(CalendarApiService);
  events = signal<CalendarEvent[]>([]);
  router=inject(Router);
  google(e:CalendarEvent){
    const start=new Date(e.date);
    const timed=['appunti','famiglia'].includes(e.projectKey);
    const stamp=(d:Date)=>timed?d.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z':d.toLocaleDateString('sv-SE').replace(/-/g,'');
    const end=new Date(start);
    if(timed)end.setMinutes(end.getMinutes()+60);else end.setDate(end.getDate()+1);
    return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:e.title,dates:stamp(start)+'/'+stamp(end)});
  }
  destination(e:CalendarEvent){
    const target=this.router.parseUrl(e.route||'/calendario');
    if(e.projectKey==='appunti')target.queryParams['id']=e.sourceId;
    return target
  }
  loading = signal(false);

  period=0; failed=false;
  filters=['Prossimi','Oggi','7 giorni','Passati'];
  get days(){
    const today=new Date();today.setHours(0,0,0,0);
    const end=new Date(today);end.setDate(end.getDate()+7);
    const groups=new Map<number,{key:number,title:string,events:CalendarEvent[]}>();
    for(const e of this.events()){
      const d=new Date(e.date);d.setHours(0,0,0,0);
      if(this.period===3?d>=today:d<today||this.period===1&&+d!==+today||this.period===2&&d>=end)continue;
      const title=(+d===+today?'Oggi · ':'')+d.toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
      if(!groups.has(+d))groups.set(+d,{key:+d,title,events:[]});
      groups.get(+d)!.events.push(e)
    }
    return [...groups.values()].sort((a,b)=>this.period===3?b.key-a.key:a.key-b.key)
  }
  ngOnInit() { this.load(); }
  load() {
    this.loading.set(true);
    this.failed=false;
    const start=new Date(),end=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-7);
    end.setDate(end.getDate()+90);end.setHours(23,59,59,999);
    this.api.events(start.toISOString(),end.toISOString()).subscribe({ next: r => { this.events.set(r.events || []); this.loading.set(false); }, error: () => {this.failed=true;this.events.set([]);this.loading.set(false)} });
  }
}
