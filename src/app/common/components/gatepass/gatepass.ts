import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Commonservice } from '../../services/common/commonservice';
import { Icon } from '../../../ui';
import { buildPass, localDate, OutgoingPass, passReference } from './pass-pdf';

@Component({
  selector:'app-gatepass',
  imports:[CommonModule,ReactiveFormsModule,Icon],
  templateUrl:'./gatepass.html', styleUrl:'./gatepass.css'
})
export class Gatepass {
  private fb=inject(FormBuilder).nonNullable;
  private api=inject(Commonservice);
  private cdr=inject(ChangeDetectorRef);
  private required=[Validators.required, Validators.pattern(/\S/)];
  private logo=new Image();
  readonly now=signal(Date.now());
  private readonly clock=setInterval(()=>this.now.set(Date.now()),1000);
  today=localDate();
  branches:{office_name:string}[]=[];
  loading=false;
  branchError=false;
  files:string[]=[];
  submitted=false;
  error='';
  saving=false;
  saved?:OutgoingPass;
  private http=inject(HttpClient);
  private endpoint=this.api.Api_Url+'/gate-passes';
  passes:OutgoingPass[]=[];
  search='';
  page=1;
  recordCount=0;
  fetching=false;
  listError='';
  printError='';
  expanded='';
  private request?:Subscription;
  private snapshot='';

  gatePassForm=this.fb.group({
    branch:['',this.required],
    date:[this.today,Validators.required],
    name:['',this.required],
    carrier:['',this.required],
    destination:['',this.required],
    purpose:['',this.required],
    movement:['Non-returnable',Validators.required],
    returnDate:[''],
    remarks:['',Validators.maxLength(500)],
    items:this.fb.array([this.newItem()])
  });

  constructor(){
    this.logo.src='assets/images/uti-new-logo.png';
    this.gatePassForm.valueChanges.subscribe(()=>this.invalidate());
    this.gatePassForm.controls.movement.valueChanges.subscribe(value=>{
      const due=this.gatePassForm.controls.returnDate;
      if(value==='Returnable') due.setValidators([Validators.required,control=>
        control.value && control.value<this.today ? {past:true}:null]);
      else {due.clearValidators();due.setValue('',{emitEvent:false});}
      due.updateValueAndValidity({emitEvent:false});
    });
  }

  ngOnInit(){
    this.loadBranches();
    this.loadPasses();
  }

  ngOnDestroy(){clearInterval(this.clock);this.request?.unsubscribe();}

  loadPasses(page=1,query=this.search){
    this.request?.unsubscribe();
    this.search=query.trim();
    this.page=page;
    this.fetching=true;
    this.listError='';
    this.expanded='';
    this.printError='';
    this.request=this.http.get<{data:OutgoingPass[];total:number}>(this.endpoint,{
      params:{page,q:this.search}
    }).subscribe({
      next:result=>{
        this.passes=result.data;
        this.recordCount=result.total;
        this.fetching=false;
        this.cdr.markForCheck();
      },
      error:()=>{
        this.fetching=false;
        this.listError='Could not load the gate pass register. Please retry.';
        this.cdr.markForCheck();
      }
    });
  }

  units(pass:OutgoingPass){
    return pass.items.reduce((sum,item)=>sum+item.quantity,0);
  }

  loadBranches(){
    this.loading=true;
    this.branchError=false;
    this.api.getOfficeMaster().subscribe({
      next:(response:any)=>{
        this.branches=response.data || [];
        this.branchError=!this.branches.length;
        this.loading=false;
        this.cdr.markForCheck();
      },
      error:()=>{
        this.loading=false;
        this.branchError=true;
        this.cdr.markForCheck();
      }
    });
  }

  private newItem(){
    return this.fb.group({
      itemName:['',this.required],
      quantity:[1,[Validators.required,Validators.min(1),Validators.max(999999),Validators.pattern(/^\d+$/)]],
      description:['']
    });
  }

  get items(){return this.gatePassForm.controls.items;}
  get total(){
    return this.items.controls.reduce((sum,row)=>{
      const q=row.controls.quantity;
      return sum+(q.valid?q.value:0);
    },0);
  }
  addItem(){this.items.push(this.newItem());}
  removeItem(index:number){if(this.items.length>1)this.items.removeAt(index);}

  private invalidate(){this.saved=undefined;this.error='';}
  onFileSelected(input:HTMLInputElement){
    this.files=[...new Set([...this.files,...Array.from(input.files||[],f=>f.name)])];
    input.value='';
    this.invalidate();
  }
  removeFile(index:number){this.files.splice(index,1);this.invalidate();}

  resetForm(){
    this.today=localDate();
    this.items.clear();
    this.items.push(this.newItem());
    this.gatePassForm.reset({date:this.today});
    this.files=[];
    this.submitted=false;
    this.snapshot='';
    this.invalidate();
  }

  private reference='';
  download(withPdf=true){
    if(this.saving)return;
    if(this.saved){if(withPdf)this.printPass(this.saved);return;}
    this.submitted=true;
    this.error='';
    this.gatePassForm.markAllAsTouched();
    if(this.today!==localDate()){
      this.today=localDate();
      this.gatePassForm.controls.date.setValue(this.today);
      this.gatePassForm.controls.returnDate.updateValueAndValidity();
    }
    if(this.gatePassForm.invalid){
      this.error='Complete the highlighted fields before downloading.';
      return;
    }
    const data=this.gatePassForm.getRawValue();
    const key=JSON.stringify([data,this.files]);
    if(this.snapshot!==key){
      this.reference=passReference(data.date);
      this.snapshot=key;
    }
    const pass:OutgoingPass={...data,files:[...this.files],reference:this.reference};
    this.saving=true;
    this.http.post<{data:OutgoingPass}>(this.endpoint,pass).subscribe({
      next:result=>{
        this.saving=false;
        this.saved=result.data;
        this.loadPasses(1,'');
        if(withPdf)this.printPass(result.data);
  
        this.cdr.markForCheck();
      },
      
      error:err=>{
        this.saving=false;
        if(err.status===409)this.snapshot='';
        this.error=err.error?.message || 'Save not confirmed. Retry without changing the details to avoid a duplicate.';
        this.cdr.markForCheck();
      }
    });
  }

  printPass(pass:OutgoingPass){
    this.printError='';
    try{
      const logo=this.logo.complete&&this.logo.naturalWidth?this.logo:undefined;
      buildPass(pass,logo).save(pass.reference+'.pdf');
    }catch{
      this.printError='The pass is saved. PDF generation failed. Retry from the register.';
    }
  }
}
