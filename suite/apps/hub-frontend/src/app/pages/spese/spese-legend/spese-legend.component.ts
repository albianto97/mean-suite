import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SpeseApiService } from '../../../core/spese/spese-api.service';
import { UserStore } from '../../../core/auth/user-store.service';
import { SpeseLegend, SpesePriority } from '../../../core/spese/spese.models';

@Component({encapsulation:ViewEncapsulation.ShadowDom, selector: 'app-spese-legend', standalone: true, imports: [CommonModule, FormsModule], templateUrl: './spese-legend.component.html', styleUrls: ['../ledger.css'], styles:['section{margin:12px 0} .cat button{padding:7px} .editor{padding:16px;border:0;border-radius:20px;width:min(410px,94%);background:var(--paper);color:var(--ink)} .editor label{display:grid;gap:4px;margin:12px 0} .editor input,.editor select{background:var(--track)!important;color:var(--ink)!important;padding:10px} .editor::backdrop{background:#10213e70}'] })
export class SpeseLegendComponent implements OnInit {
  private api = inject(SpeseApiService);
  private userStore = inject(UserStore);
  isAdmin = this.userStore.isAdmin;
  search='';
  scope='all';
  get scoped(){return this.legends.filter(l=>this.scope==='all'||(this.scope==='base'?l.base:!l.base))}
  get filtered(){return this.scoped.filter(l=>(l.description+' '+l.category).toLowerCase().includes(this.search.trim().toLowerCase()))}
  get groups(){
    const list=new Map<string,SpeseLegend[]>();
    for(const entry of this.filtered){
      if(!list.has(entry.category))list.set(entry.category,[]);
      list.get(entry.category)!.push(entry);
    }
    return Array.from(list,([category,items])=>({category,items}));
  }
  dialog?:HTMLDialogElement;
  show(dialog:HTMLDialogElement,l?:SpeseLegend,add=false){
    this.reset();this.error='';this.dialog=dialog;
    if(l){this.edit(l);if(add){this.editingId=null;this.form.description=''}}
    dialog.showModal();
  }
  legends: SpeseLegend[] = [];
  priorities: SpesePriority[] = ['Guadagno 🪙','Primarie 🟢','Secondarie 🟤','Futuro🔴','Contestate 🔵'];
  form: { description: string; category: string; priority: SpesePriority; color: string } = { description: '', category: '', priority: 'Secondarie 🟤', color: '#64748b' };
  editingId: string | null = null;
  error = '';
  ngOnInit(){ this.load(); }
  load(){ this.api.listLegends().subscribe({next:r=>this.legends=r.legends,error:e=>this.error=e.error?.error||'Errore caricamento'}); }
  edit(l: SpeseLegend){ this.editingId = l._id; this.form = { description:l.description, category:l.category, priority:l.priority, color:l.color }; }
  reset(){ this.editingId=null; this.form={ description:'', category:'', priority:'Secondarie 🟤', color:'#64748b' }; }
  save(){ const req = this.editingId ? this.api.updateLegend(this.editingId, this.form) : this.api.createLegend(this.form); req.subscribe({next:()=>{this.dialog?.close();this.reset();this.load();}, error:e=>this.error=e.error?.error||'Errore salvataggio'}); }
  delete(l: SpeseLegend){ if(confirm('Eliminare voce legenda?')) this.api.deleteLegend(l._id).subscribe(()=>this.load()); }
}
