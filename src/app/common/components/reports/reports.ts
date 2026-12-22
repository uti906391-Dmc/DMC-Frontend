import {ActivatedRoute} from '@angular/router';
import { Icon } from '../../../ui';
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component } from '@angular/core';
import { Commonservice } from '../../services/common/commonservice';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

@Component({
  selector: 'app-reports',
  imports: [CommonModule, Icon],
  templateUrl: './reports.html',
  styleUrl: './reports.css',
})
export class Reports {
  type: 'insideinward'|'outside'|'all'='insideinward';
  query='';
  inside:any[]=[];
  outside:any[]=[];
  outgoing:any[]=[];
  outwardList:any[]=[];
  InwardRecords:any[]=[];
  loading=true;
  outsideLoading=true;
  failed=false;
  outsideFailed=false;

  constructor(private route:ActivatedRoute,private outwardService:Commonservice, private cdr:ChangeDetectorRef){}

  ngOnInit(){
    const params=this.route.snapshot.queryParamMap;
    const register=params.get('register');
    if(register==='outside'||register==='insideinward'||register==='all'){
      this.type=register;
      this.query=params.get('q') || '';
    }
    let office:number, origin:number;
    try {
      const part=sessionStorage.getItem('token')!.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
      const user=JSON.parse(atob(part));
      office=Number(user.office_id);
      origin=Number(user.outward_office_id);
      if(!office) throw Error();
    } catch {
      this.failed=this.outsideFailed=true;
      this.loading=this.outsideLoading=false;
      return;
    }
    this.outwardService.GetOutwardRecords().subscribe({
      next:(res:any)=>{
        this.inside=res.data.filter((item:any)=>item.office_id==office && (item.status==2 || item.status==3));
        this.outgoing=res.data.filter((item:any)=>origin && item.outward_office_id==origin);
        this.loading=false;
        this.filter(this.query);
        this.cdr.markForCheck();
      },
      error:()=>{this.failed=true;this.loading=false;this.cdr.markForCheck();}
    });
    this.outwardService.GetInwardRecords().subscribe({
      next:(res:any)=>{
        this.outside=res.data.filter((item:any)=>item.office_id==office);
        this.outsideLoading=false;
        this.filter(this.query);
        this.cdr.markForCheck();
      },
      error:()=>{this.outsideFailed=true;this.outsideLoading=false;this.cdr.markForCheck();}
    });
  }

  select(type:Reports['type']){
    this.type=type;
    this.filter('');
  }

  filter(value:string){
    this.query=value;
    const q=value.trim().toLowerCase();
    const fields=['inward_no','outward_no','sender_name','receiver_name','category_name','office_name',
      'department_id','dept_code','dept_name','courier_name','otherCourier','consignment_no','handover_by','dispatch_date','received_date'];
    const matches=(row:any)=>!q || fields.some(k=>String(row[k]??'').toLowerCase().includes(q));
    if(this.type==='outside') this.InwardRecords=this.outside.filter(matches);
    else this.outwardList=(this.type==='insideinward'?this.inside:this.outgoing).filter(matches);
  }

  get reportName(){
    return this.type==='insideinward' ? 'Inside Inward Records' : 'Outward Records';
  }

  exportOutwardExcel() {

    const data = this.outwardList.map((item: any, index: number) => ({
      'S.No.': index + 1,
      'Outward No': item.outward_no,
      'Sender': item.sender_name,
      'Receiver': item.receiver_name,
      'Category': item.category_name,
      'Office': item.office_name,
      'Department': item.dept_name,
      'Courier': item.courier_id === 'other'
        ? item.otherCourier
        : item.courier_name,
      'Dispatch Date': item.dispatch_date,
      'Consignment No': item.consignment_no || '-'
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = {
      Sheets: { [this.reportName]: worksheet },
      SheetNames: [this.reportName]
    };

    const excelBuffer = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array'
    });

    FileSaver.saveAs(
      new Blob([excelBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }),
      this.reportName.replaceAll(' ','_')+'.xlsx'
    );
  }

  exportOutwardPDF() {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    // Page Width
    const pageWidth = doc.internal.pageSize.getWidth();

    // ===== Title =====
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(this.reportName+' Report', pageWidth / 2, 15, {
      align: 'center'
    });

    // ===== Generated Date =====
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(
      `Generated On : ${new Date().toLocaleDateString('en-GB')}`,
      14,
      24
    );

    // ===== Table Data =====
    const rows = this.outwardList.map((item: any, index: number) => [
      index + 1,
      item.outward_no || '-',
      item.sender_name || '-',
      item.receiver_name || '-',
      item.category_name || '-',
      item.office_name || '-',
      item.dept_name || '-',
      item.courier_id === 'other'
        ? (item.otherCourier || '-')
        : (item.courier_name || '-'),
      item.dispatch_date
        ? new Date(item.dispatch_date).toLocaleDateString('en-GB')
        : '-',
      item.consignment_no || '-'
    ]);

    autoTable(doc, {
      startY: 30,

      head: [[
        'S.No.',
        'Outward No',
        'Sender',
        'Receiver',
        'Category',
        'Office',
        'Department',
        'Courier',
        'Dispatch Date',
        'Consignment No'
      ]],

      body: rows,

      theme: 'grid',

      // Center the table
      margin: {
        left: 10,
        right: 10
      },

      tableWidth: 'auto',

      styles: {
        fontSize: 7.5,
        cellPadding: 2,
        overflow: 'linebreak',
        halign: 'center',
        valign: 'middle',
        lineColor: [200, 200, 200],
        lineWidth: 0.2
      },

      headStyles: {
        fillColor: [0, 70, 140],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'center',
        valign: 'middle'
      },

      bodyStyles: {
        textColor: [40, 40, 40]
      },

      alternateRowStyles: {
        fillColor: [245, 248, 250]
      },

      columnStyles: {
        0: { cellWidth: 12 }, // S.No.
        1: { cellWidth: 24 }, // Outward No
        2: { cellWidth: 30 }, // Sender
        3: { cellWidth: 30 }, // Receiver
        4: { cellWidth: 22 }, // Category
        5: { cellWidth: 22 }, // Office
        6: { cellWidth: 28 }, // Department
        7: { cellWidth: 24 }, // Courier
        8: { cellWidth: 28 }, // Dispatch Date
        9: { cellWidth: 35 }  // Consignment No
      },

      didDrawPage: (data) => {

        // Footer Left
        doc.setFontSize(9);
        doc.text(
          `Generated by Dispatch Management System`,
          10,
          doc.internal.pageSize.height - 8
        );

        // Footer Right
        doc.text(
          `Page ${doc.getCurrentPageInfo().pageNumber}`,
          pageWidth - 25,
          doc.internal.pageSize.height - 8
        );
      }
    });


    /////Signature///////
    const finalY = (doc as any).lastAutoTable.finalY || 40;

    const signatureY = finalY + 20;  //for some space after table
    doc.line(pageWidth - 80, signatureY, pageWidth - 20, signatureY);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Signature', pageWidth - 50, signatureY + 6, {
      align: 'center'
    });
    doc.save(this.reportName.replaceAll(' ','_')+'.pdf');
  }

  exportOutsideinwardExcel() {

    const data = this.InwardRecords.map((item: any, index: number) => ({
      'S.No.': index + 1,
      'Inward No': item.inward_no,
      'Sender': item.sender_name,
      'Receiver': item.receiver_name,
      'Office': item.office_name,
      'Department': item.department_id,
      'Courier': item.mode === 'other'
        ? item.otherCourier
        : item.courier_name,
      'Received Date': item.received_date
        ? new Date(item.received_date).toLocaleDateString('en-GB')
        : '-',
      'Consignment No': item.consignment_no || '-',
      'Handover By': item.handover_by || '-'
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);

    const workbook = {
      Sheets: {
        'Outside Inward Records': worksheet
      },
      SheetNames: ['Outside Inward Records']
    };

    const excelBuffer = XLSX.write(workbook, {
      bookType: 'xlsx',
      type: 'array'
    });

    const blob = new Blob([excelBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });

    FileSaver.saveAs(blob, 'Outside_Inward_Records.xlsx');
  }

  exportOutsideinwardPDF() {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Outside Inward Records Report', pageWidth / 2, 15, {
      align: 'center'
    });

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Generated On: ${new Date().toLocaleDateString('en-GB')}`,
      14,
      24
    );

    const rows = this.InwardRecords.map((item: any, index: number) => [
      index + 1,
      item.inward_no || '-',
      item.sender_name || '-',
      item.receiver_name || '-',
      item.office_name || '-',
      item.department_id || '-',
      item.mode === 'other'
        ? (item.otherCourier || '-')
        : (item.courier_name || '-'),
      item.received_date
        ? new Date(item.received_date).toLocaleDateString('en-GB')
        : '-',
      item.consignment_no || '-',
      item.handover_by || '-'
    ]);

    autoTable(doc, {
      startY: 30,

      head: [[
        'S.No.',
        'Inward No',
        'Sender',
        'Receiver',
        'Office',
        'Department',
        'Courier',
        'Received Date',
        'Consignment No',
        'Handover By'
      ]],

      body: rows,

      theme: 'grid',

      margin: {
        left: 8,
        right: 8
      },

      styles: {
        fontSize: 7.5,
        cellPadding: 2,
        halign: 'center',
        valign: 'middle'
      },

      headStyles: {
        fillColor: [0, 70, 140],
        textColor: 255,
        fontStyle: 'bold'
      },

      alternateRowStyles: {
        fillColor: [245, 248, 250]
      },

      didDrawPage: (data) => {

        doc.setFontSize(9);

        doc.text(
          `Page ${doc.getCurrentPageInfo().pageNumber}`,
          pageWidth - 25,
          doc.internal.pageSize.height - 8
        );
      }
    });


    // ================= Signature =================
    const finalY = (doc as any).lastAutoTable.finalY || 40;

    const signatureY = finalY + 20;

    doc.line(pageWidth - 80, signatureY, pageWidth - 20, signatureY);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('Signature', pageWidth - 50, signatureY + 6, {
      align: 'center'
    });

    doc.save('Outside_Inward_Records.pdf');
  }

}
