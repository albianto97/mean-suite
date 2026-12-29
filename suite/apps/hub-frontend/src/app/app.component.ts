import {SuiteHistory} from './ui/back';
import {Runtime} from './runtime';
import {Component, inject} from '@angular/core';
import {RouterOutlet} from '@angular/router';
import {ToastHostComponent} from "./ui/toast/toast-host/toast-host.component";
import {ProjectAccessSyncService} from "./core/auth/project-access-sync.service";
import {ThemeService} from './core/preferences/theme.service';
import {SocketService} from './core/socket/socket.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastHostComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  readonly runtime=inject(Runtime);
  private projectAccessSync = inject(ProjectAccessSyncService);
  private themeService = inject(ThemeService);

  constructor() {
    inject(SuiteHistory);
    inject(SocketService).connect();
    this.projectAccessSync.start();
    this.themeService.theme();
  }

}
