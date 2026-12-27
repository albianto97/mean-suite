import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SpeseApiService } from '../../../core/spese/spese-api.service';
import { UserStore } from '../../../core/auth/user-store.service';
import { SpeseLegend, SpesePriority } from '../../../core/spese/spese.models';

@Component({ selector: 'app-spese-legend', standalone: true, imports: [CommonModule, FormsModule], templateUrl: './spese-legend.component.html', styleUrls: ['./spese-legend.component.css'] })
export class SpeseLegendComponent implements OnInit {
  private api = inject(SpeseApiService);
  private userStore = inject(UserStore);
  isAdmin = this.userStore.isAdmin;
  search='';
  scope='all';
  get scoped(){return this.legends.filter(l=>this.scope==='all'||(this.scope==='base'?l.base:!l.base))}
  get filtered(){return this.scoped.filter(l=>(l.description+' '+l.category).toLowerCase().includes(this.search.trim().toLowerCase()))}
  legends: SpeseLegend[] = [];
  priorities: SpesePriority[] = ['Guadagno 🪙','Primarie 🟢','Secondarie 🟤','Futuro🔴','Contestate 🔵'];
  form: { description: string; category: string; priority: SpesePriority; color: string } = { description: '', category: '', priority: 'Secondarie 🟤', color: '#64748b' };
  editingId: string | null = null;
  error = '';
  ngOnInit(){ this.load(); }
  load(){ this.api.listLegends().subscribe({next:r=>this.legends=r.legends,error:e=>this.error=e.error?.error||'Errore caricamento'}); }
  edit(l: SpeseLegend){ this.editingId = l._id; this.form = { description:l.description, category:l.category, priority:l.priority, color:l.color }; }
  reset(){ this.editingId=null; this.form={ description:'', category:'', priority:'Secondarie 🟤', color:'#64748b' }; }
  save(){ const req = this.editingId ? this.api.updateLegend(this.editingId, this.form) : this.api.createLegend(this.form); req.subscribe({next:()=>{this.reset();this.load();}, error:e=>this.error=e.error?.error||'Errore salvataggio'}); }
  delete(l: SpeseLegend){ if(confirm('Eliminare voce legenda?')) this.api.deleteLegend(l._id).subscribe(()=>this.load()); }
}
