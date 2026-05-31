import {Component, inject} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {ToastHostComponent} from "./ui/toast/toast-host/toast-host.component";
import {GlobalChatComponent} from './shared/chat/global-chat.component';
import {NotificationCenterComponent} from './shared/notifications/notification-center.component';
import {ProjectAccessSyncService} from "./core/auth/project-access-sync.service";

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastHostComponent, GlobalChatComponent, NotificationCenterComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  private projectAccessSync = inject(ProjectAccessSyncService);

  constructor() {
    this.projectAccessSync.start();
  }
}
