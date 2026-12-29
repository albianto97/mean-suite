import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TopbarComponent } from '../../ui/topbar/topbar/topbar.component';
import { getProjectByKey } from '../../core/projects/project.config';
import { MobileMenuLink } from '../../ui/mobile-menu/mobile-menu/mobile-menu.component';
import { SocketService } from '../../core/socket/socket.service';

@Component({
  selector: 'app-valigia-layout',
  standalone: true,
  imports: [RouterOutlet, TopbarComponent],
  templateUrl: './valigia-layout.component.html',
  styleUrls: ['./valigia-layout.component.css'],
})
export class ValigiaLayoutComponent implements OnInit, OnDestroy {
  private readonly sockets = inject(SocketService);

  project = getProjectByKey('valigia')!;

  links: MobileMenuLink[] = [
    { label: 'Viaggi', route: '/valigia' },
    { label: 'Nuovo viaggio', route: '/valigia/new' },
    { label: 'Dashboard', route: '/valigia/dashboard' },
    { label: 'Preset', route: '/valigia/presets' },
    { label:'Preferenze viaggio',route:'/valigia/settings' },{ label:'Impostazioni',route:'/valigia/settings-ui' },
  ];

  ngOnInit(): void {
    this.sockets.joinProject('valigia');
  }

  ngOnDestroy(): void {
    this.sockets.leaveProject('valigia');
  }
}
