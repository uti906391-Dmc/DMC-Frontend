import {Component, Injectable, Input, inject, signal} from '@angular/core';

const paths: Record<string,string> = {
  help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9.5 9a2.5 2.5 0 1 1 4 2c-1 .6-1.5 1-1.5 2v.3m0 3h.01',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  moon:'M21 14A9.3 9.3 0 0 1 10 3a9.4 9.4 0 1 0 11 11Z',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  inbox:'M3 13l3-9h12l3 9v7H3zM3 13h5l2 3h4l2-3h5',
  building:'M3 21h18M5 21V3h11v18M16 9h4v12M9 7h3m-3 4h3m-3 4h3',
  send:'M3 10L21 3l-7 18-3-8zM11 13L21 3',
  chart:'M4 3v18h17M9 16v-5m5 5V5m5 11V8',
  file:'M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h8m-4-4v4',
  pass:'M2 5h20v14H2zM14 10h5m-5 4h4M10 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 16q3-5 6 0',
  people:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 20a7 6 0 0 1 14 0M17 5q6 3 0 6m1 3q4 1 4 6',
  logout:'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',
  menu:'M3 6h18M3 12h18M3 18h18',close:'M6 6l12 12M6 18L18 6',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  mail:'M2 5h20v14H2zM2 5l10 8L22 5', lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hide:'M3 3l18 18M5 8l-3 4q5 8 14 6M9 6q8-2 13 6l-3 4'
};
@Component({selector:'dmc-icon',template:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="paths[name]"/></svg>',
styles:':host{display:inline-flex;width:1.25rem;height:1.25rem;flex:none}svg{width:100%;height:100%}'})
export class Icon { @Input() name=''; readonly paths=paths; }

@Injectable({providedIn:'root'})
export class Theme {
  readonly dark=signal(document.documentElement.dataset['bsTheme']==='dark');
  toggle(){
    this.dark.update(value=>!value);
    const mode=this.dark()?'dark':'light';
    document.documentElement.dataset['bsTheme']=mode;
    try { localStorage.setItem('dmc-theme', mode); } catch { /* Storage may be disabled. */ }
  }
}

@Component({selector:'theme-switch',imports:[Icon],template:
  '<button type="button" class="icon-btn" [attr.aria-label]="label" [title]="label" (click)="theme.toggle()"><dmc-icon [name]="theme.dark() ? sun : moon"/></button>'})
export class ThemeSwitch {
  readonly theme=inject(Theme);
  readonly sun='sun';
  readonly moon='moon';
  get label(){return this.theme.dark()?'Switch to light mode':'Switch to dark mode';}
}

export const navigation = [
  {path:'/dashboard',title:'Dashboard',icon:'grid'},
  {path:'/dmcinsideinward',title:'Inside inward',icon:'building'},
  {path:'/dmcoutsideinward',title:'Outside inward',icon:'inbox'},
  {path:'/outward',title:'Outward',icon:'send'},
  {path:'/reports',title:'Reports',icon:'chart'},
  {path:'/excel-upload',title:'Excel upload',icon:'file'},
  {path:'/dmcgatepass',title:'Gate pass',icon:'pass'},
  {path:'/user',title:'Users',icon:'people'}
];

export function profile(){
  try {
    const payload=sessionStorage.getItem('token')!.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
    const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(payload), c=>c.charCodeAt(0))));
    return {name:String(data.UserName||'User'),office:String(data.Office_name||'')};
  } catch {return {name:'User',office:''};}
}


@Component({
  selector:'uti-logo',
  template:'<img src="assets/images/uti-new-logo.png" alt="UTI Infrastructure Technology and Services Limited" width="243" height="93">',
  styles:':host{display:block;width:145px;flex:none}img{display:block;width:100%;height:auto}'
})
export class UtiLogo {}
