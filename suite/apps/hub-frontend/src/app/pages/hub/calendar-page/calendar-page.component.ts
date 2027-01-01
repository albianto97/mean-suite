import {Voice,Drafts} from '../../../voice';
import {parseItalian,groceries} from '../../../italian';
import {HttpClient} from '@angular/common/http';
import {FormsModule} from '@angular/forms';
import {environment} from '../../../../environments/environment';
import {AreaNav} from '../../../areas';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink,Router } from '@angular/router';
import { CalendarApiService, CalendarEvent } from '../../../core/calendar/calendar-api.service';

@Component({
  selector: 'app-calendar-page',
  standalone: true,
  imports:[Voice,FormsModule,AreaNav,CommonModule, RouterLink],
  templateUrl: './calendar-page.component.html',
  styleUrls: ['./calendar-page.component.css'],
})
export class CalendarPageComponent {
 dictate(text:string){
    const p=parseItalian(text);this.draft.title=(p.text||text).slice(0,200);
    const start=p.date+'T'+(p.time||'09:00'),d=new Date(Date.parse(start)+3600000);
    this.draft.start=start;this.draft.end=new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
 }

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
    for(const e of [...this.events(),...this.remote()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date))){
      const d=new Date(e.date);d.setHours(0,0,0,0);
      if(this.period===3?d>=today:d<today||this.period===1&&+d!==+today||this.period===2&&d>=end)continue;
      const title=(+d===+today?'Oggi · ':'')+d.toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
      if(!groups.has(+d))groups.set(+d,{key:+d,title,events:[]});
      groups.get(+d)!.events.push(e)
    }
    return [...groups.values()].sort((a,b)=>this.period===3?b.key-a.key:a.key-b.key)
  }
  private http=inject(HttpClient);
  private url=environment.apiBaseUrl+'/api/google-calendar';
  state={ready:false,linked:false}; draft:any; feedback=''; saving=false;
  remote=signal<CalendarEvent[]>([]);
  timer?:ReturnType<typeof setInterval>;
  ngOnDestroy(){clearInterval(this.timer)}
  ngOnInit(){
    this.load();
    const q=new URLSearchParams(location.search);
    if(q.has('state')){
      history.replaceState(null,'','/calendario');
      if(q.has('code'))this.send('callback',{state:q.get('state'),code:q.get('code')});
      else this.feedback='Collegamento annullato.';
    }
    this.timer=setInterval(()=>{if(!document.hidden&&this.state.linked&&!this.saving)this.sync()},60000);
  }
  sync(){
    const from=new Date(),to=new Date();from.setDate(from.getDate()-8);to.setDate(to.getDate()+91);
    this.http.post<{events:CalendarEvent[]}>(this.url+'/list',{from,to}).subscribe({
      next:r=>{if(this.state.linked)this.remote.set(r.events)},
      error:()=>this.feedback='Sincronizzazione sospesa. Ricollega Google.'
    })
  }
  edit(e?:any){
    const local=(d:Date)=>new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
    const start=e?new Date(e.date):new Date();
    this.draft={id:e?.sourceId,etag:e?.etag,title:e?.title||'',start:local(start),end:local(e?new Date(e.end):new Date(+start+3600000))};
    window.scrollTo(0,0);
  }
  send(action:string,body:any={}){
    if(this.saving||action==='remove'&&!confirm('Eliminare anche da Google Calendar?'))return;
    if(action==='save')body={...body,start:new Date(body.start).toISOString(),end:new Date(body.end).toISOString()};
    this.saving=true;this.feedback='';
    this.http.post<any>(this.url+'/'+action,body).subscribe({next:r=>{
      this.saving=false;
      if(r.url){location.assign(r.url);return}
      this.draft=null;this.feedback='Operazione completata';this.load();
    },error:e=>{this.saving=false;this.feedback=e.error?.error||'Riprova il collegamento.'}});
  }
  load() {
    this.http.get<typeof this.state>(this.url).subscribe(s=>{this.state=s;if(s.linked)this.sync();else this.remote.set([])});
    this.loading.set(true);
    this.failed=false;
    const start=new Date(),end=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-7);
    end.setDate(end.getDate()+90);end.setHours(23,59,59,999);
    this.api.events(start.toISOString(),end.toISOString()).subscribe({ next: r => { this.events.set(r.events || []); this.loading.set(false); }, error: () => {this.failed=true;this.events.set([]);this.loading.set(false)} });
  }
}
