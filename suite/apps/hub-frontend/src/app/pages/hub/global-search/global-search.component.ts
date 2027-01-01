import {Voice,Drafts} from '../../../voice';
import {parseItalian,groceries} from '../../../italian';
import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, of, Subject, switchMap } from 'rxjs';
import { HubApiService, GlobalSearchResult } from '../../../core/hub/hub-api.service';
import { UserStore } from '../../../core/auth/user-store.service';
import {AssistantComponent} from '../assistant/assistant.component';
import {catchError} from 'rxjs';
import { PROJECTS } from '../../../core/projects/project.config';

@Component({
  selector: 'app-global-search',
  standalone: true,
  imports:[Voice,AssistantComponent,CommonModule, FormsModule, RouterLink],
  templateUrl: './global-search.component.html',
  styleUrls: ['./global-search.component.css']})
export class GlobalSearchComponent {
  drafts=inject(Drafts);user=inject(UserStore).user;
  choices=[['spese','Spesa'],['lista','Lista'],['frigo','Frigo'],['appunti','Appunto'],['garage','Garage']];
  get actions(){return this.choices.filter(([k])=>this.user()?.role==='admin'||this.user()?.allowedProjects.includes(k))}
  ask=signal(false);
  received(text:string){this.query=text;this.changed(text)}


  private api = inject(HubApiService);
  private terms = new Subject<string>();
  query = '';
  results = signal<GlobalSearchResult[]>([]);
  activeProject = signal('');
  visibleProjects = computed(() => Array.from(new Set(this.results().map(r => r.projectKey))));
  filteredResults = computed(() => this.activeProject() ? this.results().filter(r => r.projectKey === this.activeProject()) : this.results());
  constructor(){ this.terms.pipe(debounceTime(250), distinctUntilChanged(), switchMap(q => q.trim().length < 2 ? of({results: []}) : this.api.search(q).pipe(catchError(()=>of({results:[]}))))).subscribe((r) => { this.results.set(r.results || []); this.activeProject.set(''); }); }
  changed(value: string){ this.ask.set(false);this.terms.next(value); }
  clear(){ this.query='';this.changed(''); this.results.set([]); this.activeProject.set(''); }
  projectLabel(key: string){ return PROJECTS.find(p => p.key === key)?.label || key; }
}
