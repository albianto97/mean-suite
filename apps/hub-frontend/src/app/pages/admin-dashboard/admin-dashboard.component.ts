import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminDashboardService, AdminOverview } from '../../core/admin/admin-dashboard.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
  <section class="admin-dashboard">
    <div class="hero panel">
      <p class="badge">Admin</p>
      <h1>Dashboard amministrazione</h1>
      <p>Utenti, accessi progetto, moduli più popolati, notifiche e attività recenti.</p>
      <div class="actions"><a routerLink="/admin/users">Gestisci utenti</a><a routerLink="/activity">Log attività</a></div>
    </div>

    <ng-container *ngIf="data() as d; else loading">
      <div class="cards">
        <article><span>Utenti</span><strong>{{ d.cards.usersTotal }}</strong></article>
        <article><span>Admin</span><strong>{{ d.cards.adminsTotal }}</strong></article>
        <article><span>Utenti standard</span><strong>{{ d.cards.normalUsers }}</strong></article>
        <article><span>Notifiche non lette</span><strong>{{ d.cards.unreadNotifications }}</strong></article>
      </div>

      <div class="grid">
        <section class="panel">
          <h2>Dati per modulo</h2>
          <div class="row" *ngFor="let m of d.modules"><span>{{ m.label }}</span><strong>{{ m.value ?? 'n/d' }}</strong></div>
        </section>
        <section class="panel">
          <h2>Accessi per progetto</h2>
          <div class="row" *ngFor="let p of d.projectAccess"><span>{{ p.projectKey }}</span><strong>{{ p.users }}</strong></div>
        </section>
      </div>

      <div class="grid">
        <section class="panel">
          <h2>Ultimi utenti</h2>
          <div class="user" *ngFor="let u of d.recentUsers"><strong>{{ u.email }}</strong><small>{{ u.role }} · {{ (u.allowedProjects || []).join(', ') || 'nessun progetto' }}</small></div>
        </section>
        <section class="panel">
          <h2>Attività recenti</h2>
          <div class="activity" *ngFor="let a of d.recentActivity"><strong>{{ a.projectKey || 'hub' }} · {{ a.action }}</strong><small>{{ a.message }}</small></div>
        </section>
      </div>
    </ng-container>
    <ng-template #loading><p class="panel">Caricamento dashboard...</p></ng-template>
  </section>
  `,
  styles: [`
    .admin-dashboard{display:grid;gap:1rem}.hero h1{margin:.2rem 0;font-size:clamp(2rem,5vw,3.2rem)}.hero p{color:var(--muted)}
    .actions{display:flex;gap:.6rem;flex-wrap:wrap}.actions a{padding:.75rem 1rem;border-radius:999px;text-decoration:none;background:var(--accent,#2563eb);color:#fff;font-weight:900}
    .cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1rem}.cards article{padding:1rem;border-radius:24px;background:#fff;color:#0f172a;border:1px solid rgba(15,23,42,.08);box-shadow:0 14px 35px rgba(15,23,42,.08)}.cards span{color:#64748b;font-weight:800}.cards strong{display:block;font-size:2rem;margin-top:.3rem}
    .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}.panel{padding:1rem;border-radius:24px;background:rgba(255,255,255,.82);border:1px solid rgba(15,23,42,.08)}.panel h2{margin-top:0}.row,.user,.activity{display:flex;justify-content:space-between;gap:1rem;padding:.75rem 0;border-top:1px solid rgba(15,23,42,.08)}.user,.activity{display:grid}.row small,.user small,.activity small{color:var(--muted)}
    @media(max-width:850px){.cards,.grid{grid-template-columns:1fr}.cards strong{font-size:1.6rem}}
  `]
})
export class AdminDashboardComponent {
  private api = inject(AdminDashboardService);
  data = signal<AdminOverview | null>(null);
  constructor(){ this.api.overview().subscribe(d => this.data.set(d)); }
}
