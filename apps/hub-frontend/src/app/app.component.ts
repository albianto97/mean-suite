import {Component, inject} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {ToastHostComponent} from "./ui/toast/toast-host/toast-host.component";
import {GlobalChatComponent} from './shared/chat/global-chat.component';
import {NotificationCenterComponent} from './shared/notifications/notification-center.component';
import { BottomNavComponent } from './ui/bottom-nav/bottom-nav.component';
import {ProjectAccessSyncService} from "./core/auth/project-access-sync.service";
import {ThemeService} from './core/preferences/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastHostComponent, GlobalChatComponent, NotificationCenterComponent, BottomNavComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  private projectAccessSync = inject(ProjectAccessSyncService);
  private themeService = inject(ThemeService);

  constructor() {
    this.projectAccessSync.start();
    this.themeService.theme();
  }
}
