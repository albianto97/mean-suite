import {SuiteHistory} from './ui/back';
import {Runtime} from './runtime';
import {Component, inject} from '@angular/core';
import {NgIf} from '@angular/common';
import {Router, RouterOutlet} from '@angular/router';
import {ToastHostComponent} from "./ui/toast/toast-host/toast-host.component";
import {GlobalChatComponent} from './shared/chat/global-chat.component';
import {NotificationCenterComponent} from './shared/notifications/notification-center.component';
import { BottomNavComponent } from './ui/bottom-nav/bottom-nav.component';
import {ProjectAccessSyncService} from "./core/auth/project-access-sync.service";
import {ThemeService} from './core/preferences/theme.service';
import {SocketService} from './core/socket/socket.service';
import {TokenStore} from './core/auth/token-store.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NgIf, RouterOutlet, ToastHostComponent, GlobalChatComponent, NotificationCenterComponent, BottomNavComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  readonly runtime=inject(Runtime);
  private projectAccessSync = inject(ProjectAccessSyncService);
  private themeService = inject(ThemeService);
  private router = inject(Router);
  readonly tokenStore = inject(TokenStore);

  constructor() {
    inject(SuiteHistory);
    inject(SocketService).connect();
    this.projectAccessSync.start();
    this.themeService.theme();
  }

  isHome() {return this.router.url.split(/[?#]/)[0]==='/';}

  showGlobalFloatingActions(): boolean {
    if (!this.tokenStore.isLoggedIn()) return false;
    const url = this.router.url.split('?')[0].split('#')[0];
    if (url === '/' || url === '/login' || url === '/register') return false;
    const projectRoots = ['/sanremo', '/regali', '/spese', '/pingpong', '/frigo', '/valigia','/appunti','/tombola'];
    return !projectRoots.some(root => url === root || url.startsWith(`${root}/`));
  }

}
