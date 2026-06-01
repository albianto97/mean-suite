import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, PercentPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SpeseAdvancedApiService } from '../../../core/spese/spese-advanced-api.service';
import { SpeseApiService } from '../../../core/spese/spese-api.service';

@Component({
  selector:'app-spese-budget-advanced',
  standalone:true,
  imports:[CommonModule, FormsModule, CurrencyPipe, PercentPipe],
  template:`
  <section class="budget-page">
    <header class="hero"><div><p class="eyebrow">Spese Budget</p><h1>Budget mensili e alert</h1><p>Confronta limiti, speso reale, ricorrenti e andamento rispetto al mese precedente.</p></div><button class="primary" (click)="load()">Aggiorna</button></header>

    <div class="toolbar"><label>Mese<input type="month" [(ngModel)]="monthKey" (change)="loadMovements()"></label></div>

    <div class="stats-grid">
      <article><span>{{totalBudget() | currency:'EUR'}}</span><small>budget totale</small></article>
      <article><span>{{spentThisMonth() | currency:'EUR'}}</span><small>speso mese</small></article>
      <article><span>{{remaining() | currency:'EUR'}}</span><small>residuo</small></article>
      <article><span>{{recurringTotal() | currency:'EUR'}}</span><small>ricorrenti attive</small></article>
    </div>

    <div class="grid two">
      <article class="panel">
        <h2>Budget per categoria</h2>
        <div class="budget-list" *ngIf="budgetRows().length; else noBudget">
          <article *ngFor="let row of budgetRows()" class="budget-row">
            <div class="row-head"><strong>{{row.category}}</strong><span>{{row.spent | currency:'EUR'}} / {{row.limit | currency:'EUR'}}</span></div>
            <div class="progress"><i [style.width.%]="row.percent" [class.warn]="row.percent>=80" [class.danger]="row.percent>=100"></i></div>
            <small [class.danger-text]="row.percent>=100">{{row.percent/100 | percent:'1.0-0'}} usato · {{row.remaining | currency:'EUR'}} residui</small>
          </article>
        </div>
        <ng-template #noBudget><div class="empty">Nessun budget avanzato configurato.</div></ng-template>
      </article>

      <article class="panel">
        <h2>Alert intelligenti</h2>
        <ul class="alerts" *ngIf="alerts().length; else noAlerts"><li *ngFor="let a of alerts()" [class.danger]="a.level==='danger'"><strong>{{a.title}}</strong><span>{{a.text}}</span></li></ul>
        <ng-template #noAlerts><div class="empty good">Nessun alert: spese sotto controllo.</div></ng-template>
      </article>
    </div>

    <div class="grid two">
      <article class="panel">
        <h2>Confronto mese precedente</h2>
        <div class="comparison"><div><strong>{{spentThisMonth() | currency:'EUR'}}</strong><span>Mese corrente</span></div><div><strong>{{spentPreviousMonth() | currency:'EUR'}}</strong><span>Mese precedente</span></div><div><strong [class.negative]="monthDelta()>0">{{monthDelta() | currency:'EUR'}}</strong><span>Differenza</span></div></div>
      </article>
      <article class="panel">
        <h2>Spese ricorrenti incluse</h2>
        <div class="recurring-list" *ngIf="recurring().length; else noRecurring"><p *ngFor="let r of recurring()"><strong>{{r.description || r.name}}</strong><span>{{(r.amount || r.value || 0) | currency:'EUR'}} · {{r.frequency || 'mensile'}}</span></p></div>
        <ng-template #noRecurring><div class="empty">Nessuna ricorrenza attiva.</div></ng-template>
      </article>
    </div>
  </section>`,
  styles:[`
    .budget-page{display:grid;gap:1.25rem;padding:1rem;max-width:1180px;margin:0 auto;color:var(--text,#102033)}.hero{display:flex;justify-content:space-between;gap:1rem;padding:1.25rem;border-radius:24px;background:linear-gradient(135deg,rgba(245,158,11,.18),rgba(239,68,68,.10));border:1px solid rgba(15,23,42,.08)}.hero h1{margin:.15rem 0;font-size:clamp(1.8rem,4vw,3rem)}.hero p{color:var(--muted,#64748b)}.eyebrow{font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#b45309}.primary{border:0;border-radius:999px;background:#f59e0b;color:#111827;font-weight:900;padding:.8rem 1rem;cursor:pointer}.toolbar label{display:grid;gap:.35rem;font-weight:800;max-width:220px}.toolbar input{border:1px solid rgba(15,23,42,.16);border-radius:14px;padding:.7rem;background:#fff;color:#102033}.stats-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:.75rem}.stats-grid article,.panel{background:var(--surface,#fff);border:1px solid rgba(15,23,42,.08);border-radius:22px;box-shadow:0 12px 32px rgba(15,23,42,.07)}.stats-grid article{padding:1rem}.stats-grid span{display:block;font-size:1.6rem;font-weight:900}.stats-grid small{color:var(--muted,#64748b)}.grid.two{display:grid;grid-template-columns:1fr 1fr;gap:1rem}.panel{padding:1.1rem}.panel h2{margin:0 0 .75rem}.budget-list{display:grid;gap:.75rem}.budget-row{padding:.8rem;border-radius:16px;background:rgba(15,23,42,.04)}.row-head{display:flex;justify-content:space-between;gap:.75rem}.progress{height:12px;background:rgba(148,163,184,.25);border-radius:999px;overflow:hidden;margin:.55rem 0}.progress i{display:block;height:100%;background:#22c55e;border-radius:999px}.progress i.warn{background:#f59e0b}.progress i.danger{background:#ef4444}.danger-text,.negative{color:#dc2626}.alerts{display:grid;gap:.6rem;list-style:none;padding:0;margin:0}.alerts li{padding:.85rem;border-radius:16px;background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.18)}.alerts li.danger{background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.18)}.alerts strong,.alerts span{display:block}.alerts span,.empty{color:var(--muted,#64748b)}.empty{padding:1rem;border-radius:16px;background:rgba(148,163,184,.10)}.empty.good{color:#166534;background:rgba(34,197,94,.12)}.comparison{display:grid;grid-template-columns:repeat(3,1fr);gap:.75rem}.comparison div{padding:1rem;border-radius:16px;background:rgba(15,23,42,.04)}.comparison strong{display:block;font-size:1.4rem}.comparison span,.recurring-list span{display:block;color:var(--muted,#64748b)}.recurring-list{display:grid;gap:.55rem}.recurring-list p{margin:0;padding:.75rem;border-radius:14px;background:rgba(15,23,42,.04)}@media(max-width:900px){.hero{display:block}.hero button{margin-top:1rem}.stats-grid{grid-template-columns:repeat(2,1fr)}.grid.two,.comparison{grid-template-columns:1fr}.budget-page{padding:.75rem}.row-head{display:block}}
  `]
})
export class SpeseBudgetAdvancedComponent implements OnInit{
  private advanced=inject(SpeseAdvancedApiService); private api=inject(SpeseApiService);
  budgets=signal<any[]>([]); movements=signal<any[]>([]); recurring=signal<any[]>([]); previousMovements=signal<any[]>([]);
  monthKey=new Date().toISOString().slice(0,7);
  ngOnInit(){this.load();}
  load(){this.advanced.budgets().subscribe(r=>this.budgets.set(r.budgets||[])); this.advanced.recurring().subscribe(r=>this.recurring.set(r.items||[])); this.loadMovements();}
  loadMovements(){const [y,m]=this.monthKey.split('-').map(Number); const from=`${this.monthKey}-01`; const to=new Date(y,m,0).toISOString().slice(0,10); const prevDate=new Date(y,m-2,1); const prevKey=prevDate.toISOString().slice(0,7); const py=prevDate.getFullYear(), pm=prevDate.getMonth()+1; const pto=new Date(py,pm,0).toISOString().slice(0,10); this.api.listMovements({from,to} as any).subscribe(r=>this.movements.set(r.movements||[])); this.api.listMovements({from:`${prevKey}-01`,to:pto} as any).subscribe(r=>this.previousMovements.set(r.movements||[]));}
  totalBudget=computed(()=>this.currentBudgets().reduce((s,b)=>s+this.limitOf(b),0));
  spentThisMonth=computed(()=>this.movements().filter(m=>m.amount<0).reduce((s,m)=>s+Math.abs(m.amount),0));
  spentPreviousMonth=computed(()=>this.previousMovements().filter(m=>m.amount<0).reduce((s,m)=>s+Math.abs(m.amount),0));
  monthDelta=computed(()=>this.spentThisMonth()-this.spentPreviousMonth());
  remaining=computed(()=>this.totalBudget()-this.spentThisMonth());
  recurringTotal=computed(()=>this.recurring().reduce((s,r)=>s+Math.abs(Number(r.amount||r.value||0)),0));
  budgetRows=computed(()=>this.currentBudgets().map(b=>{const cat=b.category||'Generale'; const limit=this.limitOf(b); const spent=this.movements().filter(m=>m.amount<0 && (m.category||'Generale')===cat).reduce((s,m)=>s+Math.abs(m.amount),0); return {category:cat,limit,spent,remaining:limit-spent,percent:limit?Math.min(140,spent/limit*100):0};}).sort((a,b)=>b.percent-a.percent));
  alerts=computed(()=>{const list:any[]=[]; this.budgetRows().forEach(r=>{if(r.percent>=100)list.push({level:'danger',title:`Budget ${r.category} superato`,text:`Hai superato il limite di ${(r.spent-r.limit).toFixed(2)} €.`}); else if(r.percent>=80)list.push({level:'warn',title:`Budget ${r.category} quasi esaurito`,text:`Resta circa ${r.remaining.toFixed(2)} €.`});}); if(this.monthDelta()>0)list.push({level:'warn',title:'Mese più costoso del precedente',text:`Stai spendendo ${this.monthDelta().toFixed(2)} € in più.`}); return list;});
  private currentBudgets(){const [year,month]=this.monthKey.split('-').map(Number); return this.budgets().filter(b=>(!b.year||b.year===year)&&(!b.month||b.month===month));}
  private limitOf(b:any){return Number(b.limitAmount ?? b.limit ?? b.amount ?? 0);}
}
