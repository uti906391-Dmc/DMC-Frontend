import {TestBed} from '@angular/core/testing';
import {Header} from './header';

describe('Header',()=>{
  it('shows the application name and quote across the workspace',()=>{
    const fixture=TestBed.createComponent(Header);
    fixture.detectChanges();
    const header=fixture.nativeElement;
    expect(header.querySelector('h1').textContent).toBe('Digital Daak Management System');
    expect(header.querySelector('.identity p').textContent).toContain('Every handoff counts.');
  });

  it('switches the page theme and saves the choice',()=>{
    const previous=localStorage.getItem('dmc-theme');
    const element=document.documentElement;
    const initial=element.dataset['bsTheme'];
    const fixture=TestBed.createComponent(Header);
    try {
      fixture.detectChanges();
      const toggle=fixture.nativeElement.querySelector('theme-switch button');
      toggle.click();
      const expected=initial==='dark'?'light':'dark';
      expect(element.dataset['bsTheme']).toBe(expected);
      expect(localStorage.getItem('dmc-theme')).toBe(expected);
    } finally {
      fixture.destroy();
      if(initial)element.dataset['bsTheme']=initial;
      else delete element.dataset['bsTheme'];
      if(previous)localStorage.setItem('dmc-theme',previous);
      else localStorage.removeItem('dmc-theme');
    }
  });
});
