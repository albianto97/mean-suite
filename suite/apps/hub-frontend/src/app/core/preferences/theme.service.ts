import {Component, Injectable, ViewEncapsulation, inject, signal} from '@angular/core';

// Background, surface, inset, foreground, secondary text, accent
const palettes = {
 system:['Sistema','#667085','#fff','#fff','#fff','#fff','#fff'],
 custom:['Personale','#cde7fa','#fff','#fff','#000','#000','#000'],
 dark:['Antracite','#0e0e10','#1e1e21','#303034','#fafafa','#bfc1cb','#88beff'],
 light:['Ghiaccio','#edf2fa','#ffffff','#e3eaf5','#10203a','#475972','#004fb6'],
 orange:['Arancione','#ff993f','#fff3e5','#ffdcb5','#191006','#593517','#883000'],
 green:['Verde','#62ce8a','#effff3','#c7f1d4','#071b0f','#26583b','#005235'],
 yellow:['Giallo','#ffda43','#fffbe7','#ffefab','#161306','#51440d','#664200'],
 blue:['Oceano','#062a42','#113d56','#1e516b','#f4fcff','#b9dfef','#87e7ff'],
 purple:['Viola','#191333','#322853','#493a73','#fffaff','#ddd4ff','#ffdb71']
};
export type AppTheme=keyof typeof palettes;
@Injectable({providedIn:'root'})
export class ThemeService {
 readonly choices=Object.keys(palettes) as AppTheme[];
 readonly theme=signal<AppTheme>('dark');
 media=matchMedia('(prefers-color-scheme: dark)');
 custom(color:string){
   if(!/^#[a-f0-9]{6}$/i.test(color))return;
   localStorage.setItem('albi.color',color);this.setTheme('custom')
 }
 constructor(){
   this.media.addEventListener('change',()=>{if(this.theme()==='system')this.apply('system')});
   this.apply(localStorage.getItem('albi.theme'));
   window.addEventListener('storage',e=>{if(e.key==='albi.theme')this.apply(e.newValue)});
 }
 setTheme(t:AppTheme){localStorage.setItem('albi.theme',t);this.apply(t)}
 toggle(){this.setTheme(this.theme()==='dark'?'light':'dark')}
 private apply(saved:string|null){
   const t=this.choices.find(x=>x===saved)||'dark';
   const color=localStorage.getItem('albi.color')||'#cde7fa';
   const light=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
   const dark=.2126*light[0]+.7152*light[1]+.0722*light[2]<.179;
   const ink=dark?'#ffffff':'#000000';
   palettes.custom=['Personale',color,...(dark?palettes.dark:palettes.light).slice(2,4),ink,ink,ink];
   const el=document.documentElement;
   this.theme.set(t);
   const key=t==='system'?(this.media.matches?'dark':'light'):t;
   el.dataset['theme']=(key==='custom'?dark:['dark','blue','purple'].includes(key))?'dark':'light';
   el.dataset['palette']=t;
   ['canvas','surface','inset','text','soft','action'].forEach((name,i)=>el.style.setProperty('--suite-'+name,palettes[key][i+1]));
   document.querySelector('meta[name=theme-color]')?.setAttribute('content',palettes[key][1]);
 }
}
@Component({selector:'albi-colors',standalone:true,encapsulation:ViewEncapsulation.ShadowDom,
template:`<button type="button" aria-label="Cambia tema" (click)="d.showModal()">◐ {{colors[service.theme()][0]}}</button>
<dialog #d aria-label="Colori della suite"><header>Colori della suite<button aria-label="Chiudi" (click)="d.close()">×</button></header>
<p>Un colore per tutte le app su questo dispositivo.</p>
<div>@for(k of service.choices;track k){
<button [style.background]="colors[k][1]" [style.color]="colors[k][4]" [attr.aria-pressed]="service.theme()===k" (click)="service.setTheme(k);d.close()">{{colors[k][0]}} {{service.theme()===k?'✓':''}}</button>
}</div><p><label>Sfondo personale <input type="color" [value]="colors.custom[1]" (change)="service.custom($any($event.target).value)"></label></p></dialog>`,
styles:[`button{font:650 15px system-ui;border-radius:20px;min-height:42px;padding:8px 14px;cursor:pointer;border:1px solid var(--suite-soft);background:var(--suite-surface);color:var(--suite-text)}
dialog{background:var(--suite-surface);color:var(--suite-text);padding:20px;width:min(82vw,360px);border:0;border-radius:24px;font:15px system-ui}
dialog::backdrop{background:#0009}header{font-weight:750;font-size:20px;display:flex;align-items:center;justify-content:space-between}
div{display:grid;grid-template-columns:1fr 1fr;gap:8px}div button{min-height:58px;padding:6px;border:1px solid #8886}button[aria-pressed=true]{outline:2px solid var(--suite-action)}`]})
export class Colors{service=inject(ThemeService);colors=palettes}
