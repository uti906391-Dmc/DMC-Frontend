import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the full wordmark and keeps the sign-in controls accessible',()=>{
    const page=fixture.nativeElement;
    expect(page.querySelector('uti-logo img').getAttribute('src')).toBe('assets/images/uti-new-logo.png');
    expect(page.querySelector('input#password').type).toBe('password');
    page.querySelector('[aria-label="Show password"]').click();
    fixture.detectChanges();
    expect(page.querySelector('input#password').type).toBe('text');
    page.querySelector('[type="submit"]').click();
    fixture.detectChanges();
    expect(page.querySelectorAll('[role="alert"]').length).toBe(2);
  });
});
