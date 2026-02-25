import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Product, Sale } from '../types';
import { getAvailable, formatNumberRaw } from './store';

const statusLabel: Record<string, string> = {
  completed: 'مكتمل',
  pending:   'محجوز',
  refunded:  'مسترجع',
};

/* ═══════ EXCEL ═══════ */
export function exportSalesExcel(sales: Sale[]) {
  const data = sales.map((s, i) => ({
    '#': i + 1,
    'العميل': s.customerName,
    'التاريخ': new Date(s.date).toLocaleString('ar-SA'),
    'الحالة': statusLabel[s.status] || s.status,
    'المنتجات': s.items.map(it => `${it.productName} x${it.quantity}`).join(' | '),
    'إجمالي التكلفة (ر.ع)': Number(formatNumberRaw(s.totalCost)),
    'إجمالي البيع (ر.ع)':  Number(formatNumberRaw(s.totalSell)),
    'إجمالي الخصم (ر.ع)':  Number(formatNumberRaw(s.totalItemDiscount ?? 0)),
    'صافي الإجمالي (ر.ع)': Number(formatNumberRaw(s.netTotal)),
    'صافي الربح (ر.ع)':    Number(formatNumberRaw(s.netProfit)),
    'ملاحظات': s.note || '-',
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'المبيعات');
  if (data.length > 0) {
    ws['!cols'] = Object.keys(data[0]).map(k => ({
      wch: Math.max(k.length, ...data.map(r => String((r as Record<string, unknown>)[k] ?? '').length)) + 2,
    }));
  }
  XLSX.writeFile(wb, `سجل_المبيعات_${new Date().toISOString().split('T')[0]}.xlsx`);
}

export function exportProductsExcel(products: Product[]) {
  const data = products.map((p, i) => ({
    '#': i + 1,
    'اسم المنتج': p.name,
    'سعر التكلفة (ر.ع)': Number(formatNumberRaw(p.costPrice)),
    'سعر البيع (ر.ع)':   Number(formatNumberRaw(p.sellPrice)),
    'الربح للقطعة (ر.ع)': Number(formatNumberRaw(p.sellPrice - p.costPrice)),
    'إجمالي المخزون': p.totalStock,
    'المتاح':  getAvailable(p),
    'المحجوز': p.reserved,
    'المباع':  p.sold,
    'قيمة المتاح (ر.ع)': Number(formatNumberRaw(getAvailable(p) * p.sellPrice)),
  }));

  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'المنتجات');
  if (data.length > 0) {
    ws['!cols'] = Object.keys(data[0]).map(k => ({
      wch: Math.max(k.length, ...data.map(r => String((r as Record<string, unknown>)[k] ?? '').length)) + 2,
    }));
  }
  XLSX.writeFile(wb, `المنتجات_${new Date().toISOString().split('T')[0]}.xlsx`);
}

export function exportFullReportExcel(sales: Sale[], products: Product[]) {
  const wb = XLSX.utils.book_new();

  const salesData = sales.map((s, i) => ({
    '#': i + 1,
    'العميل': s.customerName,
    'التاريخ': new Date(s.date).toLocaleString('ar-SA'),
    'الحالة': statusLabel[s.status] || s.status,
    'المنتجات': s.items.map(it => `${it.productName} x${it.quantity}`).join(' | '),
    'التكلفة': Number(formatNumberRaw(s.totalCost)),
    'البيع':   Number(formatNumberRaw(s.totalSell)),
    'الخصم':  Number(formatNumberRaw(s.totalItemDiscount ?? 0)),
    'الصافي':  Number(formatNumberRaw(s.netTotal)),
    'الربح':   Number(formatNumberRaw(s.netProfit)),
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(salesData), 'المبيعات');

  const prodData = products.map((p, i) => ({
    '#': i + 1,
    'المنتج': p.name,
    'التكلفة': Number(formatNumberRaw(p.costPrice)),
    'البيع':   Number(formatNumberRaw(p.sellPrice)),
    'الربح':   Number(formatNumberRaw(p.sellPrice - p.costPrice)),
    'الإجمالي': p.totalStock,
    'المتاح':   getAvailable(p),
    'المحجوز':  p.reserved,
    'المباع':   p.sold,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(prodData), 'المنتجات');

  const completed = sales.filter(s => s.status === 'completed');
  const summaryData = [
    { 'البند': 'المبيعات المكتملة',      'القيمة': completed.length },
    { 'البند': 'إجمالي الإيرادات (ر.ع)', 'القيمة': Number(formatNumberRaw(completed.reduce((s, x) => s + x.netTotal, 0))) },
    { 'البند': 'إجمالي الأرباح (ر.ع)',   'القيمة': Number(formatNumberRaw(completed.reduce((s, x) => s + x.netProfit, 0))) },
    { 'البند': 'إجمالي التكلفة (ر.ع)',   'القيمة': Number(formatNumberRaw(completed.reduce((s, x) => s + x.totalCost, 0))) },
    { 'البند': 'إجمالي الخصومات (ر.ع)', 'القيمة': Number(formatNumberRaw(completed.reduce((s, x) => s + (x.totalItemDiscount ?? 0), 0))) },
    { 'البند': 'عدد المنتجات',            'القيمة': products.length },
    { 'البند': 'المخزون المتاح',          'القيمة': products.reduce((s, p) => s + getAvailable(p), 0) },
    { 'البند': 'قيمة المخزون (ر.ع)',     'القيمة': Number(formatNumberRaw(products.reduce((s, p) => s + getAvailable(p) * p.sellPrice, 0))) },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryData), 'الملخص');

  XLSX.writeFile(wb, `تقرير_شامل_${new Date().toISOString().split('T')[0]}.xlsx`);
}

/* ═══════ PDF ═══════ */
function createPDF(title: string): jsPDF {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(title, doc.internal.pageSize.getWidth() / 2, 15, { align: 'center' });
  doc.setFontSize(9);
  doc.text(`Date: ${new Date().toLocaleDateString('en-US')} | Currency: OMR`, doc.internal.pageSize.getWidth() / 2, 22, { align: 'center' });
  return doc;
}

export function exportSalesPDF(sales: Sale[]) {
  const doc = createPDF('Sales Report');
  const rows = sales.map((s, i) => [
    i + 1, s.customerName,
    new Date(s.date).toLocaleDateString('en-US'),
    statusLabel[s.status] || s.status,
    s.items.map(it => `${it.productName} x${it.quantity}`).join(', '),
    formatNumberRaw(s.totalCost),
    formatNumberRaw(s.totalSell),
    formatNumberRaw(s.totalItemDiscount ?? 0),
    formatNumberRaw(s.netTotal),
    formatNumberRaw(s.netProfit),
  ]);

  (doc as unknown as Record<string, CallableFunction>).autoTable({
    head: [['#','Customer','Date','Status','Products','Cost','Sell','Discount','Net','Profit']],
    body: rows, startY: 28,
    styles: { fontSize: 7, halign: 'center', cellPadding: 2 },
    headStyles: { fillColor: [59,130,246], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245,247,251] },
    margin: { top: 28, right: 10, bottom: 10, left: 10 },
  });

  const completed = sales.filter(s => s.status === 'completed');
  const totalRev    = completed.reduce((s, x) => s + x.netTotal, 0);
  const totalProfit = completed.reduce((s, x) => s + x.netProfit, 0);
  const finalY = ((doc as unknown as Record<string, Record<string, number>>).lastAutoTable?.finalY) || 200;
  doc.setFontSize(10); doc.setFont('helvetica', 'bold');
  doc.text(`Revenue: ${formatNumberRaw(totalRev)} OMR  |  Profit: ${formatNumberRaw(totalProfit)} OMR  |  Sales: ${sales.length}`,
    doc.internal.pageSize.getWidth() / 2, finalY + 10, { align: 'center' });
  doc.save(`Sales_Report_${new Date().toISOString().split('T')[0]}.pdf`);
}

export function exportProductsPDF(products: Product[]) {
  const doc = createPDF('Products & Inventory');
  const rows = products.map((p, i) => [
    i + 1, p.name,
    formatNumberRaw(p.costPrice), formatNumberRaw(p.sellPrice),
    formatNumberRaw(p.sellPrice - p.costPrice),
    p.totalStock, getAvailable(p), p.reserved, p.sold,
    formatNumberRaw(getAvailable(p) * p.sellPrice),
  ]);

  (doc as unknown as Record<string, CallableFunction>).autoTable({
    head: [['#','Product','Cost','Sell','Profit/Unit','Total','Available','Reserved','Sold','Stock Value']],
    body: rows, startY: 28,
    styles: { fontSize: 8, halign: 'center', cellPadding: 2 },
    headStyles: { fillColor: [99,102,241], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245,247,251] },
    margin: { top: 28, right: 10, bottom: 10, left: 10 },
  });
  doc.save(`Products_${new Date().toISOString().split('T')[0]}.pdf`);
}

export function exportFullReportPDF(sales: Sale[], products: Product[]) {
  const doc = createPDF('Full Business Report');
  const completed  = sales.filter(s => s.status === 'completed');
  const totalRev    = completed.reduce((s, x) => s + x.netTotal, 0);
  const totalCost   = completed.reduce((s, x) => s + x.totalCost, 0);
  const totalProfit = completed.reduce((s, x) => s + x.netProfit, 0);

  (doc as unknown as Record<string, CallableFunction>).autoTable({
    head: [['Metric','Value']],
    body: [
      ['Completed Sales', completed.length],
      ['Total Revenue (OMR)', formatNumberRaw(totalRev)],
      ['Total Cost (OMR)', formatNumberRaw(totalCost)],
      ['Total Profit (OMR)', formatNumberRaw(totalProfit)],
      ['Profit Margin', totalRev > 0 ? ((totalProfit/totalRev)*100).toFixed(1)+'%' : '0%'],
      ['Pending Orders', sales.filter(s => s.status === 'pending').length],
      ['Refunded Orders', sales.filter(s => s.status === 'refunded').length],
      ['Total Products', products.length],
      ['Available Stock', products.reduce((s, p) => s + getAvailable(p), 0)],
      ['Stock Value (OMR)', formatNumberRaw(products.reduce((s, p) => s + getAvailable(p)*p.sellPrice, 0))],
    ],
    startY: 28,
    styles: { fontSize: 10, halign: 'center', cellPadding: 3 },
    headStyles: { fillColor: [16,185,129], textColor: 255, fontStyle: 'bold' },
    columnStyles: { 0: { halign: 'left', fontStyle: 'bold' }, 1: { halign: 'right' } },
    margin: { right: 40, left: 40 },
  });

  doc.addPage();
  doc.setFontSize(14); doc.text('Products', doc.internal.pageSize.getWidth()/2, 15, { align: 'center' });
  (doc as unknown as Record<string, CallableFunction>).autoTable({
    head: [['#','Product','Cost','Sell','Profit','Stock','Available','Reserved','Sold']],
    body: products.map((p, i) => [i+1,p.name,formatNumberRaw(p.costPrice),formatNumberRaw(p.sellPrice),
      formatNumberRaw(p.sellPrice-p.costPrice),p.totalStock,getAvailable(p),p.reserved,p.sold]),
    startY: 22,
    styles: { fontSize: 8, halign: 'center', cellPadding: 2 },
    headStyles: { fillColor: [99,102,241], textColor: 255, fontStyle: 'bold' },
  });

  if (sales.length > 0) {
    doc.addPage();
    doc.setFontSize(14); doc.text('Sales History', doc.internal.pageSize.getWidth()/2, 15, { align: 'center' });
    (doc as unknown as Record<string, CallableFunction>).autoTable({
      head: [['#','Customer','Date','Status','Items','Discount','Net Total','Profit']],
      body: sales.map((s, i) => [i+1,s.customerName,new Date(s.date).toLocaleDateString('en-US'),
        statusLabel[s.status]||s.status,
        s.items.map(it=>`${it.productName}x${it.quantity}`).join(', '),
        formatNumberRaw(s.totalItemDiscount??0),
        formatNumberRaw(s.netTotal),formatNumberRaw(s.netProfit)]),
      startY: 22,
      styles: { fontSize: 7, halign: 'center', cellPadding: 2 },
      headStyles: { fillColor: [59,130,246], textColor: 255, fontStyle: 'bold' },
    });
  }

  doc.save(`Full_Report_${new Date().toISOString().split('T')[0]}.pdf`);
}
