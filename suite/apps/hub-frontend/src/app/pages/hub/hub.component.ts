import {SocketService} from '../../core/socket/socket.service';
import {standalone} from '../../launch';
import {Install} from '../../install';
import {Pulse} from './pulse';
import { Component, computed, inject, signal } from '@angular/core';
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
  imports: [Colors,Install,Pulse,CommonModule, RouterLink],
  templateUrl: './hub.component.html',
  styleUrls: ['./hub.component.css', './portal.css'],
})
export class HubComponent {
  private auth = inject(AuthService);
  private accessRequests = inject(AccessRequestsService);
  private toast = inject(ToastService);
  private hubApi = inject(HubApiService);
  private smartDashboard = inject(SmartDashboardService);

  readonly invite = location.protocol==='https:' && location.hostname!=='localhost' && !location.hostname.startsWith('127.') && location.hostname!=='[::1]' ? location.origin+'/' : '';
  readonly whatsapp = 'https://wa.me/?text='+encodeURIComponent('Ti invito su ALBI Suite! Apri le app e i giochi qui 👉 '+this.invite);
  copyLabel=signal('Copia link');
  async copyInvite(){
    try{await navigator.clipboard.writeText(this.invite);this.copyLabel.set('Copiato ✓');setTimeout(()=>this.copyLabel.set('Copia link'),2500)}
    catch{window.prompt('Copia questo link',this.invite)}
  }
  readonly standalone=standalone;
  readonly guest = !this.auth.isLoggedIn();
  readonly theme = inject(ThemeService);
  readonly gameUrl = GAME_URL;
  readonly categories = ['Tutte','Casa','Viaggi','Giochi','Personale'];
  readonly category = signal('Tutte');
  readonly overview = signal(false);
  readonly selected = inject(ActivatedRoute).snapshot.queryParamMap.get('app');
  projects = PROJECTS;
  readonly visible = computed(()=>this.projectCards().filter(p=>this.category()==='Tutte'||p.group===this.category())
    .sort((a,b)=>Number(b.key===this.selected)-Number(a.key===this.selected) || Number((this.preferences().favorites||[]).includes(b.key))-Number((this.preferences().favorites||[]).includes(a.key)) || a.name.localeCompare(b.name,'it')));
  user = this.auth.user;
  isAdmin = this.auth.isAdmin;

  private socket = inject(SocketService);
  private refresh = () => this.loadRequests();
  private timer?: ReturnType<typeof setInterval>;
  private revision = 0;
  ready = signal(false);
  now = signal(Date.now());
  blocked(key:string) {
    const retry = this.requests().find(r=>r.projectKey===key)?.retryAt;
    return !!retry && Date.parse(retry)>this.now();
  }
  ngOnDestroy(){
    clearInterval(this.timer);
    this.socket.off('access-request:reviewed',this.refresh);
    window.removeEventListener('focus',this.refresh);
  }
  requests = signal<AccessRequest[]>([]);
  smartItems = signal<SmartDashboardItem[]>([]);
  smartStats = signal<Record<string, any>>({});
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
    this.loadRequests();
    this.socket.on('access-request:reviewed',this.refresh);
    window.addEventListener('focus',this.refresh);
    this.timer=setInterval(()=>this.now.set(Date.now()),15000);
    this.hubApi.preferences().subscribe(r => this.preferences.set(r.preferences || {}));
    this.smartDashboard.summary().subscribe(r => { this.smartItems.set(r.items || []); this.smartStats.set(r.stats || {}); });
  }

  favoriteProjects() { const fav = new Set(this.preferences().favorites || []); return this.projectCards().filter(p => p.available && fav.has(p.key)); }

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
