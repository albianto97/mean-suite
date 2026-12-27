import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SpeseApiService } from '../../../core/spese/spese-api.service';
import { SpeseMovement, SpesePriority } from '../../../core/spese/spese.models';

@Component({ selector: 'app-spese-movement-list', standalone: true, imports: [CommonModule, FormsModule, RouterLink], templateUrl: './spese-movement-list.component.html', styleUrls: ['./spese-movement-list.component.css'] })
export class SpeseMovementListComponent implements OnInit {
  private api = inject(SpeseApiService);
  movements: SpeseMovement[] = [];
  year = new Date().getFullYear();
  month: number | '' = '';
  description = '';
  priority: SpesePriority | '' = '';
  priorities: SpesePriority[] = ['Guadagno 🪙','Primarie 🟢','Secondarie 🟤','Futuro🔴','Contestate 🔵'];
  months = Array.from({length: 12}, (_, i) => i + 1);
  error = '';
  ngOnInit(){ this.load(); }
  load(){ this.api.listMovements({year:this.year, month:this.month || undefined, description:this.description, priority:this.priority}).subscribe({next:r=>this.movements=r.movements,error:e=>this.error=e.error?.error||'Errore caricamento'}); }
  delete(m: SpeseMovement){ if(!m.editable) return; if(confirm('Eliminare movimento?')) this.api.deleteMovement(m._id).subscribe(()=>this.load()); }
  money(v:number){ return new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(v||0); }
}
