import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SanremoNavbarComponent } from '../../nav/sanremo-navbar/sanremo-navbar.component';
import { SocketService } from '../../core/socket/socket.service';

@Component({
  selector: 'app-sanremo-layout',
  standalone: true,
  imports: [RouterOutlet, SanremoNavbarComponent],
  templateUrl: './sanremo-layout.component.html',
  styleUrls: ['./sanremo-layout.component.css'],
})
export class SanremoLayoutComponent implements OnInit, OnDestroy {
  private sockets = inject(SocketService);

  ngOnInit() {
    this.sockets.joinProject('sanremo');
  }

  ngOnDestroy() {
    this.sockets.leaveProject('sanremo');
  }
}