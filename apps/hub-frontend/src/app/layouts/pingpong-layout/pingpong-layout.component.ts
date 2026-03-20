import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {TopbarComponent} from "../../ui/topbar/topbar/topbar.component";
import {SocketService} from "../../core/socket/socket.service";
import {MobileMenuLink} from "../../ui/mobile-menu/mobile-menu/mobile-menu.component";
import {getProjectByKey} from "../../core/projects/project.config";


@Component({
  selector: 'app-pingpong-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './pingpong-layout.component.html',
  styleUrls: ['./pingpong-layout.component.css'],
})
export class PingpongLayoutComponent implements OnInit, OnDestroy {
  private sockets = inject(SocketService);

  project = getProjectByKey('pingpong')!;

  links: MobileMenuLink[] = [
    { label: 'Home', route: '/pingpong' },
    { label: 'Dashboard', route: '/pingpong/dashboard' },
  ];

  ngOnInit() {
    this.sockets.joinProject('pingpong');
  }

  ngOnDestroy() {
    this.sockets.leaveProject('pingpong');
  }
}