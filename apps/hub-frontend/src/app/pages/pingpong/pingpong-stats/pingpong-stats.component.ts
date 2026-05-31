import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PingpongAdvancedApiService } from '../../../core/pingpong/pingpong-advanced-api.service';
@Component({selector:'app-pingpong-stats',standalone:true,imports:[CommonModule],template:`<section class="page"><h1>Statistiche avanzate</h1><pre>{{stats()|json}}</pre></section>`})
export class PingpongStatsComponent{private api=inject(PingpongAdvancedApiService); stats=signal<any>(null); load(id:string){this.api.stats(id).subscribe(r=>this.stats.set(r.stats))}}
