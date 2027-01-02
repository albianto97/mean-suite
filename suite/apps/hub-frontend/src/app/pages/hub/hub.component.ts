import {commands} from '../../italian';
import {Voice,Drafts} from '../../voice';
import {parseItalian,groceries} from '../../italian';
import {Ease} from '../../ease';
import {AppAlerts} from './app-alerts';
import {ProfileStore} from '../../profile-store';
import {HttpClient} from '@angular/common/http';
import {environment} from '../../../environments/environment';
import {areas,areaOf,extraName,sectionNames} from '../../areas';
import {toSignal} from '@angular/core/rxjs-interop';
import {CalendarApiService,CalendarEvent} from '../../core/calendar/calendar-api.service';
import {Router} from '@angular/router';
import {SocketService} from '../../core/socket/socket.service';
import {standalone} from '../../launch';
import {Install} from '../../install';
import {Pulse} from './pulse';
import { Component, effect, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { catalog, GAME_URL } from '../../core/projects/catalog';
import { Colors, ThemeService } from '../../core/preferences/theme.service';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { PROJECTS, ProjectConfig } from '../../core/projects/project.config';
import { AccessRequest, AccessRequestsService } from '../../core/access-requests/access-requests.service';
import { ToastService } from '../../ui/toast/toast.service';
import { HubApiService, HubPreferences } from '../../core/hub/hub-api.service';
import { SmartDashboardItem, SmartDashboardService } from '../../core/dashboard/smart-dashboard.service';

type HubWidget = { key: string; label: string; enabled: boolean; order: number };


@Component({
  selector: 'app-hub',
  standalone: true,
  imports:[Voice,AppAlerts,Colors,Install,Pulse,CommonModule, RouterLink],
  templateUrl: './hub.component.html',
  styleUrls: ['./hub.component.css', './portal.css'],
})
export class HubComponent {
  ease=inject(Ease);drafts=inject(Drafts);
  shortcuts=[{key:'spese',label:'Spesa'},{key:'appunti',label:'Nota'},{key:'lista',label:'Lista'},{key:'frigo',label:'Frigo'},{key:'garage',label:'Garage'},{key:'casa',label:'Casa'},{key:'abbonamenti',label:'Rinnovo'}];
  availableActions(){return this.shortcuts.filter(a=>this.projectCards().some(p=>p.key===a.key&&p.available))}
  appointments=signal<CalendarEvent[]>([]);
  get hour(){return new Date(this.now()).getHours()}
  get dusk(){return this.hour<6||this.hour>=18}
  get dayLabel(){return new Date(this.now()).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'})}
  get displayName(){
    const profile=this.profiles.profile();
    return this.ease.state().privacy?'':profile?.nickname?.trim()||profile?.firstName?.trim()||''
  }
  get greeting(){
    const h=this.hour;
    return h<6?'Buonanotte':h<13?'Buongiorno':h<18?'Buon pomeriggio':'Buonasera'
  }
  frequent(){
    const state=this.ease.state();
    return this.projectCards().filter(p=>p.available&&state.visits[p.key]&&!state.hidden.includes(areaOf(p.key)?.keys[0]||p.key))
     .sort((a,b)=>state.visits[b.key]-state.visits[a.key]).slice(0,4)
  }
  priorityItem=computed(()=>this.smartItems().find(n=>n.severity==='danger')||this.smartItems()[0]);
  recent(){return this.ease.state().recent.map(k=>this.projectCards().find(p=>p.key===k&&p.available&&!this.ease.state().hidden.includes(areaOf(k)?.keys[0]||k))).filter(p=>!!p)}
  parts=this.drafts.remaining();spoken=this.parts[0]||'';target='';
 openPart(key:string){
   const rest=[...this.parts];rest.splice(rest.indexOf(this.spoken),1);
   this.drafts.remember(rest);this.drafts.open(key,this.spoken)
 }
 choosePart(text:string){
    this.spoken=text;
    const key=/ricorda|appunto|nota /i.test(text)?'appunti':/frigo|scad[eo]/i.test(text)?'frigo':/euro|€|speso/i.test(text)?'spese':/lista|latte|pane|compra /i.test(text)?'lista':'';
    this.target=this.availableActions().some(a=>a.key===key)?key:''
 }
  prepare(text:string){
    this.parts=commands(text);this.drafts.remember([]);
    this.choosePart(this.parts[0]||'')
  }

  private auth = inject(AuthService);
  private accessRequests = inject(AccessRequestsService);
  private toast = inject(ToastService);
  private hubApi = inject(HubApiService);
  private smartDashboard = inject(SmartDashboardService);

  readonly invite = location.protocol==='https:' && location.hostname!=='localhost' && !location.hostname.startsWith('127.') && location.hostname!=='[::1]' ? location.origin+'/' : '';
  readonly whatsapp = 'https://wa.me/?text='+encodeURIComponent('Ti invito su ALBA! Apri le app e i giochi qui 👉 '+this.invite);
  copyLabel=signal('Copia link');
  async copyInvite(){
    try{await navigator.clipboard.writeText(this.invite);this.copyLabel.set('Copiato ✓');setTimeout(()=>this.copyLabel.set('Copia link'),2500)}
    catch{window.prompt('Copia questo link',this.invite)}
  }
  readonly standalone=standalone;
  readonly guest = !this.auth.isLoggedIn();
  readonly theme = inject(ThemeService);
  readonly gameUrl = GAME_URL;
  readonly categories = ['Tutte','Casa','Viaggi','Giochi','Personale','Gruppi'];
  readonly category = signal('Tutte');
  readonly overview = signal(false);
  private params=toSignal(inject(ActivatedRoute).queryParamMap,{requireSync:true});
  get selected(){return this.params().get('app')}
  area=computed(()=>areas.find(a=>a.id===this.params().get('area'))||areaOf(this.selected||''));
  extraName=extraName;sectionNames=sectionNames;
  upcoming=signal<CalendarEvent[]>([]);
  private areaChange=effect(cleanup=>{
    const a=this.area();
    this.upcoming.set([]);
    this.overview.set(false);
    window.scrollTo(0,0);
    if(!a||this.guest||!this.widgetEnabled('overview'))return;
    const start=new Date(),end=new Date();start.setHours(0,0,0,0);end.setDate(end.getDate()+6);end.setHours(23,59,59,999);
    const sub=this.calendar.events(start.toISOString(),end.toISOString()).subscribe({
      next:r=>this.upcoming.set(r.events.filter(e=>a.keys.some(k=>k===e.projectKey)||a.extra===e.projectKey)),
      error:()=>this.upcoming.set([])
    });
    cleanup(()=>sub.unsubscribe());
  });
  favoriteIn(keys:string[]){return keys.some(k=>this.preferences().favorites?.includes(k))}
  homeCards=computed(()=>this.projectCards().flatMap(p=>{
    const folder=areaOf(p.key);
    if(folder&&folder.keys[0]!==p.key)return [];
    return [{...p,folder,name:folder?.name||p.name,group:folder?.group||p.group,
      description:folder?sectionNames(folder).join(' · '):p.description}];
  }).filter(p=>this.category()==='Tutte'||p.group===this.category())
    .sort((a,b)=>Number(this.favoriteIn(b.folder?.keys||[b.key]))-Number(this.favoriteIn(a.folder?.keys||[a.key]))||this.rank(a.key)-this.rank(b.key)||a.name.localeCompare(b.name,'it')));
  visible=computed(()=>{
    const area=this.area();
    if(!area&&!this.guest&&this.ease.state().onlyStars)return this.projectCards().filter(p=>p.available&&this.favoriteIn([p.key])&&!this.ease.state().hidden.includes(areaOf(p.key)?.keys[0]||p.key)).map(p=>({...p,folder:undefined}));
    if(!area)return this.homeCards().filter(p=>this.guest||!this.ease.state().hidden.includes(p.key));
    return this.projectCards().filter(p=>area.keys.includes(p.key))
      .sort((a,b)=>Number(b.key===this.selected)-Number(a.key===this.selected)||Number(this.favoriteIn([b.key]))-Number(this.favoriteIn([a.key]))||area.keys.indexOf(a.key)-area.keys.indexOf(b.key))
      .map(p=>({...p,folder:undefined}));
  });
  projects = PROJECTS;
  private router=inject(Router);
  private calendar=inject(CalendarApiService);
  private pref='albi.home.'+this.auth.user()?.sub;
  profiles=inject(ProfileStore);get profile(){return this.profiles.profile()||{image:'',nickname:''}}
  order=signal<string[]>(JSON.parse(localStorage.getItem(this.pref)||'{}')?.order||[]);
  today=signal<CalendarEvent[]>([]);dayState=signal('Caricamento…');
  dragging='';profileError='';
  rank=(key:string)=>this.order().includes(key)?this.order().indexOf(key):999;
  saveProfile(){
    try{localStorage.setItem(this.pref,JSON.stringify({...JSON.parse(localStorage.getItem(this.pref)||"{}"),order:this.order()}));this.profileError=''}
    catch{this.profileError='Preferenze non salvate. Verifica lo spazio disponibile.'}
  }
  move(key:string,target:string){
    const keys:string[]=this.homeCards().map(p=>p.key),idx=keys.indexOf(target);
    if(idx<0||!keys.includes(key)||key===target)return;
    keys.splice(keys.indexOf(key),1);keys.splice(idx,0,key);
    this.order.set(keys);this.saveProfile();this.dragging=''
  }
  private held?:number;
  cancelHold(){window.clearTimeout(this.held)}
  hold(event:PointerEvent,p:ProjectConfig,dialog:HTMLDialogElement){
    this.cancelHold();
    if(event.pointerType!=='touch'||!this.hasAccessForHold(p))return;
    this.held=window.setTimeout(()=>dialog.showModal(),550);
  }
  hasAccessForHold(p:ProjectConfig){return !this.guest&&(this.isAdmin()||this.user()?.allowedProjects?.includes(p.key))}
  openEvent(e:CalendarEvent){
    if(e.projectKey==='appunti')return this.router.navigate(['/appunti'],{queryParams:{id:e.sourceId}});
    return this.router.navigateByUrl(e.route||'/calendario')}
  span=1;
  loadDay(days=this.span){
    this.span=days;this.today.set([]);this.dayState.set('Caricamento…');
    this.overview.set(true);
    const start=new Date(),end=new Date();start.setHours(0,0,0,0);end.setDate(end.getDate()+days-1);end.setHours(23,59,59,999);
    this.calendar.events(start.toISOString(),end.toISOString()).subscribe({
      next:r=>{if(days===this.span){this.today.set([...r.events].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)));this.dayState.set('Nessuna scadenza nel periodo.')}},
      error:()=>this.dayState.set('Calendario non disponibile.')
    })
  }
  user = this.auth.user;
  isAdmin = this.auth.isAdmin;

  private socket = inject(SocketService);
  private readonly familyHttp=inject(HttpClient);
  readonly received=signal<{id:string;name:string}[]>([]);
  private refresh = () => {
    this.loadRequests();
    this.familyHttp.get<{received:{id:string;name:string}[]}>(environment.apiBaseUrl+'/api/family/invites')
      .subscribe({next:r=>this.received.set(r.received),error:()=>this.received.set([])});
  };
  private timer?: ReturnType<typeof setInterval>;
  private revision = 0;
  ready = signal(false);
  now = signal(Date.now());
  blocked(key:string) {
    const retry = this.requests().find(r=>r.projectKey===key)?.retryAt;
    return !!retry && Date.parse(retry)>this.now();
  }
  ngOnDestroy(){this.cancelHold();
    clearInterval(this.timer);
    this.socket.off('access-request:reviewed',this.refresh);
    window.removeEventListener('focus',this.refresh);
  }
  requests = signal<AccessRequest[]>([]);
  smartItems = signal<SmartDashboardItem[]>([]);
  smartLoading=signal(false);smartError=signal(false);
  monthLabel(date:string){return new Date(date).toLocaleDateString('it-IT',{month:'short'})}
  otherAlerts=computed(()=>this.smartItems().filter(n=>n.severity!=='danger'));
  urgent=computed(()=>this.smartItems().filter(n=>n.severity==='danger').length);
  refreshAlerts(){
    if(this.smartLoading())return;
    this.smartLoading.set(true);this.smartError.set(false);
    this.smartDashboard.summary().subscribe({
      next:r=>{this.smartItems.set(r.items||[]);this.smartLoading.set(false)},
      error:()=>{this.smartLoading.set(false);this.smartError.set(true)}
    })
  }
  requesting = signal<Record<string, boolean>>({});
  preferences = signal<HubPreferences>({});
  private defaultWidgets: HubWidget[] = [
    { key: 'favorites', label: 'Preferiti', enabled: true, order: 1 },
    { key: 'overview', label: 'Avvisi dalle app', enabled: true, order: 2 },
    { key: 'projects', label: 'Progetti', enabled: true, order: 0 },
  ];
  widgets = computed<HubWidget[]>(() => {
    const saved = this.preferences().widgets || [];
    return this.defaultWidgets.map(w => ({ ...w, ...(saved.find(s => s.key === w.key) || {}) })).sort((a,b) => a.order - b.order);
  });

  projectCards = computed(() => {
    const user = this.user();
    const allowed = new Set(user?.allowedProjects || []);

    return this.projects.map((project) => ({
      ...project, ...catalog[project.key],
      available: user?.role === 'admin' || allowed.has(project.key),
      requestStatus: this.latestRequestStatus(project.key),
    }));
  });

  ngOnInit() {
    if(this.guest)return;
    if(this.widgetEnabled('overview')){
      const start=new Date(),end=new Date();start.setHours(0,0,0,0);end.setHours(23,59,59,999);
      this.calendar.events(start.toISOString(),end.toISOString()).subscribe({
        next:r=>this.appointments.set((r.events||[]).sort((a,b)=>a.date.localeCompare(b.date))),error:()=>this.appointments.set([])
      })
    }
    this.refresh();
    this.socket.on('access-request:reviewed',this.refresh);
    window.addEventListener('focus',this.refresh);
    this.timer=setInterval(()=>this.now.set(Date.now()),15000);
    this.hubApi.preferences().subscribe(r => this.preferences.set(r.preferences || {}));
    this.refreshAlerts();
  }

  favoriteProjects() { const fav = new Set(this.preferences().favorites || []); return this.projectCards().filter(p => p.available && fav.has(p.key) && !this.ease.state().hidden.includes(areaOf(p.key)?.keys[0]||p.key)); }

  toggleFavorite(project: ProjectConfig, event?: Event) {
    event?.preventDefault(); event?.stopPropagation();
    const current = this.preferences().favorites || [];
    const next = current.includes(project.key) ? current.filter(k => k !== project.key) : [...current, project.key];
    this.preferences.update(p => ({ ...p, favorites: next }));
    this.hubApi.savePreferences({ favorites: next }).subscribe();
  }

  widgetEnabled(key: string): boolean {
    return this.widgets().find(w => w.key === key)?.enabled !== false;
  }

  toggleWidget(key: string): void {
    const next = this.widgets().map(w => w.key === key ? { ...w, enabled: !w.enabled } : w);
    this.saveWidgets(next);
  }

  moveWidget(key: string, direction: -1 | 1): void {
    const list = [...this.widgets()];
    const index = list.findIndex(w => w.key === key);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    this.saveWidgets(list.map((w, order) => ({ ...w, order: order + 1 })));
  }

  private saveWidgets(next: HubWidget[]): void {
    this.preferences.update(p => ({ ...p, widgets: next }));
    this.hubApi.savePreferences({ widgets: next }).subscribe();
  }

  canOpen(project: ProjectConfig): boolean {
    const user = this.user();
    return user?.role === 'admin' || !!user?.allowedProjects?.includes(project.key);
  }

  latestRequestStatus(projectKey: string) {
    return this.requests().find((r) => r.projectKey === projectKey)?.status || null;
  }

  statusLabel(status: string | null): string {
    if (status === 'pending') return 'Richiesta inviata';
    if (status === 'approved') return 'Approvata';

    return 'Richiedi accesso';
  }

  requestAccess(project: ProjectConfig) {
    if (!this.ready() || this.blocked(project.key) || this.canOpen(project) || this.latestRequestStatus(project.key) === 'pending') return;

    this.requesting.update((v) => ({ ...v, [project.key]: true }));

    this.accessRequests.create(project.key).subscribe({
      next: (res) => {
        this.requests.update((items) => [res.request, ...items.filter((r) => r._id !== res.request._id)]);
        this.toast.success(`Richiesta inviata per ${project.label}`, 'Accesso progetto');
        this.requesting.update((v) => ({ ...v, [project.key]: false }));
      },
      error: (e) => {
        if(e.error?.retryAt)this.loadRequests();
        this.toast.error(e?.error?.error || 'Invio richiesta fallito', 'Accesso progetto');
        this.requesting.update((v) => ({ ...v, [project.key]: false }));
      },
    });
  }

  private loadRequests() {
    if (!this.user()) return;

    const rev=++this.revision;
    this.accessRequests.mine().subscribe({
      next: res => { if(rev===this.revision){this.requests.set(res.requests || []);this.now.set(Date.now());this.ready.set(true);} },
      error: () => this.toast.error('Impossibile aggiornare le richieste'),
    });
  }
}
