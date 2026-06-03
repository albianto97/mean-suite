import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <nav class="bottom-nav" aria-label="Navigazione mobile rapida">
      <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}"><span>⌂</span><small>Hub</small></a>
      <a routerLink="/search" routerLinkActive="active"><span>⌕</span><small>Cerca</small></a>
      <a routerLink="/assistant" routerLinkActive="active"><span>✦</span><small>IA</small></a>
      <a routerLink="/notifiche" routerLinkActive="active"><span>●</span><small>Avvisi</small></a>
      <a routerLink="/activity" routerLinkActive="active"><span>≡</span><small>Log</small></a>
    </nav>
  `,
  styles: [`
    .bottom-nav{position:fixed;left:10px;right:10px;bottom:10px;z-index:1100;display:none;grid-template-columns:repeat(5,1fr);gap:4px;padding:7px;border-radius:22px;border:1px solid var(--border);background:rgba(11,16,32,.88);backdrop-filter:blur(18px);box-shadow:0 18px 42px rgba(0,0,0,.35)}
    :host-context(html[data-theme='light']) .bottom-nav{background:rgba(255,255,255,.92)}
    .bottom-nav a{display:grid;place-items:center;gap:1px;min-height:46px;border-radius:16px;color:var(--muted);text-decoration:none;font-weight:800}.bottom-nav span{font-size:18px;line-height:1}.bottom-nav small{font-size:11px}.bottom-nav a.active,.bottom-nav a:hover{color:#fff;background:linear-gradient(135deg,var(--project-accent,var(--accent)),color-mix(in srgb,var(--project-accent,var(--accent)) 55%,transparent))}
    @media(max-width:760px){.bottom-nav{display:grid} body{padding-bottom:76px}}
  `]
})
export class BottomNavComponent {}
