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
