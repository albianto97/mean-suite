export type ProjectKey = 'segnapunti' | 'lista' | 'dadi' | 'fantagruppo' | 'prestiti' | 'obiettivi' | 'serate' | 'ricette' | 'abbonamenti' | 'casa' | 'garage' | 'dividi' | 'sanremo' | 'regali' | 'spese' | 'pingpong' | 'frigo' | 'valigia' | 'appunti' | 'tombola';

export type ProjectConfig = {
  key: ProjectKey;
  label: string;
  route: string;
  dashboardRoute: string;
  theme: 'violet' | 'green' | 'blue' | 'orange' | 'pink' | 'red' | 'yellow';
};

export const PROJECTS: ProjectConfig[] = [
  {key:'dividi',label:'Dividi spese',route:'/dividi',dashboardRoute:'/dividi',theme:'green'},
  {key:'garage',label:'Garage',route:'/garage',dashboardRoute:'/garage',theme:'green'},
  {key:'casa',label:'Casa',route:'/casa',dashboardRoute:'/casa',theme:'green'},
  {key:'abbonamenti',label:'Abbonamenti',route:'/abbonamenti',dashboardRoute:'/abbonamenti',theme:'green'},
  {key:'ricette',label:'Ricettario',route:'/ricette',dashboardRoute:'/ricette',theme:'green'},
  {key:'serate',label:'Organizza serata',route:'/serate',dashboardRoute:'/serate',theme:'green'},
  {key:'obiettivi',label:'Obiettivi',route:'/obiettivi',dashboardRoute:'/obiettivi',theme:'green'},
  {key:'prestiti',label:'Prestiti',route:'/prestiti',dashboardRoute:'/prestiti',theme:'green'},
  {key:'fantagruppo',label:'Fantagruppo',route:'/fantagruppo',dashboardRoute:'/fantagruppo',theme:'green'},
  {key:'dadi',label:'Giochi da tavolo',route:'/dadi',dashboardRoute:'/dadi',theme:'green'},
  {key:'lista',label:'Lista della spesa',route:'/lista',dashboardRoute:'/lista',theme:'green'},
  {key:'segnapunti',label:'Segnapunti',route:'/segnapunti',dashboardRoute:'/segnapunti',theme:'green'},
  {key:'tombola',label:'Tombola',route:'/tombola',dashboardRoute:'/tombola',theme:'orange'},
  { key:'appunti',label:'Appunti',route:'/appunti',dashboardRoute:'/appunti',theme:'yellow' },
  {
    key: 'sanremo',
    label: 'Sanremo',
    route: '/sanremo',
    dashboardRoute: '/sanremo/dashboard',
    theme: 'violet',
  },
  {
    key: 'regali',
    label: 'Sito regali',
    route: '/regali',
    dashboardRoute: '/regali/liste',
    theme: 'pink',
  },
  {
    key: 'spese',
    label: 'Spese',
    route: '/spese',
    dashboardRoute: '/spese/dashboard',
    theme: 'blue',
  },
  {
    key: 'pingpong',
    label: 'Pingpong',
    route: '/pingpong',
    dashboardRoute: '/pingpong/dashboard',
    theme: 'orange',
  },
  {
    key: 'frigo',
    label: 'Frigo',
    route: '/frigo',
    dashboardRoute: '/frigo/dashboard',
    theme: 'red',
  },
  {
    key: 'valigia',
    label: 'Valigia',
    route: '/valigia',
    dashboardRoute: '/valigia',
    theme: 'yellow',
  },
];

export function getProjectByKey(key: string | null | undefined) {
  return PROJECTS.find((p) => p.key === key);
}

export function getProjectLabel(key: string | null | undefined) {
  return PROJECTS.find((p) => p.key === key)?.label || key || '';
}
