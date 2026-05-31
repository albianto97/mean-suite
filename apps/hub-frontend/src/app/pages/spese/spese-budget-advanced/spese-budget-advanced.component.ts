import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SpeseAdvancedApiService } from '../../../core/spese/spese-advanced-api.service';
@Component({selector:'app-spese-budget-advanced',standalone:true,imports:[CommonModule],template:`<section class="page"><h1>Budget</h1><article *ngFor="let b of budgets()">{{b.category}} {{(b.limitAmount ?? b.limit)|currency:'EUR'}}</article></section>`})
export class SpeseBudgetAdvancedComponent implements OnInit{private api=inject(SpeseAdvancedApiService); budgets=signal<any[]>([]); ngOnInit(){this.api.budgets().subscribe(r=>this.budgets.set(r.budgets))}}
