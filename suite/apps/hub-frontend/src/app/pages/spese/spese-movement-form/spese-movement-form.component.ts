/// <reference types="node" />
import {receiptAmounts} from '../receipt';
import {Voice,Drafts} from '../../../voice';
import {parseItalian,groceries} from '../../../italian';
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
  imports:[Voice,CommonModule, FormsModule, RouterLink],
  templateUrl: './spese-movement-form.component.html',
  styleUrls: ['../simple.css'],
})
export class SpeseMovementFormComponent implements OnInit {
  sourceKeys?:string[];
  drafts=inject(Drafts);
  dictate(text:string){
    const p=parseItalian(text);
    this.changeKind(/guadagn|incass|stipendio|entrata/i.test(text)?'Entrata':'Uscita');
    this.scope='all';this.category=this.query='';
    this.form.amount=p.amount;this.form.date=p.date;this.payment=p.payment;
    const words=(s:string)=>s.toLowerCase().replace(/[^a-zà-ÿ0-9]+/g,' ').trim();
    const matches=this.scoped.filter(l=>words(l.description)&&(' '+words(text)+' ').includes(' '+words(l.description)+' '));
    this.selectDescription(matches.length===1?matches[0].description:'');
    this.form.notes=text.slice(0,350);
    this.error=matches.length===1?'':'Scegli la descrizione corretta e verifica i dati.';
  }

  private api = inject(SpeseApiService);
  private router = inject(Router);

  @Input() duplicate=false;
  receipt?:string|null;
  scanning=false;scanMessage='';totals:number[]=[];
  async scan(){
    const photo=this.receipt;
    if(!photo||this.scanning)return;
    this.scanning=true;this.totals=[];this.scanMessage='Lettura sul dispositivo…';
    let worker;
    try{
      const lib=await import('tesseract.js');const {createWorker}=lib.default??lib;
      const root=location.origin+'/ocr';
      worker=await createWorker('ita',1,{workerPath:root+'/worker.min.js',corePath:root+'/tesseract-core-lstm.wasm.js',langPath:root,workerBlobURL:false});
      const result=await worker.recognize(photo);
      if(this.receipt!==photo)return;
      this.totals=receiptAmounts(result.data.text);
      this.scanMessage=this.totals.length?'Confronta con la foto e scegli l’importo.':'Totale non riconosciuto. Inseriscilo a mano.'
    }catch{this.scanMessage='Lettura non riuscita. Inserisci il totale manualmente.'}
    finally{this.scanning=false;void worker?.terminate()}
  }
  async photo(input:HTMLInputElement){
    this.totals=[];this.scanMessage='';
    const file=input.files?.[0];if(!file)return;
    this.saving=true;this.error='';
    try{
      if(file.size>16000000)throw Error();
      const img=await createImageBitmap(file);
      const canvas=document.createElement('canvas'),scale=Math.min(1,1450/Math.max(img.width,img.height));
      canvas.width=img.width*scale;canvas.height=img.height*scale;
      canvas.getContext('2d')!.drawImage(img,0,0,canvas.width,canvas.height);img.close();
      for(const q of [.8,.6,.4]){
        const data=canvas.toDataURL('image/jpeg',q);
        if(data.length<600000&&data.startsWith('data:image/jpeg')){this.receipt=data;return}
      }
      throw Error();
    }catch{this.error='Foto non allegata. Prova con un’immagine più piccola.'}finally{input.value='';this.saving=false}
  }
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
        if(!m){
          this.sourceKeys=this.drafts.sources();
          const text=this.drafts.take('spese');
          if(text&&this.sourceKeys){
            const entry=JSON.parse(text);
            this.changeKind('Uscita');
            this.form.amount=entry.amount;
            this.form.notes=entry.name;
            if(entry.date)this.form.date=entry.date;
          }else if(text)this.dictate(text)
        }
        if(m){
          const notes=m.notes||'';
          const prefix=/^Pagamento: (Carta|Contanti|Conto)(?:\r?\n|$)/;
          this.payment=notes.match(prefix)?.[1]||'';
          this.kind=m.priority.startsWith('Guadagno')?'Entrata':'Uscita';
          this.form={description:m.description,amount:m.amount,date:this.duplicate?new Date().toLocaleDateString("sv-SE"):m.date.slice(0,10),notes:notes.replace(prefix,'')};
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
    const editing=this.duplicate?undefined:this.movement;
    const payload={...this.form,amount,notes,receipt:this.receipt,sourceKeys:this.sourceKeys};
    if(editing && payload.date===editing.date.slice(0,10))payload.date=editing.date;
    const request=editing?this.api.updateMovement(editing._id,payload):this.api.createMovement(payload);
    request.subscribe({
      next: () => this.movement?this.closed.emit(true):this.router.navigateByUrl('/spese/movimenti'),
      error: e=>{this.saving=false;this.error=e.error?.error||'Errore salvataggio'},
    });
  }
}
