import {ViewEncapsulation} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SpeseApiService } from '../../../core/spese/spese-api.service';
import { SpeseLegend } from '../../../core/spese/spese.models';

@Component({
  encapsulation:ViewEncapsulation.ShadowDom,
  selector: 'app-spese-movement-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './spese-movement-form.component.html',
  styleUrls: ['../simple.css'],
})
export class SpeseMovementFormComponent implements OnInit {
  private api = inject(SpeseApiService);
  private router = inject(Router);

  category = '';
  query = '';
  get categories(){return [...new Set(this.scoped.map(x=>x.category))].sort((a,b)=>a.localeCompare(b,'it'))}
  scope='all'; kind='Uscita'; payment=''; saving=false;
  changeKind(k:string){this.kind=k;this.category=this.query='';this.selectDescription('')}
  get scoped(){return this.legends.filter(l=>(this.scope==='all'||(this.scope==='base'?l.base:!l.base))&&l.priority.startsWith('Guadagno')===(this.kind==='Entrata'))}
  get filtered(){return this.scoped.filter(l=>(!this.category||this.category===l.category)&&l.description.toLowerCase().includes(this.query.trim().toLowerCase()))}
  filterChanged(){this.selectDescription(this.filtered.length===1?this.filtered[0].description:'')}
  legends: SpeseLegend[] = [];
  selectedLegend: SpeseLegend | null = null;
  form = { description: '', amount: null as number|null, date: new Date().toLocaleDateString('sv-SE'), notes: '' };
  error = '';

  ngOnInit() {
    this.api.listLegends().subscribe({
      next: (r) => {
        this.legends = r.legends;

      },
      error: (e) => (this.error = e.error?.error || 'Errore caricamento legenda'),
    });
  }

  selectDescription(description: string) {
    this.form.description = description;
    this.selectedLegend = this.legends.find((l) => l.description === description) ?? null;
  }

  save() {
    this.error = '';
    if (!this.form.description) {
      this.error = 'Scegli una descrizione dalla legenda';
      return;
    }
    if(this.saving)return;
    const amount=this.form.amount;
    if(!amount||amount<=0||!this.form.date||!this.scoped.some(l=>l.description===this.form.description)){
      this.error='Verifica importo, data e descrizione.';return;
    }
    const notes=[this.payment?'Pagamento: '+this.payment:'',this.form.notes].filter(Boolean).join('\n');
    this.saving=true;
    this.api.createMovement({...this.form,amount,notes}).subscribe({
      next: () => this.router.navigateByUrl('/spese/movimenti'),
      error: e=>{this.saving=false;this.error=e.error?.error||'Errore salvataggio'},
    });
  }
}
