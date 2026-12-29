import {Component,inject} from '@angular/core';
import {AuthService} from './core/auth/auth.service';
import {single} from './launch';
@Component({standalone:true,template:`<main class="card panel"><h1>Accesso non disponibile</h1>
<p>Questo account non ha accesso a {{app?.label}}. Apri ALBI nel browser per richiederlo.</p>
<button class="btn" (click)="logout()">Esci</button></main>`})
export class NoAccess{
 app=single;
 auth=inject(AuthService);
 logout(){this.auth.logout().subscribe(()=>location.replace('/login'))}
}
