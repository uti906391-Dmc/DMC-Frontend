import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/common/auth-service';
import { UtiLogo, Icon, profile, ThemeSwitch } from '../../../ui';
@Component({selector:'app-header',imports:[UtiLogo,DatePipe,Icon,ThemeSwitch],templateUrl:'./header.html',styleUrl:'./header.css'})
export class Header {
  @Input() open=false;
  @Output() toggleMenu=new EventEmitter<void>();
  readonly user=profile();
  readonly now=signal(new Date());
  private timer=setInterval(()=>this.now.set(new Date()),1000);
  constructor(private auth:AuthService, private router:Router){}
  logout(){this.auth.logout();this.router.navigate(['/']);}
  ngOnDestroy(){clearInterval(this.timer);}
}
