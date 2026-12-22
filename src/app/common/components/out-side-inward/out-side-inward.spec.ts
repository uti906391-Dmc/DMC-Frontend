import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OutSideInward } from './out-side-inward';

describe('OutSideInward', () => {
  let component: OutSideInward;
  let fixture: ComponentFixture<OutSideInward>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideHttpClientTesting()],
      imports: [OutSideInward],
    }).compileComponents();

    fixture = TestBed.createComponent(OutSideInward);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
