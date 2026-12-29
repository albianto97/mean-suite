import {SpeseRecurringService} from '../../../core/spese/spese-recurring.service';
import {forkJoin} from 'rxjs';
import {ViewEncapsulation} from '@angular/core';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, PercentPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SpeseBudgetService } from '../../../core/spese/spese-budget.service';
import { SpeseApiService } from '../../../core/spese/spese-api.service';

@Component({
  encapsulation:ViewEncapsulation.ShadowDom,
  selector:'app-spese-budget-advanced',
  standalone:true,
  imports:[CommonModule, FormsModule, CurrencyPipe, PercentPipe],
  templateUrl: './spese-budget-advanced.component.html',
  styleUrls: ['../simple.css']})
export class SpeseBudgetAdvancedComponent implements OnInit{
  private advanced=inject(SpeseBudgetService); private api=inject(SpeseApiService);
  budgets=signal<any[]>([]); movements=signal<any[]>([]); recurring=signal<any[]>([]); previousMovements=signal<any[]>([]);
  private recurringApi=inject(SpeseRecurringService);
  monthKey=new Date().toLocaleDateString('sv-SE').slice(0,7);
  error='';
  private request=0;
  ngOnInit(){this.load()}
  load(){
    if(!this.monthKey)return;
    const seq=++this.request;
    this.error='';
    const [year,month]=this.monthKey.split('-').map(Number);
    forkJoin({
      limits:this.advanced.list(year),repeats:this.recurringApi.list(),
      current:this.api.listMovements({year,month}),
      previous:this.api.listMovements({year:month===1?year-1:year,month:month===1?12:month-1})
    }).subscribe({next:r=>{
      if(seq!==this.request)return;
      this.budgets.set(r.limits.budgets);
      this.recurring.set(r.repeats.recurring.filter(x=>x.active&&(x.frequency==='monthly'||month===1)));
      this.movements.set(r.current.movements);
      this.previousMovements.set(r.previous.movements);
    },error:()=>{if(seq===this.request)this.error='Caricamento non riuscito. Riprova.'}});
  }
  totalBudget=computed(()=>this.currentBudgets().reduce((s,b)=>s+this.limitOf(b),0));
  spentThisMonth=computed(()=>this.movements().filter(m=>!m.priority.startsWith('Guadagno')).reduce((s,m)=>s+Math.abs(m.amount),0));
  spentPreviousMonth=computed(()=>this.previousMovements().filter(m=>!m.priority.startsWith('Guadagno')).reduce((s,m)=>s+Math.abs(m.amount),0));
  monthDelta=computed(()=>this.spentThisMonth()-this.spentPreviousMonth());
  remaining=computed(()=>this.budgetRows().reduce((sum,row)=>sum+row.remaining,0));
  recurringTotal=computed(()=>this.recurring().reduce((s,r)=>s+Math.abs(Number(r.amount||r.value||0)),0));
  budgetRows=computed(()=>this.currentBudgets().map(b=>{const cat=b.category||'Generale'; const limit=this.limitOf(b); const spent=this.movements().filter(m=>!m.priority.startsWith('Guadagno') && (m.category||'Generale')===cat).reduce((s,m)=>s+Math.abs(m.amount),0); return {category:cat,limit,spent,remaining:limit-spent,percent:limit?spent/limit*100:0};}).sort((a,b)=>b.percent-a.percent));
  alerts=computed(()=>{const list:any[]=[]; this.budgetRows().forEach(r=>{if(r.percent>=100)list.push({level:'danger',title:`Budget ${r.category} superato`,text:`Hai superato il limite di ${(r.spent-r.limit).toFixed(2)} €.`}); else if(r.percent>=80)list.push({level:'warn',title:`Budget ${r.category} quasi esaurito`,text:`Resta circa ${r.remaining.toFixed(2)} €.`});}); if(this.monthDelta()>0)list.push({level:'warn',title:'Mese più costoso del precedente',text:`Stai spendendo ${this.monthDelta().toFixed(2)} € in più.`}); return list;});
  private currentBudgets(){const [year,month]=this.monthKey.split('-').map(Number); return this.budgets().filter(b=>(!b.year||b.year===year)&&b.month===month);}
  private limitOf(b:any){return Number(b.limitAmount ?? b.limit ?? b.amount ?? 0);}
}
