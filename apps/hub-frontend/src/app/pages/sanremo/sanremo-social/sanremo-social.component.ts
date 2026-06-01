import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SanremoActivity, SanremoEdition, SanremoSocialApiService } from '../../../core/sanremo/sanremo-social-api.service';
import { RealtimeService } from '../../../shared/realtime/realtime.service';
import { UserPreferencesService } from '../../../core/preferences/user-preferences.service';

@Component({
  selector:'app-sanremo-social',
  standalone:true,
  imports:[CommonModule, FormsModule],
  template:`
  <section class="social-page">
    <div class="card panel hero-social">
      <p class="badge">Sanremo Social</p>
      <h1 class="h1">Bacheca, reaction e classifiche social</h1>
      <p class="small">Una vista unica per attività recenti, artisti dell'edizione e snapshot classifiche. I filtri vengono salvati per utente.</p>
      <div class="albi-actions filters">
        <select [(ngModel)]="selectedEditionId" (ngModelChange)="persistAndReload()">
          <option value="">Tutte le edizioni</option>
          <option *ngFor="let edition of editions()" [value]="edition._id">{{ edition.title || ('Sanremo ' + (edition.year || '')) }}</option>
        </select>
        <select [(ngModel)]="selectedType" (ngModelChange)="persistAndReload()">
          <option value="">Tutte le attività</option>
          <option value="reaction">Reaction</option>
          <option value="ranking">Classifiche</option>
          <option value="comment">Commenti</option>
        </select>
      </div>
    </div>

    <div class="albi-stat-grid social-stats">
      <div class="albi-stat"><strong>{{ filteredActivity().length }}</strong><span>Attività</span><small>Nel feed filtrato</small></div>
      <div class="albi-stat"><strong>{{ artists().length }}</strong><span>Artisti</span><small>Nell'edizione selezionata</small></div>
      <div class="albi-stat"><strong>{{ snapshots().length }}</strong><span>Snapshot</span><small>Classifiche salvate</small></div>
      <div class="albi-stat"><strong>{{ topType() }}</strong><span>Trend</span><small>Tipo più presente</small></div>
    </div>

    <div class="social-grid">
      <section class="card panel">
        <h2>Artisti</h2>
        <div class="artist-list" *ngIf="artists().length; else noArtists">
          <article class="artist" *ngFor="let artist of artists()">
            <div>
              <strong>{{ artist.name || artist.artist || artist.title || 'Artista' }}</strong>
              <p class="small">{{ artist.song || artist.brano || artist.track || 'Brano non indicato' }}</p>
            </div>
            <div class="reactions">
              <button class="btn" (click)="react(artist, 'like')">👍</button>
              <button class="btn" (click)="react(artist, 'fire')">🔥</button>
              <button class="btn" (click)="react(artist, 'wow')">🤩</button>
              <button class="btn" (click)="react(artist, 'meh')">😐</button>
            </div>
          </article>
        </div>
        <ng-template #noArtists><p class="small">Nessun artista presente nell'edizione selezionata.</p></ng-template>
      </section>

      <section class="card panel">
        <h2>Feed live</h2>
        <article class="activity" *ngFor="let a of filteredActivity()">
          <strong>{{ a.type }}</strong>
          <p>{{ a.message }}</p>
          <small>{{ a.createdAt | date:'short' }}</small>
        </article>
        <p class="small" *ngIf="!filteredActivity().length">Nessuna attività da mostrare.</p>
      </section>
    </div>
  </section>
  `,
  styles:[`
    .social-page{ display:grid; gap:16px; }
    .hero-social{ max-width:1080px; margin:0 auto; width:100%; }
    .filters select{ min-height:42px; border-radius:14px; padding:0 12px; border:1px solid var(--border); }
    .social-stats{ max-width:1080px; margin:0 auto; width:100%; }
    .social-grid{ display:grid; grid-template-columns:1.1fr .9fr; gap:16px; max-width:1080px; margin:0 auto; width:100%; }
    h2{ margin:0 0 12px; }
    .artist-list{ display:grid; gap:10px; }
    .artist{ display:flex; justify-content:space-between; gap:12px; align-items:center; padding:12px; border:1px solid var(--border); border-radius:16px; background:rgba(255,255,255,.04); }
    .reactions{ display:flex; gap:6px; flex-wrap:wrap; justify-content:flex-end; }
    .reactions .btn{ min-width:42px; justify-content:center; padding:8px; }
    .activity{ padding:12px; border:1px solid var(--border); border-radius:16px; margin-bottom:10px; background:rgba(255,255,255,.04); }
    .activity p{ margin:6px 0; }
    .activity small{ color:var(--muted); }
    @media(max-width:900px){ .social-grid{ grid-template-columns:1fr; } .artist{ flex-direction:column; align-items:flex-start; } .reactions{ justify-content:flex-start; } }
  `]
})
export class SanremoSocialComponent implements OnInit{
  private api=inject(SanremoSocialApiService);
  private rt=inject(RealtimeService);
  private prefs=inject(UserPreferencesService);

  editions=signal<SanremoEdition[]>([]);
  activity=signal<SanremoActivity[]>([]);
  snapshots=signal<any[]>([]);
  selectedEditionId='';
  selectedType='';

  artists=computed<any[]>(()=>{
    const edition=this.editions().find(e=>e._id===this.selectedEditionId) || this.editions()[0];
    return Array.isArray(edition?.artists) ? edition.artists : [];
  });

  filteredActivity=computed(()=>this.activity().filter(a=>!this.selectedType || a.type===this.selectedType));

  topType=computed(()=>{
    const counts=this.filteredActivity().reduce<Record<string,number>>((acc,a)=>{ acc[a.type]=(acc[a.type]||0)+1; return acc; },{});
    const top=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];
    return top?.[0] || '—';
  });

  ngOnInit(){
    const saved=this.prefs.getFilter('sanremo','social',{editionId:'',type:''});
    this.selectedEditionId=saved.editionId || '';
    this.selectedType=saved.type || '';
    this.api.editions().subscribe(r=>this.editions.set(r.editions));
    this.load();
    this.rt.joinProject('sanremo');
    this.rt.on('sanremo:activity', (a:SanremoActivity)=>this.activity.update(x=>[a,...x]));
  }

  persistAndReload(){
    this.prefs.saveFilter('sanremo','social',{editionId:this.selectedEditionId,type:this.selectedType});
    this.load();
  }

  load(){
    const params=this.selectedEditionId ? { editionId:this.selectedEditionId } : {};
    this.api.activity(params).subscribe(r=>this.activity.set(r.activity));
    this.api.snapshots(params).subscribe(r=>this.snapshots.set(r.snapshots));
  }

  react(artist:any, reaction:'like'|'wow'|'fire'|'meh'){
    const targetId=String(artist._id || artist.id || artist.name || artist.artist || 'artist');
    this.api.react({editionId:this.selectedEditionId || undefined, targetType:'artist', targetId, reaction}).subscribe(()=>this.load());
  }
}
