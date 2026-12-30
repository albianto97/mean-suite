import {HttpClient,HttpErrorResponse} from '@angular/common/http';
import {Injectable,inject} from '@angular/core';
import {firstValueFrom} from 'rxjs';
import {environment} from '../../../environments/environment';
import {UserStore} from '../../core/auth/user-store.service';
import {Sheet,Rules} from './engine';

type Entry={content:Sheet,revision:number,dirty?:boolean,current?:Entry};
export const endpoint=environment.apiBaseUrl+'/api/segnapunti';
@Injectable()
export class Scores{
  private http=inject(HttpClient);
  private users=inject(UserStore);
  private owner=this.users.get()!.sub;
  readonly key='albi.segnapunti.'+this.owner;
  private running=false;
  entries:Record<string,Entry>={};
  variants:Rules[]=[];
  status='';
  storageError='';
  constructor(){
    try{
      const data=JSON.parse(localStorage.getItem(this.key)||'{}');
      this.entries=data.entries||{};this.variants=data.variants||[];
    }catch{this.storageError='Archivio locale non leggibile.'}
  }
  get list(){return Object.values(this.entries).map(e=>e.content).sort((a,b)=>b.time-a.time)}
  get conflicts(){return Object.values(this.entries).filter(e=>e.current)}
  persist(){
    try{
      localStorage.setItem(this.key,JSON.stringify({entries:this.entries,variants:this.variants}));
      this.storageError='';
    }catch{this.storageError='Spazio insufficiente. Verifica la sincronizzazione prima di uscire.'}
  }
  save(sheet:Sheet){
    sheet.time=Date.now();
    const previous=this.entries[sheet.id];
    this.entries[sheet.id]={...previous,content:sheet,revision:previous?.revision||0,dirty:true};
    this.persist();void this.sync(false);
  }
  resolve(entry:Entry,local:boolean){
    const id=entry.content.id;
    this.entries[id]=local?{content:entry.content,revision:entry.current!.revision,dirty:true}:entry.current!;
    this.persist();void this.sync(false);
  }
  async sync(refresh=true){
    if(this.running||this.users.get()?.sub!==this.owner)return;
    this.running=true;
    this.status='Sincronizzazione…';
    try{
      if(refresh){
        const list=await firstValueFrom(this.http.get<Entry[]>(endpoint));
        for(const server of list){
          const id=server.content.id,local=this.entries[id];
          if(!local)this.entries[id]=server;
          else if(!local.dirty&&server.revision>local.revision){
            Object.assign(local.content,server.content);local.revision=server.revision;
          }
        }
      }
      while(this.users.get()?.sub===this.owner){
        const entry=Object.values(this.entries).find(e=>e.dirty&&!e.current);
        if(!entry)break;
        const {content,revision}=structuredClone(entry);
        try{
          const reply=await firstValueFrom(this.http.put<{revision:number}>(endpoint+'/'+content.id,{content,revision}));
          const latest=this.entries[content.id];
          latest.revision=reply.revision;
          if(latest===entry)latest.dirty=false;
        }catch(e){
          if(e instanceof HttpErrorResponse&&e.status===409&&e.error?.current){
            this.entries[content.id].current=e.error.current;
          }else throw e;
        }
      }
      this.status=this.conflicts.length?'Versioni da confrontare':'Sincronizzato';
    }catch(e){
      this.status=e instanceof HttpErrorResponse&&e.status===403?'Accesso in sola lettura. Modifiche locali.':
        'Salvataggio locale · sincronizzazione in attesa';
    }finally{this.persist();this.running=false}
  }
  delegate(id:string){return firstValueFrom(this.http.post<{writerCode:string}>(endpoint+'/'+id+'/delegate',{}))}
  cancelDelegate(id:string){return firstValueFrom(this.http.delete(endpoint+'/'+id+'/delegate'))}
  join(code:string){return firstValueFrom(this.http.post<Entry>(endpoint+'/join',{code}))}
  submit(id:string,revision:number,hands:Sheet['hands']){
    return firstValueFrom(this.http.put<{revision:number}>(endpoint+'/guest/'+id,{revision,hands}));
  }
  share(id:string){return firstValueFrom(this.http.post<{url:string,qr:string}>(endpoint+'/'+id+'/share',{}))}
  revoke(id:string){return firstValueFrom(this.http.delete(endpoint+'/'+id+'/share'))}
}
