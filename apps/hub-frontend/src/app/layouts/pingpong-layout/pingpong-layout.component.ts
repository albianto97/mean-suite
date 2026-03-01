import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PingpongNavbarComponent } from '../../nav/pingpong-navbar/pingpong-navbar.component';

@Component({
  selector: 'app-pingpong-layout',
  standalone: true,
  imports: [RouterOutlet, PingpongNavbarComponent],
  templateUrl: './pingpong-layout.component.html',
  styleUrls: ['./pingpong-layout.component.css'],
})
export class PingpongLayoutComponent {}
