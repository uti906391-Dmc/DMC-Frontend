import { CommonModule } from '@angular/common';
import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AlphabetOnly } from '../../Directives/AlphabetOnly/alphabet-only';
import { NumberOnly } from '../../Directives/NumberOnly/number-only';
import { Commonservice } from '../../services/common/commonservice';
import Swal from 'sweetalert2';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';

@Component({
  selector: 'app-outward',
  imports: [ReactiveFormsModule, CommonModule, AlphabetOnly, NumberOnly, MatPaginatorModule, MatTableModule, MatSortModule, MatPaginator, MatSort],
  templateUrl: './outward.html',
  styleUrl: './outward.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Outward {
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
    'weight',
    'total_cost',
    'remarks',
    'status',
    'action'
  ];
  dataSource = new MatTableDataSource<any>();

  @ViewChild(MatPaginator)
  paginator!: MatPaginator;

  @ViewChild(MatSort)
  sort!: MatSort;

  outwardForm!: FormGroup;
  outwardRecords: any;
  isEditMode = false;
  selectedId: any = null;
  outwardno: any = null;
  currentPage: number = 1;

  itemsPerPage: number = 5;
  office_id: any;
  departmentList: any;
  OfficeMaster: any;
  courierList: any;
  showOtherCourier = false;
  showOtherOffice = false;

  senderSuggestions: any[] = [];
  receiverSuggestions: any[] = [];
  departmentSuggestions: any[] = [];
  today: string = '';
  private departmentSearch = new Subject<string>();
  private senderSearch = new Subject<string>();
  private receiverSearch = new Subject<string>();

  constructor(private fb: FormBuilder, private outwardService: Commonservice, private cdr: ChangeDetectorRef) {
    this.outwardForm = this.fb.group({
      sender_name: ['', Validators.required],
      receiver_name: ['', Validators.required],
      outward_no: [{ value: '', disabled: true }],
      category: ['', Validators.required],
      office: ['', Validators.required],
      department: ['', Validators.required],
      dispatch_date: ['', Validators.required],
      courier: ['', Validators.required],
      consignment_no: [''],
      weight: [''],
      remarks: [''],
      cost: [''],
      status: ['1', Validators.required],
      otherCourier: [''],
      otherOffice: [''],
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
    this.getDemaprtmentMaster();
    this.getOfficeMaster();
    this.getcourierMaster()
    this.parseToken()
    this.outwardForm.patchValue({
      office: this.office_id,
      dispatch_date: this.today
    })


    this.senderSearch.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value =>
        this.outwardService.getSenderSuggestions(value)
      )
    ).subscribe(res => {
      ;
      this.senderSuggestions = res;
      this.cdr.markForCheck();
    });

    this.receiverSearch.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value =>
        this.outwardService.getReceiverSuggestions(value)
      )
    ).subscribe(res => {
      ;
      this.receiverSuggestions = res;
      this.cdr.markForCheck();
    });

    this.departmentSearch.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => this.outwardService.getDepartmentSuggestions(value))
    ).subscribe((res: any) => {

      this.departmentSuggestions = res;

    });

  }

  searchDepartment(event: any) {
    const keyword = event.target.value.trim();
    if (keyword.length < 3) {
      this.departmentSuggestions = [];
      return;
    }
    this.departmentSearch.next(keyword);
  }

  searchSender(event: any) {
    const value = event.target.value.trim();
    if (value.length < 3) {
      this.senderSuggestions = [];
      return;
    }
    this.senderSearch.next(value);
  }
  searchReceiver(event: any) {
    const value = event.target.value.trim();
    if (value.length < 3) {
      this.receiverSuggestions = [];
      return;
    }
    this.receiverSearch.next(value);
  }


  selectDepartment(name: string) {
    this.outwardForm.patchValue({
      department: name
    });
    this.departmentSuggestions = [];
  }
  selectSender(name: string) {
    this.outwardForm.patchValue({
      sender_name: name
    });
    this.senderSuggestions = [];
  }

  selectReceiver(name: string) {

    this.outwardForm.patchValue({
      receiver_name: name
    });

    this.receiverSuggestions = [];
  }

  getcourierMaster() {
    this.outwardService.getcourierMaster().subscribe({
      next: (res: any) => {
        this.courierList = res.data;

      },
      error: (err: any) => {

      }
    });
  }

  getOfficeMaster() {
    this.outwardService.getOfficeMaster().subscribe({
      next: (res: any) => {

        this.OfficeMaster = res.data;
      },
      error: (err: any) => {

      }
    });
  }

  getDemaprtmentMaster() {
    this.outwardService.getDemaprtmentMaster().subscribe({
      next: (res: any) => {
        this.departmentList = res.data;

        this.cdr.markForCheck();
      },
      error: (err: any) => {
        alert('Failed to load department master data.');
      },


    });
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
      const userRole = decodedPayload.role_name;
    } catch (error) {
      console.error('Error parsing token:', error);
    }
  }


  onCourierChange() {
    const value = this.outwardForm.get('courier')?.value;
    this.showOtherCourier = value === 'other';
    const otherCourierControl = this.outwardForm.get('otherCourier');
    if (this.showOtherCourier) {
      otherCourierControl?.setValidators([Validators.required]);
    } else {
      otherCourierControl?.clearValidators();
      otherCourierControl?.setValue('');
    }
    otherCourierControl?.updateValueAndValidity();
  }

  onOfficeChange(): void {
    const office = this.outwardForm.get('office')?.value;
    if (office === 'other') {
      this.showOtherOffice = true;
      this.outwardForm.get('otherOffice')?.setValidators([Validators.required]);
    } else {
      this.showOtherOffice = false;
      this.outwardForm.patchValue({
        otherOffice: ''
      });
      this.outwardForm.get('otherOffice')?.clearValidators();
    }
    this.outwardForm.get('otherOffice')?.updateValueAndValidity();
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

  get SelectpanCards(): FormArray {
    return this.outwardForm.get('SelectpanCards') as FormArray;
  }
  get hardwareItems(): FormArray {
    return this.outwardForm.get('hardwareItems') as FormArray;
  }
  get bulkItems(): FormArray {
    return this.outwardForm.get('bulkItems') as FormArray;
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
  onStatusChange(event: any) {

  }

  editOutward(record: any): void {
    this.isEditMode = true;

    if (record.courier_id === 'other' || record.office_id === 'other') {
      this.showOtherCourier = true;
      this.showOtherOffice = true;
    } else {
      this.showOtherCourier = false;
      this.showOtherOffice = false;
    }

    this.selectedId = record.id ?? record.outward_no ?? null;
    const patchValues: any = {
      sender_name: record.sender_name || '',
      receiver_name: record.receiver_name || '',
      outward_no: record.outward_no || '',
      category: record.category_id?.toString() || record.category?.toString() || '',
      office: record.office_id?.toString() || record.office?.toString() || '',
      department: record.department_id?.toString() || record.department?.toString() || '',
      dispatch_date: record.dispatch_date ? record.dispatch_date.split('T')[0] : '',
      courier: record.courier_id?.toString() || record.courier?.toString() || '',
      consignment_no: record.consignment_no || '',
      weight: record.weight || '',
      remarks: record.remarks || '',
      cost: (record.cost ?? record.total_cost) || '',
      status: record.status,
      otherCourier: record.courier_id === 'other' ? record.otherCourier : '',
      otherOffice: record.office_id === 'other' ? record.otherOffice : ''
    };
    this.outwardForm.patchValue(patchValues);
    this.outwardForm.get('outward_no')?.disable();
    this.SelectpanCards.clear();
    this.hardwareItems.clear();
    this.bulkItems.clear();

    if ((record.category_id === '2' || record.category_id == 2) && Array.isArray(record.SelectpanCards) && record.SelectpanCards.length > 0) {
      record.SelectpanCards.forEach((item: any) => this.SelectpanCards.push(this.fb.group({
        person_name: [item.name || ''],
        city: [item.city || ''],
        coupon_no: [item.coupon_no || ''], receive_date: [item.receive_date?.split('T')[0] || null]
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
    this.outwardService.GetOutwardRecords().subscribe((res: any) => {

      this.outwardRecords = res.data.filter(
        (item: any) =>
          item.outward_office_id == this.office_id &&
          item.status == 1
        //initial outwarding status is in pendig
      );

      this.dataSource.data = this.outwardRecords;

      if (this.paginator) {
        this.dataSource.paginator = this.paginator;
      }
      const records = this.outwardRecords.filter((item: any) =>
        item.outward_no?.toLowerCase() === this.outwardno?.toLowerCase()
      );

      if (records.length > 0) {
        this.outwardForm.patchValue({
          sender_name: records[0].sender_name,
          receiver_name: records[0].receiver_name,
          outward_no: records[0].outward_no,
          category: records[0].category_id,
          office: records[0].office_id,
          department: records[0].department_id,
          dispatch_date: records[0].dispatch_date?.split('T')[0],
          courier: records[0].courier_id,
          consignment_no: records[0].consignment_no,
          weight: records[0].weight,
          remarks: records[0].remarks,
          cost: records[0].total_cost
        });
      }
      this.cdr.detectChanges();
    });

  }
  resetOutwardForm(): void {
    this.outwardForm.reset({ status: '1', dispatch_date: this.today, office: this.office_id });
    this.outwardForm.get('outward_no')?.disable();
    this.outwardForm.get('outward_no')?.setValue('');
    this.SelectpanCards.clear();
    this.hardwareItems.clear();
    this.bulkItems.clear();
    this.isEditMode = false;
    this.selectedId = null;
    this.cdr.markForCheck();
  }

  onSubmit() {

    if (this.outwardForm.invalid) {
      this.outwardForm.markAllAsTouched();
      return;
    }


    const formValue = this.outwardForm.getRawValue();
    const payload: any = {
      sender_name: formValue.sender_name,
      receiver_name: formValue.receiver_name,
      category: formValue.category,
      office: formValue.office,
      department: formValue.department,
      dispatch_date: formValue.dispatch_date,
      courier: formValue.courier,
      consignment_no: formValue.consignment_no,
      weight: formValue.weight,
      remarks: formValue.remarks,
      total_cost: formValue.cost,
      status: formValue.status,
      outward_office_id: this.office_id,
      otherCourier: formValue.otherCourier,
      otherOffice: formValue.otherOffice
    };

    if (formValue.category == '2') {
      payload.SelectpanCards = formValue.SelectpanCards;
    }
    else if (formValue.category == '3') {
      payload.hardwareItems = formValue.hardwareItems;
    }
    else if (formValue.category == '4') {
      payload.bulkItems = formValue.bulkItems;
    }

    if (this.isEditMode && this.selectedId) {
      payload.outward_no = formValue.outward_no;
      this.outwardService.UpdateOutward(this.selectedId, payload).subscribe({
        next: (res: any) => {
          Swal.fire({
            icon: 'success',
            title: 'Updated',
            text: res.message || 'Outward record updated successfully.',
          });
          this.GetOutwardRecords();
          this.resetOutwardForm();
        },
        error: (err) => {

          Swal.fire({
            icon: 'error',
            title: 'Update failed',
            text: err.error?.message || 'Unable to update outward record.',
          });
        }
      });
      return;
    }

    this.outwardService.SaveOutward(payload).subscribe({
      next: (res: any) => {

        this.outwardForm.patchValue({
          outward_no: res.outward_no
        });
        // this.isEditMode = true;
        this.selectedId = res.data?.id ?? res.data?.outward_id ?? res.outward_id ?? null;
        Swal.fire({
          icon: 'success',
          title: 'Success',
          text: res.message + ' ' + (res.outward_no || ''),
        });
        this.GetOutwardRecords();
        this.resetOutwardForm();
      },
      error: (err) => {

        Swal.fire({
          icon: 'error',
          title: 'Save failed',
          text: err.error?.message || 'Unable to save outward record.',
        });
      }
    });
  }
  exportExcel() {

    const exportData = this.dataSource.data.map((item: any) => ({

      "Outward No": item.outward_no,
      "Sender Name": item.sender_name,
      "Receiver Name": item.receiver_name,
      "Category": item.category_name,
      "Office": item.office_name,
      "Department": item.department_name,
      "Date": item.dispatch_date,
      "Courier": item.courier_name,
      "Consignment No": item.consignment_no,
      "Weight": item.weight,
      "Remarks": item.remarks,
      //      ...(item.SelectpanCards?.length > 0
      //   ? {
      //       "Name of Person": item.SelectpanCards[0].name,
      //       "City": item.SelectpanCards[0].city,
      //       "Coupon No": item.SelectpanCards[0].coupon_no
      //     }
      //   : {}),

      // ...(item.hardwareItems?.length > 0
      //   ? {
      //       "Item Name": item.hardwareItems[0].item_name,
      //       "Serial No": item.hardwareItems[0].serial_no,
      //       "Responsible Person": item.hardwareItems[0].responsible_person
      //     }
      //   : {}),

      // ...(item.bulkItems?.length > 0
      //   ? {
      //       "Name": item.bulkItems[0].name,
      //       "City": item.bulkItems[0].city,
      //       "Given To": item.bulkItems[0].given_to
      //     }
      //   : {})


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
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8'
      }
    );

    FileSaver.saveAs(blob, 'OurwardRecords.xlsx');
  }


  exportPDF() {

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });
    const pageWidth = doc.internal.pageSize.getWidth();

    // Title
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Outward Records Report', 14, 15);



    // Generated Date
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Generated On: ${new Date().toLocaleDateString()}`,
      14,
      22
    );

    const rows = this.dataSource.data.map((item: any) => [
      item.outward_no,
      item.sender_name,
      item.receiver_name,
      item.category_name,
      item.office_name,
      item.department_name,
      item.dispatch_date,
      item.courier_name,
      item.consignment_no,
      item.weight,
      item.remarks
    ]);

    autoTable(doc, {
      startY: 28,

      head: [[
        'Outward No',
        'Sender',
        'Receiver',
        'Category',
        'Office',
        'Department',
        'Dispatch Date',
        'Courier',
        'Consignment No',
        'Weight',
        'Remarks'
      ]],

      body: rows,

      theme: 'grid',

      headStyles: {
        fillColor: [41, 128, 185],
        textColor: 255,
        fontStyle: 'bold',
        halign: 'center',
        fontSize: 9
      },

      bodyStyles: {
        fontSize: 8,
        valign: 'middle'
      },

      alternateRowStyles: {
        fillColor: [245, 245, 245]
      },

      styles: {
        cellPadding: 3,
        overflow: 'linebreak'
      },

      margin: {
        top: 25,
        left: 10,
        right: 10
      },

      didDrawPage: function (data) {

        const pageCount = doc.getNumberOfPages();

        doc.setFontSize(9);

        doc.text(
          `Page ${pageCount}`,
          data.settings.margin.left,
          doc.internal.pageSize.height - 8
        );

      }
    });
    // Signature Section
    const finalY = (doc as any).lastAutoTable.finalY + 20;
    const pageHeight = doc.internal.pageSize.getHeight();

    let signatureY = finalY;

    // If signature goes beyond page, create a new page
    if (signatureY > pageHeight - 30) {
      doc.addPage();
      signatureY = 30;
    }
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
    doc.text('Signature',
      pageWidth - 50,
      signatureY + 8,
      { align: 'center' }
    );

    doc.save('OutwardRecords.pdf');
  }

}
