import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {TopbarComponent} from "../../ui/topbar/topbar/topbar.component";
import {SocketService} from "../../core/socket/socket.service";
import {MobileMenuLink} from "../../ui/mobile-menu/mobile-menu/mobile-menu.component";
import {getProjectByKey} from "../../core/projects/project.config";


@Component({
  selector: 'app-frigo-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './frigo-layout.component.html',
  styleUrls: ['./frigo-layout.component.css'],
})
export class FrigoLayoutComponent implements OnInit, OnDestroy {
  private sockets = inject(SocketService);

  project = getProjectByKey('frigo')!;

  links: MobileMenuLink[] = [
    { label: 'Home', route: '/frigo' },
    { label: 'Dashboard', route: '/frigo/dashboard' },
  ];

  ngOnInit() {
    this.sockets.joinProject('frigo');
  }

  ngOnDestroy() {
    this.sockets.leaveProject('frigo');
  }
}
