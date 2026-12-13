import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';

export function calculateLeadScore({ source, expectedValue, status, priority }) {
  let score = 35;

  const sourceBonus = {
    Referral: 24,
    Website: 18,
    'Direct Contact': 20,
    'Social Media': 14,
    Email: 12,
    Advertisement: 10,
  };
  score += sourceBonus[source] || 10;

  const val = Number(expectedValue) || 0;
  if (val >= 40000) score += 22;
  else if (val >= 20000) score += 15;
  else if (val >= 10000) score += 9;
  else score += 4;

  if (priority === 'High') score += 12;
  else if (priority === 'Medium') score += 6;

  if (status === 'Qualified' || status === 'Converted') score += 10;
  else if (status === 'Unqualified' || status === 'Lost') score -= 20;

  return Math.max(5, Math.min(99, score));
}

export function exportToCSV(filename, rows) {
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToExcel(filename, sheetName, rows) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

export function exportToPDF({ title, subtitle, columns, rows, filename }) {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.setTextColor(32, 43, 60);
  doc.text('NEXORA CRM', 14, 18);

  doc.setFontSize(13);
  doc.setTextColor(83, 103, 232);
  doc.text(title, 14, 27);

  if (subtitle) {
    doc.setFontSize(9);
    doc.setTextColor(119, 131, 152);
    doc.text(subtitle, 14, 33);
  }

  autoTable(doc, {
    startY: subtitle ? 39 : 34,
    head: [columns],
    body: rows,
    styles: { fontSize: 8.5, cellPadding: 3 },
    headStyles: { fillColor: [23, 36, 58], textColor: 255 },
    alternateRowStyles: { fillColor: [245, 247, 251] },
  });

  doc.save(`${filename}.pdf`);
}
