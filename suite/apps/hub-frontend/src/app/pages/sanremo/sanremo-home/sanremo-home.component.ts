import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-sanremo-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sanremo-home.component.html',
  styleUrls: ['./sanremo-home.component.css'],
})
export class SanremoHomeComponent {}
