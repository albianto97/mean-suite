export type ProjectKey = 'segnapunti' | 'sanremo' | 'regali' | 'spese' | 'pingpong' | 'frigo' | 'valigia' | 'appunti' | 'tombola';

export type ProjectConfig = {
  key: ProjectKey;
  label: string;
  route: string;
  dashboardRoute: string;
  theme: 'violet' | 'green' | 'blue' | 'orange' | 'pink' | 'red' | 'yellow';
};

export const PROJECTS: ProjectConfig[] = [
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
