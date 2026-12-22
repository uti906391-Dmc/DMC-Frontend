import { Component, HostListener, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Header } from './common/components/header/header';
import { Footer } from './common/components/footer/footer';
import { DmcSidenav } from './common/components/dmc-sidenav/dmc-sidenav';
import { navigation } from './ui';

@Component({
  selector:'app-root', imports:[RouterOutlet, Header, Footer, DmcSidenav],
  templateUrl:'./app.html',styleUrl:'./app.css'
})
export class App {
  readonly title=signal('');
  menu=false;
  constructor(router:Router){
    router.events.pipe(takeUntilDestroyed()).subscribe(event=>{
      if(event instanceof NavigationEnd){
        const path=event.urlAfterRedirects.split(/[?#;]/)[0];
        this.title.set(navigation.find(item=>item.path===path)?.title||'');
        document.title=(this.title()||'Digital Daak')+' | UTIITSL';
        this.menu=false;
      }
    });
  }
  @HostListener('document:keydown.escape')
  closeMenu(){this.menu=false;}
}
