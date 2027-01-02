import {Sections} from '../../../sections';
import {AuthService} from '../../../core/auth/auth.service';
import {SocketService} from '../../../core/socket/socket.service';
import {HostListener} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import jsPDF from 'jspdf';
import { TombolaAnalysis, TombolaCard, TombolaGame, TombolaService } from '../../../core/tombola/tombola.service';
import { ToastService } from '../../../ui/toast/toast.service';

@Component({
  selector: 'app-tombola-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tombola-dashboard.component.html',
  styleUrls: ['./tombola-dashboard.component.css']
})
export class TombolaDashboardComponent implements OnInit {
 sections=inject(Sections);
  private api = inject(TombolaService);
  private toast = inject(ToastService);

  cardsCount = signal(0);
  cards = signal<TombolaCard[]>([]);
  games = signal<TombolaGame[]>([]);
  game = signal<TombolaGame | null>(null);
  selectedCard = signal<TombolaCard | null>(null);
  analysis = signal<TombolaAnalysis | null>(null);

  newGameName = `Tombola ${new Date().toLocaleDateString('it-IT')}`;
  manualNumber: number | null = null;
  cardCode: number | null = null;
  loading = signal(false);

  drawnSet = computed(() => new Set((this.game()?.drawnNumbers || []).map(Number)));
  remainingNumbers = computed(() => 90 - (this.game()?.drawnNumbers?.length || 0));
  lastFiveNumbers = computed(() => [...(this.game()?.drawnNumbers || [])].slice(-5).reverse());
  fullscreen = signal(false);
  lastWinText = computed(() => {
    const win = this.analysis()?.lastWin;
    if (!win) return 'Nessuna vincita ancora rilevata su questa cartella.';
    const labels: Record<string, string> = { ambo: 'Ambo', terno: 'Terno', quaterna: 'Quaterna', cinquina: 'Cinquina', tombola: 'Tombola' };
    return `Ultima vincita rilevata: ${labels[win] || win}.`;
  });

  auth=inject(AuthService);
  sockets=inject(SocketService);
  canDraw(){return this.game()?.status==='active'&&(this.auth.isAdmin()||this.game()?.createdBy===this.auth.getUser()?.sub)}
  sync=()=>this.api.activeGame().subscribe(r=>{this.game.set(r.game);this.games.set(r.game?[r.game]:[]);this.reloadSelectedCard()});
  reset=()=>{this.clearSelectedCard();this.loadAll()};
  ngOnInit(){this.loadAll();this.sockets.on('tombola:game-updated',this.sync);this.sockets.on('tombola:game-closed',this.reset);this.sockets.on('tombola:cards',this.reset)}
  ngOnDestroy(){void this.audio?.close();this.sockets.off('tombola:game-updated',this.sync);this.sockets.off('tombola:game-closed',this.reset);this.sockets.off('tombola:cards',this.reset)}
  @HostListener('document:fullscreenchange') mode(){this.fullscreen.set(!!document.fullscreenElement)}

  loadAll(): void {
    this.api.cards().subscribe({ next: (r) => { this.cardsCount.set(r.count || 0); this.cards.set(r.cards || []); } });
    this.sync();
  }

  generateCards(): void {
    if (this.cardsCount() && !confirm('Ricreare 500 cartelle eliminando quelle precedenti?')) return;
    this.loading.set(true);
    this.api.generateCards(!!this.cardsCount()).subscribe({
      next: (r) => { this.cardsCount.set(r.count); this.toast.success('500 cartelle generate'); this.loadAll(); },
      error: (err) => {this.loading.set(false);this.toast.error(err?.error?.error || 'Errore generazione cartelle')},
      complete: () => this.loading.set(false),
    });
  }

  createGame(): void {
    this.api.createGame(this.newGameName).subscribe({
      next: (r) => { this.game.set(r.game); this.loadAll(); this.toast.success('Partita creata'); },
      error: (err) => this.toast.error(err?.error?.error || 'Errore creazione partita'),
    });
  }

  resumeGame(g: TombolaGame): void { this.game.set(g); this.reloadSelectedCard(); }

  drawing=false;
  private preferenceKey='albi.tombola.'+this.auth.getUser()?.sub+'.';
  sound=localStorage.getItem(this.preferenceKey+'sound')==='on';
  haptic=localStorage.getItem(this.preferenceKey+'haptic')==='on';
  vibrateSupported='vibrate' in navigator;
  private audio?:AudioContext;
  preference(key:'sound'|'haptic'){
    this[key]=!this[key];localStorage.setItem(this.preferenceKey+key,this[key]?'on':'off')
  }
  pick(n:number){
    if(!this.isDrawn(n)&&!this.drawing&&this.canDraw()&&confirm('Segnare il '+n+' come estratto?')){
      this.manualNumber=n;this.drawManual()
    }
  }
  drawRandom(){this.extract()}
  drawManual(){if(this.manualNumber)this.extract(Number(this.manualNumber))}
  private extract(n?:number){
    const game=this.game();
    if(!game?._id||this.drawing||!this.canDraw()||!this.remainingNumbers())return;
    if(n!==undefined&&(!Number.isInteger(n)||n<1||n>90||this.isDrawn(n))){this.toast.error('Scegli un numero libero da 1 a 90');return}
    this.drawing=true;
    if(this.sound&&window.AudioContext)try{this.audio??=new AudioContext();void this.audio.resume().catch(()=>{})}catch{}
    this.api.draw(game._id,n).subscribe({next:r=>{
      this.drawing=false;
      if(this.game()?._id!==game._id)return;
      this.game.set(r.game);this.manualNumber=null;this.reloadSelectedCard();
      if(this.haptic)navigator.vibrate?.(70);
      const c=this.audio;
      if(this.sound&&c?.state==='running'){
        const o=c.createOscillator(),v=c.createGain();o.connect(v);v.connect(c.destination);
        o.frequency.value=690;v.gain.value=.09;v.gain.exponentialRampToValueAtTime(.001,c.currentTime+.18);o.start();o.stop(c.currentTime+.19)
      }
    },error:err=>{this.drawing=false;this.toast.error(err?.error?.error||'Estrazione non riuscita')}})
  }
  undo(): void {
    const g = this.game(); if (!g?._id) return;
    this.api.undo(g._id).subscribe({ next: (r) => { this.game.set(r.game); this.reloadSelectedCard(); } });
  }

  closeGame(): void {
    const g = this.game(); if (!g?._id || !confirm('Concludere la partita? La partita verrà eliminata dal database.')) return;
    this.api.close(g._id).subscribe({
      next: () => {
        this.game.set(null);
        this.selectedCard.set(null);
        this.analysis.set(null);
        this.loadAll();
        this.toast.success('Partita conclusa ed eliminata');
      },
      error: (err) => this.toast.error(err?.error?.error || 'Errore conclusione partita'),
    });
  }

  clearSelectedCard(): void {
    this.selectedCard.set(null);
    this.analysis.set(null);
    this.cardCode = null;
  }

  toggleFullscreen(): void {
    const doc: any = document;
    const root: any = document.documentElement;
    if (!this.fullscreen()) {
      root.requestFullscreen?.();
      this.fullscreen.set(true);
      return;
    }
    if(doc.fullscreenElement)doc.exitFullscreen?.();
    this.fullscreen.set(false);
  }

  loadCard(): void {
    if (!this.cardCode) return;
    this.api.card(Number(this.cardCode), this.game()?._id).subscribe({
      next: (r) => { this.selectedCard.set(r.card); this.analysis.set(r.analysis); },
      error: () => this.toast.error('Cartella non trovata'),
    });
  }

  reloadSelectedCard(): void { if (this.selectedCard()?.code) { this.cardCode = this.selectedCard()!.code; this.loadCard(); } }

  isDrawn(n: number | null): boolean { return !!n && this.drawnSet().has(Number(n)); }
  numbers(): number[] { return Array.from({ length: 90 }, (_, i) => i + 1); }

  exportPdf(): void {
    const cards = this.cards();
    if (!cards.length) { this.toast.warning('Genera prima le cartelle'); return; }
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    cards.forEach((card, idx) => {
      if (idx > 0) doc.addPage('a4', 'landscape');
      this.drawCardPage(doc, card);
    });
    doc.save('cartelle-tombola.pdf');
  }

  private drawCardPage(doc: jsPDF, card: TombolaCard): void {
    const pageW = 297, pageH = 210;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(28);
    doc.text(`Cartella Tombola #${card.code}`, 148.5, 24, { align: 'center' });
    doc.setFontSize(12);
    doc.text('Conserva il numero progressivo per richiamare la cartella durante la partita', 148.5, 34, { align: 'center' });
    const x = 18, y = 52, w = pageW - 36, h = 116;
    const cellW = w / 9, cellH = h / 3;
    doc.setLineWidth(0.7);
    doc.rect(x, y, w, h);
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 9; c += 1) {
        doc.rect(x + c * cellW, y + r * cellH, cellW, cellH);
        const n = card.rows[r]?.[c];
        if (n) {
          doc.setFontSize(26);
          doc.text(String(n), x + c * cellW + cellW / 2, y + r * cellH + cellH / 2 + 4, { align: 'center' });
        }
      }
    }
    doc.setFontSize(18);
    doc.text(`CODICE CARTELLA: ${card.code}`, 148.5, 188, { align: 'center' });
  }
}
