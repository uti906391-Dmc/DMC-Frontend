import { formatDate } from '@angular/common';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface PassItem {
  itemName: string;
  description: string;
  quantity: number;
}

export interface OutgoingPass {
  reference: string;
  branch: string;
  date: string;
  issuedAt?: number;
  name: string;
  destination: string;
  carrier: string;
  purpose: string;
  movement: string;
  returnDate: string;
  remarks: string;
  items: PassItem[];
  files: string[];
}

export function localDate(now = new Date()) {
  return formatDate(now, 'yyyy-MM-dd', 'en-US', '+0530');
}

export function passReference(date: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return 'GP-' + date.replaceAll('-', '') + '-' +
    Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

const displayDate = (date: string) => date.split('-').reverse().join('-');

export function buildPass(pass: OutgoingPass, logo?: HTMLImageElement) {
  const pdf = new jsPDF({format:'a4', unit:'mm'});
  const navy: [number,number,number] = [23, 49, 93];
  const teal: [number,number,number] = [11, 114, 113];
  const margin = {left:15, right:15, top:43, bottom:51};
  pdf.setProperties({title:'Outward gate pass ' + pass.reference, author:'UTIITSL'});
  const details = [
    ['Issuing branch', pass.branch],
    ['Issued by', pass.name],
    ['Carried by', pass.carrier],
    ['Destination', pass.destination],
    ['Purpose', pass.purpose],
    ['Movement', pass.movement + (pass.returnDate ? '  /  Due back ' + displayDate(pass.returnDate) : '')]
  ];
  if (pass.remarks) details.push(['Remarks', pass.remarks]);
  pass.files.forEach((file, i) => details.push(['Enclosure ' + (i+1), file]));

  autoTable(pdf, {
    startY:margin.top, margin, theme:'grid', body:details, rowPageBreak:'avoid',
    styles:{cellPadding:2.6, fontSize:10, textColor:navy, lineColor:[218,226,239]},
    columnStyles:{0:{cellWidth:42, fillColor:[239,245,253],fontStyle:'bold'}}
  });

  const lastY = (pdf as jsPDF & {lastAutoTable:{finalY:number}}).lastAutoTable.finalY;
  if (lastY > 210) pdf.addPage();
  const count = pass.items.reduce((sum,item) => sum + item.quantity,0);
  autoTable(pdf,{
    startY:lastY > 210 ? margin.top : lastY+7,
    margin, theme:'grid', showHead:'everyPage', rowPageBreak:'avoid',
    head:[['No.', 'Item', 'Description / serial number', 'Qty']],
    body:pass.items.map((item,i) => [i+1,item.itemName,item.description || '-',item.quantity]),
    styles:{fontSize:10,cellPadding:3,lineColor:[218,226,239],textColor:navy},
    headStyles:{fillColor:teal,textColor:255},
    alternateRowStyles:{fillColor:[245,249,252]},
    columnStyles:{0:{cellWidth:14},1:{cellWidth:54},2:{cellWidth:86},3:{cellWidth:26,halign:'center'}}
  });

  const issued = pass.issuedAt
    ? formatDate(pass.issuedAt, 'dd-MM-yyyy hh:mm:ss a', 'en-US', '+0530') + ' IST'
    : displayDate(pass.date);
  const pages = pdf.getNumberOfPages();
  for (let n=1; n<=pages; n++) {
    pdf.setPage(n);
    pdf.setFillColor(...navy).rect(15,13,180,24,'F');
    pdf.setFillColor(248,145,50).rect(15,37,180,1,'F');
    if (logo) pdf.addImage(logo,'PNG',20,18,36,14);
    else pdf.setFont('helvetica','bold').setFontSize(14).setTextColor(255).text('UTIITSL',21,27);
    pdf.setTextColor(255).setFont('helvetica','bold').setFontSize(15)
      .text('OUTWARD GATE PASS',190,23,{align:'right'});
    pdf.setFont('helvetica','normal').setFontSize(10)
      .text(pass.reference + '    |    Issued ' + issued,190,31,{align:'right'});
    if(n===pages) {
      pdf.setFont('helvetica','bold').setTextColor(...navy)
        .text('Total units: ' + count,15,252);
      pdf.setFont('helvetica','normal').setFontSize(9)
        .text('Exit time: ______________',195,252,{align:'right'});
      ['Issued by','Authorised by','Security check'].forEach((label,i)=>{
        const left=15+i*63;
        pdf.setDrawColor(118,139,170).line(left,270,left+54,270);
        pdf.text(label,left+27,275,{align:'center'});
      });
    }
    pdf.setFontSize(8).setTextColor(80,99,125).setDrawColor(207,218,233).line(15,281,195,281);
    pdf.text('UTIITSL   /   Digital Daak     |     Verify the listed items and obtain signatures before exit.',15,287);
    pdf.text('Page ' + n + ' of ' + pages,195,287,{align:'right'});
  }
  return pdf;
}
