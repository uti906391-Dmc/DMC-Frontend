import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import Swal from 'sweetalert2';
import { AlphabetOnly } from '../../Directives/AlphabetOnly/alphabet-only';
import { Commonservice } from '../../services/common/commonservice';
import { ApiResponse } from '../../Interface/api-response';
import { A11yModule } from "@angular/cdk/a11y";
import { PageEvent, MatPaginator } from '@angular/material/paginator';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { debounceTime, distinctUntilChanged, forkJoin, Subject, switchMap } from 'rxjs';


@Component({
  selector: 'app-out-side-inward',
  imports: [ReactiveFormsModule, CommonModule, AlphabetOnly, A11yModule, MatPaginator],
  templateUrl: './out-side-inward.html',
  styleUrls: ['./out-side-inward.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OutSideInward {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  outwardForm!: FormGroup;
  selectedFiles: File[] = [];
  filePreviews: any[] = [];
  removedDocumentUrls: string[] = [];
  removedDocumentIds: number[] = [];
  removedDocuments: any[] = [];
  InwardRecords: any;
  pagedData: any[] = [];

  pageSize = 10;
  pageIndex = 0;
  totalRecords = 0;
  isEditMode: boolean = false;
  editId: any;
  previewObject: any = {
    inward_id: 0,
    document_type_id: 0
  };

  filteredRecords: any[] = [];
  searchTerm: string = '';
  currentSort: { column: string; direction: '' | 'asc' | 'desc' } = {
    column: '',
    direction: ''
  };
  office_id: any;
  departmentList: any;
  OfficeMaster: any;
  courierList: any;
  showOtherCourier = false;

  inwardSenderSuggestions: any[] = [];
  inwardReceiverSuggestions: any[] = [];
  departmentSuggestions: any[] = [];
  today: string = '';
  private inwardSenderSearch = new Subject<string>();
  private inwardReceiverSearch = new Subject<string>();
  private departmentSearch = new Subject<string>();
  constructor(private fb: FormBuilder, private cdr: ChangeDetectorRef, private Common_srv: Commonservice) {
    this.outwardForm = this.fb.group({
      sender_name: ['', [Validators.required]],
      receiver_name: [''],
      inward_no: [''],
      letter_no: [''],
      // office: ['', Validators.required],
      department: ['', Validators.required],
      receive_date: ['', Validators.required],
      courier: ['', Validators.required],
      consignment_no: [''],
      upload_document: [''],
      additional_info: [''],
      remarks: [''],
      handover_by: [''],
      otherCourier: [''],
      // SelectpanCards: this.fb.array([]),
      // hardwareItems: this.fb.array([]),
      // bulkItems: this.fb.array([])
    });
  }

  ngOnInit(): void {
    this.GetInwardRecords();
    this.getDemaprtmentMaster();
    this.getOfficeMaster();
    this.getcourierMaster()

    this.parseToken()
    const now = new Date();
    this.today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    this.outwardForm.patchValue({
      receive_date: this.today,
      office: this.office_id
    })

    this.inwardSenderSearch.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => this.Common_srv.getInwardSenderSuggestions(value))
    ).subscribe((res: any) => {
      this.inwardSenderSuggestions = res;
    });

    this.inwardReceiverSearch.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => this.Common_srv.getInwardReceiverSuggestions(value))
    ).subscribe((res: any) => {
      this.inwardReceiverSuggestions = res;
    });

    this.departmentSearch.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => this.Common_srv.getInwardDepartmentSuggestions(value))
    ).subscribe((res: any) => {

      this.departmentSuggestions = res;
      this.cdr.markForCheck();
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



  searchInwardSender(event: any) {
    const keyword = event.target.value.trim();
    if (keyword.length < 3) {
      this.inwardSenderSuggestions = [];
      return;
    }

    this.inwardSenderSearch.next(keyword);
  }

  selectInwardSender(name: string) {
    this.outwardForm.patchValue({
      sender_name: name
    });
    this.inwardSenderSuggestions = [];
  }



  searchInwardReceiver(event: any) {
    const keyword = event.target.value.trim();
    if (keyword.length < 3) {
      this.inwardReceiverSuggestions = [];
      return;
    }
    this.inwardReceiverSearch.next(keyword);
  }




  selectInwardReceiver(name: string) {

    this.outwardForm.patchValue({
      receiver_name: name
    });

    this.inwardReceiverSuggestions = [];
  }

  searchDepartment(event: any) {
    const keyword = event.target.value.trim();
    if (keyword.length < 3) {
      this.departmentSuggestions = [];
      return;
    }

    this.departmentSearch.next(keyword);
  }

  selectDepartment(department: string) {
    this.outwardForm.patchValue({
      department: department
    });
    this.departmentSuggestions = [];
  }


  onCourierChange() {
    const value = this.outwardForm.get('courier')?.value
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


  getOfficeMaster() {
    this.Common_srv.getOfficeMaster().subscribe({
      next: (res: any) => {
        this.OfficeMaster = res.data;

      },
      error: (err: any) => {

      }
    });
  }


  getcourierMaster() {
    this.Common_srv.getcourierMaster().subscribe({
      next: (res: any) => {
        this.courierList = res.data;

      },
      error: (err: any) => {

      }
    });
  }

  getDemaprtmentMaster() {
    this.Common_srv.getDemaprtmentMaster().subscribe({
      next: (res: any) => {
        this.departmentList = res.data;
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        alert('Failed to load department master data.');
      },
    });
  }

  GetInwardRecords() {
    this.Common_srv.GetInwardRecords().subscribe({
      next: (res: ApiResponse) => {

        // this.InwardRecords = res.data || [];
        this.InwardRecords = res.data.filter(
          (item: any) => item.office_id == this.office_id
        );
        this.filteredRecords = [...this.InwardRecords];
        this.cdr.markForCheck();
        this.computeData();
      },
      error: (err: any) => {
        console.error(err);
      }
    });
  }

  computeData() {
    const filter = this.searchTerm.trim().toLowerCase();
    this.filteredRecords = (this.InwardRecords || []).filter((item: any) => {
      if (!filter) {
        return true;
      }
      return [
        item.inward_no,
        item.sender_name,
        item.receiver_name,
        item.office_id,
        item.department_id,
        item.received_date,
        item.source_type,
        item.consignment_no,
        item.scup_id,
        item.mode,
        item.remarks,
        item.created_by,
        item.Additional_information
      ].some((value: any) =>
        value?.toString().toLowerCase().includes(filter)
      );
    });

    if (this.currentSort.column && this.currentSort.direction) {
      const directionMultiplier = this.currentSort.direction === 'asc' ? 1 : -1;
      this.filteredRecords.sort((a: any, b: any) => {
        const aValue = this.getSortValue(a, this.currentSort.column);
        const bValue = this.getSortValue(b, this.currentSort.column);
        if (aValue < bValue) return -1 * directionMultiplier;
        if (aValue > bValue) return 1 * directionMultiplier;
        return 0;
      });
    }

    this.totalRecords = this.filteredRecords.length;
    this.updatePagedData();
  }

  updatePagedData(inwardId?: number, documentTypeId?: number): void {

    this.totalRecords = this.filteredRecords.length;
    const maxPageIndex = Math.max(
      Math.ceil(this.totalRecords / this.pageSize) - 1,
      0
    );

    if (this.pageIndex > maxPageIndex) {
      this.pageIndex = maxPageIndex;
    }

    const startIndex = this.pageIndex * this.pageSize;
    const endIndex = startIndex + this.pageSize;

    this.pagedData = [...this.filteredRecords].slice(
      startIndex,
      endIndex
    );

    // Remove document from inner documents array
    if (inwardId && documentTypeId) {
      this.pagedData.forEach((item: any) => {
        if (item.id === inwardId || item.inward_id === inwardId) {
          item.documents = (item.documents || []).filter(
            (doc: any) =>
              doc.document_type_id !== documentTypeId
          );
        }
      });
    }
    this.cdr.markForCheck();
  }
  onPageChange(event: PageEvent) {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.updatePagedData();
  }

  applyFilter(filterValue: string) {
    this.searchTerm = filterValue;
    this.pageIndex = 0;
    this.computeData();
  }

  sortData(column: string) {
    if (this.currentSort.column === column) {
      this.currentSort.direction =
        this.currentSort.direction === 'asc' ? 'desc' : 'asc';
    } else {
      this.currentSort.column = column;
      this.currentSort.direction = 'asc';
    }
    this.pageIndex = 0;
    this.computeData();
  }

  private getSortValue(item: any, column: string) {
    const value = item[column];
    if (value == null) {
      return '';
    }
    return typeof value === 'string' ? value.toLowerCase() : value;
  }
  onFilesSelected(event: any): void {
    const input = event.target as HTMLInputElement;
    const files: FileList = input.files!;
    // for (let i = 0; i < files.length; i++) {
    //   const file = files[i];
    //   this.selectedFiles.push(file);
    //   this.filePreviews = [
    //     ...this.filePreviews,
    //     {
    //       name: file.name,
    //       file: file,
    //       type: file.type.startsWith('image/') ? 'image' : 'file',
    //       url: URL.createObjectURL(file)
    //     }
    //   ];
    // }
    for (let i = 0; i < files.length; i++) {

      this.selectedFiles.push(files[i]);

      this.filePreviews.push({
        file: files[i],
        url: URL.createObjectURL(files[i]),
        name: files[i].name,
        existing: false
      });
    }
    this.clearFileInput();
    this.cdr.markForCheck();

    return;
  }
  editRecord(item: any) {

    if (item.mode === 'other') {
      this.showOtherCourier = true;
    } else {
      this.showOtherCourier = false;
    }
    this.editId = item.id;
    this.isEditMode = true;
    this.removedDocumentUrls = [];
    this.removedDocumentIds = [];
    this.removedDocuments = [];
    this.selectedFiles = [];
    this.outwardForm.patchValue({
      sender_name: item.sender_name,
      receiver_name: item.receiver_name,
      inward_no: item.inward_no,
      letter_no: item.scup_id,
      office: item.office_id,
      department: item.department_id,
      receive_date: item.received_date
        ? item.received_date.split('T')[0]
        : '',
      courier: item.mode,
      otherCourier: item.mode === 'other' ? item.otherCourier : '',
      handover_by: item.handover_by,
      consignment_no: item.consignment_no,
      additional_info: item.Additional_information,
      remarks: item.remarks
    });

    this.filePreviews = [];

    if (item.documents?.length > 0) {
      this.filePreviews = item.documents
        .filter((doc: any) => doc?.document_url)
        .map((doc: any) => ({
          name: doc.document_url?.split('/')?.pop() || '',
          url: doc.document_url,
          type: doc.document_url && this.isImage(doc.document_url) ? 'image' : 'file',
          document_type_id: doc.document_type_id,
          inward_id: doc.inward_id,
          existing: true
        }));
    }
  }
  removeFile(index: number): void {

    const preview = this.filePreviews[index];
    if (preview?.existing) {
      this.removedDocuments.push({
        inward_id: preview.inward_id,
        document_type_id: preview.document_type_id
      });
      this.removedDocumentIds.push(preview.inward_id);
    } else {
      if (preview?.url) {
        URL.revokeObjectURL(preview.url);
      }
      this.selectedFiles =
        this.selectedFiles.filter(file => file !== preview.file);
    }
    this.filePreviews.splice(index, 1);
    this.filePreviews = [...this.filePreviews];
    if (!this.selectedFiles.length) {
      this.clearFileInput();
    }
    this.cdr.markForCheck();
  }

  DeleteDocument(inwardId: number, documentTypeId: number) {
    return this.Common_srv.deleteDocument(inwardId, documentTypeId);
  }
  private clearFileInput(): void {
    if (this.fileInput?.nativeElement) {
      this.fileInput.nativeElement.value = '';
    }
  }
  onSubmit() {
    if (this.outwardForm.invalid) {
      this.outwardForm.markAllAsTouched();
      return;
    }
    const formValue = this.outwardForm.getRawValue();
    const formData = new FormData();
    formData.append('inward_no', formValue.inward_no ?? '');
    formData.append('sender_name', formValue.sender_name ?? '');
    formData.append('receiver_name', formValue.receiver_name ?? '');
    formData.append('office_id', this.office_id);
    formData.append('received_date', formValue.receive_date ?? '');
    formData.append('mode', formValue.courier ?? '');
    formData.append('department_id', formValue.department ?? '');
    formData.append('consignment_no', formValue.consignment_no ?? '');
    formData.append('scup_id', formValue.letter_no ?? '');
    formData.append('Additional_information', formValue.additional_info ?? '');
    formData.append('remarks', formValue.remarks ?? '');
    formData.append('source_type', 'EXTERNAL');
    formData.append('source_office_id', "2");
    formData.append('handover_by', formValue.handover_by ?? '');
    formData.append('otherCourier', formValue.otherCourier ?? '');
    this.selectedFiles.forEach((file, index) => {
      formData.append('documents', file);
      formData.append('document_type_id', (index + 1).toString());
    });
    this.filePreviews
      .filter(file => file.existing)
      .forEach((file: any) => formData.append('existing_document_urls', file.url));

    this.removedDocumentUrls.forEach((url: string) => formData.append('removed_document_urls', url));
    this.removedDocumentIds.forEach((id: number) => formData.append('removed_document_ids', id.toString()));
    if (this.isEditMode) {
      this.Common_srv.UpdateOutSideInward(this.editId, formData).subscribe({
        next: (res: any) => {
          Swal.fire({
            icon: 'success',
            title: 'Updated',
            text: 'Outside inward record has been updated successfully.',
          });
          if (this.removedDocuments.length > 0) {
            const deleteRequests = this.removedDocuments.map((doc: any) =>
              this.DeleteDocument(
                doc.inward_id,
                doc.document_type_id
              )
            );
            forkJoin(deleteRequests).subscribe({
              next: () => {
                this.removedDocuments = [];
                this.reset();
                this.GetInwardRecords();
              },
              error: (err: any) => {
                console.error(err);
                this.reset();
                this.GetInwardRecords();
              }
            });
          } else {
            this.reset();
            this.GetInwardRecords();
          }
        },
        error: (err: any) => {
          Swal.fire({
            icon: 'error',
            title: 'Update Failed',
            text: err?.message || 'Unable to update record.'
          });
        }
      });
    } else {
      this.Common_srv.OutSideInward(formData).subscribe({
        next: (res: any) => {
          Swal.fire({
            icon: 'success',
            title: 'Submit',
            text: 'Inward saved. ' + (res.inward_no || ''),
            timer: 2500,
            showConfirmButton: false
          });
          this.cdr.markForCheck();
          this.GetInwardRecords();
          this.reset();

        },
        error: (err: any) => {
          console.error(err);
          Swal.fire({
            icon: 'error',
            title: 'submit failed',
            text: err?.message || 'Unable to submit the outside inward record.'
          });
        }
      });
    }
  }


  isImage(url: string): boolean {
    const ext = url.split('.').pop()?.toLowerCase();
    return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext || '');
  }

  getImageUrl(filePath: string): string {
    if (!filePath) return '';
    const fileName = filePath.replaceAll('\\', '/').split('/').pop() || '';
    return new URL('/uploads/' + encodeURIComponent(fileName), new URL(this.Common_srv.Api_Url, location.origin)).href;
  }

  reset() {
    this.outwardForm.reset({ receive_date: this.today });
    this.selectedFiles = [];
    this.removedDocumentUrls = [];
    this.removedDocumentIds = [];
    this.removedDocuments = [];
    this.filePreviews.forEach(file => {
      if (file.url && !file.existing) {
        URL.revokeObjectURL(file.url);
      }
    });
    this.filePreviews = [];
    this.clearFileInput();
    this.isEditMode = false;
    this.editId = null;
    this.cdr.markForCheck();
  }


  ngOnDestroy(): void {

    this.filePreviews.forEach(file => {
      if (file.url) {
        URL.revokeObjectURL(file.url);
      }
    });

  }
  exportExcel() {
    const exportData = this.InwardRecords.map((item: any) => ({
      "Inward No": item.inward_no,
      "Sender Name": item.sender_name,
      "Receiver Name": item.receiver_name,
      "Office": item.office_name,
      "Department": item.department_id,
      "Received Date": item.received_date,
      "Source Type": item.source_type,
      "Consignment No": item.consignment_no,
      "SCUP ID / Letter No": item.scup_id,
      "Mode": item.courier_name,
      "Remarks": item.remarks,
      "Created By": item.created_by_name,
      "Created At": item.created_at,
      "Additional Information": item.additional_information

    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);

    const workbook = {
      Sheets: { Data: worksheet },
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

    FileSaver.saveAs(blob, 'Out_Side_InwardRecords.xlsx');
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
    doc.text('Out_Side_Inward Records Report', 14, 15);

    // Generated Date
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Generated On: ${new Date().toLocaleString()}`,
      14,
      22
    );

    // Table Data
    const rows = this.InwardRecords.map((item: any) => [

      item.inward_no,
      item.sender_name,
      item.receiver_name,
      item.office_name,
      item.department_id,
      item.received_date,
      item.source_type,
      item.consignment_no,
      item.scup_id,
      item.courier_name,
      item.remarks,
      item.created_by_name,
      item.created_at,
      item.additional_information

    ]);

    autoTable(doc, {

      startY: 28,

      head: [[
        'Inward No',
        'Sender Name',
        'Receiver Name',
        'Office',
        'Department',
        'Received Date',
        'Source Type',
        'Consignment No',
        'SCUP ID / Letter No',
        'Mode',
        'Remarks',
        'Created By',
        'Created At',
        'Additional Information'
      ]],

      body: rows,

      theme: 'grid',

      styles: {
        fontSize: 7,
        cellPadding: 2,
        overflow: 'linebreak',
        valign: 'middle'
      },

      headStyles: {
        fillColor: [41, 128, 185],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        halign: 'center',
        fontSize: 8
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

        // Footer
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
    doc.save('Out_Side_InwardRecords.pdf');

  }


}