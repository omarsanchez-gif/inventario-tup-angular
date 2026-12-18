import PDFDocument from 'pdfkit';
import { formatVisitDate, type VisitRow } from './maintenance-overview.js';
import type { MaintenanceTemplate } from './maintenance-template.js';

export type VisitSheet = Pick<
  VisitRow,
  'placa' | 'equipo' | 'area' | 'custodio' | 'fecha' | 'franja'
> & {
  version: number;
  template: MaintenanceTemplate;
};

const ink = '#111111',
  accent = '#104861',
  left = 85,
  width = 442,
  right = left + width,
  split = left + width / 2,
  bottom = 733,
  headHeight = 16,
  labelWidth = split - left - 29,
  labelSize = 9.3;
const clean = (value: string) => value.normalize('NFC').replace(/\s+/gu, ' ').trim();

export async function renderMaintenance(sheet: VisitSheet): Promise<Buffer> {
  const t = sheet.template;
  const doc = new PDFDocument({
    size: 'LETTER',
    margin: 0,
    bufferPages: true,
    autoFirstPage: false,
    info: { Title: clean(t.titulo) + ' · ' + sheet.placa },
  });
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.once('end', () => resolve(Buffer.concat(chunks)));
    doc.once('error', reject);
  });
  doc.font('Helvetica');
  let y = 0;
  function measure(value: string, w: number, size: number) {
    return Math.ceil(doc.fontSize(size).heightOfString(clean(value), { width: w, lineGap: 0.5 }));
  }
  function write(
    value: string,
    x: number,
    top: number,
    w: number,
    size = 11.5,
    align: 'left' | 'center' | 'right' = 'left',
    color = ink,
  ) {
    doc
      .fontSize(size)
      .fillColor(color)
      .text(clean(value), x, top, { width: w, align, lineGap: 0.5 });
  }
  function line(x: number, top: number, x2: number, y2 = top) {
    doc.lineWidth(0.5).strokeColor(ink).moveTo(x, top).lineTo(x2, y2).stroke();
  }
  function logo(data: string, x: number, align: 'left' | 'right') {
    // Only normalized PNG bytes can reach PDFKit. Never pass a path or URL.
    if (!data) return;
    if (!/^data:image\/png;base64,[a-zA-Z0-9+/]+={0,2}$/u.test(data))
      throw new Error('Logotipo inválido');
    doc.image(Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'), x, 38, {
      fit: [166, 100],
      align: align === 'right' ? 'right' : undefined,
      valign: 'center',
    });
  }
  function detail(label: string, value: string) {
    write(label, left + 5, y, 115);
    write(value, left + 131, y, width - 136);
    y += Math.max(16, measure(value, width - 136, 11.5) + 2);
  }
  function page() {
    doc.addPage();
    logo(t.logoInstitucion, 62, 'left');
    logo(t.logoUnidad, 378, 'right');
    y = t.logoInstitucion || t.logoUnidad ? 149 : 75;
    const plate = 'Placa: ' + sheet.placa;
    write(plate, left + 5, y, 210);
    write('Fecha programada: ' + formatVisitDate(sheet.fecha), split + 5, y, 211, 11.5, 'right');
    y += measure(plate, 210, 11.5) + 1;
    line(left, y, right);
    const top = y;
    y += 3;
    if (sheet.franja) detail('Horario', sheet.franja.replace('-', ' – ') + ' (Cancún)');
    detail('Equipo', sheet.equipo || 'Sin nombre registrado');
    detail('Área', sheet.area);
    detail('Custodio', sheet.custodio || 'Sin custodio registrado');
    line(left + 126, top, left + 126, y);
    y += 26;
  }
  function tableHead() {
    doc.rect(left, y, width, headHeight).fillAndStroke(accent, ink);
    write('Actividad', left + 5, y + 3, 210, 11, 'left', 'white');
    write('Observaciones', split + 5, y + 3, 210, 11, 'left', 'white');
    line(split, y, split, y + headHeight);
    y += headHeight;
  }
  page();
  write('Fecha realizada:', left, y, 87, 11);
  line(left + 87, y + 10, left + 203);
  y += 48;
  if (clean(t.instrucciones)) {
    write(t.instrucciones, left, y, width, 10);
    y += measure(t.instrucciones, width, 10) + 10;
  }

  const legend = clean(t.constancia),
    foot = clean(t.pie),
    signatureWidth = 158,
    labelsHeight = Math.max(
      measure(t.firmaTecnico, signatureWidth, 11),
      measure(t.firmaUsuario, signatureWidth, 11),
    ),
    legendHeight = legend ? measure(legend, width, 10) + 12 : 0,
    belowLine = 15 + labelsHeight + (foot ? measure(foot, width, 9) + 12 : 0),
    signatureHeight = legendHeight + 36 + belowLine;
  const rows = t.actividades.map((row) => ({
    label: row.label,
    height: Math.max(30, measure(row.label, labelWidth, labelSize) + 6),
  }));
  for (const [index, row] of rows.entries()) {
    const first = index === 0;
    const last = index === rows.length - 1;
    if (y + row.height + (first ? headHeight : 0) + (last ? signatureHeight : 0) > bottom) {
      page();
      tableHead();
    } else if (first) tableHead();
    write(String(index + 1).padStart(2, '0'), left + 5, y + 4, 17, 10);
    write(row.label, left + 23, y + 4, labelWidth, labelSize);
    for (const x of [left, split, right]) line(x, y, x, y + row.height);
    y += row.height;
    line(left, y, right);
  }
  if (y + signatureHeight > bottom) page();
  if (legend) {
    write(legend, left, y + 12, width, 10);
    y += legendHeight;
  }
  // Reserve handwriting space, reducing only the gap on pages with long text.
  y += Math.max(36, Math.min(87, bottom - y - belowLine));
  for (const [label, x, length] of [
    [t.firmaTecnico, left, 116],
    [t.firmaUsuario, right - signatureWidth, 128],
  ] as const) {
    const center = x + signatureWidth / 2;
    line(center - length / 2, y, center + length / 2);
    write(label, x, y + 15, signatureWidth, 11, 'center');
  }
  y += labelsHeight + 27;
  if (foot) write(foot, left, y, width, 9, 'center');
  const { count } = doc.bufferedPageRange();
  for (let i = 0; count > 1 && i < count; i++) {
    doc.switchToPage(i);
    write(
      sheet.version ? 'Plantilla · Versión ' + sheet.version : 'Plantilla · Versión inicial',
      left,
      753,
      270,
      9,
    );
    write('Página ' + (i + 1) + ' de ' + count, right - 160, 753, 160, 9, 'right');
  }
  doc.end();
  return result;
}
