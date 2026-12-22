import {provideRouter} from '@angular/router';
import {provideHttpClientTesting} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Reports } from './reports';

describe('Reports', () => {
  let component: Reports;
  let fixture: ComponentFixture<Reports>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers:[provideRouter([]),provideHttpClientTesting()],
      imports: [Reports],
    }).compileComponents();

    fixture = TestBed.createComponent(Reports);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps filtered exports under the selected report and resets searches when switching',()=>{
    component.inside=[{outward_no:'OUT-01'}];
    component.outgoing=[{outward_no:'OUT-02'}];
    component.outside=[{inward_no:'IN-03'}];
    component.select('insideinward');
    expect(component.reportName).toBe('Inside Inward Records');
    component.filter('no match');
    expect(component.outwardList).toHaveLength(0);
    component.filter('');
    expect(component.outwardList).toEqual(component.inside);
    component.select('all');
    expect(component.reportName).toBe('Outward Records');
    expect(component.outwardList).toEqual(component.outgoing);
    component.select('outside');
    expect(component.InwardRecords).toEqual(component.outside);
  });
});
