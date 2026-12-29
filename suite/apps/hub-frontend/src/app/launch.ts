import {getProjectByKey} from './core/projects/project.config';

export const standalone=matchMedia('(display-mode: standalone)').matches ||
  !!(navigator as Navigator & {standalone?:boolean}).standalone;

// Keep the launcher identity in this window only. A suite window may visit any module.
function launchedProject(){
  if(!standalone)return undefined;
  const key='albi.window';
  const path=location.pathname.split('/')[1];
  const launch=new URLSearchParams(location.search).get('launch');
  const current=getProjectByKey(path);
  if(sessionStorage.getItem(key))return getProjectByKey(sessionStorage.getItem(key));
  if(launch==='suite' && location.pathname==='/')sessionStorage.setItem(key,'suite');
  else if(current && launch===path)sessionStorage.setItem(key,path);
  else sessionStorage.setItem(key,current?.key||'suite');
  return getProjectByKey(sessionStorage.getItem(key));
}
export const single=launchedProject();
if(single)document.documentElement.dataset['single']=single.key;
