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
  templateUrl: './sanremo-social.component.html',
  styleUrls: ['./sanremo-social.component.css']})
export class SanremoSocialComponent implements OnInit{
  private api=inject(SanremoSocialApiService);
  private rt=inject(RealtimeService);
  private prefs=inject(UserPreferencesService);

  editions=signal<SanremoEdition[]>([]);
  activity=signal<SanremoActivity[]>([]);
  snapshots=signal<any[]>([]);
  selectedEditionId='';
  selectedType='';

  artists(): any[] {
    const edition=this.editions().find(e=>e._id===this.selectedEditionId) || this.editions()[0];
    return Array.isArray(edition?.artists) ? edition.artists : [];
  }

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
    this.api.editions().subscribe(r=>{this.editions.set(r.editions); if (!this.selectedEditionId) this.selectedEditionId=r.editions.find(e=>e.year===2027)?._id || ""; this.load();});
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
    this.api.react({editionId:this.selectedEditionId || this.editions()[0]?._id, targetType:'artist', targetId, reaction}).subscribe(()=>this.load());
  }
}
