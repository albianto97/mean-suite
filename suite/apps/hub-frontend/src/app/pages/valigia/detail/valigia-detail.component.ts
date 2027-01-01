import {single} from '../../../launch';
import {Book} from '../../tools/data';
import {HttpClient} from '@angular/common/http';
import {environment} from '../../../../environments/environment';
import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, finalize, takeUntil } from 'rxjs';
import { PackingItem, ShareRole, ValigiaEstimate, ValigiaShare, ValigiaTrip } from '../../../core/valigia/valigia.models';
import { ValigiaApiService } from '../../../core/valigia/valigia-api.service';
import { SocketService } from '../../../core/socket/socket.service';
import { UserStore } from '../../../core/auth/user-store.service';

@Component({
  standalone: true,
  selector: 'app-valigia-detail',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './valigia-detail.component.html',
  styleUrls: ['./valigia-detail.component.css'],
})
export class ValigiaDetailComponent implements OnInit, OnDestroy {
  foreign=0;
  addDoc(){
    this.plan.documents??=[];
    this.plan.documents.push({title:'',url:''})
  }
  plan:any; lists:any[]=[];planDate='';planStatus='';
  get linked(){return this.lists.find(l=>l.id===this.plan?.book)}
  get spent(){return this.linked?.content.rows.reduce((v:number,r:any)=>v+(r.type==='Rimborso'?0:Math.round(r.amount*100)),0)/100||0}
  get daysLeft(){return this.trip?.answers.startDate?Math.round((Date.parse(this.trip.answers.startDate.slice(0,10))-Date.parse(new Date().toLocaleDateString('sv-SE')))/86400000):null}
  savePlan(){
    if(!this.trip||this.saving)return;
    this.saving=true;
    this.http.post<any>(environment.apiBaseUrl+'/api/valigia/extra/plan',{...this.plan,id:this.trip._id,updatedAt:this.planDate}).subscribe({
      next:r=>{this.saving=false;this.plan=null;this.applyTrip(r.trip);this.planStatus='Itinerario salvato'},
      error:e=>{this.saving=false;this.planStatus=e.error?.message||'Verifica accesso e aggiornamenti del viaggio.'}
    })
  }
  onlyMissing=false;
  limit=10;emptyWeight=0;
  get kg(){return this.allItems.reduce((sum,i)=>sum+(i.weightGrams||0)*i.qty/1000,Number(this.emptyWeight||0))}
  get missing(){return this.allItems.filter(x=>x.qty&&!x.weightGrams).length}
  private http=inject(HttpClient);
  offline(){
    if(!this.trip||!confirm('Salvare su questo dispositivo una lista leggibile anche senza login? Sostituirà la precedente. Salva prima le modifiche online.'))return;
    if(!navigator.serviceWorker?.controller){this.errorMessage='Apri tramite HTTPS o localhost e ricarica una volta per abilitare la modalità offline.';return}
    const t=this.trip;
    try{
      localStorage.setItem('albi-travel',JSON.stringify({title:t.answers.title,id:t._id,user:this.userStore.user()?.sub,updatedAt:t.updatedAt,items:t.items.map(({label,checked,weightGrams,qty})=>({label,checked,weightGrams,qty}))}));
      location.assign('/assets/viaggio.html');
    }catch{this.errorMessage='Impossibile creare la copia locale.'}
  }
  importChecks(){
    const t=JSON.parse(localStorage.getItem('albi-travel')||'null');
    if(!this.trip||t?.id!==this.trip._id||t.user!==this.userStore.user()?.sub){this.errorMessage='Nessuna copia per questo viaggio e account.';return}
    if(!confirm('Applicare le spunte offline al viaggio salvato? Le modifiche non salvate andranno perse.'))return;
    this.saving=true;
    this.http.post<{trip:ValigiaTrip}>(environment.apiBaseUrl+'/api/valigia/extra/sync',{id:t.id,updatedAt:t.updatedAt,checked:t.items.map((i:any)=>!!i.checked)}).subscribe({
      next:r=>{this.saving=false;this.applyTrip(r.trip);this.errorMessage='';localStorage.removeItem('albi-travel');alert('Lista aggiornata. Copia offline rimossa.')},
      error:e=>{this.saving=false;this.errorMessage=e.error?.message||'Verifica connessione e permessi.'}
    });
  }
  get allItems(){return this.groupedItems.flatMap(g=>g.items)}
  get ready(){return this.allItems.filter(x=>x.checked).length}
  private readonly api = inject(ValigiaApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly sockets = inject(SocketService);
  km=0;fuelPrice=0;litres=0;garage:Book[]=[];fuelMessage='';
  get garageAllowed(){const u=this.userStore.user();return !single&&(u?.role==='admin'||u?.allowedProjects.includes('garage'))}
  readGarage(){
    this.fuelMessage='';
    this.fuelApi.get<Book[]>(environment.apiBaseUrl+'/api/garage').subscribe({
     next:books=>{this.garage=books;if(!books.length)this.fuelMessage='Nessun veicolo. Puoi inserire il consumo a mano.'},
     error:()=>this.fuelMessage='Garage non disponibile.'
    })
  }
  fillFuel(book:Book){
    const fills=book.content.rows.filter(r=>r.type==='Rifornimento'&&r.qty>0&&r.extra>0).sort((a,b)=>a.qty-b.qty);
    const distance=fills.length>=2?fills.at(-1)!.qty-fills[0].qty:0;
    this.litres=distance?Math.round(fills.slice(1).reduce((s,r)=>s+r.extra,0)*10000/distance)/100:0;
    this.fuelMessage=distance?'Stima dai rifornimenti registrati. Verifica che siano pieni completi.':'Servono due pieni con chilometraggi diversi.'
  }
  private fuelApi=inject(HttpClient);
  private readonly userStore = inject(UserStore);
  private readonly destroy$ = new Subject<void>();

  trip?: ValigiaTrip;
  estimate?: ValigiaEstimate;
  groupedItems: { category: string; items: PackingItem[] }[] = [];

  loading = false;
  saving = false;
  errorMessage = '';
  shareIdentifier = '';
  shareRole: ShareRole = 'editor';
  newLabel = '';
  newQty = 1;

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const id = params.get('id');
      if (!id) {
        this.errorMessage = 'ID viaggio mancante.';
        return;
      }
      this.load(id);
    });

    this.sockets.onValigiaTripUpdated(({ trip }) => {
      if (trip?._id === this.trip?._id) this.applyTrip(trip);
    });
    this.sockets.onValigiaTripShared(({ trip }) => {
      if (trip?._id === this.trip?._id) this.applyTrip(trip);
    });
    this.sockets.onValigiaTripDeleted(({ tripId }) => {
      if (tripId === this.trip?._id) this.router.navigate(['/valigia']);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.sockets.off('valigia:trip-updated');
    this.sockets.off('valigia:trip-shared');
    this.sockets.off('valigia:trip-deleted');
  }

  load(id: string): void {
    this.loading = true;
    this.errorMessage = '';
    this.trip = undefined;
    this.groupedItems = [];

    this.api.getTrip(id).pipe(
      takeUntil(this.destroy$),
      finalize(() => (this.loading = false))
    ).subscribe({
      next: ({ trip, estimate }) => {
        this.estimate = estimate;
        this.applyTrip(trip);
      },
      error: (err) => {
        console.error('[valigia-detail] errore getTrip', err);
        this.errorMessage = err?.error?.message || 'Errore durante il caricamento del viaggio.';
      },
    });
  }

  private applyTrip(trip?: ValigiaTrip): void {
    if (!trip?._id) return;
    if(!this.plan||this.trip?._id!==trip._id){
      this.plan=structuredClone((trip as any).plan||{stops:[],budget:0,book:''});
      this.planDate=trip.updatedAt||'';
      const me=this.userStore.user();
      if(me?.role==='admin'||me?.allowedProjects.includes('dividi'))this.http.get<any[]>(environment.apiBaseUrl+'/api/dividi').subscribe(r=>this.lists=r);
    }else if(JSON.stringify(this.plan)===JSON.stringify((trip as any).plan||{stops:[],budget:0,book:''}))this.planDate=trip.updatedAt||'';
    this.trip = trip;
    this.refreshGroupedItems();
  }

  private refreshGroupedItems(): void {
    const groups = new Map<string, PackingItem[]>();
    for (const item of this.trip?.items || []) {
      const category = item.category || 'extra';
      groups.set(category, [...(groups.get(category) || []), item]);
    }
    this.groupedItems = Array.from(groups.entries()).map(([category, items]) => ({ category, items }));
  }

  canManage(): boolean {
    const user = this.userStore.user();
    return Boolean(this.trip && (user?.role === 'admin' || String(this.trip.userId) === String(user?.sub)));
  }

  saveItems(): void {
    if (!this.trip || this.saving) return;
    this.saving = true;
    this.errorMessage = '';

    this.api.updateItems(this.trip._id, this.trip.items).subscribe({
      next: ({ trip, estimate }) => {
        this.estimate = estimate;
        this.applyTrip(trip);
        this.saving = false;
      },
      error: (err) => {
        console.error('[valigia-detail] errore updateItems', err);
        this.errorMessage = err?.error?.message || 'Errore durante il salvataggio.';
        this.saving = false;
      },
    });
  }

  addItem(): void {
    if (!this.trip || !this.newLabel.trim() || this.saving) return;
    const label = this.newLabel.trim();
    this.trip.items.push({
      key: label.toLowerCase().replace(/\s+/g, '-'),
      label,
      qty: this.newQty || 1,
      category: 'extra',
      checked: false,
      custom: true,
      weightGrams: 0,
      volumeLiters: 0,
    });
    this.newLabel = '';
    this.newQty = 1;
    this.refreshGroupedItems();
    this.saveItems();
  }

  deleteItem(item: PackingItem): void {
    if (!this.trip || this.saving) return;
    this.trip.items = this.trip.items.filter((candidate) => candidate !== item);
    this.refreshGroupedItems();
    this.saveItems();
  }

  regenerate(): void {
    if (!this.trip || this.saving) return;
    this.saving = true;
    this.api.updateTrip(this.trip._id, { regenerate: true }).subscribe({
      next: ({ trip, estimate }) => {
        this.estimate = estimate;
        this.applyTrip(trip);
        this.saving = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Errore durante la rigenerazione.';
        this.saving = false;
      },
    });
  }

  duplicate(): void {
    if (!this.trip || this.saving) return;
    this.saving = true;
    this.api.duplicateTrip(this.trip._id).subscribe({
      next: ({ trip }) => {this.saving=false;this.router.navigate(["/valigia",trip._id])},
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Errore durante la duplicazione.';
        this.saving = false;
      },
    });
  }

  remove(): void {
    if (!this.trip || this.saving || !confirm('Eliminare questo viaggio?')) return;
    this.saving = true;
    this.api.deleteTrip(this.trip._id).subscribe({
      next: () => this.router.navigate(['/valigia']),
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Errore durante l’eliminazione.';
        this.saving = false;
      },
    });
  }

  share(): void {
    if (!this.trip || !this.shareIdentifier.trim() || this.saving) return;
    this.saving = true;
    this.api.shareTrip(this.trip._id, this.shareIdentifier.trim(), this.shareRole).subscribe({
      next: ({ trip }) => {
        this.applyTrip(trip);
        this.shareIdentifier = '';
        this.saving = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Errore durante la condivisione.';
        this.saving = false;
      },
    });
  }

  unshare(entry: ValigiaShare): void {
    if (!this.trip || this.saving) return;
    this.saving = true;
    this.api.unshareTrip(this.trip._id, entry.userId).subscribe({
      next: ({ trip }) => {
        this.applyTrip(trip);
        this.saving = false;
      },
      error: (err) => {
        this.errorMessage = err?.error?.message || 'Errore durante la rimozione della condivisione.';
        this.saving = false;
      },
    });
  }

  exportJson(): void {
    if (!this.trip) return;
    this.api.exportTripJson(this.trip._id).subscribe((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `valigia-${this.trip?.answers.title || this.trip?._id}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }
}
