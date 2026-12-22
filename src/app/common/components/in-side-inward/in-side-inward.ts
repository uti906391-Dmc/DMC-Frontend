import { AfterViewInit, ChangeDetectionStrategy, Component, ViewChild, ChangeDetectorRef } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { ApiResponse } from '../../Interface/api-response';
import { Commonservice } from '../../services/common/commonservice';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { CommonModule } from '@angular/common';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-in-side-inward',
  imports: [ReactiveFormsModule, MatTableModule, MatPaginatorModule, MatSortModule, CommonModule, MatSort],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './in-side-inward.html',
  styleUrl: './in-side-inward.css',
})
export class InSideInward {
  displayedColumns: string[] = [
    'outward_no',
    'sender_name',
    'receiver_name',
    'category_id',
    'office_id',
    'department_id',
    'dispatch_date',
    'courier_id',
    'consignment_no',
    // 'weight',
    'remarks',
    'action'
  ];
  dataSource = new MatTableDataSource<any>();
  @ViewChild(MatPaginator)
  paginator!: MatPaginator;

  @ViewChild(MatSort)
  sort!: MatSort;

  InsideInwardForm!: FormGroup
  inwardRecords: any;
  isEditMode: boolean = true;
  isrecieved: boolean = true;
  selectedId: any;
  errrmsg: any;
  office_id: any;
  outward_office_id: any
  departmentList: any;
  OfficeMaster: any;
today:string='';
  courierList: any;
  showOtherCourier = false;
  constructor(private fb: FormBuilder, private commonService: Commonservice, private cdr: ChangeDetectorRef) {
    this.InsideInwardForm = this.fb.group({
      sender_name: [''],
      receiver_name: [''],
      outward_no: ['', Validators.required],
      category: [''],
      office: [''],
      department: [''],
      dispatch_date: [''],
      courier: [''],
      consignment_no: [''],
      // weight: [''],
      // cost: [''],
      remarks: [''],
      
      received_type: ['', Validators.required],
      received_date: ['', Validators.required],
      received_time: ['', Validators.required],
      received_remarks: [''],
      received_by: ['', Validators.required],
      otherCourier: [''],
      // upload_document: [''],
      SelectpanCards: this.fb.array([]),
      hardwareItems: this.fb.array([]),
      bulkItems: this.fb.array([])
    });
  }

  ngOnInit(): void {
    const now = new Date();
    this.today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    this.GetOutwardRecords();
    // this.getDemaprtmentMaster();
    this.getOfficeMaster();
    this.getcourierMaster()
    this.parseToken();
  }

  getcourierMaster() {
    this.commonService.getcourierMaster().subscribe({
      next: (res: any) => {
        this.courierList = res.data;

      },
      error: (err: any) => {

      }
    });
  }

  getOfficeMaster() {
    this.commonService.getOfficeMaster().subscribe({
      next: (res: any) => {
        this.OfficeMaster = res.data;

      },
      error: (err: any) => {

      }
    });
  }

  //  getDemaprtmentMaster() {
  //   this.commonService.getDemaprtmentMaster().subscribe({
  //     next: (res: any) => {
  //       this.departmentList = res.data;
  //       this.cdr.markForCheck();
  //     },
  //     error: (err: any) => {
  //       alert('Failed to load department master data.');
  //     },
  //   });
  // }

  onCourierChange() {
    const value = this.InsideInwardForm.get('courier')?.value;
    this.showOtherCourier = value === 'other';
    const otherCourierControl = this.InsideInwardForm.get('otherCourier');
    if (this.showOtherCourier) {
      otherCourierControl?.setValidators([Validators.required]);
    } else {
      otherCourierControl?.clearValidators();
      otherCourierControl?.setValue('');
    }
    otherCourierControl?.updateValueAndValidity();
  }
  parseToken(): void {
    try {
      const token = sessionStorage.getItem('token');
      if (!token) {
        console.warn('No token found');
        return;
      }
      const parts = token.split('.')
      if (parts.length !== 3) {
        console.error('Invalid token format');
        return;
      }
      const payload = parts[1];
      const decodedPayload = JSON.parse(
        atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
      );


      const userId = decodedPayload.email;
      this.office_id = decodedPayload.office_id;
      this.outward_office_id = decodedPayload.outward_office_id
      const userRole = decodedPayload.role_name;

    } catch (error) {
      console.error('Error parsing token:', error);
    }
  }
  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  applyFilter(filterValue: string) {
    this.dataSource.filter = filterValue.trim().toLowerCase();
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  onSubmit() {
    if (this.InsideInwardForm.invalid) {
      this.errrmsg = "Enter receipt status, date, time and receiver."
      return
    }
    // console.log(this.InsideInwardForm.value);
    const formValue = this.InsideInwardForm.getRawValue();
    const payload = {
      destn_recvd_dt: formValue.received_date,
      destn_recvd_tm: formValue.received_time,
      received_by: formValue.received_by,
      destn_recvd_rmrks: formValue.received_remarks,
      status: formValue.received_type
    };
    this.commonService.InsideOutwardUpdate(this.selectedId, payload).subscribe({
      next: (res: any) => {
        Swal.fire({
          icon: 'success',
          title: 'Updated',
          text: res.message || 'Outward record updated successfully.',
        });
        this.GetOutwardRecords();
      },
      error: (err) => {

        Swal.fire({
          icon: 'error',
          title: 'Update failed',
          text: err.error?.message || 'Unable to update outward record.',
        });
      }
    });
  }

  get SelectpanCards(): FormArray {
    return this.InsideInwardForm.get('SelectpanCards') as FormArray;
  }
  get hardwareItems(): FormArray {
    return this.InsideInwardForm.get('hardwareItems') as FormArray;
  }
  get bulkItems(): FormArray {
    return this.InsideInwardForm.get('bulkItems') as FormArray;
  }
  SelectPanCard() {
    const panCardGroup = this.fb.group({
      person_name: [''],
      city: [''],
      coupon_no: ['']
    });
    this.SelectpanCards.push(panCardGroup);
  }

  removePanCard(index: number) {
    this.SelectpanCards.removeAt(index);
  }

  addHardwareItem() {
    const hardwareGroup = this.fb.group({
      serial_no: [''],
      item_name: [''],
      responsible_person: ['']
    });
    this.hardwareItems.push(hardwareGroup);
  }
  removeHardwareItem(index: number) {
    this.hardwareItems.removeAt(index);
  }
  addBulkItem() {
    const bulkGroup = this.fb.group({
      name: [''],
      city: [''],
      given_to: ['']
    });
    this.bulkItems.push(bulkGroup);
  }
  removeBulkItem(index: number) {
    this.bulkItems.removeAt(index);
  }
  onCategoryChange(event: any) {

    const value = event.target.value;
    if (value == '2') {
      this.hardwareItems.clear();
      this.bulkItems.clear();
      if (this.SelectpanCards.length === 0) {
        this.SelectPanCard();
      }
    }
    else if (value == '3') {
      this.SelectpanCards.clear();
      this.bulkItems.clear();
      if (this.hardwareItems.length === 0) {
        this.addHardwareItem();
      }
    }
    else if (value == '4') {
      this.SelectpanCards.clear();
      this.hardwareItems.clear();
      if (this.bulkItems.length === 0) {
        this.addBulkItem();
      }
    }
    else {
      this.SelectpanCards.clear();
      this.hardwareItems.clear();
      this.bulkItems.clear();
    }

  }
  editOutward(record: any): void {
     if (record.courier_id === 'other' || record.office_id === 'other') {
      this.showOtherCourier = true;
      
    } else {
      this.showOtherCourier = false;
    
    } 

    this.errrmsg = ""
    this.isrecieved = true;
    // this.isEditMode = true;
    this.selectedId = record.id ?? record.outward_no ?? null;
    const patchValues = {
      received_type: '3', received_date: this.today, received_time: '', received_by: '', received_remarks: '',
      sender_name: record.sender_name || '',
      receiver_name: record.receiver_name || '',
      outward_no: record.outward_no || '',
      category: record.category_id?.toString() || '',
      office: record.office_id?.toString() || '',
      department: record.department_id?.toString() || '',
      dispatch_date: record.dispatch_date
        ? record.dispatch_date.split('T')[0]
        : '',
      courier: record.courier_id?.toString() || '',
      consignment_no: record.consignment_no || '',
      // weight: record.weight || '',
      remarks: record.remarks || '',
      // cost: record.total_cost || '',
      inward_no: record.outward_no || '',
      otherCourier: record.courier_id === 'other' ? record.otherCourier : '',
      
    };


    this.InsideInwardForm.patchValue(patchValues);
    this.InsideInwardForm.get('outward_no')?.disable();
    this.SelectpanCards.clear();
    this.hardwareItems.clear();
    this.bulkItems.clear();

    if ((record.category_id === '2' || record.category_id == 2) && Array.isArray(record.SelectpanCards) && record.SelectpanCards.length > 0) {
      record.SelectpanCards.forEach((item: any) => this.SelectpanCards.push(this.fb.group({
        person_name: [item.name || ''],
        city: [item.city || ''],
        coupon_no: [item.coupon_no || '']
      })));
    }
    if ((record.category_id === '3' || record.category_id == 3) && Array.isArray(record.hardwareItems) && record.hardwareItems.length > 0) {
      record.hardwareItems.forEach((item: any) => this.hardwareItems.push(this.fb.group({
        serial_no: [item.serial_no || ''],
        item_name: [item.item_name || ''],
        responsible_person: [item.responsible_person || '']
      })));
    }
    if ((record.category_id === '4' || record.category_id == 4) && Array.isArray(record.bulkItems) && record.bulkItems.length > 0) {
      record.bulkItems.forEach((item: any) => this.bulkItems.push(this.fb.group({
        name: [item.name || ''],
        city: [item.city || ''],
        given_to: [item.given_to || '']
      })));
    }

    this.cdr.detectChanges();
  }

  GetOutwardRecords() {
    this.commonService.GetInsideiwardRecords().subscribe((res: any) => {
      //  this.inwardRecords = res.data;

      this.inwardRecords = res.data.filter(
        (item: any) => item.office_id == this.office_id &&
          item.status == 2
      );

      this.dataSource.data = this.inwardRecords;
      this.dataSource.paginator = this.paginator;
      this.cdr.detectChanges();
    });

  }
  exportExcel() {


    const exportData = this.inwardRecords.map((item: any) => ({

      "Outward No": item.outward_no,
      "Sender Name": item.sender_name,
      "Receiver Name": item.receiver_name,
      "Category": item.category_name,
      "Office": item.office_name,
      "Department": item.department_name,
      "Date": item.dispatch_date,
      "Courier": item.courier_name,
      "Consignment No": item.consignment_no,
      // "Weight": item.weight,
      "Remarks": item.remarks

    }));

    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);

    const workbook: XLSX.WorkBook = {
      Sheets: {
        Data: worksheet
      },
      SheetNames: ['Data']
    };

    const excelBuffer = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array'
    });

    const blob = new Blob(
      [excelBuffer],
      {
        type:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8'
      }
    );

    FileSaver.saveAs(blob, 'Inside_InwardRecords.xlsx');

  }

  exportPDF() {

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });
    // Get page width
    const pageWidth = doc.internal.pageSize.getWidth();
    // Title
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Inside_Inward Records Report', 14, 15);

    // Generated Date
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Generated On: ${new Date().toLocaleString()}`,
      14,
      22
    );

    // Table Data
    const rows = this.inwardRecords.map((item: any) => [

      item.outward_no,
      item.sender_name,
      item.receiver_name,
      item.category_name,
      item.office_name,
      item.department_name,
      item.dispatch_date,
      item.courier_name,
      item.consignment_no,
      // item.weight,
      item.remarks

    ]);

    autoTable(doc, {

      startY: 28,

      head: [[
        'Outward No',
        'Sender Name',
        'Receiver Name',
        'Category',
        'Office',
        'Department',
        'Date',
        'Courier',
        'Consignment No',
        // 'Weight',
        'Remarks'
      ]],

      body: rows,

      theme: 'grid',

      styles: {
        fontSize: 8,
        cellPadding: 2,
        overflow: 'linebreak',
        valign: 'middle'
      },

      headStyles: {
        fillColor: [22, 160, 133],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        halign: 'center',
        fontSize: 9
      },

      alternateRowStyles: {
        fillColor: [245, 245, 245]
      },

      margin: {
        top: 28,
        left: 8,
        right: 8
      },

      didDrawPage: function (data) {

        doc.setFontSize(8);

        doc.text(
          `Page ${doc.getCurrentPageInfo().pageNumber}`,
          data.settings.margin.left,
          doc.internal.pageSize.height - 5
        );

      }

    });

    // Get table ending position
    const finalY = (doc as any).lastAutoTable.finalY;

    // signature
    const signatureY =
      finalY + 35 > doc.internal.pageSize.getHeight()
        ? 40
        : finalY + 20;

    // Signature line
    doc.line(
      pageWidth - 80,
      signatureY,
      pageWidth - 20,
      signatureY
    );

    // Signature text
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');

    doc.text(
      'Signature',
      pageWidth - 50,
      signatureY + 8,
      { align: 'center' }
    );

    doc.save('Inside_InwardRecords.pdf');

  }
}
