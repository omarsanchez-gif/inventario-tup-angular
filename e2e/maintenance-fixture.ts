import type { Firestore } from 'firebase-admin/firestore';

export async function seedMaintenance(db: Firestore) {
  const assigned = 'man-laptop',
    shared = 'man-lab',
    projector = 'man-proyector',
    archived = 'man-archivo';
  const area = 'man-area',
    otherArea = 'man-otra-area',
    computer = 'computadora-demo',
    other = 'man-otra-categoria';
  const pcModel = 'man-modelo-pc',
    projectorModel = 'man-modelo-proyector';
  const batch = db.batch();
  const refs: string[] = [];
  function create(path: string, data: Record<string, unknown>) {
    refs.push(path);
    batch.create(db.doc(path), data);
  }
  create('areas/' + area, { nombre: 'Laboratorio MAN', campusId: 'synthetic-campus' });
  create('areas/' + otherArea, { nombre: 'Otra área MAN', campusId: 'synthetic-campus' });
  create('categorias/' + computer, { nombre: 'Computadora', requiereResponsiva: false });
  create('categorias/' + other, { nombre: 'Proyector', requiereResponsiva: true });
  create('modelos_activos/' + pcModel, { nombre: 'Modelo MAN', categoriaId: computer });
  create('modelos_activos/' + projectorModel, { nombre: 'Proyector MAN', categoriaId: other });
  for (const id of [assigned, shared, projector, archived, 'man-otra', 'man-sin-modelo']) {
    create('activos/' + id, {
      nombre: id,
      placa: id,
      nombreClave: id,
      placaClave: id,
      areaId: id === 'man-otra' ? otherArea : area,
      modeloId:
        id === projector
          ? projectorModel
          : id === 'man-sin-modelo'
            ? 'man-modelo-ausente'
            : pcModel,
      tipoEstado: id === archived ? 'archived' : 'deployable',
      asignado: id === assigned,
      ...(id === assigned ? { custodiaId: 'man-entrega' } : {}),
    });
  }
  await batch.commit();
  return {
    assigned,
    shared,
    projector,
    archived,
    area,
    otherArea,
    computer,
    other,
    pcModel,
    async cleanup() {
      const clean = db.batch();
      for (const path of refs) clean.delete(db.doc(path));
      await clean.commit();
    },
  };
}

export async function seedMaintenanceOverview(db: Firestore) {
  const base = await seedMaintenance(db);
  const batch = db.batch();
  const added: string[] = [];
  function create(path: string, data: Record<string, unknown>) {
    batch.create(db.doc(path), data);
    added.push(path);
  }
  function visit(asset: string, area: string, fecha: string, target = asset) {
    batch.update(db.doc('activos/' + asset), { mantenimientoProgramadoId: 'visita-' + asset });
    create('mantenimientos/visita-' + asset, {
      activoId: target,
      areaId: area,
      fechaProgramada: fecha,
      estado: 'programada',
      version: 1,
    });
  }
  visit(base.assigned, base.area, '2026-01-01');
  visit(base.shared, base.area, '2026-01-02');
  visit('man-otra', base.otherArea, '2026-01-03');
  visit(base.archived, base.area, '2026-01-01');
  visit(base.projector, base.area, '2026-01-01');
  visit('man-sin-modelo', base.area, '2026-01-01', base.shared);
  create('activos/' + base.assigned + '/custodias/man-entrega', {
    nombre: 'Técnica de prueba',
    usuarioId: 'man-persona',
    fechaEntrega: new Date(),
  });
  for (let i = 0; i < 9; i++) {
    const id = 'man-fila-' + i;
    create('activos/' + id, {
      placa: id,
      nombre: 'Estación ' + i,
      areaId: base.area,
      modeloId: base.pcModel,
      tipoEstado: 'deployable',
      mantenimientoProgramadoId: 'visita-' + id,
    });
    create('mantenimientos/visita-' + id, {
      activoId: id,
      areaId: base.area,
      fechaProgramada: '2026-01-04',
      estado: 'programada',
      version: 1,
    });
  }
  await batch.commit();
  return {
    ...base,
    async cleanup() {
      const clear = db.batch();
      for (const path of added) clear.delete(db.doc(path));
      await clear.commit();
      await base.cleanup();
    },
  };
}
