import {podium} from './podium';
import {Voice,Drafts} from '../../voice';
import {parseItalian,groceries} from '../../italian';
import {Component,inject,ViewEncapsulation,HostListener,OnDestroy} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {CommonModule} from '@angular/common';
import {Sections} from '../../sections';
import {fixtures,games,modes,Mode,Rules,Sheet,Hand,points,replay,preset} from './engine';
import {FriendsApiService} from '../../core/friends/friends-api.service';
import {HttpClient} from '@angular/common/http';
import {Scores,endpoint} from './scores';

@Component({standalone:true,imports:[Voice,FormsModule,CommonModule],providers:[Scores],
 encapsulation:ViewEncapsulation.ShadowDom,templateUrl:'./score.html',styleUrl:'./score.css'})
export class ScorePage implements OnDestroy{
 voiceScore(raw:string,names:string[]){
   const chunks=raw.toLowerCase().replace(/meno +/g,'-').split(/[,;]|\s+e\s+/).map(x=>x.trim()).filter(Boolean);
   const scores=new Map<number,number>();
   for(const chunk of chunks){
     const m=chunk.match(/^(.+?)\s+(-?\d+)\s*(?:punti)?$/);
     const ids=names.map((n,i)=>n.trim().toLowerCase()===m?.[1]?i:-1).filter(i=>i>=0);
     if(!m||ids.length!==1||!this.eligible.includes(ids[0])||scores.has(ids[0])||this.entry!.out[ids[0]]){this.error='Separa con virgole i nomi esatti e i punteggi. Nessun punto modificato.';return}
     scores.set(ids[0],Number(m[2]));
   }
   this.error='';scores.forEach((v,i)=>this.entry!.values[i][0]=v)
 }

  friendsApi=inject(FriendsApiService);aliases:string[]=[];
  suggest(){
    this.friendsApi.accepted().subscribe({next:r=>{
      this.aliases=r.users.map(u=>u.email.split('@')[0].slice(0,30));
      this.notice=this.aliases.length?'Scegli il nome dal campo giocatore e verifica prima di condividere.':'Nessun amico confermato.'
    },error:()=>this.error='Amici non disponibili.'})
  }
  boardOpen=false;
  get standings(){return this.boardOpen?podium(this.db.list):[]}
  db=inject(Scores);
  sections=inject(Sections);
  games=games;options=Object.keys(games);modes=modes;
  view='home';r=preset('Pedro');players=['',''];size=1;
  sheet!:Sheet;editIndex=0;entry?:Hand;before='';error='';notice='';
  preview?:Sheet;invite?:{url:string,qr:string};timer=0;interval?:number;
  event='';trial=0;knockout=false;kickoff='';tables=2;duration=30;pause=5;
  get calendar(){
    return this.db.list.filter(g=>g.event).sort((a,b)=>a.event.localeCompare(b.event)||(a.round||0)-(b.round||0)||(a.kickoff||'').localeCompare(b.kickoff||'')||(a.table||0)-(b.table||0));
  }
  nextRound(event:string){
    const games=this.calendar.filter(g=>g.event===event);
    const round=games.at(-1)!.round!;
    const last=games.filter(g=>g.round===round);
    if(last.length<2||last.some(g=>replay(g).winners.length!==1))return;
    const teams=last.map(g=>g.members[replay(g).winners[0]]);
    for(let i=0;i<teams.length;i+=2)this.newSheet(teams.slice(i,i+2),last[0].rules,event,
      {round:round+1,table:i/2+1,knockout:true});
  }
  locked(g:Sheet){
    return g.knockout&&this.calendar.some(other=>other.event===g.event&&(other.round||0)>(g.round||0));
  }
  symbols=[
    'M12 1C9 6 2 9 2 14a5 5 0 0 0 9 3l-2 5h6l-2-5a5 5 0 0 0 9-3c0-5-7-8-10-13Z',
    'M12 1 21 12 12 23 3 12Z','',
    'M12 2a5 5 0 0 0-4 8 5 5 0 1 0 3 7l-2 5h6l-2-5a5 5 0 1 0 3-7 5 5 0 0 0-4-8Z',
    'M12 22 3 13C-4 5 7-2 12 6 17-2 28 5 21 13Z',
    'M2 4h13v3H5v12h10v2H2zM9 10h13v10H9z','','','',
    'M12 1a11 11 0 1 0 .01 0M12 4a8 8 0 1 1-.01 0M12 8a4 4 0 1 0 .01 0'
  ];
  replay=replay;
  trialPoints(){
    const h={values:[this.r.fields.map((_,i)=>i?0:this.trial)],bonus:[0],penalty:[0],out:[false]};
    return points(this.r,h,0);
  }
  rotate(){
    const sides=structuredClone(this.sheet.members);
    const last=sides.map(team=>team.pop()!);
    sides.forEach((team,i)=>team.push(last[(i+1)%last.length]));
    this.open(this.newSheet(sides,this.sheet.rules));
  }
  eventFilter='';
  get champions(){
    const table=new Map<string,{name:string;games:number;wins:number;points:number}>();
    for(const g of this.completed){
      if(this.eventFilter&&this.eventFilter!==g.event)continue;
      const w=replay(g).winners;
      g.names.forEach((name,i)=>{
        const id=name.trim().toLocaleLowerCase('it');
        const row=table.get(id)||{name,games:0,wins:0,points:0};
        row.games++;
        if(w.includes(i)){row.points+=w.length===1?3:1;if(w.length===1)row.wins++}
        table.set(id,row);
      });
    }
    return [...table.values()].sort((a,b)=>b.points-a.points||b.wins-a.wins||a.name.localeCompare(b.name));
  }
  get tournaments(){
    const names=new Set(this.db.list.map(g=>g.event).filter(Boolean));
    return [...names].map(name=>{
      const list=this.db.list.filter(g=>g.event===name),wins=new Map<string,number>();
      let finished=0;
      for(const g of list){
        const {winners}=replay(g);
        if(winners.length)finished++;
        g.names.forEach((n,i)=>wins.set(n,(wins.get(n)||0)+Number(winners.includes(i))));
      }
      const last=list.filter(g=>g.round===Math.max(...list.map(x=>x.round||0)));
      const advance=last.length>1&&last.every(g=>g.knockout&&replay(g).winners.length===1);
      return {name,total:list.length,finished,advance,ranking:[...wins].sort((a,b)=>b[1]-a[1])};
    });
  }
  get duels(){
    const map=new Map<string,number[]>();
    for(const g of this.completed.filter(g=>g.names.length===2)){
      const names=[...g.names].sort(),id=g.rules.game+' · '+names.join(' / ');
      const counts=map.get(id)||[0,0];
      for(const i of replay(g).winners)counts[names.indexOf(g.names[i])]++;
      map.set(id,counts);
    }
    return [...map];
  }
  line(g:Sheet,i:number){
    const data=[g.rules.start,...replay(g).history.map(row=>row[i])];
    const low=Math.min(...data),span=Math.max(...data)-low||1;
    return data.map((v,k)=>(k*300/(data.length-1))+','+(44-40*(v-low)/span)).join(' ');
  }
  trend(g:Sheet,i:number){
    const {history,winners}=replay(g);
    const behind=history.map(row=>g.rules.minimum?row[i]-Math.min(...row):Math.max(...row)-row[i]);
    return (winners.includes(i)?'Distacco recuperato ':'Svantaggio massimo ')+Math.round(Math.max(...behind)*100)/100;
  }
  distance=(a:number,b:number)=>Math.round(Math.abs(a-b)*100)/100;
  get state(){return replay(this.sheet)}
  get available(){return this.db.list.filter(g=>!replay(g).winners.length)}
  get completed(){return this.db.list.filter(g=>replay(g).winners.length)}
  get sides(){return this.players.length/this.size}
  get partnerships(){
    const table=new Map<string,{name:string,wins:number,played:number}>();
    for(const g of this.completed){
      const winners=replay(g).winners;
      g.members.forEach((side,i)=>{
        if(side.length!==2)return;
        const name=g.rules.title+' · '+[...side].sort().join(' + ');
        const row=table.get(name)||{name,wins:0,played:0};
        row.played++;row.wins+=Number(winners.includes(i));table.set(name,row);
      })
    }
    return [...table.values()].sort((a,b)=>b.played-a.played||b.wins-a.wins)
  }
  get results(){
    const table=new Map<string,{name:string,wins:number,played:number,record:number}>();
    for(const g of this.completed){
      const s=replay(g);
      g.names.forEach((name,i)=>{
        const id=g.rules.game+' · '+name;
        const row=table.get(id)||{name:id,wins:0,played:0,record:-Infinity};
        row.played++;row.wins+=Number(s.winners.includes(i));row.record=Math.max(row.record,s.scores[i]);table.set(id,row);
      });
    }
    return [...table.values()].sort((a,b)=>b.wins-a.wins);
  }
  private http=inject(HttpClient);
 pending:{id:string,seat:number,content:Sheet}[]=[];
 confirmed:{id:string,revision:number,seat:number,player:string}[]=[];
 address='';verification='';
 refreshResults(){
   this.http.get<{pending:ScorePage['pending'],confirmed:ScorePage['confirmed']}>(endpoint+'/confirmations').subscribe({
     next:r=>{this.confirmed=r.confirmed;this.pending=r.pending},
     error:()=>this.verification='Conferme non disponibili offline.'
   })
 }
 invitePlayer(g:Sheet,seat:number){
   const e=this.db.entries[g.id];
   if(!e||e.dirty||e.current){this.verification='Sincronizza prima il risultato.';return}
   if(!confirm('Condividere nomi, regole e punteggi con '+this.address+' per confermare '+g.names[seat]+'?'))return;
   this.http.post(endpoint+'/'+g.id+'/confirm-player',{seat,revision:e.revision,email:this.address.trim()}).subscribe({
     next:()=>{this.address='';this.verification='Richiesta disponibile nella home di Segnapunti.'},
     error:()=>this.verification='Verifica email, abilitazione e richieste già inviate.'
   })
 }
 answerPlayer(id:string,accept:boolean){
   this.http.post(endpoint+'/confirmations/'+id,{accept}).subscribe({
     next:()=>{this.verification='Risposta registrata.';this.refreshResults()},
     error:()=>this.verification='Impossibile registrare la risposta.'
   })
 }
 individual(g:Sheet){return g.members.every(m=>m.length<=1)}
 get verified(){
   const table=new Map<string,{name:string,wins:number,count:number}>();
   for(const c of this.confirmed){
     const e=this.db.entries[c.id];
     if(!e||e.dirty||e.current||e.revision!==c.revision)continue;
     const winners=replay(e.content).winners;
     if(!winners.length)continue;
     const row=table.get(c.player)||{name:e.content.names[c.seat],wins:0,count:0};
     row.count++;row.wins+=Number(winners.includes(c.seat));table.set(c.player,row)
   }
   return [...table.values()].sort((a,b)=>b.wins-a.wins||b.count-a.count)
 }
 constructor(){void this.db.sync();this.refreshResults()}
  @HostListener('window:online') online(){void this.db.sync(false)}
  ngOnDestroy(){clearInterval(this.interval)}
  startTimer(seconds:number){
    clearInterval(this.interval);this.timer=seconds;
    if(seconds)this.interval=window.setInterval(()=>{
      if(--this.timer<=0){clearInterval(this.interval);navigator.vibrate?.(150);this.notice='Tempo scaduto'}
    },1000);
  }
  go(view:string){
    this.view=view;this.error=this.notice='';this.entry=this.preview=this.invite=undefined;
    this.startTimer(0);window.scrollTo(0,0);
  }
  guestRevision=0;code='';writerCode='';submitting=false;
  home(){this.guestRevision=0;this.writerCode='';this.go('home')}
  async accept(){
    try{
      const data=await this.db.join(this.code.trim());
      this.guestRevision=data.revision;
      this.open(data.content);
    }catch{this.error='Codice non valido, già utilizzato o scaduto.'}
  }
  async delegate(){
    if(this.db.entries[this.sheet.id]?.dirty){this.error='Sincronizza prima di creare il codice.';return}
    const id=this.sheet.id;
    try{const result=await this.db.delegate(id);if(this.sheet.id===id)this.writerCode=result.writerCode}
    catch{this.error='Delega non disponibile.'}
  }
  async stopDelegate(){
    try{await this.db.cancelDelegate(this.sheet.id);this.writerCode='';this.notice='Accesso del secondo segnapunti revocato.'}
    catch{this.error='Revoca non riuscita.'}
  }
  setup(game:string,variant?:Rules){
    this.go('setup');this.r=structuredClone(variant||preset(game));
    this.players=Array(games[game].players||2).fill('');
    this.size=game==='Scopone'?2:1;
  }
  resize(n:number){
    if(!Number.isInteger(n)||n<2||n>24)return;
    this.players=Array.from({length:n},(_,i)=>this.players[i]||'');
  }
  balance(){
    const teams=this.sides;
    if(!Number.isInteger(teams)||teams<2)return;
    const stats=new Map<string,number[]>();
    for(const g of this.completed.filter(g=>g.rules.game===this.r.game)){
      const winners=replay(g).winners;
      g.members.forEach((side,i)=>side.forEach(n=>{
        const row=stats.get(n)||[1,2];row[0]+=Number(winners.includes(i));row[1]++;stats.set(n,row)
      }))
    }
    const rate=(name:string)=>{const [w,n]=stats.get(name.trim())||[1,2];return w/n};
    this.shuffle();
    [...this.players].sort((a,b)=>rate(b)-rate(a)).forEach((name,i)=>{
      const round=Math.floor(i/teams),team=round%2?teams-1-i%teams:i%teams;
      this.players[team*this.size+round]=name;
    })
  }
  shuffle(){
    for(let i=this.players.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [this.players[i],this.players[j]]=[this.players[j],this.players[i]];
    }
  }
  change(mode:Mode){
    const r=this.r;r.mode=mode;r.down=mode==='low'||mode==='lives';
    if(mode==='lives'&&r.tie==='gap')r.tie='extra';
    r.start=mode==='lives'?5:mode==='low'?301:0;
    r.limit=r.down?0:mode==='fixed'?8:mode==='best'?3:100;
    r.minimum=mode==='penalty'||mode==='low';r.immediate=false;r.exact=false;
  }
  describe(r:Rules){
    const prefix=r.down?'Si sottrae':'Si somma';
    const target=r.mode==='fixed'?r.limit+' mani':r.mode==='best'?'Vince chi conquista '+r.limit+' manche':
      r.mode==='lives'?'Ultimo in gioco. Eliminazione a '+r.limit:
      r.mode==='penalty'?'Fine al limite di '+r.limit:'Obiettivo '+r.limit+(r.exact?' esatto':'');
    return (r.mode==='best'?target:prefix+' da '+r.start+' · '+target+
      (r.mode==='lives'?'':' · vince il totale '+(r.minimum?'minore':'maggiore')));
  }
  validate(){
    const r=this.r;
    if(this.players.length>24||!r.title.trim()||![r.limit,r.start,r.checkTotal,r.gap,...r.fields.map(f=>f.weight)].every(v=>Number.isFinite(v)&&Math.abs(v)<=1000000)||
      r.checkTotal<0||r.gap<=0||r.fields.some(f=>!f.label.trim()))return 'Controlla nome, valori e voci.';
    if((r.mode==='fixed'||r.mode==='best')?(!Number.isInteger(r.limit)||r.limit<1||r.limit>500):
      (r.down?r.start<=r.limit:r.start>=r.limit))return 'Controlla partenza, direzione e limite.';
    if(!r.negative&&Math.min(r.start,r.limit)<0)return 'Attiva i totali negativi.';
    return '';
  }
  variant(){
    this.error=this.validate();if(this.error)return;
    this.db.variants=[structuredClone(this.r),...this.db.variants.filter(v=>v.title!==this.r.title)];
    this.db.persist();this.notice='Variante salvata sul dispositivo.';
  }
  create(tournament=false){
    this.error=this.validate();if(this.error)return;
    if(!Number.isInteger(this.sides)||this.sides<2){this.error='Completa le squadre. Servono almeno due lati.';return}
    if(this.r.mode==='best'){this.r.start=0;this.r.down=false;this.r.minimum=false;this.r.exact=false}
    const names=this.players.map((n,i)=>n.trim()||'Giocatore '+(i+1));
    if(new Set(names.map(n=>n.toLowerCase())).size!==names.length){this.error='Usa nomi distinti.';return}
    const members=Array.from({length:this.sides},(_,i)=>names.slice(i*this.size,(i+1)*this.size));
    if(this.r.game==='Scopone'&&(this.size!==2||(!tournament&&members.length!==2))){this.error='Per Scopone prepara due coppie.';return}
    if(this.r.game==='Briscola'&&!tournament&&members.length!==2){this.error='Prepara due giocatori o due squadre.';return}
    if(tournament){
      if(this.db.list.some(g=>g.event&&g.event===this.event.trim())){this.error='Nome torneo già in uso.';return}
      if(members.length<3||members.length>10||!this.event.trim()){this.error='Inserisci il nome del torneo e da 3 a 10 partecipanti o squadre.';return}
      if(this.knockout&&(![4,8].includes(members.length)||this.r.tie==='share')){this.error='Eliminazione diretta con 4 o 8 lati e spareggio obbligatorio.';return}
      if(![this.tables,this.duration,this.pause].every(Number.isInteger)||this.tables<1||this.tables>10||this.duration<1||this.duration>600||this.pause<0||this.pause>120){this.error='Controlla tavoli, durata e pausa.';return}
      const perRound=Math.floor(members.length/2);
      fixtures(members.length,this.knockout).forEach(({a,b,round},idx)=>{
        const slot=(round-1)*Math.ceil(perRound/this.tables)+Math.floor(idx%perRound/this.tables);
        const kickoff=this.kickoff?new Date(Date.parse(this.kickoff)+slot*(this.duration+this.pause)*60000).toISOString():'';
        this.newSheet([members[a],members[b]],this.r,this.event.trim(),{round,table:idx%perRound%this.tables+1,knockout:this.knockout,kickoff});
      });
      this.go('Tornei');return;
    }
    this.open(this.newSheet(members,this.r));
  }
  newSheet(members:string[][],rules:Rules,event='',plan:Pick<Sheet,'round'|'table'|'knockout'|'kickoff'>={}){
    const g:Sheet={...plan,id:crypto.randomUUID(),rules:structuredClone(rules),members,event,
      names:members.map((m,i)=>m.join(' + ').length<=64?m.join(' + '):'Squadra '+(i+1)),time:Date.now(),hands:[]};
    this.db.save(g);return g;
  }
  open(g:Sheet){if(this.sheet?.id!==g.id)this.writerCode='';this.sheet=g;this.go('board')}
  winner(g:Sheet){return replay(g).winners.map(i=>g.names[i]).join(' e ')}
  get dealer(){
    const all=this.sheet.members.flat();
    return all[this.sheet.hands.length%all.length];
  }
  begin(i=this.sheet.hands.length){
    const g=this.sheet;this.editIndex=i;this.preview=undefined;this.error='';
    this.before=JSON.stringify(g.hands);
    const zero=()=>g.names.map(()=>0);
    this.entry=structuredClone(g.hands[i]||{values:g.names.map(()=>g.rules.fields.map((_,k)=>k?0:null)),bonus:zero(),penalty:zero(),out:g.names.map(()=>false)});
    window.scrollTo(0,0);
  }
  get eligible(){return replay({...this.sheet,hands:this.sheet.hands.slice(0,this.editIndex)}).active}
  check(){
    const g=this.sheet,h=structuredClone(this.entry!),active=this.eligible;
    this.error='';
    for(let i=0;i<g.names.length;i++){
      if(!active.includes(i)||h.out[i]){h.values[i].fill(0);h.penalty[i]=h.bonus[i]=0;continue}
      const vals=[...h.values[i],h.bonus[i],h.penalty[i]];
      if(vals.some(v=>!Number.isFinite(v)||Math.abs(v)>1000000)||h.bonus[i]<0||h.penalty[i]<0){
        this.error='Compila ogni campo. Usa 0 per una mano senza punti.';return;
      }
    }
    const sum=active.reduce((a,i)=>a+h.values[i][0],0);
    if(g.rules.checkTotal&&sum!==g.rules.checkTotal){this.error='La somma della prima voce deve essere '+g.rules.checkTotal+'. Ora è '+sum+'.';return}
    if(['Scopa','Scopone'].includes(g.rules.game)&&g.rules.fields.some((f,k)=>
       ['Carte','Denari','Settebello','Primiera'].includes(f.label)&&
       (active.some(i=>![0,1].includes(h.values[i][k]))||active.reduce((a,i)=>a+h.values[i][k],0)>1))){
      this.error='Assegna ciascuna voce una sola volta, escluse le scope.';return;
    }
    const hands=g.hands.slice();hands[this.editIndex]=h;
    this.preview={...g,hands};window.scrollTo(0,0);
  }
  commit(){
    if(!this.preview)return;
    if(JSON.stringify(this.sheet.hands)!==this.before){this.entry=this.preview=undefined;this.error='La partita è cambiata. Verifica le mani e riprova.';return}
    const n=replay(this.preview).history.length;
    if(n<this.preview.hands.length&&!confirm('La partita termina prima. Rimuovere le mani successive alla vittoria?'))return;
    void this.apply(this.preview.hands.slice(0,n));
  }
  undo(){if(confirm('Annullare l’ultima mano?'))void this.apply(this.sheet.hands.slice(0,-1))}
  async apply(hands:Hand[]){
    if(this.submitting)return;
    const g=this.sheet;
    if(this.guestRevision){
      this.submitting=true;
      try{
        const reply=await this.db.submit(g.id,this.guestRevision,hands);
        if(this.sheet!==g||this.view!=='board')return;
        this.guestRevision=reply.revision;
      }catch{this.error='Modifica non inviata. Verifica rete e permessi o ricarica il tavolo.';return}
      finally{this.submitting=false}
    }
    g.hands=hands;
    if(!this.guestRevision)this.db.save(g);
    this.open(g);
  }
  score=points;
  async share(){
    if(this.db.entries[this.sheet.id].dirty){this.error='Sincronizza prima di condividere.';return}
    const id=this.sheet.id;
    try{const result=await this.db.share(id);if(this.sheet.id===id)this.invite=result}
    catch{this.error='Condivisione non disponibile.'}
  }
  async revoke(){try{await this.db.revoke(this.sheet.id);this.invite=undefined;this.notice='Link disattivato.'}catch{this.error='Revoca non riuscita.'}}
  summary(g:Sheet){return g.rules.title+' · '+g.names.map((n,i)=>n+' '+replay(g).scores[i]).join(' / ')}
  whatsapp(){return 'https://wa.me/?text='+encodeURIComponent(this.summary(this.sheet))}
  csv(){
    const g=this.sheet;
    const rows=[['Mano',...g.names],...this.state.history.map((s,i)=>[i+1,...s])];
    const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/^[=+@\\-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));
    a.download='segnapunti.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  async pdf(){
    const {jsPDF}=await import('jspdf'),{autoTable}=await import('jspdf-autotable');
    const doc=new jsPDF({orientation:'landscape'});doc.text(this.sheet.rules.title,14,14);
    autoTable(doc,{startY:22,head:[['Mano',...this.sheet.names]],body:this.state.history.map((s,i)=>[i+1,...s]),horizontalPageBreak:true});
    doc.save('segnapunti.pdf');
  }
}
