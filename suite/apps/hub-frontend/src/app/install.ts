import {getProjectByKey} from './core/projects/project.config';
import {Component, signal, Input, Output, EventEmitter} from '@angular/core';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{outcome:'accepted'|'dismissed'}>;
}
const standalone = matchMedia('(display-mode: standalone)');
const installed = signal(standalone.matches || !!(navigator as Navigator & {standalone?:boolean}).standalone);
const pending = signal<InstallEvent|null>(null);
standalone.addEventListener('change', event => installed.set(event.matches));
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  pending.set(event as InstallEvent);
});
window.addEventListener('appinstalled', () => {
  pending.set(null);
  installed.set(true);
});

@Component({
 selector:'albi-install',standalone:true,
 template:`
 @if (!installed()) {
   <button type="button" [class.whole]="suite" [class.confirm]="confirm" [attr.aria-expanded]="help()" (click)="install()">
     @if(suite){
       <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>
       Installa ALBI Suite completa
     }@else{
     <img src="/assets/albi192.png"  width="24" height="24" alt="">{{confirm?'Conferma installazione di':'Installa'}} {{label}}
     }
   </button>
   @if (help()) {
     <div role="status">
       @if (apple) {
         Apri {{label}} in Safari, tocca Condividi e scegli “Aggiungi alla schermata Home”. Attiva “Apri come app web” se disponibile, poi tocca Aggiungi.
       } @else {
         Apri {{label}} in Chrome. Nel menu ⋮ scegli “Aggiungi a schermata Home” o “Installa app”. Su computer cerca l’icona di installazione nella barra degli indirizzi.
       }
     </div>
   }
 }`,
 styles:[`
 :host{display:block;text-align:center}
 button{display:inline-flex;align-items:center;gap:9px;min-height:44px;margin:10px auto 0;padding:7px 16px;border:1px solid var(--edge-line,currentColor);border-radius:24px;color:var(--ink,var(--fg,inherit));background:transparent;font:650 14px system-ui;cursor:pointer}
 button.whole{justify-content:center;gap:7px;background:var(--suite-inset);color:var(--suite-text);border:0;border-radius:13px;font-weight:700;width:min(100%,360px);margin:0 auto 4px}
 button.confirm{max-width:100%;margin:0;background:transparent;color:var(--suite-text);line-height:1.25}
 @media(max-width:400px){button.confirm{padding:7px 10px;font-size:13px;gap:6px}}
 button:hover{border-color:var(--gold,currentColor)}
 img{border-radius:6px}
 div{max-width:38ch;margin:10px auto;font:14px/1.5 system-ui;text-align:left}
 `]
})
export class Install {
 @Input() confirm=false;
 @Input() suite=false;
 @Output() accepted=new EventEmitter<void>();
 label=getProjectByKey(location.pathname.split('/')[1])?.label||'ALBI';
 installed=installed;
 help=signal(false);
 apple=/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
 async install(){
   if(!this.confirm && this.label==='ALBI' && document.querySelector('link[rel=manifest]')?.getAttribute('href')?.startsWith('/assets/')){location.assign('/?install=1');return}
   const event=pending();
   if(!event){this.help.update(v=>!v);return}
   pending.set(null);
   this.help.set(false);
   try {
     await event.prompt();
     if((await event.userChoice).outcome==='accepted')this.accepted.emit();
   } catch {this.help.set(true)}
 }
}
