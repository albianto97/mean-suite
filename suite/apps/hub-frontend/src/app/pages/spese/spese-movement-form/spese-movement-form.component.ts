import {SpeseMovement} from '../../../core/spese/spese.models';
import {Input,Output,EventEmitter,ViewEncapsulation} from '@angular/core';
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

  @Input() movement?: SpeseMovement;
  @Output() closed=new EventEmitter<boolean>();
  category = '';
  query = '';
  get categories(){return [...new Set(this.scoped.map(x=>x.category))].sort((a,b)=>a.localeCompare(b,'it'))}
  scope='all'; kind='Uscita'; payment=''; saving=false;
  changeKind(k:string){if(k===this.kind)return;this.kind=k;this.scope="all";this.category=this.query='';this.selectDescription('')}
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
        const m=this.movement;
        if(m){
          const notes=m.notes||'';
          const prefix=/^Pagamento: (Carta|Contanti|Conto)(?:\r?\n|$)/;
          this.payment=notes.match(prefix)?.[1]||'';
          this.kind=m.priority.startsWith('Guadagno')?'Entrata':'Uscita';
          this.form={description:m.description,amount:m.amount,date:m.date.slice(0,10),notes:notes.replace(prefix,'')};
          this.selectDescription(m.legend?.description||m.description);
        }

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
    if(!amount||!Number.isFinite(amount)||amount<=0||Math.abs(amount*100-Math.round(amount*100))>1e-6||!this.form.date||!this.scoped.some(l=>l.description===this.form.description)){
      this.error='Verifica importo, data e descrizione.';return;
    }
    const notes=[this.payment?'Pagamento: '+this.payment:'',this.form.notes].filter(Boolean).join('\n');
    this.saving=true;
    const editing=this.movement;
    const payload={...this.form,amount,notes};
    if(editing && payload.date===editing.date.slice(0,10))payload.date=editing.date;
    const request=editing?this.api.updateMovement(editing._id,payload):this.api.createMovement(payload);
    request.subscribe({
      next: () => editing?this.closed.emit(true):this.router.navigateByUrl('/spese/movimenti'),
      error: e=>{this.saving=false;this.error=e.error?.error||'Errore salvataggio'},
    });
  }
}
