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

const ink = '#162D46',
  accent = '#135A89',
  rule = '#91A7B9',
  tint = '#EDF4F9';
const left = 36,
  width = 540,
  right = left + width,
  bottom = 738,
  split = left + 344;
const clean = (value: string) => value.normalize('NFC').replace(/\s+/gu, ' ').trim();

export async function renderMaintenance(sheet: VisitSheet): Promise<Buffer> {
  const t = sheet.template;
  const doc = new PDFDocument({
    size: 'LETTER',
    margin: 0,
    bufferPages: true,
    autoFirstPage: false,
    info: { Title: clean(t.titulo) + ' · ' + sheet.placa, Author: clean(t.institucion) },
  });
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.once('end', () => resolve(Buffer.concat(chunks)));
    doc.once('error', reject);
  });
  let y = 0;
  function font(size: number, bold = false) {
    return doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(size);
  }
  function measure(value: string, w: number, size: number, bold = false) {
    return Math.ceil(font(size, bold).heightOfString(clean(value), { width: w, lineGap: 1 }));
  }
  function write(
    value: string,
    x: number,
    top: number,
    w: number,
    size = 10,
    bold = false,
    align: 'left' | 'center' | 'right' = 'left',
    color = ink,
  ) {
    font(size, bold).fillColor(color).text(clean(value), x, top, { width: w, align, lineGap: 1 });
  }
  function line(x: number, top: number, x2: number, y2 = top) {
    doc.lineWidth(0.65).strokeColor(rule).moveTo(x, top).lineTo(x2, y2).stroke();
  }
  function logo(data: string, x: number) {
    // Only normalized PNG bytes can reach PDFKit. Never pass a path or URL.
    if (!data) return;
    if (!/^data:image\/png;base64,[a-zA-Z0-9+/]+={0,2}$/u.test(data))
      throw new Error('Logotipo inválido');
    doc.image(Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'), x, 34, {
      fit: [94, 46],
      align: 'center',
      valign: 'center',
    });
  }
  function detail(label: string, value: string) {
    write(label, left + 10, y, 73, 9, true, 'left', accent);
    write(value, left + 86, y, width - 96, 10);
    y += Math.max(14, measure(value, width - 96, 10)) + 3;
  }
  function page() {
    doc.addPage();
    y = 36;
    logo(t.logoInstitucion, left);
    logo(t.logoUnidad, right - 94);
    for (const [label, size] of [
      [t.institucion, 13],
      [t.unidad, 10],
    ] as const) {
      write(label, left + 100, y, width - 200, size, true, 'center', accent);
      y += measure(label, width - 200, size, true) + 3;
    }
    y = Math.max(y + 7, 88);
    write(t.titulo, left, y, width, 16, true, 'center');
    y += measure(t.titulo, width, 16, true) + 12;
    const band = Math.max(27, measure('Placa  ·  ' + sheet.placa, 290, 10, true) + 14);
    doc.rect(left, y, width, band).fill(tint);
    write('Placa  ·  ' + sheet.placa, left + 10, y + 8, 290, 10, true);
    write(
      'Fecha programada  ·  ' + formatVisitDate(sheet.fecha),
      left + 308,
      y + 8,
      222,
      10,
      true,
      'right',
    );
    y += band + 9;
    if (sheet.franja) detail('Horario', sheet.franja.replace('-', ' – ') + ' (Cancún)');
    detail('Equipo', sheet.equipo || 'Sin nombre registrado');
    detail('Área', sheet.area);
    detail('Custodio', sheet.custodio || 'Sin custodio registrado');
    y += 5;
    line(left, y, right);
    y += 12;
  }
  function tableHead() {
    doc.rect(left, y, width, 24).fill(accent);
    write('Actividad', left + 10, y + 7, 310, 10, true, 'left', 'white');
    write('Observaciones', split + 10, y + 7, 170, 10, true, 'left', 'white');
    y += 24;
  }
  page();
  write('Fecha realizada', left, y, 112, 10, true);
  line(left + 91, y + 10, left + 230);
  y += 23;
  if (clean(t.instrucciones)) {
    write(t.instrucciones, left, y, width);
    y += measure(t.instrucciones, width, 10) + 10;
  }
  const legend = clean(t.constancia),
    foot = clean(t.pie);
  const signatureHeight =
    82 +
    Math.max(measure(t.firmaTecnico, 238, 10, true), measure(t.firmaUsuario, 238, 10, true)) +
    (legend ? measure(legend, width, 10) + 12 : 0) +
    (foot ? measure(foot, width, 9) + 14 : 0);
  const rows = t.actividades.map((row) => ({
    label: row.label,
    height: Math.max(32, measure(row.label, 301, 10) + 14),
  }));
  const extra = Math.min(
    8,
    Math.max(
      0,
      Math.floor(
        (bottom - y - 24 - signatureHeight - rows.reduce((sum, row) => sum + row.height, 0)) /
          rows.length,
      ),
    ),
  );
  for (const [index, row] of rows.entries()) {
    const h = row.height + extra;
    const first = index === 0;
    const last = index === rows.length - 1;
    if (y + h + (first ? 24 : 0) + (last ? signatureHeight : 0) > bottom) {
      page();
      tableHead();
    } else if (first) tableHead();
    write(String(index + 1).padStart(2, '0'), left + 7, y + 9, 22, 9, true, 'center', accent);
    write(row.label, left + 34, y + 8, 301, 10);
    for (const x of [left, split, right]) line(x, y, x, y + h);
    y += h;
    line(left, y, right);
  }
  if (y + signatureHeight > bottom) page();
  y += 16;
  if (legend) {
    write(legend, left, y, width);
    y += measure(legend, width, 10) + 12;
  }
  y += 52;
  for (const [label, x] of [
    [t.firmaTecnico, left + 12],
    [t.firmaUsuario, right - 250],
  ] as const) {
    line(x, y, x + 238);
    write(label, x, y + 9, 238, 10, true, 'center');
  }
  y +=
    Math.max(measure(t.firmaTecnico, 238, 10, true), measure(t.firmaUsuario, 238, 10, true)) + 22;
  if (foot) write(foot, left, y, width, 9, false, 'center');
  const { count } = doc.bufferedPageRange();
  for (let i = 0; i < count; i++) {
    doc.switchToPage(i);
    line(left, 751, right);
    write(
      sheet.version ? 'Plantilla · Versión ' + sheet.version : 'Plantilla · Versión inicial',
      left,
      760,
      320,
      9,
      false,
      'left',
      accent,
    );
    write('Página ' + (i + 1) + ' de ' + count, right - 160, 760, 160, 9, false, 'right', accent);
  }
  doc.end();
  return result;
}
