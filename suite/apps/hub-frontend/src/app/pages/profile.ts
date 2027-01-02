import {Ease} from '../ease';
import {catalog} from '../core/projects/catalog';
import {Component,computed,inject,signal,ViewEncapsulation} from '@angular/core';
import {RouterLink} from '@angular/router';
import {FormsModule} from '@angular/forms';
import {HttpClient} from '@angular/common/http';
import {ProfileStore,Personal} from '../profile-store';
import {Colors} from '../core/preferences/theme.service';

interface Summary {
 groups:{id:string;name:string;own:boolean}[];
 trophies:string[];
 ping:{matches:number;wins:number;rating:number}|null;
 games:{total:number;tournaments:number;last?:string}|null;
 festival:{votes:number;year?:number;score?:number}|null;
}

@Component({standalone:true,imports:[FormsModule,RouterLink,Colors],encapsulation:ViewEncapsulation.ShadowDom,
template:`
<main class="profile-page">
<a routerLink="/">← Home della suite</a>
<h1>Il mio profilo</h1>
@if(store.error()){<p role="alert">{{store.error()}}</p><button (click)="store.load()">Riprova</button>}
@else if(draft();as p){
<div class="grid">
<section>
<form (ngSubmit)="save(p)" (input)="status.set('')">
<fieldset [disabled]="busy()">
<div class="intro">
<div class="avatar">@if(p.image){<img [src]="p.image" alt="Foto profilo">}@else{ {{store.initials()}} }</div>
<div><strong>{{p.nickname||p.firstName||'Il tuo account'}}</strong><small>{{store.user()?.email}}</small>
<input hidden #file type="file" accept="image/*" (change)="photo(file,p)">
<button type="button" (click)="file.click()">{{p.image?'Cambia':'Aggiungi'}} foto</button>
@if(p.image){<button type="button" (click)="p.image='';status.set('')">Rimuovi</button>}
</div></div>
<details><summary>Scegli un avatar</summary>
@for(face of ['🌞','🦊','🐼','🐱','🐧','🦁','🐝','🐙'];track face){<button type="button" (click)="avatar(face,p)">{{face}}</button>}</details>
<div class="pair">
<label>Nome<input maxlength="48" name="first" [(ngModel)]="p.firstName" autocomplete="given-name"></label>
<label>Cognome<input maxlength="48" name="last" [(ngModel)]="p.lastName" autocomplete="family-name"></label>
</div>
<label>Soprannome<input name="nickname" maxlength="32" [(ngModel)]="p.nickname" placeholder="Come vuoi essere chiamato?"></label>
<label>Data di nascita<input name="birth" type="date" min="1900-01-01" [max]="today" [(ngModel)]="p.birth"></label>
<small>La data completa è privata. Puoi condividere giorno e mese dal Centro notifiche.</small>
<label class="check"><input type="checkbox" name="greetings" [(ngModel)]="p.greetings"> Ricevi gli auguri il giorno del compleanno</label>
<h2>Aspetto</h2><albi-colors/>
<small>Salva il profilo per ritrovare questo tema quando accedi da un altro dispositivo.</small>
<button class="save" type="submit">{{busy()?'Attendi…':'Salva profilo'}}</button>
</fieldset>
<div role="status">{{status()}}</div>
@if(conflict()){<button type="button" (click)="reload()">Scarta le modifiche e ricarica</button>}
</form>
</section>
<div>
<section><h2>La tua home</h2>
<small>Preferenze di questo dispositivo, salvate subito.</small>
@for(mode of ease.modes;track mode){<button class="mode" [attr.aria-pressed]="mode===ease.state().mode" (click)="ease.selectMode(mode)">{{mode}}<small>{{mode==='Essenziale'?'Preferiti e app':mode==='Personale'?'Anche azioni rapide e giornata':'Anche avvisi e app più usate'}}</small></button>}
<label class="check"><input type="checkbox" [checked]="ease.state().compact" (change)="ease.update({compact:!ease.state().compact})"> Vista compatta</label>
<details><summary>Utilizzo su questo dispositivo</summary>
@for(v of usage();track v.key){<div class="row">{{v.name}} <b>{{v.count}} aperture</b></div>}@empty{<p>Apri la prima app per iniziare.</p>}
</details></section>
<section><h2>Famiglie e gruppi</h2>
@for(g of summary()?.groups;track g.id){
<a class="row" routerLink="/famiglia" [queryParams]="{gruppo:g.id}">{{g.name}} <small>{{g.own?'Creatore':'Membro'}} →</small></a>
}
<a class="row" routerLink="/famiglia">Gestisci gruppi e inviti →</a>
</section>
<section><h2>Giochi e risultati</h2>
@if(summary();as s){
@if(s.ping;as a){<b>Ping Pong</b><p>{{a.wins}} vittorie su {{a.matches}} partite · Rating {{a.rating}}</p>}
@if(s.games;as a){<b>Segnapunti</b><p>Partite salvate · {{a.total}}<br>Tornei · {{a.tournaments}} @if(a.last){<br>Ultimo gioco · {{a.last}}}</p>}
@if(s.festival;as a){<b>Sanremo</b><p>Voti espressi · {{a.votes}} @if(a.year){<br>Pronostici {{a.year}} · {{a.score??0}} punti}</p>}
<h2>Trofei</h2>
@for(t of s.trophies;track t){<span>🏆 {{t}}</span>}@empty{<small>Qui troverai i traguardi raggiunti nei giochi.</small>}
}@else if(failed()){Gruppi e risultati non disponibili. <button (click)="load()">Riprova</button>}@else{Caricamento…}
</section>
<section><h2>Privacy</h2><small>Esporta profilo, preferenze, appunti, movimenti, budget, ricorrenze, prodotti del frigo, viaggi, desideri, eventi regalo, profilo sportivo, pronostici, tombole, raccolte e partite di tua proprietà in JSON. Sono esclusi gli allegati e i moduli non elencati. Conserva la copia in un luogo sicuro.</small><button (click)="download()">Esporta dati personali</button><small role="status">{{exportStatus()}}</small></section>
<section><h2>Gestione account</h2>
@if(store.user()?.role==='admin'){
 <p>Richieste di cancellazione da gestire manualmente</p>
 @for(r of removals;track r.email){<p>{{r.email}} · {{r.requested.slice(0,10)}}</p>}@empty{<small>Nessuna richiesta in attesa.</small>}
}@else if(requested){
 <p>Richiesta inoltrata. Il tuo account è ancora attivo.</p><button (click)="remove(true)">Ritira richiesta</button>
}@else{
 <details><summary>Richiedi cancellazione</summary><p>L’amministratore dovrà esaminare la richiesta. L’account resta attivo fino alla cancellazione manuale. Scrivi ELIMINA per procedere.</p>
 <input aria-label="Conferma richiesta" [(ngModel)]="phrase" [ngModelOptions]="{standalone:true}"><button [disabled]="phrase!=='ELIMINA'" (click)="remove(false)">Invia richiesta</button></details>
}
<small role="status">{{removalError}}</small></section>
<section><h2>Account</h2><a class="row" routerLink="/activity">Cronologia attività →</a><a class="row" routerLink="/amici">Amici →</a><a class="row" routerLink="/notifiche">Avvisi, orari e compleanni →</a>
<a class="row" routerLink="/sicurezza">Sicurezza e dispositivi collegati →</a></section>
</div></div>
}@else{Caricamento del profilo…}
</main>`,
styles:[`
.mode{display:block;width:100%;margin:8px 0;text-align:left;border:2px solid transparent}
.mode[aria-pressed=true]{border-color:var(--suite-action)}
summary{cursor:pointer;font-weight:650;margin:12px 0}

*{box-sizing:border-box}main{max-width:900px;margin:auto;padding:20px 4px 80px;color:var(--suite-text);overflow-wrap:anywhere}
h1{font-size:clamp(2rem,5vw,3rem);letter-spacing:-.04em;margin:16px 0}
.grid{display:grid;gap:16px;align-items:start}section{border:1px solid color-mix(in srgb,var(--suite-text) 12%,transparent);border-radius:22px;padding:clamp(16px,3vw,26px);background:var(--suite-surface)}
section+section{margin-top:16px}fieldset{border:0;min-width:0;margin:0;padding:0}
.intro,.pair,.check,.row{display:flex;align-items:center;gap:12px}
.avatar{display:grid;place-items:center;overflow:hidden;flex:none;width:74px;height:74px;background:var(--suite-inset);font-weight:bold;font-size:26px;border-radius:50%}img{width:100%}
strong{font-size:1.35rem}small,p{display:block;color:var(--suite-soft);line-height:1.5;margin:5px 0 12px}
label,h2{display:block;margin:18px 0 8px;font-weight:650}h2{font-size:1.22rem}h2:first-child{margin-top:0}
input:not([type=checkbox],[hidden]),button,span{display:block;font:inherit;color:inherit;background:var(--suite-inset);border:none;border-radius:14px;padding:13px;width:100%;margin-top:7px;min-width:0}
input[type=checkbox]{width:20px;height:20px;flex:none}input[type=date]{color-scheme:light} :host-context([data-theme=dark]) input{color-scheme:dark}
.pair label{flex:1;min-width:0;margin-bottom:0}
button,a{cursor:pointer;color:var(--suite-action);font-weight:700;text-decoration:none}
button{display:inline-block;width:auto;margin:2px 6px 4px 0;font-size:.9rem;padding:11px}
.save{background:var(--suite-text);color:var(--suite-surface);width:100%;font-size:1rem;padding:15px;margin-top:8px}
.row{justify-content:space-between;padding:12px 0}.row small{margin:0;white-space:nowrap}
@media(min-width:740px){.grid{grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}}
`]})
export class Profile{
 ease=inject(Ease);
 usage=computed(()=>Object.entries(this.ease.state().visits).filter(([k])=>Object.hasOwn(catalog,k)).map(([key,count])=>({key,count,name:catalog[key as keyof typeof catalog].name})).sort((a,b)=>b.count-a.count).slice(0,6));
 avatar(face:string,p:Personal){
   const c=document.createElement('canvas');c.width=c.height=160;const ctx=c.getContext('2d')!;
   ctx.fillStyle='#ffe9ba';ctx.fillRect(0,0,160,160);ctx.font='100px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(face,80,81);
   p.image=c.toDataURL('image/jpeg',.9);this.status.set('Salva il profilo per confermare l’avatar.')
 }
 exportStatus=signal("");
 download(){this.http.get(this.store.url.replace(/profile$/,"wellbeing/export"),{responseType:"blob"}).subscribe({next:b=>{const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="ALBA-personale.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);this.exportStatus.set("Download avviato.")},error:()=>this.exportStatus.set("Esportazione non riuscita.")})}
 store=inject(ProfileStore);
 draft=computed(()=>{const p=this.store.profile();return p?{...p}:null});
 today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'});
 summary=signal<Summary|null>(null);
 failed=signal(false);
 busy=signal(false);
 conflict=signal(false);
 status=signal('');
 private http=inject(HttpClient);
 phrase='';requested='';removalError='';removals:{email:string,requested:string}[]=[];
 get removalUrl(){return this.store.url.replace(/profile$/,'wellbeing/removal')}
 checkRemoval(){
   this.http.get<{requested?:string,queue:Profile['removals']}>(this.removalUrl).subscribe({
     next:r=>{this.removalError='';this.requested=r.requested||'';this.removals=r.queue},
     error:()=>this.removalError='Stato della richiesta non disponibile.'
   })
 }
 remove(cancel:boolean){
   this.http.post(this.removalUrl,{cancel,confirm:this.phrase}).subscribe({
     next:()=>{this.phrase='';this.checkRemoval()},error:()=>this.removalError='Operazione non riuscita.'
   })
 }
 constructor(){this.load();this.checkRemoval()}
 load(){
   this.failed.set(false);
   this.http.get<Summary>(this.store.url+'/summary').subscribe({next:s=>this.summary.set(s),error:()=>this.failed.set(true)})
 }
 reload(){this.status.set('');this.conflict.set(false);void this.store.load()}
 async save(p:Personal){
   if(this.busy())return;
   const uid=this.store.uid();
   this.busy.set(true);
   try{
     const updated=await this.store.write({...p,birth:p.birth||'',...this.store.palette()});
     if(this.store.uid()!==uid)return;
     this.store.profile.set(updated);
     this.status.set('Profilo salvato.');
   }catch(e:any){
     this.conflict.set(e.status===409);
     this.status.set(this.conflict()?'Il profilo è cambiato su un altro dispositivo.':e.error?.error||'Salvataggio non riuscito. Riprova.')
   }finally{this.busy.set(false)}
 }
 async photo(input:HTMLInputElement,p:Personal){
   const f=input.files?.[0];if(!f)return;
   this.busy.set(true);this.status.set('');
   try{
     if(f.size>12000000)throw Error();
     const img=await createImageBitmap(f),size=Math.min(img.width,img.height);
     const c=document.createElement('canvas');c.width=c.height=240;
     c.getContext('2d')!.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,240,240);
     img.close();p.image=c.toDataURL('image/jpeg',.82)
   }catch{this.status.set('Scegli una foto valida fino a 12 MB.')}finally{input.value='';this.busy.set(false)}
 }
}
