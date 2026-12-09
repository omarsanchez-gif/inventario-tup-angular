import type { Firestore } from 'firebase-admin/firestore';
import { newTemplate } from '../functions/src/responsiva-template';
export async function seedPdfTemplate(db: Firestore) {
  if (db.projectId !== 'demo-inventario-tup' || !process.env.FIRESTORE_EMULATOR_HOST)
    throw new Error('Se requiere el emulador.');
  const template = newTemplate();
  template.identidad.razonSocial = 'Institución de prueba';
  template.identidad.direccion = 'Dirección de ejemplo';
  template.otorgante = {
    id: 'r6-giver',
    nombre: 'María Otorgante',
    cargo: 'Coordinación',
    etiqueta: 'Otorgante',
  };
  template.vistoBueno = {
    id: 'r6-approval',
    nombre: 'José Aprobador',
    cargo: 'Dirección',
    etiqueta: 'Vo. Bo.',
  };
  template.serie = { prefijo: 'QA-', digitos: 3, corte: 232 };
  const paths = [
    'responsivas_configuracion/plantilla',
    'responsivas_configuracion/serie',
    'responsivas_plantillas/1',
    'usuarios/r6-giver',
    'usuarios/r6-approval',
  ];
  const batch = db.batch();
  batch.create(db.doc(paths[0]!), { version: 1, revision: 1 });
  batch.create(db.doc(paths[1]!), { ...template.serie, ultimoReservado: 232 });
  batch.create(db.doc(paths[2]!), { version: 1, plantilla: template });
  for (const p of [template.otorgante, template.vistoBueno])
    batch.create(db.doc('usuarios/' + p.id), { nombre: p.nombre, rol: 'usuario', activo: true });
  await batch.commit();
  return {
    template,
    async cleanup() {
      const batch = db.batch();
      for (const p of paths) batch.delete(db.doc(p));
      await batch.commit();
    },
  };
}
