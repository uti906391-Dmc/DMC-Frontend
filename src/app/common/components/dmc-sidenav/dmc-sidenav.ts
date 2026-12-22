import { Component, EventEmitter, Output } from '@angular/core';
import { RouterLink,RouterLinkActive } from '@angular/router';
import { UtiLogo, Icon,navigation,profile } from '../../../ui';
@Component({selector:'app-dmc-sidenav',imports:[UtiLogo,RouterLink,RouterLinkActive,Icon],templateUrl:'./dmc-sidenav.html',styleUrl:'./dmc-sidenav.css'})
export class DmcSidenav {
  @Output() selected=new EventEmitter<void>();
  readonly links=navigation;
  readonly user=profile();
}
