import {buildPass, localDate, passReference} from './pass-pdf';
import {provideHttpClientTesting,HttpTestingController} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Gatepass } from './gatepass';

describe('Gatepass', () => {
  let component: Gatepass;
  let fixture: ComponentFixture<Gatepass>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers:[provideHttpClientTesting()],
      imports: [Gatepass],
    }).compileComponents();

    fixture = TestBed.createComponent(Gatepass);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('requires outgoing item details, whole quantities and a valid return date',()=>{
    component.download();
    expect(component.error).toBeTruthy();
    const form=component.gatePassForm;
    form.patchValue({branch:'HQ',name:'Test',carrier:'Courier',purpose:'Repair',destination:'Service centre'});
    const row=component.items.at(0);
    row.patchValue({itemName:'   '});
    expect(form.invalid).toBe(true);
    row.patchValue({itemName:'Laptop',quantity:1.5});
    expect(form.invalid).toBe(true);
    row.patchValue({quantity:2});
    expect(form.valid).toBe(true);
    form.patchValue({movement:'Returnable',returnDate:'2000-01-01'});
    expect(form.invalid).toBe(true);
    form.patchValue({returnDate:localDate()});
    expect(form.valid).toBe(true);
    form.patchValue({movement:'Non-returnable'});
    expect(form.controls.returnDate.value).toBe('');
    component.addItem();
    expect(component.total).toBe(3);
    component.resetForm();
    expect(component.total).toBe(1);
    expect(component.items.length).toBe(1);
  });

  it('keeps the final item and signature block on the correct pages of a single PDF',()=>{
    const pdf=buildPass({...component.gatePassForm.getRawValue(),reference:passReference(localDate()),issuedAt:Date.UTC(2026,11,17,19,5,6),files:['Note.pdf'],
      items:Array.from({length:85},(_,i)=>({itemName:'Sample-'+i,quantity:2,description:'Asset'}))});
    const content=pdf.output();
    expect(pdf.getNumberOfPages()).toBeGreaterThan(1);
    expect(content).toContain('18-12-2026 12:35:06 AM IST');
    expect(content).toContain('Sample-84');
    expect(content).toContain('Total units: 170');
    expect(content.match(/Security check/g)?.length).toBe(1);
    expect(content.match(/OUTWARD GATE PASS/g)?.length).toBe(pdf.getNumberOfPages());
    expect(content).toContain('Note.pdf');
  });

  it('saves once, displays stored items, and preserves the reference when retrying',()=>{
    const http=TestBed.inject(HttpTestingController);
    const list=()=>http.expectOne(r=>r.method==='GET' && r.url.endsWith('/gate-passes'));
    http.expectOne(r=>r.url.endsWith('/offices/master')).flush({data:[{office_name:'HQ'}]});
    list().flush({data:[],total:0});
    component.gatePassForm.patchValue({branch:'HQ',name:'Sample',carrier:'Courier',destination:'City',purpose:'Repair'});
    component.items.at(0).patchValue({itemName:'Laptop',quantity:2,description:'Serial 100'});
    component.download(false);
    component.download(false);
    const post=()=>http.expectOne(r=>r.method==='POST' && r.url.endsWith('/gate-passes'));
    const first=post();
    const pass=first.request.body;
    first.flush({}, {status:503,statusText:'Unavailable'});
    expect(component.saved).toBeUndefined();
    component.download(false);
    const retry=post();
    expect(retry.request.body.reference).toBe(pass.reference);
    retry.flush({data:pass});
    list().flush({data:[pass],total:1});
    component.download(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('article').textContent).toContain(pass.reference);
    fixture.nativeElement.querySelector('article .actions button').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.details').textContent).toContain('Serial 100');
    component.resetForm();
    expect(component.passes.length).toBe(1);
    component.loadPasses(1,'Laptop');
    const search=list();
    expect(search.request.params.get('q')).toBe('Laptop');
    search.flush({data:[pass],total:1});
    http.verify();
  });
});
