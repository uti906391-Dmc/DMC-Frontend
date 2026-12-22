import { Icon } from '../../../ui';
﻿import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, ViewChild } from '@angular/core';
import Swal from 'sweetalert2';
import { finalize } from 'rxjs';
import { Commonservice } from '../../services/common/commonservice';

type Register = 'inward' | 'outward';
type Result = {
  mode?: 'validate' | 'import';
  message: string;
  summary?: { inward?: number; outward?: number; pan?: number; bulk?: number; hardware?: number; generate: number };
  errors?: Array<{sheet: string; row: number; message: string}>;
  mappings?: Array<{importRef: string | number; inwardNo?: string; outwardNo?: string; inwardId?: string; outwardId?: string}>;
};

@Component({
  selector: 'app-excel-upload',
  standalone: true,
  imports: [CommonModule, Icon],
  templateUrl: './excel-upload.html',
  styleUrl: './excel-upload.css'
})
export class ExcelUpload {
  @ViewChild('picker') picker?: ElementRef<HTMLInputElement>;
  kind: Register = 'outward';
  file: File | null = null;
  allowGenerate = false;
  result: Result | null = null;
  busy = false;
  processingMode: 'validate' | 'import' | null = null;

  constructor(private api: Commonservice, private cdr: ChangeDetectorRef) {}

  reset(kind: Register) {
    if (this.busy) return;
    this.kind = kind;
    this.file = this.result = null;
    this.allowGenerate = false;
    if (this.picker) this.picker.nativeElement.value = '';
  }

  dragging=false;

  drop(event: DragEvent) {
    event.preventDefault();
    this.dragging=false;
    if (this.busy || !this.picker) return;
    const input=this.picker.nativeElement;
    input.value='';
    const files=event.dataTransfer?.files;
    if (!files || files.length!==1) {
      this.file=null;
      this.result={message:'Drop one workbook at a time.'};
      return;
    }
    this.select(input,files[0]);
  }

  select(input: HTMLInputElement, file = input.files?.[0]) {
    if (this.busy) return;
    this.file = this.result = null;
    if (!file) return;
    if (!/\.xlsx$/i.test(file.name) || !file.size || file.size > 10 * 1024 * 1024) {
      input.value = '';
      this.result = {message:'Choose a non-empty .xlsx workbook up to 10 MB.'};
      return;
    }
    this.file = file;
  }

  removeFile() {
    if (this.busy) return;
    this.file = this.result = null;
    if (this.picker) this.picker.nativeElement.value = '';
  }

  download() {
    const kind = this.kind;
    this.api.downloadTemplate(kind).subscribe({
      next: blob => {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = kind + '-template.xlsx';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      },
      error: () => Swal.fire('Download failed', 'Unable to retrieve the template.', 'error')
    });
  }

  async submit(mode: 'validate' | 'import') {
    if (this.busy || !this.file || (mode === 'import' && this.result?.mode !== 'validate')) return;
    this.busy = true;
    if (mode === 'import') {
      const answer = await Swal.fire({
        title: 'Import this ' + this.kind + ' workbook?',
        text: 'This saves all rows. Reimporting blank numbers generates new records.',
        icon: 'warning', showCancelButton: true, confirmButtonText: 'Import'
      });
      if (!answer.isConfirmed) {
        this.busy = false;
        this.cdr.markForCheck();
        return;
      }
    }
    this.result = null;
    this.processingMode = mode;
    this.api.importWorkbook(this.kind, this.file, mode, this.allowGenerate).pipe(finalize(() => {
      this.busy = false;
      this.processingMode = null;
      this.cdr.markForCheck();
    })).subscribe({
      next: (response: Result) => {
        this.busy = false;
        if (mode === 'import') this.reset(this.kind);
        const responseMatchesMode = response.mode === mode;
        this.result = responseMatchesMode
          ? {...response, message: response.message || 'Data saved successfully.'}
          : {message:'Unexpected response. Check the register before retrying.'};
        if (mode === 'import') {
          void Swal.fire({
            title: responseMatchesMode ? 'Import successful' : 'Import response issue',
            text: this.result.message,
            icon: responseMatchesMode ? 'success' : 'warning'
          });
        }
        this.cdr.markForCheck();
      },
      error: err => {
        const message = err.error?.message || 'Request failed. Check the register before retrying.';
        this.result = {
          message,
          errors: err.error?.errors
        };
        if (mode === 'import') void Swal.fire('Import failed', message, 'error');
        this.cdr.markForCheck();
      }
    });
  }
}
