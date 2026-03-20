import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {TopbarComponent} from "../../ui/topbar/topbar/topbar.component";
import {SocketService} from "../../core/socket/socket.service";
import {MobileMenuLink} from "../../ui/mobile-menu/mobile-menu/mobile-menu.component";
import {getProjectByKey} from "../../core/projects/project.config";


@Component({
  selector: 'app-sanremo-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './sanremo-layout.component.html',
  styleUrls: ['./sanremo-layout.component.css'],
})
export class SanremoLayoutComponent implements OnInit, OnDestroy {
  private sockets = inject(SocketService);

  project = getProjectByKey('sanremo')!;

  links: MobileMenuLink[] = [
    { label: 'Home', route: '/sanremo' },
    { label: 'Dashboard', route: '/sanremo/dashboard' },
  ];

  ngOnInit() {
    this.sockets.joinProject('sanremo');
  }

  ngOnDestroy() {
    this.sockets.leaveProject('sanremo');
  }
}