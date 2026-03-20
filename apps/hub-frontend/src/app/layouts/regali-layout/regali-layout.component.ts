import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {TopbarComponent} from "../../ui/topbar/topbar/topbar.component";
import {SocketService} from "../../core/socket/socket.service";
import {MobileMenuLink} from "../../ui/mobile-menu/mobile-menu/mobile-menu.component";
import {getProjectByKey} from "../../core/projects/project.config";

@Component({
  selector: 'app-regali-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './regali-layout.component.html',
  styleUrls: ['./regali-layout.component.css'],
})
export class RegaliLayoutComponent implements OnInit, OnDestroy {
  private sockets = inject(SocketService);

  project = getProjectByKey('regali')!;

  links: MobileMenuLink[] = [
    { label: 'Home', route: '/regali' },
    { label: 'Dashboard', route: '/regali/dashboard' },
  ];

  ngOnInit() {
    this.sockets.joinProject('regali');
  }

  ngOnDestroy() {
    this.sockets.leaveProject('regali');
  }
}