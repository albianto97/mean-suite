import { ProjectKey } from './project.config';

export const GAME_URL = '/nomi-cose-citta';
export const catalog: Record<ProjectKey, {name:string; group:string; description:string; color:string; icon:string}> = {
  dividi:{name:'Dividi spese',group:'Gruppi',description:'Chi ha pagato, quote e rimborsi.',color:'#80e4bf',icon:'M4 5h16M8 2 4 5l4 3M20 19H4m12-3 4 3-4 3M5 12h14'},
  garage:{name:'Garage',group:'Viaggi',description:'Rifornimenti, costi e scadenze dei veicoli.',color:'#ffb976',icon:'M3 16v-6l3-6h12l3 6v6zM3 10h18M6 13h2m8 0h2M5 16v3m14-3v3'},
  casa:{name:'Casa',group:'Casa',description:'Turni, bollette e manutenzioni.',color:'#ffd3ac',icon:'M2 11 12 2l10 9M5 9v12h14V9M10 21v-7h4v7'},
  abbonamenti:{name:'Abbonamenti',group:'Personale',description:'Rinnovi, disdette e costo annuo.',color:'#b9ceff',icon:'M4 9a9 9 0 1 1 0 6M4 4v5h5M12 7v5l4 2'},
  ricette:{name:'Ricettario',group:'Casa',description:'Ingredienti in frigo e menu della settimana.',color:'#96deb4',icon:'M5 2v7q3 4 6 0V2M8 2v20M19 22V2q-6 4-5 12h5'},
  serate:{name:'Organizza serata',group:'Gruppi',description:'Proponi date, raccogli voti e scegli un gioco.',color:'#eabaf8',icon:'M3 6h18v15H3zM7 3v6m10-6v6M3 11h18M8 15h1m5 0h1'},
  obiettivi:{name:'Obiettivi',group:'Personale',description:'Risparmio, abitudini e progressi.',color:'#f4dd76',icon:'M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12 22 2m-5 1v4h4'},
  prestiti:{name:'Prestiti',group:'Personale',description:'Libri, oggetti e soldi da restituire.',color:'#9dd6fb',icon:'M12 6Q8 2 2 4v15q5-2 10 2 5-4 10-2V4q-5-2-10 2v15'},
  fantagruppo:{name:'Fantagruppo',group:'Giochi',description:'Sfide, pronostici e classifica tra amici.',color:'#ffc186',icon:'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3q0 7 4 7m10-7h4q0 7-4 7m-5 3v6m-5 0h10'},
  dadi:{name:'Giochi da tavolo',group:'Giochi',description:'Dadi, squadre casuali, timer e primo turno.',color:'#a8efd5',icon:'M3 3h18v18H3zM7 7h1m4 5h1m4 5h1M7 17h1M17 7h1'},
  lista:{name:'Lista della spesa',group:'Casa',description:'Prodotti, prezzi e supermercati a confronto.',color:'#f3c4d2',icon:'M2 3h3l3 13h11l3-10H6M9 20h1m7 0h1'},
  segnapunti:{name:'Segnapunti',group:'Giochi',description:'Carte, squadre e sfide. Tieni il conto mano dopo mano.',color:'#80e4ce',icon:'M3 5h18v15H3z M12 5v15 M7 3v4 M17 3v4 M6 11l2-1v6 M15 10h3v3h-3v3h3'},
  tombola:{name:'Tombola',group:'Giochi',description:'Estrazioni, cartelle e tabellone in diretta.',color:'#ffba84',icon:'M3 4h18v16H3z M9 4v16 M15 4v16 M3 12h18 M5 8h2 M17 16h2'},
  appunti:{name:'Appunti',group:'Personale',description:'Note private, scadenze e promemoria.',color:'#ffe095',icon:'M5 3h14a2 2 0 0 1 2 2v10l-6 6H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z M15 21v-6h6 M8 8h8 M8 12h4'},
  frigo: {name:'Frigo', group:'Casa',description:'Controlla le scorte e le date di scadenza.',color:'#80e4bf',icon:'M6 3h12v18H6z M6 10h12 M9 6v1 M9 13v3 M8 21v1 M16 21v1'},
  spese: {name:'Spese', group:'Casa',description:'Conti condivisi, investimenti e budget.',color:'#99c8ff',icon:'M20 8H5a2 2 0 0 1 0-4h13v4 M3 6v12a2 2 0 0 0 2 2h15V8 M21 12h-5a2 2 0 0 0 0 4h5z'},
  regali: {name:'Regali',group:'Casa',description:'Crea liste dei desideri e organizza i regali.',color:'#ffa9bf',icon:'M3 8h18v4H3z M5 12v9h14v-9 M12 8v13 M12 8C1 8 6 -3 12 8C18 -3 23 8 12 8'},
  valigia: {name:'Viaggi e valigia',group:'Viaggi',description:'Itinerario, bagagli, budget e rimborsi.',color:'#ffd477',icon:'M5 6h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2 M9 6V3h6v3 M8 6v14 M16 6v14 M6 20v2 M18 20v2'},
  pingpong: {name:'Ping Pong',group:'Giochi',description:'Singolo, doppio e classifiche Elo.',color:'#ffad7e',icon:'M6 15C-1 7 11 -2 17 4s-2 17-9 13l-4 5-3-3z M5 10l8 8 M20 17a2.5 2.5 0 1 0 .1 0'},
  sanremo: {name:'Sanremo',group:'Giochi',description:'Fai pronostici e segui le serate del Festival.',color:'#c6b1ff',icon:'M9 17V6L21 3v12 M9 9l12-3 M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0 M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0'}
};
