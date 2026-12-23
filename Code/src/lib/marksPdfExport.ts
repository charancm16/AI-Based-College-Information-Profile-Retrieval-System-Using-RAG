/**
 * Lightweight, zero-dependency vector PDF 1.4 generator for HTET Semester Marks Statements.
 * Produces a standard A4 PDF with embedded Type1 Helvetica/Courier fonts and exact xref offsets.
 */

export interface PdfSubjectRow {
  code: string;
  name: string;
  category: string;
  marks: number;
  needsReview?: boolean;
}

export interface SemesterMarksPdfInput {
  studentName: string;
  rollNumber: string;
  branch: 'CSE' | 'ECE';
  semester: number;
  semesterTotal: number;
  maxMarks: number;
  semesterPercentage: number;
  result: string;
  overallCgpa: number;
  overallPercentage: number;
  overallGrade: string;
  subjects: PdfSubjectRow[];
}

function escapePdfText(input: string): string {
  // Replace non-ASCII dashes/bullets with ASCII equivalents for standard WinAnsiEncoding
  const normalized = input
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/[^\x20-\x7E]/g, ' ');
  return normalized.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars - 3) + '...';
}

export function buildSemesterMarksPdfBlob(data: SemesterMarksPdfInput): Blob {
  // A4 portrait in points: 595.28 x 841.89
  const ops: string[] = [];

  const text = (font: 'F1' | 'F2' | 'F3', size: number, x: number, y: number, value: string) => {
    ops.push(`BT /${font} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escapePdfText(value)}) Tj ET`);
  };

  const rect = (x: number, y: number, w: number, h: number, fillRgb?: [number, number, number], strokeRgb?: [number, number, number]) => {
    if (fillRgb) {
      ops.push(`${fillRgb[0].toFixed(3)} ${fillRgb[1].toFixed(3)} ${fillRgb[2].toFixed(3)} rg`);
    }
    if (strokeRgb) {
      ops.push(`${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG`);
    }
    ops.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${fillRgb && strokeRgb ? 'B' : fillRgb ? 'f' : 'S'}`);
  };

  const line = (x1: number, y1: number, x2: number, y2: number, strokeRgb: [number, number, number] = [0.886, 0.91, 0.941]) => {
    ops.push(`0.75 w ${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  };

  // Top Indigo Banner
  rect(40, 742, 515, 60, [0.31, 0.275, 0.898]);
  ops.push('1 1 1 rg');
  text('F2', 15, 56, 779, 'HIGH TECH ENGINEERING AND TECHNOLOGY');
  text('F1', 10, 56, 761, `2020-2024 Batch  |  ${data.branch} Department  |  Semester ${data.semester} Marks Statement`);

  // Student Info Box
  rect(40, 668, 515, 62, [0.973, 0.98, 0.988], [0.886, 0.91, 0.941]);
  ops.push('0.059 0.09 0.165 rg');
  text('F2', 12, 56, 708, data.studentName);
  ops.push('0.278 0.333 0.412 rg');
  text('F1', 9.5, 56, 691, `Roll Number: ${data.rollNumber}    |    Branch: ${data.branch}    |    Semester: ${data.semester}`);
  text('F1', 9.5, 56, 677, `Overall CGPA: ${data.overallCgpa.toFixed(2)}    |    Overall %: ${data.overallPercentage.toFixed(2)}%    |    Grade: ${data.overallGrade}`);

  // Semester Summary Strip
  rect(40, 616, 165, 40, [0.933, 0.949, 1.0], [0.78, 0.824, 0.996]);
  rect(215, 616, 165, 40, [0.973, 0.98, 0.988], [0.886, 0.91, 0.941]);
  const isPass = data.result === 'PASS';
  rect(
    390,
    616,
    165,
    40,
    isPass ? [0.925, 0.992, 0.961] : [0.996, 0.949, 0.949],
    isPass ? [0.655, 0.953, 0.816] : [0.996, 0.792, 0.792]
  );

  ops.push('0.278 0.333 0.412 rg');
  text('F1', 8.5, 52, 642, `SEMESTER ${data.semester} TOTAL`);
  text('F1', 8.5, 227, 642, 'SEMESTER PERCENTAGE');
  text('F1', 8.5, 402, 642, 'SEMESTER RESULT');

  ops.push('0.059 0.09 0.165 rg');
  text('F2', 12, 52, 625, `${data.semesterTotal} / ${data.maxMarks}`);
  text('F2', 12, 227, 625, `${data.semesterPercentage.toFixed(2)}%`);
  if (isPass) {
    ops.push('0.024 0.373 0.275 rg');
  } else {
    ops.push('0.6 0.106 0.106 rg');
  }
  text('F2', 12, 402, 625, data.result);

  // Table Header
  let y = 576;
  rect(40, y, 515, 24, [0.945, 0.961, 0.976], [0.886, 0.91, 0.941]);
  ops.push('0.278 0.333 0.412 rg');
  text('F2', 8.5, 50, y + 8, 'CODE');
  text('F2', 8.5, 112, y + 8, 'SUBJECT NAME');
  text('F2', 8.5, 388, y + 8, 'CATEGORY');
  text('F2', 8.5, 488, y + 8, 'MARKS / 100');

  // Table Rows
  const rowH = 26;
  data.subjects.forEach((subj, idx) => {
    y -= rowH;
    if (idx % 2 === 1) {
      rect(40, y, 515, rowH, [0.984, 0.988, 0.996]);
    }
    line(40, y, 555, y);

    ops.push('0.059 0.09 0.165 rg');
    text('F3', 9, 50, y + 9, subj.code);
    const label = subj.needsReview ? `${subj.name} [Review]` : subj.name;
    text('F1', 9.5, 112, y + 9, truncateText(label, 48));
    ops.push('0.278 0.333 0.412 rg');
    text('F1', 9, 388, y + 9, truncateText(subj.category, 16));
    ops.push('0.059 0.09 0.165 rg');
    text('F3', 9.5, 496, y + 9, `${subj.marks} / 100`);
  });

  // Outer table border
  const tableTop = 600;
  const tableBottom = y;
  rect(40, tableBottom, 515, tableTop - tableBottom, undefined, [0.886, 0.91, 0.941]);

  // Footer
  ops.push('0.392 0.455 0.545 rg');
  text('F1', 8, 40, 42, 'Generated from HTET Student Portal (2020-2024 Batch)  |  Internal 30 + External 70 = 100 Marks per Subject');

  const contentStream = ops.join('\n');
  const encoder = new TextEncoder();
  const contentByteLen = encoder.encode(contentStream).length;

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    '6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\nendobj\n',
    `7 0 obj\n<< /Length ${contentByteLen} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
  ];

  const header = '%PDF-1.4\n';
  let offset = encoder.encode(header).length;
  const offsets: number[] = [];

  for (const obj of objects) {
    offsets.push(offset);
    offset += encoder.encode(obj).length;
  }

  const xrefOffset = offset;
  const xrefLines = [
    `xref\n0 ${objects.length + 1}\n`,
    '0000000000 65535 f \n',
    ...offsets.map((off) => `${String(off).padStart(10, '0')} 00000 n \n`),
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  ];

  const fullPdf = header + objects.join('') + xrefLines.join('');
  return new Blob([fullPdf], { type: 'application/pdf' });
}

export function downloadSemesterMarksPdf(data: SemesterMarksPdfInput): void {
  const blob = buildSemesterMarksPdfBlob(data);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${data.rollNumber}_Semester_${data.semester}_Marks.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
