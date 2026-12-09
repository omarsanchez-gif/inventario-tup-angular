import sharp from 'sharp';
import PDFDocument from 'pdfkit';
import { blockKeys, paperSpacing, type Template } from './responsiva-template.js';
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
    if (doc.y + height > doc.page.height - doc.page.margins.bottom && doc.y > margin) doc.addPage();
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
  function closing() {
    const stacked = design.firmas === 'filas';
    const col = stacked ? width : (width - 24) / 3;
    const options = { width: col, align: 'center' as const };
    const signatures = [
      [delivery.receptor, template.receptor],
      [data.otorgante, form.cargoOtorgante, template.otorgante.etiqueta],
      [data.vistoBueno, form.cargoVistoBueno, template.vistoBueno.etiqueta],
    ].map((fields) => {
      const lines = fields.filter(Boolean).map((text, i) => ({
        text,
        bold: i === 0,
        height: font(i === 0).heightOfString(text, options),
      }));
      const height =
        paperSpacing.handwriting +
        paperSpacing.afterRule +
        lines.reduce((total, line) => total + line.height, 0) +
        Math.max(0, lines.length - 1) * paperSpacing.betweenLines;
      return { lines, height };
    });
    const heights = signatures.map((s) => s.height);
    const total = stacked ? heights.reduce((a, b) => a + b, 0) : Math.max(...heights);
    const farewell = template.textos.despedida;
    const fitsPage = total + gap + design.puntos * 1.4 < doc.page.height - 2 * margin;
    if (farewell.texto.trim()) {
      // Let PDFKit wrap the farewell with space reserved for the signatures on its final page.
      const reserve = () => {
        doc.page.margins.bottom = margin + (fitsPage ? total : 0);
      };
      reserve();
      doc.on('pageAdded', reserve);
      try {
        ensure(gap + design.puntos * 1.4);
        doc.y += gap;
        rich(farewell.texto, farewell.alineacion as Align);
      } finally {
        doc.off('pageAdded', reserve);
        doc.page.margins.bottom = margin;
      }
    }
    if (fitsPage || !stacked) ensure(total);
    const top = doc.y;
    signatures.forEach(({ lines, height }, i) => {
      if (stacked) ensure(height);
      const x = margin + (stacked ? 0 : i * (col + 12));
      const ruleY = (stacked ? doc.y : top) + paperSpacing.handwriting;
      doc
        .moveTo(x + 3, ruleY)
        .lineTo(x + col - 3, ruleY)
        .lineWidth(0.6)
        .stroke();
      let lineY = ruleY + paperSpacing.afterRule;
      for (const line of lines) {
        font(line.bold).text(line.text, x, lineY, options);
        lineY += line.height + paperSpacing.betweenLines;
      }
      doc.y = lineY - paperSpacing.betweenLines;
    });
    if (!stacked) doc.y = top + total;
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
  let afterTitle = false;
  for (const key of blockKeys) {
    const block = template.textos[key];
    if (key === 'observaciones' && !template.mostrar.observaciones) continue;
    if (key === 'despedida') {
      closing();
      continue;
    }
    if (block.texto.trim()) {
      const spacing =
        key === 'encabezado'
          ? Math.max(gap, paperSpacing.beforeTitle)
          : afterTitle
            ? Math.max(gap, paperSpacing.afterTitle)
            : gap;
      ensure(spacing + design.puntos * 1.3);
      doc.y += spacing;
      afterTitle = key === 'encabezado';
      doc.x = margin;
      rich(block.texto, block.alineacion as Align);
    }
    if (key === 'descripcion') await facts();
    if (key === 'observaciones' && form.observaciones)
      paragraph('Observaciones: ' + form.observaciones);
  }
  doc.end();
  return result;
}
