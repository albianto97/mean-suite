import { Injectable } from '@angular/core';
import { SpeseSummaryResponse } from './spese.models';

@Injectable({ providedIn: 'root' })
export class SpeseExportService {
  readonly months = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

  async exportExcel(summary: SpeseSummaryResponse) {
    const { default: writeExcelFile } = await import('write-excel-file/browser');
    const rows: any[][] = [];
    for (const section of summary.sections) {
      rows.push([section.title]);
      rows.push(['Categoria', ...this.months, 'Totale', 'Media']);
      for (const row of section.rows) {
        rows.push([row.category, ...row.values, row.total, row.avg]);
        for (const detail of row.details) rows.push([`  - ${detail.description}`, ...detail.values, detail.total, detail.avg]);
      }
      rows.push(['Totale sezione', ...section.monthTotals, section.total, section.avg]);
      rows.push([]);
    }
    rows.push(['💰 Analisi finale']);
    rows.push(['Voce', ...this.months, 'Totale', 'Media']);
    for (const row of summary.analysis) rows.push([row.label, ...row.values, row.total, row.avg]);

    const blob = await writeExcelFile(rows).toBlob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `spese-riepilogo-${summary.year}.xlsx`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async exportPDF(summary: SpeseSummaryResponse) {
    const { jsPDF } = await import('jspdf');
    const { autoTable } = await import('jspdf-autotable');
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    let y = 36;
    doc.setFontSize(16);
    doc.text(`Riepilogo finanziario ${summary.year}`, 40, y);
    y += 20;

    for (const section of summary.sections) {
      doc.setFontSize(12);
      doc.text(section.title, 40, y);
      y += 8;
      autoTable(doc, {
        startY: y,
        head: [['Categoria', ...this.months, 'Totale', 'Media']],
        body: [
          ...section.rows.flatMap((row) => [
            [row.category, ...row.values, row.total, row.avg],
            ...row.details.map((d) => [`  - ${d.description}`, ...d.values, d.total, d.avg]),
          ]),
          ['Totale sezione', ...section.monthTotals, section.total, section.avg],
        ],
        styles: { fontSize: 7, cellPadding: 3 },
        headStyles: { fontStyle: 'bold' },
      });
      y = (doc as any).lastAutoTable.finalY + 18;
      if (y > 500) { doc.addPage(); y = 36; }
    }

    doc.text('💰 Analisi finale', 40, y);
    autoTable(doc, {
      startY: y + 8,
      head: [['Voce', ...this.months, 'Totale', 'Media']],
      body: summary.analysis.map((row) => [row.label, ...row.values, row.total, row.avg]),
      styles: { fontSize: 7, cellPadding: 3 },
    });
    doc.save(`spese-riepilogo-${summary.year}.pdf`);
  }
}
