import {Install} from '../../install';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';
import {ChangeDetectorRef} from '@angular/core';
import {environment} from '../../../environments/environment';
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { getProjectByKey } from '../../core/projects/project.config';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import {single} from '../../launch';
import { Colors, ThemeService } from '../../core/preferences/theme.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [Colors,Install, CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: ['../access.css'],
})
export class LoginComponent {
  readonly single=single;
  private route=inject(ActivatedRoute);
  private get service(){
    const key=this.route.snapshot.queryParamMap.get('service');
    return !single&&(key==='famiglia'||key==='calendario')?'/'+key:null
  }
  readonly destination = single||getProjectByKey(this.route.snapshot.queryParamMap.get('app'));
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly themeService = inject(ThemeService);

  revealed = false;
  email = '';
  password = '';
  loading = false;
  error = '';
  resetMessage = '';
  resetToken=new URLSearchParams(location.hash.slice(1)).get("reset")||"";
  api=environment.apiBaseUrl+'/api/auth/';
  http=inject(HttpClient);cd=inject(ChangeDetectorRef);
  options:any={};challenge='';code='';
  constructor(){
    if(this.auth.isLoggedIn() && !this.resetToken && !new URLSearchParams(location.search).has("state")){void this.router.navigateByUrl(this.destination?.route||this.service||"/",{replaceUrl:true});return}
    const q=new URLSearchParams(location.search),state=q.get('state'),code=q.get('code');
    if(this.resetToken||state)history.replaceState(null,'',location.pathname);
    this.http.get(this.api+'secure/options').subscribe(r=>{this.options=r;this.cd.markForCheck()});
    if(state){
      const verifier=sessionStorage.getItem('oauth:'+state);sessionStorage.removeItem('oauth:'+state);
      if(verifier&&code)this.login('google-end',{code,state,verifier});
      else this.error='Accesso Google annullato o scaduto.';
    }
  }
  change(){this.loading=true;this.auth.completeReset(this.resetToken,this.password).subscribe({next:()=>{this.resetToken=this.password=this.error="";this.loading=false;this.resetMessage="Password aggiornata. Accedi con la nuova password."},error:e=>{this.loading=false;this.error=e.error?.error||"Link non valido"}})}

  toggleTheme(): void { this.themeService.toggle(); }

  requestPasswordReset() {
    this.error = '';
    this.resetMessage = '';
    const email = this.email.trim();
    if (!email || !email.includes('@')) {
      this.error = 'Inserisci la tua email per chiedere il recupero password';
      return;
    }
    this.auth.requestPasswordReset(email).subscribe({
      next: (res) => this.resetMessage = res.message || "Richiesta inviata all'admin.",
      error: (e) => this.error = e?.error?.error || 'Richiesta recupero password fallita',
    });
  }

  async login(method='login',body:any={}){
    this.error='';this.loading=true;
    const post=(path:string,data:any)=>firstValueFrom(this.http.post<any>(this.api+path,data,{withCredentials:true}));
    try{
      if(method==='login'){
        if(!this.email.includes('@')||!this.password){this.error='Inserisci email e password';return}
        body={email:this.email.trim().toLowerCase(),password:this.password};
      }else if(method==='key-end'){
        const {startAuthentication}=await import('@simplewebauthn/browser');
        const r=await post('secure/key-start',{});
        body={id:r.id,response:await startAuthentication({optionsJSON:r.options})};
      }else if(method==='otp')body={challenge:this.challenge,code:this.code};
      const r=await post(method==='login'?method:'secure/'+method,body);
      this.revealed=false;this.password=this.code='';
      if(r.url){sessionStorage.setItem('oauth:'+r.state,r.verifier);location.assign(r.url);return}
      if(r.linked){this.router.navigateByUrl('/sicurezza');return}
      if(r.challenge){this.challenge=r.challenge;return}
      this.auth.accept(r);if(sessionStorage.getItem("familyInvite")){this.router.navigateByUrl("/famiglia");return}
      if(this.service&&!this.destination){this.router.navigateByUrl(this.service);return}
      const app=this.destination,user=this.auth.getUser();
      if(app&&(user?.role==='admin'||user?.allowedProjects.includes(app.key)))this.router.navigateByUrl(app.route);
      else this.router.navigate(['/'],{queryParams:app?{app:app.key}:{}});
    }catch(e:any){
      this.challenge=this.code='';
      this.error=(method==='google-end' && e.error?.error) || e.userMessage || (method==='login'?'Accesso non riuscito. Controlla email e password.':method==='otp'?'Verifica non riuscita. Accedi di nuovo.':'Accesso annullato o non disponibile.');
    }finally{this.loading=false;this.cd.markForCheck()}
  }
}
