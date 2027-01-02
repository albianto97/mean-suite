import {attachPicture} from '../../../thumbnail';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SanremoApiService } from '../../../core/sanremo/sanremo-api.service';
import { SanremoArtist, SanremoNight } from '../../../core/sanremo/sanremo.models';

@Component({
  selector: 'app-sanremo-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sanremo-admin.component.html',
  styleUrls: ['./sanremo-admin.component.css'],
})
export class SanremoAdminComponent implements OnInit {
  attachPicture=attachPicture;
  private readonly api = inject(SanremoApiService);

  nights: SanremoNight[] = [];
  artists: SanremoArtist[] = [];
  form: Partial<SanremoArtist> = { name: '', song: '', active: true, order: 0 };
  nightsText = '1';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.listNights().subscribe((r) => (this.nights = r.nights));
    this.api.listArtists().subscribe((r) => (this.artists = r.artists));
  }

  parseNights(value: string): number[] {
    return String(value)
      .split(',')
      .map((item) => Number(item.trim()))
      .filter((number) => number >= 1 && number <= 5);
  }

  init(): void {
    this.api.initNights().subscribe(() => this.load());
  }

  lastNight=0;
  saving=false;
  message='';
  assign(a:SanremoArtist,n:number,on:boolean){
    const nights=on?[...a.nights,n].sort():a.nights.filter(x=>x!==n);
    this.lastNight=n;this.saving=true;
    this.api.updateArtist(a._id,{nights}).subscribe({
      next:()=>{a.nights=nights;this.message='Scaletta salvata';this.saving=false},
      error:()=>{this.message='Modifica non salvata';this.saving=false;this.load()}
    });
  }
  lineup(n:SanremoNight){
    const order=new Map((n.sequence||[]).map((id,i)=>[id,i]));
    return this.artists.filter(a=>a.active&&a.nights.includes(n.number)).sort((a,b)=>(order.get(a._id)??999)-(order.get(b._id)??999));
  }
  move(n:SanremoNight,i:number,j:number){
    const ids=this.lineup(n).map(a=>a._id);
    [ids[i],ids[j]]=[ids[j],ids[i]];n.sequence=ids;
  }
  saveNight(night: SanremoNight): void {
    night.sequence=this.lineup(night).map(a=>a._id);
    if(!night.sequence.includes(night.onStage||''))night.onStage='';
    this.lastNight=night.number;this.api.updateNight(night.number, night).subscribe({next:r=>{Object.assign(night,r.night);this.message='Serata salvata'},error:()=>this.message='Controlla le date e gli orari di febbraio 2027.'});
  }

  createArtist(): void {
    this.api
      .createArtist({
        ...this.form,
        nights: this.parseNights(this.nightsText),
      })
      .subscribe(() => {
        this.form = { name: '', song: '', active: true, order: 0 };
        this.load();
      });
  }

  updateArtist(artist: SanremoArtist): void {
    this.api.updateArtist(artist._id, artist).subscribe(() => this.load());
  }

  deleteArtist(artist: SanremoArtist): void {
    if (confirm('Eliminare cantante?')) {
      this.api.deleteArtist(artist._id).subscribe(() => this.load());
    }
  }
}
