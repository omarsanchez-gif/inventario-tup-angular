import { createHash, randomUUID } from 'node:crypto';
import { Timestamp, type Firestore } from 'firebase-admin/firestore';

// Solo para las suites contra Emulator Suite. Las custodias comparten fecha para probar el desempate.
export async function seedPending(
  db: Firestore,
  delivery = Timestamp.fromDate(new Date('2026-12-08T04:30:00Z')),
  returnInBrowser = false,
) {
  if (db.projectId !== 'demo-inventario-tup' || !process.env.FIRESTORE_EMULATOR_HOST)
    throw new Error('Se requiere el emulador');
  const a = 'r4-a',
    b = 'r4-b',
    model = 'r4-model',
    category = 'r4-cat';
  const batch = db.batch(),
    paths: string[] = [];
  function put(path: string, data: object) {
    paths.push(path);
    batch.set(db.doc(path), data);
  }
  for (const area of [a, b])
    put('areas/' + area, { nombre: area, campusId: 'r4-campus', activo: true });
  put('campus/r4-campus', { nombre: 'Campus QA', codigo: 'R4', activo: true });
  put('fabricantes/r4-brand', { nombre: 'Marca Ñandú' });
  put('modelos_activos/' + model, {
    nombre: 'Modelo cuatro',
    fabricanteId: 'r4-brand',
    categoriaId: category,
  });
  put('categorias/' + category, { nombre: 'Computación', requiereResponsiva: true });
  const ids: string[] = [];
  for (let i = 0; i < 16; i++) {
    const asset = 'r4-asset-' + i,
      custody = randomUUID(),
      area = i === 11 ? b : a;
    const id = createHash('sha256')
      .update(JSON.stringify([asset, custody]))
      .digest('hex');
    ids.push(id);
    const placa = 'R4-' + String(i).padStart(2, '0');
    put('activos/' + asset, {
      placa,
      placaClave: placa.toLowerCase(),
      nombre: 'Equipo ' + i,
      nombreClave: 'equipo ' + i,
      numeroSerie: 'SER-' + i,
      areaId: i === 10 ? b : area,
      modeloId: model,
      tipoEstado: 'deployable',
      estado: 'Utilizable',
      asignado: i !== 14 && (i !== 15 || returnInBrowser),
      custodiaId: i === 14 || (i === 15 && !returnInBrowser) ? null : custody,
      notas: 'privadas',
      responsableNombre: 'Persona QA',
    });
    if (i === 14) continue;
    const required = i !== 12 && i !== 13;
    const common = {
      usuarioId: 'r4-person',
      fechaEntrega: delivery,
      ...(i !== 13 ? { requiereResponsiva: required } : {}),
    };
    put('activos/' + asset + '/custodias/' + custody, {
      ...common,
      areaEntrega: area,
      areaNombre: area,
      campusCodigo: 'R4',
      categoriaId: i === 11 ? 'r4-oculta' : category,
      categoriaNombre: i === 11 ? 'Exclusiva' : 'Computación',
      nombre: i === 11 ? 'Restringida' : 'Persona QA',
      modeloId: model,
      modeloNombre: 'Modelo cuatro',
      responsivaId: required ? id : null,
      ...(i === 15 && !returnInBrowser ? { fechaDevolucion: Timestamp.now() } : {}),
    });
    if (required)
      put('responsivas/' + id, {
        ...common,
        activoId: asset,
        custodiaId: custody,
        areaId: area,
        estado: 'pendiente',
        emisionVigenteId: null,
        version: 1,
      });
  }
  await batch.commit();
  return {
    a,
    b,
    ids,
    category,
    async cleanup() {
      const remove = db.batch();
      if (returnInBrowser) {
        const requests = await db.collection('activos/r4-asset-15/operaciones_custodia').get();
        for (const request of requests.docs) remove.delete(request.ref);
      }
      for (const path of paths) remove.delete(db.doc(path));
      await remove.commit();
    },
  };
}
