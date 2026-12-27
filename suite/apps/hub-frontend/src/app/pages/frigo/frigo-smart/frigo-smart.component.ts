import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FrigoProduct, FrigoService } from '../../../core/frigo/frigo.service';

type RecipeSuggestion = { title: string; description: string; ingredients: string[]; missing: string[]; score: number };

@Component({
  selector: 'app-frigo-smart',
  standalone: true,
  imports: [CommonModule, DecimalPipe],
  templateUrl: './frigo-smart.component.html',
  styleUrls: ['./frigo-smart.component.css']})
export class FrigoSmartComponent implements OnInit {
  private api = inject(FrigoService);
  products = signal<FrigoProduct[]>([]);
  expired = computed(() => this.products().filter(p => p.daysToExpiry < 0 || p.status === 'expired'));
  expiringSoon = computed(() => this.products().filter(p => p.daysToExpiry >= 0 && p.daysToExpiry <= 7));
  priorityProducts = computed(() => [...this.expired(), ...this.expiringSoon()].sort((a,b) => a.daysToExpiry - b.daysToExpiry).slice(0, 10));
  shoppingItems = computed(() => this.products().filter(p => p.lowStock || p.inShoppingList));
  wasteRisk = computed(() => this.products().filter(p => p.daysToExpiry >= 0 && p.daysToExpiry <= 7 && (p.quantity || 0) > 0).length);
  recipes = computed<RecipeSuggestion[]>(() => this.buildRecipes(this.products()));
  ngOnInit(){ this.load(); }
  load(){ this.api.getDashboard().subscribe(r => this.products.set(r.products || [])); }
  expiryLabel(p: FrigoProduct){ if(p.daysToExpiry < 0) return `scaduto da ${Math.abs(p.daysToExpiry)}g`; if(p.daysToExpiry === 0) return 'scade oggi'; return `${p.daysToExpiry}g`; }
  private buildRecipes(products: FrigoProduct[]): RecipeSuggestion[]{
    const names = products.map(p => `${p.name} ${p.category}`.toLowerCase());
    const recipes = [
      {title:'Pasta svuota-frigo', description:'Base veloce per verdure, formaggi o conserve da finire.', need:['pasta','pomodoro','formaggio','zucchina','verdura']},
      {title:'Frittata anti-spreco', description:'Ottima per consumare uova, verdure e piccoli avanzi.', need:['uova','formaggio','verdura','zucchina','patata']},
      {title:'Bowl dispensa', description:'Piatto unico con cereali, legumi e ingredienti freschi vicini alla scadenza.', need:['riso','legumi','insalata','tonno','mais']},
    ];
    return recipes.map(r => {
      const found = r.need.filter(i => names.some(n => n.includes(i)));
      const missing = r.need.filter(i => !found.includes(i)).slice(0, 3);
      return {title:r.title, description:r.description, ingredients:found, missing, score: Math.round((found.length / r.need.length) * 100)};
    }).sort((a,b)=>b.score-a.score);
  }
}
