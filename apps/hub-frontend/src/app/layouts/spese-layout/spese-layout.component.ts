import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {TopbarComponent} from "../../ui/topbar/topbar/topbar.component";
import {SocketService} from "../../core/socket/socket.service";
import {MobileMenuLink} from "../../ui/mobile-menu/mobile-menu/mobile-menu.component";
import {getProjectByKey} from "../../core/projects/project.config";


@Component({
  selector: 'app-spese-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './spese-layout.component.html',
  styleUrls: ['./spese-layout.component.css'],
})
export class SpeseLayoutComponent implements OnInit, OnDestroy {
  private sockets = inject(SocketService);

  project = getProjectByKey('spese')!;

  links: MobileMenuLink[] = [
    { label: 'Home', route: '/spese' },
    { label: 'Dashboard', route: '/spese/dashboard' },
  ];

  ngOnInit() {
    this.sockets.joinProject('spese');
  }

  ngOnDestroy() {
    this.sockets.leaveProject('spese');
  }
}