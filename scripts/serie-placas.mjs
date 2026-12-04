import { readFile } from 'node:fs/promises';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import {
  initializePlateSeries,
  nextPlate,
  validateCutover,
} from '../functions/lib/inventory-series.js';

const [file, mode, project, ...extra] = process.argv.slice(2);
if (
  !file ||
  extra.length ||
  (mode && (mode !== '--activar' || !['inventario-stg', 'demo-inventario-tup'].includes(project)))
) {
  throw new Error('Uso: node scripts/serie-placas.mjs corte.json [--activar proyecto]');
}
const raw = JSON.parse(await readFile(file, 'utf8'));
const cut = validateCutover(raw);
if (mode) {
  if ((project === 'demo-inventario-tup') !== Boolean(process.env.FIRESTORE_EMULATOR_HOST))
    throw new Error('El destino y el entorno de emuladores deben coincidir.');
  await initializePlateSeries(getFirestore(initializeApp({ projectId: project })), raw);
  console.log('Corte confirmado. Las altas siguientes usan la serie institucional.');
} else {
  console.log('Corte válido. Primera placa prevista: ' + nextPlate(cut.placaCorte));
}
