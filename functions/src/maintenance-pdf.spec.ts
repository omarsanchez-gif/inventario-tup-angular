import { inflateSync } from 'node:zlib';
import { describe, it, expect } from 'vitest';
import { initialTemplate } from './maintenance-template.js';
import { renderMaintenance, type VisitSheet } from './maintenance-pdf.js';

function fixture(): VisitSheet {
  return {
    version: 0,
    placa: 'QA-MAN7',
    equipo: 'Computadora de prueba',
    area: 'Laboratorio',
    custodio: null,
    fecha: '2026-12-18',
    template: initialTemplate(),
  };
}

// Inspect the text operators in PDFKit's compressed Helvetica page streams.
function textPages(data: Buffer) {
  const file = data.toString('latin1');
  expect(file.startsWith('%PDF-')).toBe(true);
  expect(file.trim().endsWith('%%EOF')).toBe(true);
  const streams = [...file.matchAll(/\nstream\n([\s\S]*?)\nendstream/gu)];
  return streams.map((match) => {
    const text = inflateSync(Buffer.from(match[1], 'latin1')).toString('latin1');
    return [...text.matchAll(/<([\da-f]+)>/giu)]
      .map((m) => Buffer.from(m[1], 'hex').toString('latin1'))
      .join('')
      .replace(/\s+/gu, '');
  });
}
describe('Hoja de mantenimiento', () => {
  it('MAN-018 displays only the booked interval in local time when present', async () => {
    const [page] = textPages(await renderMaintenance({ ...fixture(), franja: '09:00-10:00' }));
    expect(page).toMatch(/Horario.*09:00.*10:00.*Cancún/u);
    expect(textPages(await renderMaintenance(fixture()))[0]).not.toContain('Horario');
  });
  it('MAN-016 keeps the initial list on a single sheet and separates the scheduled date from manual fields', async () => {
    const sheet = fixture();
    const pages = textPages(await renderMaintenance(sheet));
    expect(pages).toHaveLength(1);
    for (const value of [
      'QA-MAN7',
      'Fecha programada',
      '18/12/2026',
      'Fecha realizada',
      'Sin custodio registrado',
      'Observaciones',
      'Firma del responsable',
      'Firma del administrativo',
      ...sheet.template.actividades.map((r) => r.label),
    ])
      expect(pages[0]).toContain(value.replace(/\s+/gu, ''));
    expect(pages[0]).not.toMatch(/Pendiente|Realizada|Noaplica/u);
  });
  it('MAN-016 prints all rows in order, repeats headings, and keeps customized signatures together', async () => {
    const sheet = fixture();
    sheet.version = 4;
    sheet.custodio = 'Persona de prueba';
    Object.assign(sheet.template, {
      titulo: 'Hoja de prueba',
      firmaTecnico: 'Firma técnica',
      firmaUsuario: 'Acuse de recibo',
      pie: 'Documento de ejemplo',
      constancia: 'Constancia de recepción',
      instrucciones: 'Use este formato',
    });
    sheet.template.actividades = Array.from({ length: 30 }, (_, i) => ({
      id: String(i),
      label:
        'Prueba-' + i + ' ' + 'Revisar el funcionamiento diario. '.repeat(6) + 'Fin-' + i + '.',
    }));
    const pages = textPages(await renderMaintenance(sheet));
    expect(pages.length).toBeGreaterThan(1);
    const all = pages.join('|');
    let previous = -1;
    for (const row of sheet.template.actividades) {
      const text = row.label.replace(/\s+/gu, '');
      expect(all.indexOf(text)).toBeGreaterThan(previous);
      expect(all.split(text)).toHaveLength(2);
      previous = all.indexOf(text);
    }
    for (const [i, page] of pages.entries()) {
      expect(page).toContain('Página' + (i + 1) + 'de' + pages.length);
      for (const text of [
        'QA-MAN7',
        'Hoja de prueba',
        'Persona de prueba',
        'Actividad',
        'Observaciones',
        'Versión 4',
      ])
        expect(page).toContain(text.replace(/ /gu, ''));
    }
    expect(pages[0]).toContain('Useesteformato');
    for (const text of [
      'Firmatécnica',
      'Acusederecibo',
      'Constanciaderecepción',
      'Documentodeejemplo',
    ]) {
      expect(pages.at(-1)).toContain(text);
      expect(all.split(text)).toHaveLength(2);
    }
  });
  it('MAN-016 refuses non-image logo sources', async () => {
    const sheet = fixture();
    sheet.template.logoInstitucion = 'archivo.png';
    await expect(renderMaintenance(sheet)).rejects.toThrow('Logotipo');
  });
});
