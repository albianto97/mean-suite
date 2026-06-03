import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, PercentPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SpeseAdvancedApiService } from '../../../core/spese/spese-advanced-api.service';
import { SpeseApiService } from '../../../core/spese/spese-api.service';

@Component({
  selector:'app-spese-budget-advanced',
  standalone:true,
  imports:[CommonModule, FormsModule, CurrencyPipe, PercentPipe],
  templateUrl: './spese-budget-advanced.component.html',
  styleUrls: ['./spese-budget-advanced.component.css']})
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
