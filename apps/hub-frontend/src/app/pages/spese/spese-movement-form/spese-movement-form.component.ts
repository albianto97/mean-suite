import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SpeseApiService } from '../../../core/spese/spese-api.service';

@Component({ selector: 'app-spese-movement-form', standalone: true, imports: [CommonModule, FormsModule, RouterLink], templateUrl: './spese-movement-form.component.html', styleUrls: ['./spese-movement-form.component.css'] })
export class SpeseMovementFormComponent {
  private api = inject(SpeseApiService); private router = inject(Router);
  form = { description: '', amount: 0, date: new Date().toISOString().slice(0,10), notes: '' };
  error = '';
  save(){ this.error=''; this.api.createMovement(this.form).subscribe({next:()=>this.router.navigateByUrl('/spese/movimenti'), error:e=>this.error=e.error?.error||'Errore salvataggio'}); }
}
