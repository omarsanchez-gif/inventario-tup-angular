import sharp from 'sharp';
import PDFDocument from 'pdfkit';
import { blockKeys, type Template } from './responsiva-template.js';
import { documentVariables, type DocumentSnapshotData } from './responsiva-document.js';

type Align = 'left' | 'center' | 'right' | 'justify';
export async function renderResponsiva(
  template: Template,
  data: DocumentSnapshotData,
  folio: string,
  picture: string,
): Promise<Buffer> {
  const design = template.diseno,
    identity = template.identidad,
    form = data.formulario,
    delivery = data.entrega;
  const margin = (design.margen * 72) / 25.4;
  const doc = new PDFDocument({
    size: 'LETTER',
    margin,
    info: { Title: 'Responsiva ' + folio, Author: identity.institucion },
  });
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (part: Buffer) => chunks.push(part));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));
  });
  const width = doc.page.width - 2 * margin,
    gap = design.espaciado;
  const serif = ['Georgia', 'Times New Roman'].includes(design.fuente);
  const font = (bold = false, italic = false) =>
    doc.font(
      serif
        ? bold
          ? italic
            ? 'Times-BoldItalic'
            : 'Times-Bold'
          : italic
            ? 'Times-Italic'
            : 'Times-Roman'
        : bold
          ? italic
            ? 'Helvetica-BoldOblique'
            : 'Helvetica-Bold'
          : italic
            ? 'Helvetica-Oblique'
            : 'Helvetica',
    );
  const ensure = (height: number) => {
    if (doc.y + height > doc.page.height - margin && doc.y > margin) doc.addPage();
  };
  function paragraph(text: string, align: Align = 'left', bold = false) {
    font(bold).text(text, margin, doc.y, { width, align });
  }
  async function figure(bytes: string, percent: number, align: string, maxHeight: number) {
    const image = Buffer.from(bytes, 'base64'),
      size = (width * percent) / 100;
    const { width: iw = 1, height: ih = 1 } = await sharp(image).metadata();
    const factor = Math.min(size / iw, maxHeight / ih);
    const w = iw * factor,
      h = ih * factor;
    ensure(h);
    const y = doc.y;
    doc.image(
      image,
      margin + (align === 'left' ? 0 : align === 'right' ? width - w : (width - w) / 2),
      y,
      { width: w, height: h },
    );
    doc.y = y + h + gap;
  }
  const vars = documentVariables(data, template);
  function rich(text: string, align: Align) {
    for (const line of text.split('\n')) {
      const parts = (
        line.replace(/^- /u, '• ').match(/\*\*[^*]+\*\*|_[^_]+_|[^*_]+|[*_]/gu) ?? ['']
      ).map((token) => {
        const bold = token.startsWith('**') && token.endsWith('**') && token.length > 4;
        const italic = token.startsWith('_') && token.endsWith('_') && token.length > 2;
        const raw = bold ? token.slice(2, -2) : italic ? token.slice(1, -1) : token;
        return {
          bold,
          italic,
          text: raw.replace(/\{\{(\w+)\}\}/gu, (_, k: keyof typeof vars) => vars[k] ?? ''),
        };
      });
      if (parts.length > 1 && (align === 'center' || align === 'right')) {
        // Measure the styled words together so mixed bold/italic lines align as a unit.
        let lineWidth = 0;
        const chunks: typeof parts = [];
        const flush = () => {
          while (chunks.length && !chunks.at(-1)!.text.trim()) {
            const tail = chunks.pop()!;
            lineWidth -= font(tail.bold, tail.italic).widthOfString(tail.text);
          }
          if (!chunks.length) return;
          ensure(design.puntos * 1.4);
          let x = margin + (align === 'right' ? width - lineWidth : (width - lineWidth) / 2);
          const y = doc.y;
          for (const chunk of chunks) {
            font(chunk.bold, chunk.italic).text(chunk.text, x, y, { lineBreak: false });
            x += doc.widthOfString(chunk.text);
          }
          doc.y = y + doc.currentLineHeight(true);
          doc.x = margin;
          chunks.length = 0;
          lineWidth = 0;
        };
        for (const part of parts) {
          for (const word of part.text.match(/\s+|\S+/gu) ?? []) {
            let measured = font(part.bold, part.italic).widthOfString(word);
            if (chunks.length && lineWidth + measured > width) flush();
            if (!chunks.length && !word.trim()) continue;
            if (measured > width) {
              for (const letter of word) {
                measured = font(part.bold, part.italic).widthOfString(letter);
                if (lineWidth + measured > width) flush();
                chunks.push({ ...part, text: letter });
                lineWidth += measured;
              }
            } else {
              chunks.push({ ...part, text: word });
              lineWidth += measured;
            }
          }
        }
        flush();
      } else {
        doc.x = margin;
        parts.forEach((p, i) =>
          font(p.bold, p.italic).text(p.text, { width, align, continued: i < parts.length - 1 }),
        );
      }
      doc.x = margin;
    }
  }
  async function facts() {
    const entries = [
      ['Equipo / Herramienta', form.clase],
      ['Tipo', delivery.categoria],
      ['Placa', delivery.placa],
      ['Nombre del activo', delivery.activo],
      ['Marca', delivery.marca || 'Sin registrar'],
      ['Estado físico', form.estadoFisico],
      ['Modelo', delivery.modelo],
      ['Área de entrega', [delivery.campus, delivery.area].filter(Boolean).join(' · ')],
    ];
    if (template.mostrar.serie)
      entries.push(['Número de serie', delivery.serie || 'Sin registrar']);
    if (template.mostrar.valor)
      entries.push([data.origenValor ? 'Precio de compra' : 'Valor', vars.valor]);
    const col = (width - 14) / 2;
    for (let i = 0; i < entries.length; i += 2) {
      const cells = entries.slice(i, i + 2).map(([k, v]) => k + ': ' + v);
      font();
      const h = Math.max(...cells.map((v) => doc.heightOfString(v, { width: col })));
      ensure(h);
      const y = doc.y;
      cells.forEach((v, j) => doc.text(v, margin + j * (col + 14), y, { width: col }));
      doc.y = y + h + 2;
      doc.x = margin;
    }
    if (template.mostrar.accesorios) paragraph('Accesorios: ' + form.accesorios);
    doc.y += gap;
    if (template.mostrar.imagen) {
      if (picture) await figure(picture, design.anchoImagen, 'center', 125);
      else paragraph('Sin imagen', 'center');
    }
  }
  function signatures() {
    const names = [
      [delivery.receptor, template.receptor],
      [data.otorgante, form.cargoOtorgante, template.otorgante.etiqueta],
      [data.vistoBueno, form.cargoVistoBueno, template.vistoBueno.etiqueta],
    ].map((lines) => lines.join('\n'));
    const stacked = design.firmas === 'filas',
      col = stacked ? width : (width - 24) / 3;
    font(true);
    const heights = names.map(
      (name) => 24 + doc.heightOfString(name, { width: col, align: 'center' }),
    );
    ensure(stacked ? heights.reduce((a, b) => a + b, 0) : Math.max(...heights));
    let y = doc.y;
    names.forEach((name, i) => {
      const x = margin + (stacked ? 0 : i * (col + 12));
      doc
        .moveTo(x + 3, y + 17)
        .lineTo(x + col - 3, y + 17)
        .lineWidth(0.6)
        .stroke();
      doc.text(name, x, y + 21, { width: col, align: 'center' });
      if (stacked) y += heights[i]!;
    });
    if (!stacked) y += Math.max(...heights);
    doc.y = y;
    doc.x = margin;
    font();
  }
  font().fontSize(design.puntos);
  if (template.logo)
    await figure(template.logo.split(',')[1]!, design.anchoLogo, design.alineacionLogo, 80);
  paragraph('Folio ' + folio, 'right', true);
  paragraph(identity.ciudad + ', ' + identity.estado + '\n' + vars.fechaEntrega, 'right');
  doc.y += gap;
  paragraph(identity.institucion, 'left', true);
  paragraph(identity.razonSocial + '\n' + identity.direccion);
  for (const key of blockKeys) {
    const block = template.textos[key];
    if (key === 'observaciones' && !template.mostrar.observaciones) continue;
    if (block.texto.trim()) {
      ensure(gap + design.puntos * 1.3);
      doc.y += gap;
      doc.x = margin;
      rich(block.texto, block.alineacion as Align);
    }
    if (key === 'descripcion') await facts();
    if (key === 'observaciones' && form.observaciones)
      paragraph('Observaciones: ' + form.observaciones);
    if (key === 'despedida') signatures();
  }
  doc.end();
  return result;
}
