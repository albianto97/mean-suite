import {splitCents} from './spese/planning';
import {FriendsPageComponent} from './hub/friends-page/friends-page.component';
import {AreaNav} from '../areas';
import {BackButton} from '../ui/back';
import {Component,inject,signal} from '@angular/core';
import {Router,RouterLink} from '@angular/router';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {HttpClient} from '@angular/common/http';
import {environment} from '../../environments/environment';
import {AuthService} from '../core/auth/auth.service';
@Component({standalone:true,imports:[FriendsPageComponent,AreaNav,BackButton,CommonModule,FormsModule,RouterLink],templateUrl:'./family.html',styles:[`
main.studio{max-width:760px;padding:20px 16px 140px;margin:auto;overflow-wrap:anywhere}
nav,.tabs,.actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}nav{justify-content:space-between}
.tabs button,button,a{min-height:44px;padding:11px 14px;border-radius:14px;display:inline-flex;align-items:center;text-decoration:none}
.tabs .chosen,.wa{background:#96f2cf;color:#153a34}h1{font-size:30px;margin:12px 0}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}.grid label,label.tick{display:flex;align-items:center;gap:8px;min-height:44px}
input[type=checkbox]{width:20px;height:20px;accent-color:#6756df}
img{display:block;width:220px;max-width:100%;margin:12px auto;border-radius:12px}
summary{font-weight:bold;cursor:pointer;padding:8px 0}article{padding:15px 0;border-bottom:1px solid #9696bd55}article p{white-space:pre-wrap}
small{display:block;margin:6px 0}progress{width:100%}.notice{position:sticky;top:6px;background:#ffeac4;color:#442822;padding:12px;border-radius:12px;z-index:6}
`]})
export class Family{
 kind='Famiglia';
 kinds=['Famiglia','Coppia','Coinquilini','Amici','Viaggio','Squadra sportiva'];
 shares(value:number){
  const people=this.d()?.people.filter((m:any)=>m.apps.includes('spese'))||[];
  const parts=splitCents(value,people.length);
  return people.map((m:any,i:number)=>({name:m.name,amount:parts[i]/100}))
 }
 friendsOpen=false;
 http=inject(HttpClient);router=inject(Router);auth=inject(AuthService);url=environment.apiBaseUrl+'/api/family';
 d=signal<any>(null);busy=false;error='';name='';email='';selection:Record<string,boolean>={agenda:true};share:any;preview:any;
 assigned='';tab='agenda';title='';detail='';date='';amount:number|null=null;hidden='';goal=false;pick:Record<string,string>={};
 labels:Record<string,string>={agenda:'Agenda',frigo:'Frigo e lista della spesa',spese:'Spese',regali:'Regali',valigia:'Valigia',pingpong:'Ping Pong',sanremo:'Sanremo',appunti:'Appunti'};
 hints:Record<string,string>={agenda:'Appuntamenti visibili anche in Calendario.',spese:'Conto comune separato. Inserisci entrate positive e uscite negative. Gli obiettivi usano lo stesso saldo.',frigo:'Lista comune. Aggiungi un prodotto e spuntalo dopo l’acquisto.',valigia:'Usa il nome del viaggio nel titolo di ogni articolo da preparare.',regali:'Per una sorpresa seleziona chi non deve vederla.',appunti:'Scrivi solo quello che vuoi condividere. Le note personali rimangono private.',pingpong:'Elo delle partite tra componenti attuali, inclusi i risultati precedenti.',sanremo:'Crea una lega e vota il vincitore. I voti degli altri restano nascosti fino alla chiusura.'};
 group=new URLSearchParams(location.search).get('gruppo')||'';
 switchGroup(id:string){
  this.group=id;this.share=null;this.email=this.error=this.name='';this.selection={agenda:true};this.select('agenda');this.d.set(null);this.load()
 }
 get token(){return sessionStorage.getItem('familyInvite')}
 constructor(){
  const t=new URLSearchParams(location.hash.slice(1)).get('invito');
  if(t){sessionStorage.setItem('familyInvite',t);history.replaceState(null,'','/famiglia')}
  if(!this.auth.isLoggedIn()){this.router.navigateByUrl('/login');return}
  if(this.token)this.run('join',{token:this.token});else this.load()
 }
 fail=(e:any)=>{this.error=e.error?.error||e.userMessage||'Aggiorna e riprova';this.busy=false}
 load(){this.busy=true;this.http.get<any>(this.url,{params:{group:this.group}}).subscribe({next:r=>{
 this.busy=false;if(!r.allowed?.includes(this.tab))this.select(r.allowed?.[0]||'agenda');this.group=r.group||"";this.d.set(r)},error:this.fail})}
 select(k:string){this.assigned='';this.tab=k;this.title=this.detail=this.date=this.hidden='';this.goal=false;this.amount=null}
 cancel(){sessionStorage.removeItem('familyInvite');this.preview=null;this.error='';this.load()}
 run(path:string,body:any={},ask=false){
 if(this.busy||ask&&!confirm('Confermi questa operazione?'))return;
 this.busy=true;this.error='';
 this.http.post<any>(this.url+'/'+path,{...body,group:this.group}).subscribe({next:r=>{
 this.busy=false;
 if(r.group){this.group=r.group;this.name='';this.share=null;this.select('agenda')}
 if(path==='join'&&!body.confirm){this.preview=r;return}
 if(path==='join'){this.cancel();this.error='Invito accettato';return}
 if(path==='invite'){this.share={...r,wa:'https://wa.me/?text='+encodeURIComponent('Ti invito nella famiglia ALBA. Accedi con il tuo account entro 48 ore. '+r.link)};this.email=''}
 if(['cancel','close','remove'].includes(path))this.share=null;
 if(path==='add')this.select(this.tab);
 this.load()},error:this.fail})
 }
 invite(){this.run('invite',{email:this.email,apps:this.d().allowed.filter((k:string)=>this.selection[k])})}
 add(){this.run('add',{app:this.tab,assigned:this.assigned,title:this.title,detail:this.detail,date:this.date?new Date(this.date).toISOString():null,value:Math.round((this.amount||0)*100),goal:this.goal,hidden:this.hidden})}
 get rows(){
 const rows=this.d().rows.filter((r:any)=>r.app===this.tab).reverse();
 if(this.tab==='agenda'||this.tab==='frigo')rows.sort((a:any,b:any)=>Number(a.done)-Number(b.done)||(a.date||'z').localeCompare(b.date||'z'));
 return rows
}
 get balance(){return this.rows.reduce((a:number,r:any)=>a+(r.done?0:r.value),0)}
 money(n:number){return (n/100).toLocaleString('it-IT',{style:'currency',currency:'EUR'})}
 who(uid:string){return this.d().people.find((m:any)=>m.uid===uid)?.name||'Ex componente'}
 copy(){navigator.clipboard?.writeText(this.share.link).then(()=>this.error='Link copiato').catch(()=>prompt('Copia il link',this.share.link))}
}
