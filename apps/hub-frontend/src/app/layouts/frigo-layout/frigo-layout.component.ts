import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SocketService } from '../../core/socket/socket.service';
import { FrigoRealtimeService } from '../../core/frigo/frigo-realtime.service';
import {TopbarComponent} from "../../ui/topbar/topbar/topbar.component";
import {getProjectByKey} from "../../core/projects/project.config";
import {MobileMenuLink} from "../../ui/mobile-menu/mobile-menu/mobile-menu.component";

@Component({
  selector: 'app-frigo-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './frigo-layout.component.html',
  styleUrls: ['./frigo-layout.component.css'],
})
export class FrigoLayoutComponent implements OnInit, OnDestroy {
  private sockets = inject(SocketService);
  private realtime = inject(FrigoRealtimeService);

  project = getProjectByKey('frigo')!;

  links: MobileMenuLink[] = [
    { label: 'Home', route: '/frigo' },
    { label: 'Dashboard', route: '/frigo/dashboard' },
    { label: 'Lista spesa', route: '/frigo/shopping-list' },
    { label: 'Smart', route: '/frigo/smart' },
    { label: 'Import', route: '/frigo/import' },
    { label: 'Impostazioni', route: '/frigo/settings' },
  ];


  ngOnInit() {
    this.realtime.init();
    this.sockets.joinProject('frigo');
  }

  ngOnDestroy() {
    this.sockets.leaveProject('frigo');
  }
}