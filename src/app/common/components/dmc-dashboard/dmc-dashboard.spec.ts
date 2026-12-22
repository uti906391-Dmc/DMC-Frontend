import {provideRouter} from '@angular/router';
import {provideHttpClientTesting,HttpTestingController} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DmcDashboard } from './dmc-dashboard';

describe('DmcDashboard', () => {
  let component: DmcDashboard;
  let fixture: ComponentFixture<DmcDashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers:[provideRouter([]), provideHttpClientTesting()],
      imports: [DmcDashboard],
    }).compileComponents();

    fixture = TestBed.createComponent(DmcDashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders office counts, links records to reports and keeps data on refresh failure',()=>{
    const http=TestBed.inject(HttpTestingController);
    const request=()=>http.expectOne(r=>r.url.endsWith('/dashboard/overview'));
    request().flush({insideCount:1,outsideCount:4,outwardCount:10,pending:2,dispatched:5,received:3,
      recent:[{kind:'outside',reference:'IN-002',created:'2026-12-17',status:3}]});
    fixture.detectChanges();
    const root=fixture.nativeElement;
    expect(root.querySelector('.ring strong').textContent).toBe('10');
    expect(root.querySelector('.entry').href).toContain('register=outside&q=IN-002');
    component.refresh();
    request().flush({}, {status:500,statusText:'Unavailable'});
    fixture.detectChanges();
    expect(root.querySelector('[role=alert]')).toBeTruthy();
    expect(root.querySelector('.entry').textContent).toContain('IN-002');
    http.verify();
  });

  it('renders an empty office without invented activity',()=>{
    TestBed.inject(HttpTestingController).expectOne(r=>r.url.endsWith('/dashboard/overview'))
      .flush({insideCount:0,outsideCount:0,outwardCount:0,pending:0,dispatched:0,received:0,recent:[]});
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.empty').textContent).toContain('No entries yet');
    expect(fixture.nativeElement.querySelector('.ring strong').textContent).toBe('0');
  });
});
