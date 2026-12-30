import { ProjectKey } from './project.config';

export const GAME_URL = '/nomi-cose-citta';
export const catalog: Record<ProjectKey, {name:string; group:string; description:string; color:string; icon:string}> = {
  segnapunti:{name:'Segnapunti',group:'Giochi',description:'Carte, squadre e sfide. Tieni il conto mano dopo mano.',color:'#80e4ce',icon:'M3 5h18v15H3z M12 5v15 M7 3v4 M17 3v4 M6 11l2-1v6 M15 10h3v3h-3v3h3'},
  tombola:{name:'Tombola',group:'Giochi',description:'Estrazioni, cartelle e tabellone in diretta.',color:'#ffba84',icon:'M3 4h18v16H3z M9 4v16 M15 4v16 M3 12h18 M5 8h2 M17 16h2'},
  appunti:{name:'Appunti',group:'Personale',description:'Note private, scadenze e promemoria.',color:'#ffe095',icon:'M5 3h14a2 2 0 0 1 2 2v10l-6 6H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z M15 21v-6h6 M8 8h8 M8 12h4'},
  frigo: {name:'Frigo', group:'Casa',description:'Controlla le scorte e le date di scadenza.',color:'#80e4bf',icon:'M6 3h12v18H6z M6 10h12 M9 6v1 M9 13v3 M8 21v1 M16 21v1'},
  spese: {name:'Spese', group:'Casa',description:'Conti condivisi, investimenti e budget.',color:'#99c8ff',icon:'M20 8H5a2 2 0 0 1 0-4h13v4 M3 6v12a2 2 0 0 0 2 2h15V8 M21 12h-5a2 2 0 0 0 0 4h5z'},
  regali: {name:'Regali',group:'Casa',description:'Crea liste dei desideri e organizza i regali.',color:'#ffa9bf',icon:'M3 8h18v4H3z M5 12v9h14v-9 M12 8v13 M12 8C1 8 6 -3 12 8C18 -3 23 8 12 8'},
  valigia: {name:'Valigia',group:'Viaggi',description:'Prepara la lista per il prossimo viaggio.',color:'#ffd477',icon:'M5 6h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2 M9 6V3h6v3 M8 6v14 M16 6v14 M6 20v2 M18 20v2'},
  pingpong: {name:'Ping Pong',group:'Giochi',description:'Singolo, doppio e classifiche Elo.',color:'#ffad7e',icon:'M6 15C-1 7 11 -2 17 4s-2 17-9 13l-4 5-3-3z M5 10l8 8 M20 17a2.5 2.5 0 1 0 .1 0'},
  sanremo: {name:'Sanremo',group:'Giochi',description:'Fai pronostici e segui le serate del Festival.',color:'#c6b1ff',icon:'M9 17V6L21 3v12 M9 9l12-3 M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0 M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0'}
};
