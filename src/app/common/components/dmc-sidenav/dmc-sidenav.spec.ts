import {provideRouter} from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DmcSidenav } from './dmc-sidenav';

describe('DmcSidenav', () => {
  let component: DmcSidenav;
  let fixture: ComponentFixture<DmcSidenav>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers:[provideRouter([])],
      imports: [DmcSidenav],
    }).compileComponents();

    fixture = TestBed.createComponent(DmcSidenav);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
