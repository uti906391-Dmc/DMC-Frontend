import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InSideInward } from './in-side-inward';

describe('InSideInward', () => {
  let component: InSideInward;
  let fixture: ComponentFixture<InSideInward>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideHttpClientTesting()],
      imports: [InSideInward],
    }).compileComponents();

    fixture = TestBed.createComponent(InSideInward);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
