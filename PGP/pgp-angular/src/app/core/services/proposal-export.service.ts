import { Injectable } from '@angular/core';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  Table, TableRow, TableCell, WidthType, AlignmentType,
  BorderStyle, ShadingType, PageBreak
} from 'docx';
import { FinalProposalDocument, ProposalResponse } from '../models/proposal.model';

@Injectable({ providedIn: 'root' })
export class ProposalExportService {

  // ── Primary colours used in branding ──────────────────────────────────────
  private readonly PRIMARY_HEX  = '#2563eb';   // blue-600
  private readonly HEADING_HEX  = '#1e3a5f';   // dark navy
  private readonly MUTED_HEX    = '#64748b';   // slate-500
  private readonly BORDER_R     = 200;
  private readonly BORDER_G     = 210;
  private readonly BORDER_B     = 220;

  // ── USD → INR rate (mirrors backend constant) ─────────────────────────────
  private readonly USD_INR = 94.50;

  // ────────────────────────────────────────────────────────────────────────────
  //  PDF EXPORT
  // ────────────────────────────────────────────────────────────────────────────

  exportToPdf(doc: FinalProposalDocument, proposal: ProposalResponse): void {
    const pdf  = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const W    = pdf.internal.pageSize.getWidth();
    const H    = pdf.internal.pageSize.getHeight();
    const ML   = 18;   // margin left
    const MR   = W - 18;
    const CW   = MR - ML;
    let   y    = 0;

    // ── Helpers ──────────────────────────────────────────────────────────────

    // jsPDF built-in fonts (Helvetica/Times/Courier) only support Latin-1 (ISO-8859-1).
    // Any Unicode char outside that range causes jsPDF to fall back to
    // character-by-character rendering which produces "S P A C E D" text.
    // This helper maps every common offender to a safe ASCII equivalent.
    const sanitize = (s: string | undefined | null): string => {
      if (!s) return '';
      return s
        .replace(/[\u2018\u2019\u201A\u201B\u02BC]/g, "'")  // smart single quotes
        .replace(/[\u201C\u201D\u201E\u201F]/g,       '"')  // smart double quotes
        .replace(/[\u2013\u2014\u2015]/g,             '-')  // en-dash / em-dash
        .replace(/\u2022/g,                           '-')  // bullet point
        .replace(/\u2023/g,                           '-')  // triangular bullet
        .replace(/\u2026/g,                          '...') // ellipsis
        .replace(/\u20B9/g,                          'Rs.') // rupee sign ₹  (not in Latin-1)
        .replace(/\u00A0/g,                           ' ')  // non-breaking space
        .replace(/\u00B7/g,                           '-')  // middle dot
        .replace(/[^\x00-\xFF]/g,                     '?'); // anything else outside Latin-1
    };

    // Returns [r, g, b] tuple required by jspdf-autotable fillColor
    const hex2rgb = (h: string): [number, number, number] => {
      const v = h.replace('#', '');
      return [parseInt(v.slice(0,2),16), parseInt(v.slice(2,4),16), parseInt(v.slice(4,6),16)];
    };

    const setColor = (hex: string) => {
      const [r, g, b] = hex2rgb(hex);
      pdf.setTextColor(r, g, b);
    };

    const drawRect = (x: number, yr: number, w: number, h: number, hex: string) => {
      const [r, g, b] = hex2rgb(hex);
      pdf.setFillColor(r, g, b);
      pdf.rect(x, yr, w, h, 'F');
    };

    const newPage = () => {
      pdf.addPage();
      y = 18;
      // subtle top rule
      const [r, g, b] = hex2rgb(this.PRIMARY_HEX);
      pdf.setDrawColor(r, g, b);
      pdf.setLineWidth(0.5);
      pdf.line(ML, 10, MR, 10);
      pdf.setTextColor(0, 0, 0);
    };

    const checkPage = (needed: number) => {
      if (y + needed > H - 18) newPage();
    };

    const sectionHeading = (title: string) => {
      checkPage(14);
      setColor(this.HEADING_HEX);
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      pdf.text(sanitize(title).toUpperCase(), ML, y);
      // underline rule
      const [r, g, b] = hex2rgb(this.PRIMARY_HEX);
      pdf.setDrawColor(r, g, b);
      pdf.setLineWidth(0.4);
      pdf.line(ML, y + 1.5, MR, y + 1.5);
      y += 7;
      pdf.setTextColor(0, 0, 0);
    };

    const bodyText = (text: string, fontSize = 9.5, indent = 0) => {
      const safe = sanitize(text);
      if (!safe.trim()) return;
      pdf.setFontSize(fontSize);
      pdf.setFont('helvetica', 'normal');
      setColor('#334155');
      const lines = pdf.splitTextToSize(safe, CW - indent);
      lines.forEach((line: string) => {
        checkPage(6);
        pdf.text(line, ML + indent, y);
        y += 5.5;
      });
      y += 2;
    };

    // Uses '-' instead of the Unicode bullet (U+2022) which is outside Latin-1
    const bulletList = (items: string[], indent = 4) => {
      items.forEach(item => {
        checkPage(6);
        pdf.setFontSize(9.5);
        pdf.setFont('helvetica', 'normal');
        setColor('#334155');
        const lines = pdf.splitTextToSize(`- ${sanitize(item)}`, CW - indent);
        lines.forEach((line: string, i: number) => {
          pdf.text(line, ML + indent + (i > 0 ? 4 : 0), y);
          y += 5.5;
        });
      });
      y += 2;
    };

    const kv = (label: string, value: string) => {
      checkPage(7);
      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'bold');
      setColor(this.MUTED_HEX);
      pdf.text(sanitize(label) + ':', ML, y);
      pdf.setFont('helvetica', 'normal');
      setColor('#1e293b');
      pdf.text(sanitize(String(value ?? '-')), ML + 38, y);
      y += 6;
    };

    // USD amount formatter (stays as-is — $ is Latin-1 safe)
    const fmt = (n: number) =>
      new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(n);
    // PDF-safe INR formatter: uses 'Rs.' instead of '₹' (₹ = U+20B9, outside Latin-1)
    const fmtInr = (n: number) =>
      'Rs.' + new Intl.NumberFormat('en-IN', { minimumFractionDigits: 0 }).format(n);

    // ── Cover page ────────────────────────────────────────────────────────────

    // Header band
    drawRect(0, 0, W, 52, this.HEADING_HEX);
    pdf.setFontSize(22);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(255, 255, 255);
    pdf.text('PROJECT PROPOSAL', ML, 20);

    pdf.setFontSize(15);
    pdf.setFont('helvetica', 'normal');
    const titleLines = pdf.splitTextToSize(sanitize(proposal.projectTitle ?? 'Proposal'), CW);
    let ty = 32;
    titleLines.forEach((l: string) => { pdf.text(l, ML, ty); ty += 9; });

    // Blue accent strip
    drawRect(0, 52, W, 4, this.PRIMARY_HEX);

    // Client info block
    y = 66;
    pdf.setTextColor(0, 0, 0);
    kv('Client Company',  proposal.clientCompanyName ?? '-');
    kv('Contact Person',  proposal.clientContactName ?? '-');
    kv('Email',           proposal.clientEmail ?? '-');
    kv('Project Type',    proposal.projectType ?? '-');
    kv('Industry',        proposal.industry ?? '-');
    kv('Budget Range',    fmt(proposal.budgetRange ?? 0) + ` / ${fmtInr((proposal.budgetRange ?? 0) * this.USD_INR)}`);
    kv('Version',         `v${doc.versionNumber}`);
    kv('Generated',       new Date(doc.generatedAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }));
    kv('Confidence',      `${doc.overallConfidenceScore ?? 0}%`);

    // Footer rule
    pdf.setDrawColor(this.BORDER_R, this.BORDER_G, this.BORDER_B);
    pdf.setLineWidth(0.3);
    pdf.line(ML, H - 12, MR, H - 12);
    pdf.setFontSize(8);
    setColor(this.MUTED_HEX);
    pdf.text('Confidential - For client use only', ML, H - 7);
    pdf.text('Page 1', MR, H - 7, { align: 'right' });

    // ── Content pages ─────────────────────────────────────────────────────────
    newPage();

    // Executive Summary
    sectionHeading('Executive Summary');
    bodyText(doc.executiveSummary);

    // Problem Statement
    sectionHeading('Problem Statement');
    bodyText(doc.problemStatement);

    // Proposed Solution
    sectionHeading('Proposed Solution');
    bodyText(doc.proposedSolution);

    // Scope of Work
    sectionHeading('Scope of Work');
    if (doc.scopeOfWork?.length) bulletList(doc.scopeOfWork);

    if (doc.outOfScope?.length) {
      sectionHeading('Out of Scope');
      bulletList(doc.outOfScope);
    }

    // Deliverables
    if (doc.deliverables?.length) {
      sectionHeading('Deliverables');
      doc.deliverables.forEach(d => {
        checkPage(12);
        // Name row — bold, with '-' prefix (Latin-1 safe instead of bullet U+2022)
        pdf.setFontSize(9.5);
        pdf.setFont('helvetica', 'bold');
        setColor('#1e293b');
        const nameLine = `- ${sanitize(d.name)}`;
        const nameLines = pdf.splitTextToSize(nameLine, CW - 4);
        nameLines.forEach((line: string) => {
          pdf.text(line, ML + 4, y);
          y += 5.5;
        });
        // Description — normal weight, indented
        pdf.setFont('helvetica', 'normal');
        bodyText(d.description, 9, 8);
      });
    }

    // Assumptions
    if (doc.assumptions?.length) {
      sectionHeading('Assumptions & Exclusions');
      bulletList(doc.assumptions);
    }

    // Project Timeline
    if (doc.timeline) {
      const tl = doc.timeline;
      sectionHeading('Project Timeline');
      checkPage(8);
      pdf.setFontSize(9);
      setColor(this.MUTED_HEX);
      pdf.text(sanitize(`Total Duration: ${tl.totalWeeks} weeks  |  ${tl.rationale}`), ML, y);
      y += 8;

      autoTable(pdf, {
        startY: y,
        margin: { left: ML, right: 18 },
        head: [['Phase', 'Week Start', 'Week End', 'Duration', 'Description']],
        body: tl.phases.map(p => [
          sanitize(p.phase), `Wk ${p.weekStart}`, `Wk ${p.weekEnd}`, `${p.duration}w`, sanitize(p.description)
        ]),
        styles: { fontSize: 8.5, cellPadding: 3 },
        headStyles: { fillColor: hex2rgb(this.HEADING_HEX), textColor: [255,255,255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [246, 248, 252] },
        columnStyles: { 4: { cellWidth: 75 } }
      });
      y = (pdf as any).lastAutoTable.finalY + 8;
    }

    // Team Composition
    if (doc.teamComposition?.length) {
      sectionHeading('Team Composition');
      autoTable(pdf, {
        startY: y,
        margin: { left: ML, right: 18 },
        head: [['Role', 'Count', 'Allocation']],
        body: doc.teamComposition.map(t => [sanitize(t.role), t.count, sanitize(t.allocation)]),
        styles: { fontSize: 8.5, cellPadding: 3 },
        headStyles: { fillColor: hex2rgb(this.HEADING_HEX), textColor: [255,255,255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [246, 248, 252] },
      });
      y = (pdf as any).lastAutoTable.finalY + 8;
    }

    // Cost Estimate
    if (doc.costEstimate) {
      const cost = doc.costEstimate;
      sectionHeading('Cost Estimate');
      checkPage(8);
      setColor(this.MUTED_HEX);
      pdf.setFontSize(8.5);
      // 'Rs.' used instead of '₹' — rupee sign (U+20B9) is outside Latin-1
      pdf.text(`Exchange rate: 1 USD = Rs.${cost.usdToInrRate}`, ML, y);
      y += 7;

      autoTable(pdf, {
        startY: y,
        margin: { left: ML, right: 18 },
        head: [['Role', 'Count', 'Alloc.', 'Hours', 'Rate/hr (USD)', 'Rate/hr (INR)', 'Total (USD)', 'Total (INR)']],
        body: [
          ...cost.lineItems.map(li => [
            sanitize(li.role), li.count, sanitize(li.allocation), `${li.totalHours}h`,
            fmt(li.hourlyRate), fmtInr(li.hourlyRateInr),
            fmt(li.totalCost), fmtInr(li.totalCostInr)
          ]),
          ['', '', '', '', { content: 'Base Total', colSpan: 2, styles: { fontStyle: 'bold' } },
           { content: fmt(cost.baseTotal), styles: { fontStyle: 'bold' } },
           { content: fmtInr(cost.baseTotalInr), styles: { fontStyle: 'bold' } }]
        ],
        styles: { fontSize: 7.5, cellPadding: 2.5 },
        headStyles: { fillColor: hex2rgb(this.HEADING_HEX), textColor: [255,255,255], fontStyle: 'bold', fontSize: 7 },
        alternateRowStyles: { fillColor: [246, 248, 252] }
      });
      y = (pdf as any).lastAutoTable.finalY + 8;

      // Engagement models
      checkPage(10);
      pdf.setFontSize(9.5);
      pdf.setFont('helvetica', 'bold');
      setColor(this.HEADING_HEX);
      pdf.text('Engagement Model Options', ML, y);
      y += 7;

      autoTable(pdf, {
        startY: y,
        margin: { left: ML, right: 18 },
        head: [['Model', 'Total (USD)', 'Total (INR)', 'Monthly (USD)', 'Monthly (INR)', 'Description']],
        body: cost.engagementModels.map(em => [
          sanitize(em.name),
          fmt(em.totalCost),
          fmtInr(em.totalCostInr),
          em.monthlyAmount ? fmt(em.monthlyAmount) : '-',
          em.monthlyAmountInr ? fmtInr(em.monthlyAmountInr) : '-',
          sanitize(em.description)
        ]),
        styles: { fontSize: 7.5, cellPadding: 2.5 },
        headStyles: { fillColor: hex2rgb(this.PRIMARY_HEX), textColor: [255,255,255], fontStyle: 'bold', fontSize: 7 },
        alternateRowStyles: { fillColor: [246, 248, 252] },
        columnStyles: { 5: { cellWidth: 70 } }
      });
      y = (pdf as any).lastAutoTable.finalY + 8;
    }

    // Terms
    if (doc.terms) {
      sectionHeading('Terms & Conditions');
      bodyText(doc.terms);
    }

    // Page numbers on all pages except cover
    const totalPages = (pdf as any).internal.getNumberOfPages();
    for (let p = 2; p <= totalPages; p++) {
      pdf.setPage(p);
      pdf.setDrawColor(this.BORDER_R, this.BORDER_G, this.BORDER_B);
      pdf.setLineWidth(0.3);
      pdf.line(ML, H - 12, MR, H - 12);
      pdf.setFontSize(8);
      setColor(this.MUTED_HEX);
      pdf.text('Confidential - For client use only', ML, H - 7);
      pdf.text(`Page ${p} of ${totalPages}`, MR, H - 7, { align: 'right' });
    }

    const safeName = (proposal.projectTitle ?? 'Proposal').replace(/[^a-z0-9]/gi, '_');
    pdf.save(`${safeName}_v${doc.versionNumber}.pdf`);
  }

  // ────────────────────────────────────────────────────────────────────────────
  //  DOCX EXPORT
  // ────────────────────────────────────────────────────────────────────────────

  async exportToDocx(doc: FinalProposalDocument, proposal: ProposalResponse): Promise<void> {
    const BRAND_BLUE = '2563EB';
    const DARK_NAVY  = '1E3A5F';
    const MUTED      = '64748B';
    const LIGHT_BG   = 'EFF6FF';
    const WHITE      = 'FFFFFF';

    const fmt = (n: number) =>
      new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(n);
    const fmtInr = (n: number) =>
      '₹' + new Intl.NumberFormat('en-IN', { minimumFractionDigits: 0 }).format(n);

    // ── Helpers ──────────────────────────────────────────────────────────────

    const h1 = (text: string) => new Paragraph({
      text,
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 360, after: 120 },
      children: [new TextRun({ text, bold: true, size: 28, color: DARK_NAVY })]
    });

    const h2 = (text: string) => new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 280, after: 100 },
      border: { bottom: { color: BRAND_BLUE, size: 6, style: BorderStyle.SINGLE, space: 1 } },
      children: [new TextRun({ text: text.toUpperCase(), bold: true, size: 22, color: DARK_NAVY })]
    });

    const body = (text: string) => new Paragraph({
      spacing: { after: 120, line: 280 },
      children: [new TextRun({ text: text ?? '', size: 20, color: '334155' })]
    });

    const bullet = (text: string) => new Paragraph({
      bullet: { level: 0 },
      spacing: { after: 80 },
      children: [new TextRun({ text, size: 20, color: '334155' })]
    });

    const kvPara = (label: string, value: string) => new Paragraph({
      spacing: { after: 80 },
      children: [
        new TextRun({ text: label + ': ', bold: true, size: 19, color: MUTED }),
        new TextRun({ text: value ?? '—', size: 19, color: '1E293B' })
      ]
    });

    const makeTblCell = (text: string, isHeader = false, width?: number) =>
      new TableCell({
        width: width ? { size: width, type: WidthType.DXA } : undefined,
        shading: isHeader ? { fill: DARK_NAVY, type: ShadingType.CLEAR, color: 'auto' } : undefined,
        children: [new Paragraph({
          alignment: AlignmentType.LEFT,
          children: [new TextRun({ text: String(text ?? ''), bold: isHeader, size: 18, color: isHeader ? WHITE : '1E293B' })]
        })]
      });

    const tableRow = (cells: string[], isHeader = false) =>
      new TableRow({
        tableHeader: isHeader,
        children: cells.map(c => makeTblCell(c, isHeader))
      });

    const makeTable = (headers: string[], rows: string[][]) =>
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          tableRow(headers, true),
          ...rows.map(r => tableRow(r, false))
        ]
      });

    const divider = () => new Paragraph({
      spacing: { after: 80 },
      border: { bottom: { color: 'CBD5E1', size: 4, style: BorderStyle.SINGLE, space: 1 } },
      children: [new TextRun({ text: '' })]
    });

    // ── Sections ─────────────────────────────────────────────────────────────

    const sections: any[] = [];

    // Cover / Header
    sections.push(
      h1(proposal.projectTitle ?? 'Project Proposal'),
      new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: 'PROJECT PROPOSAL', bold: true, size: 24, color: BRAND_BLUE })] }),
      divider(),
      kvPara('Client Company',  proposal.clientCompanyName ?? '—'),
      kvPara('Contact Person',  proposal.clientContactName ?? '—'),
      kvPara('Email',           proposal.clientEmail ?? '—'),
      kvPara('Project Type',    proposal.projectType ?? '—'),
      kvPara('Industry',        proposal.industry ?? '—'),
      kvPara('Budget Range',    `${fmt(proposal.budgetRange ?? 0)} / ${fmtInr((proposal.budgetRange ?? 0) * this.USD_INR)}`),
      kvPara('Version',         `v${doc.versionNumber}`),
      kvPara('Generated',       new Date(doc.generatedAt).toLocaleDateString('en-IN')),
      kvPara('Confidence Score', `${doc.overallConfidenceScore ?? '—'}%`),
      divider(),
    );

    // Low confidence flags
    if (doc.lowConfidenceFlags?.length) {
      sections.push(
        h2('⚠ Sections Flagged for Review'),
        ...doc.lowConfidenceFlags.map(f =>
          new Paragraph({
            spacing: { after: 80 },
            children: [
              new TextRun({ text: f.section + ': ', bold: true, size: 19, color: 'DC2626' }),
              new TextRun({ text: f.reason, size: 19, color: '334155' })
            ]
          })
        )
      );
    }

    // Narrative sections
    const narrativeSections: [string, string | undefined][] = [
      ['Executive Summary', doc.executiveSummary],
      ['Problem Statement', doc.problemStatement],
      ['Proposed Solution', doc.proposedSolution],
    ];
    narrativeSections.forEach(([title, text]) => {
      sections.push(h2(title), body(text ?? '—'));
    });

    // Scope of Work
    if (doc.scopeOfWork?.length) {
      sections.push(h2('Scope of Work'), ...doc.scopeOfWork.map(s => bullet(s)));
    }

    // Out of Scope
    if (doc.outOfScope?.length) {
      sections.push(h2('Out of Scope'), ...doc.outOfScope.map(s => bullet(s)));
    }

    // Deliverables
    if (doc.deliverables?.length) {
      sections.push(h2('Deliverables'));
      doc.deliverables.forEach(d => {
        sections.push(
          new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: d.name, bold: true, size: 20, color: '1E293B' })] }),
          body(d.description)
        );
      });
    }

    // Assumptions
    if (doc.assumptions?.length) {
      sections.push(h2('Assumptions & Exclusions'), ...doc.assumptions.map(a => bullet(a)));
    }

    // Project Timeline
    if (doc.timeline) {
      const tl = doc.timeline;
      sections.push(
        h2('Project Timeline'),
        kvPara('Total Duration', `${tl.totalWeeks} weeks`),
        kvPara('Rationale', tl.rationale),
        makeTable(
          ['Phase', 'Week Start', 'Week End', 'Duration', 'Description'],
          tl.phases.map(p => [p.phase, `Wk ${p.weekStart}`, `Wk ${p.weekEnd}`, `${p.duration}w`, p.description])
        ),
        new Paragraph({ text: '' })
      );
    }

    // Team Composition
    if (doc.teamComposition?.length) {
      sections.push(
        h2('Team Composition'),
        makeTable(
          ['Role', 'Count', 'Allocation'],
          doc.teamComposition.map(t => [t.role, String(t.count), t.allocation])
        ),
        new Paragraph({ text: '' })
      );
    }

    // Cost Estimate
    if (doc.costEstimate) {
      const cost = doc.costEstimate;
      sections.push(
        h2('Cost Estimate'),
        kvPara('Exchange Rate', `1 USD = ₹${cost.usdToInrRate}`),
        makeTable(
          ['Role', 'Count', 'Alloc.', 'Hours', 'Rate/hr (USD)', 'Rate/hr (INR)', 'Total (USD)', 'Total (INR)'],
          [
            ...cost.lineItems.map(li => [
              li.role, String(li.count), li.allocation, `${li.totalHours}h`,
              fmt(li.hourlyRate), fmtInr(li.hourlyRateInr),
              fmt(li.totalCost), fmtInr(li.totalCostInr)
            ]),
            ['Base Total', '', '', '', '', '', fmt(cost.baseTotal), fmtInr(cost.baseTotalInr)]
          ]
        ),
        new Paragraph({ text: '' }),
        new Paragraph({ spacing: { before: 160, after: 80 }, children: [new TextRun({ text: 'Engagement Model Options', bold: true, size: 20, color: DARK_NAVY })] }),
        makeTable(
          ['Model', 'Total (USD)', 'Total (INR)', 'Monthly (USD)', 'Monthly (INR)', 'Description'],
          cost.engagementModels.map(em => [
            em.name,
            fmt(em.totalCost),
            fmtInr(em.totalCostInr),
            em.monthlyAmount ? fmt(em.monthlyAmount) : '—',
            em.monthlyAmountInr ? fmtInr(em.monthlyAmountInr) : '—',
            em.description
          ])
        ),
        new Paragraph({ text: '' })
      );
    }

    // Terms
    if (doc.terms) {
      sections.push(h2('Terms & Conditions'), body(doc.terms));
    }

    // ── Assemble document ─────────────────────────────────────────────────────
    const wordDoc = new Document({
      creator: 'Proposal Generator Platform',
      title: proposal.projectTitle ?? 'Proposal',
      description: `Auto-generated proposal v${doc.versionNumber}`,
      styles: {
        default: {
          document: {
            run: { font: 'Calibri', size: 20 }
          }
        }
      },
      sections: [{
        properties: {
          page: {
            margin: { top: 1000, bottom: 1000, left: 1200, right: 1200 }
          }
        },
        children: sections
      }]
    });

    const blob = await Packer.toBlob(wordDoc);
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    const safeName = (proposal.projectTitle ?? 'Proposal').replace(/[^a-z0-9]/gi, '_');
    a.href     = url;
    a.download = `${safeName}_v${doc.versionNumber}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
