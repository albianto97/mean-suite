import {ElementRef, ViewChild} from '@angular/core';
import {RouterLink} from '@angular/router';
import {Observable} from 'rxjs';
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import { PROJECTS, getProjectLabel } from '../../core/projects/project.config';
import { AccessRequest, AccessRequestsService } from '../../core/access-requests/access-requests.service';
import { SocketService } from '../../core/socket/socket.service';
import { ToastService } from '../../ui/toast/toast.service';

type UserRow = {
  _id: string;
  email: string;
  role: 'user' | 'admin' | string;
  allowedProjects: string[];
  projectRoles?:Record<string,string>;
  createdAt: string;
  mustChangePassword?: boolean;
  passwordResetStatus?: 'none' | 'pending' | 'resolved';
  passwordResetRequestedAt?: string | null;
};

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule,RouterLink],
  templateUrl: './admin-users.component.html',
  styleUrls: ['../admin-shared.css','./admin-users.component.css'],
})
export class AdminUsersComponent {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private accessRequests = inject(AccessRequestsService);
  private socket = inject(SocketService);
  private toast = inject(ToastService);

  users: UserRow[] = [];
  requests: AccessRequest[] = [];
  passwordResetRequests: UserRow[] = [];
  loading = false;
  requestsLoading = false;
  error = '';


  projects = PROJECTS.map((p) => ({ key: p.key, label: p.label }));

  removals:{email:string,requested:string}[]=[];
  removalFailed=false;
  ngOnInit() {
    this.http.get<{queue:{email:string,requested:string}[]}>(environment.apiBaseUrl+'/api/wellbeing/removal').subscribe({next:r=>this.removals=r.queue||[],error:()=>this.removalFailed=true});
    this.load();
    this.loadRequests();
    this.loadPasswordResetRequests();
    this.socket.onAccessRequestCreated((payload) => {
      const request = payload.request as AccessRequest;
      this.requests = [request, ...this.requests.filter((r) => r._id !== request._id)];
    });
    this.socket.onAccessRequestReviewed((payload) => {
      const request = payload.request as AccessRequest;
      this.requests = this.requests.map((r) => r._id === request._id ? request : r);
    });
  }

  get isAdmin(): boolean {
    return this.auth.getUser()?.role === 'admin';
  }

  get pendingRequests() {
    return this.requests.filter((r) => r.status === 'pending');
  }

  get pendingPasswordResetRequests() {
    return this.passwordResetRequests.filter((u) => u.passwordResetStatus === 'pending');
  }


  getProjectLabel(key: string) {
    return getProjectLabel(key);
  }

  load() {
    this.error = '';
    this.loading = true;

    this.http.get<{ users: UserRow[] }>(`${environment.apiBaseUrl}/api/admin/users`).subscribe({
      next: (res) => {
        this.users = res.users;
        this.loading = false;
      },
      error: (e) => {
        this.loading = false;
        this.error = e?.error?.error || 'Errore caricamento utenti';
      },
    });
  }

  loadRequests() {
    this.requestsLoading = true;
    this.accessRequests.list().subscribe({
      next: (res) => {
        this.requests = res.requests || [];
        this.requestsLoading = false;
      },
      error: () => {
        this.requestsLoading = false;
        this.error="Impossibile caricare le richieste.";
      },
    });
  }


  loadPasswordResetRequests() {
    this.http.get<{ requests: UserRow[] }>(`${environment.apiBaseUrl}/api/admin/password-reset-requests`).subscribe({
      next: (res) => {
        this.passwordResetRequests = res.requests || [];
      },
      error: () => {
        this.error="Impossibile caricare i recuperi password.";
      },
    });
  }

  @ViewChild('confirm') confirm!:ElementRef<HTMLDialogElement>;
  search='';
  filter='all';
  busy=false;
  problem='';
  roles:Record<string,string>={viewer:'Lettore',editor:'Editor',manager:'Responsabile',admin:'Admin app'};
  action?:{title:string,email:string,reset:boolean,send:(password:string,temporary:string)=>Observable<unknown>,self:boolean};

  get visible(){
    return this.users.filter(u=>u.email.toLowerCase().includes(this.search.toLowerCase().trim()) &&
      (this.filter==='all'||this.filter===u.role));
  }
  get myId(){return this.auth.getUser()?.sub;}
  ask(title:string,email:string,send:(password:string,temp:string)=>Observable<unknown>,reset=false,self=false){
    this.action={title,email,send,reset,self};
    this.problem='';
    this.confirm.nativeElement.showModal();
  }
  setRole(u:UserRow){
    const role=u.role==='admin'?'user':'admin';
    this.ask(role==='admin'?'Promuovi ad amministratore':'Passa a utente standard',u.email,
      adminPassword=>this.http.patch(environment.apiBaseUrl+'/api/admin/users/'+u._id+'/role',{role,adminPassword}),false,u._id===this.myId);
  }
  access(u:UserRow,key:string,access:string|null){
    const app=getProjectLabel(key);
    this.ask(access?app+' · Assegna il ruolo '+this.roles[access]:'Revoca accesso a '+app,u.email,
      adminPassword=>this.http.patch(environment.apiBaseUrl+'/api/admin/users/'+u._id+'/projects/'+key,{access,adminPassword}));
  }
  reviewRequest(r:AccessRequest,status:'approved'|'rejected'){
    this.ask((status==='approved'?'Approva':'Rifiuta')+' la richiesta per '+getProjectLabel(r.projectKey),r.email,
      password=>this.accessRequests.review(r._id,status,password));
  }
  resetPassword(u:UserRow){
    this.ask('Imposta password temporanea',u.email,(adminPassword,newPassword)=>
      this.http.post(environment.apiBaseUrl+'/api/admin/users/'+u._id+'/reset-password',{adminPassword,newPassword}),true);
  }
  submit(event:Event,form:HTMLFormElement){
    event.preventDefault();
    const action=this.action;
    if(!action||this.busy)return;
    const values=new FormData(form);
    this.busy=true;
    this.problem='';
    form.reset();
    action.send(String(values.get('adminPassword')),String(values.get('temporary')||'')).subscribe({
      next:()=>{
        this.busy=false;
        this.confirm.nativeElement.close();
        if(action.self){this.auth.logout().subscribe({next:()=>location.assign('/login'),error:()=>location.assign('/login')});return;}
        this.toast.success('Modifica confermata');
        this.load();this.loadRequests();this.loadPasswordResetRequests();
      },
      error:e=>{
        this.busy=false;
        this.problem=e.error?.error||'Non è stato possibile confermare. Verifica e riprova.';
        this.confirm.nativeElement.querySelector('input')?.focus();
      }
    });
  }
}
