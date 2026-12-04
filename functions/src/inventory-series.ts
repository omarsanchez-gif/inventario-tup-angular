import { type Firestore } from 'firebase-admin/firestore';
import { normalizeInventoryKey } from './inventory-scope.js';

export const seriesPath = 'inventario_configuracion/serie_placas';

function splitPlate(value: unknown) {
  if (
    typeof value !== 'string' ||
    value !== value.trim() ||
    value.length > 120 ||
    /[\p{Cc}\p{Cf}]/u.test(value)
  )
    return null;
  const match = /^(.*?)([0-9]+)$/u.exec(value);
  return match ? { prefix: match[1]!, digits: match[2]! } : null;
}

export function nextPlate(last: unknown): string {
  const parts = splitPlate(last);
  if (!parts) throw new Error('La última placa requiere un sufijo numérico válido.');
  const value =
    parts.prefix + (BigInt(parts.digits) + 1n).toString().padStart(parts.digits.length, '0');
  if (value.length > 120) throw new Error('La serie supera la longitud admitida.');
  return value;
}

function checkUpperBound(last: string, plates: readonly unknown[]) {
  const base = splitPlate(last)!;
  for (const plate of plates) {
    const parsed = splitPlate(typeof plate === 'string' ? plate.trim().normalize('NFKC') : plate);
    if (
      parsed &&
      normalizeInventoryKey(parsed.prefix) === normalizeInventoryKey(base.prefix) &&
      BigInt(parsed.digits) > BigInt(base.digits)
    )
      throw new Error('Hay una placa de esta serie posterior al corte. Concilie la numeración.');
  }
}

export function validateCutover(raw: unknown) {
  if (!raw || typeof raw !== 'object') throw new Error('El corte debe ser un objeto.');
  const { lote, ultimaPlaca, placas } = raw as Record<string, unknown>;
  if (
    typeof lote !== 'string' ||
    !lote.trim() ||
    lote.length > 150 ||
    typeof ultimaPlaca !== 'string' ||
    !Array.isArray(placas) ||
    placas.some((p: unknown) => typeof p !== 'string' && p !== null) ||
    !placas.includes(ultimaPlaca)
  )
    throw new Error('Se requieren lote, última placa y una extracción que incluya esa placa.');
  nextPlate(ultimaPlaca);
  checkUpperBound(ultimaPlaca, placas);
  return { lote: lote.trim(), placaCorte: ultimaPlaca };
}

export function initializePlateSeries(db: Firestore, raw: unknown) {
  const cut = validateCutover(raw);
  return db.runTransaction(async (tx) => {
    const ref = db.doc(seriesPath);
    const existing = await tx.get(ref);
    if (existing.exists) {
      if (existing.get('lote') !== cut.lote || existing.get('placaCorte') !== cut.placaCorte)
        throw new Error('Ya existe otro corte de placas.');
      nextPlate(existing.get('ultimaPlaca'));
      return;
    }
    const assets = await tx.get(db.collection('activos').select('placa'));
    checkUpperBound(
      cut.placaCorte,
      assets.docs.map((doc) => doc.get('placa')),
    );
    tx.create(ref, { ...cut, ultimaPlaca: cut.placaCorte });
  });
}
