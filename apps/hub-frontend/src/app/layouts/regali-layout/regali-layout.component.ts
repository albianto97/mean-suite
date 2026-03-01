import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { RegaliNavbarComponent } from '../../nav/regali-navbar/regali-navbar.component';

@Component({
  selector: 'app-regali-layout',
  standalone: true,
  imports: [RouterOutlet, RegaliNavbarComponent],
  templateUrl: './regali-layout.component.html',
  styleUrls: ['./regali-layout.component.css'],
})
export class RegaliLayoutComponent {}
