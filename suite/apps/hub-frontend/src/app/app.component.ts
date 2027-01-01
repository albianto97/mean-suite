import {ScreenLock,LockPanel} from './screen-lock';
import {Ease} from './ease';
import {standalone} from './launch';
import {Install} from './install';
import {SuiteHistory} from './ui/back';
import {Runtime} from './runtime';
import {Component, inject} from '@angular/core';
import {NavigationEnd,Router,RouterOutlet} from '@angular/router';
import {ToastHostComponent} from "./ui/toast/toast-host/toast-host.component";
import {ProjectAccessSyncService} from "./core/auth/project-access-sync.service";
import {ThemeService} from './core/preferences/theme.service';
import {SocketService} from './core/socket/socket.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [LockPanel,Install,RouterOutlet, ToastHostComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  lock=inject(ScreenLock);
  ease=inject(Ease);
  installing=!standalone && new URLSearchParams(location.search).get('install')==='1';
  dismiss(){this.installing=false;history.replaceState(history.state,'',location.pathname)}
  readonly runtime=inject(Runtime);
  private projectAccessSync = inject(ProjectAccessSyncService);
  private themeService = inject(ThemeService);

  constructor() {
    inject(SuiteHistory);
    if(this.installing){
      const origin=location.pathname;
      inject(Router).events.subscribe(event=>{
        if(event instanceof NavigationEnd && location.pathname!==origin)this.installing=false;
      });
    }
    inject(SocketService).connect();
    this.projectAccessSync.start();
    this.themeService.theme();
  }

}
