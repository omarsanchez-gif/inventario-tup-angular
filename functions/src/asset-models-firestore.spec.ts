import { inventoryCursorKey } from './inventory-page-cache.js';
import { consultInventory } from './inventory-query.js';
import { deleteApp, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { inventoryModels } from './inventory-create.js';
import { listAssetModels, normalizeAssetModelText } from './admin-asset-models.js';
import { normalizeCategoryName } from './admin-categories.js';
import { normalizeManufacturerName } from './admin-manufacturers.js';
import { createAdminAssetModelsRepository } from './firestore-asset-models.repository.js';
import { createAdminCategoriesRepository } from './firestore-categories.repository.js';
import { createAdminManufacturersRepository } from './firestore-manufacturers.repository.js';

const emulatorHost = process.env['FIRESTORE_EMULATOR_HOST'];
const storageHost = process.env['FIREBASE_STORAGE_EMULATOR_HOST'];
const projectId = 'demo-inventario-tup';
const emulatorSuite = emulatorHost ? describe : describe.skip;

emulatorSuite('asset models repositories and rules', () => {
  const app =
    getApps().find((candidate) => candidate.name === 'asset-models-firestore-test') ??
    initializeApp(
      { projectId, storageBucket: `${projectId}.appspot.com` },
      'asset-models-firestore-test',
    );
  const firestore = getFirestore(app);
  const models = createAdminAssetModelsRepository(firestore);
  const categories = createAdminCategoriesRepository(firestore);
  const manufacturers = createAdminManufacturersRepository(firestore);
  const adminUid = 'asset-model-admin';
  let categoryId = '';
  let manufacturerId = '';

  async function clearFirestore(): Promise<void> {
    await fetch(
      `http://${emulatorHost}/emulator/v1/projects/${projectId}/databases/(default)/documents`,
      { method: 'DELETE' },
    );
  }

  beforeAll(async () => {
    await clearFirestore();
    await firestore.collection('usuarios').doc('admin').set({
      uid: adminUid,
      nombre: 'Admin de prueba',
      correo: 'admin@tecplayacar.edu.mx',
      rol: 'admin',
      activo: true,
      fechaCreacion: new Date(),
      ultimoAcceso: null,
    });
    categoryId = await categories.create(adminUid, {
      nombre: 'Laptops',
      nombreNormalizado: normalizeCategoryName('Laptops'),
      notas: null,
    });
    manufacturerId = await manufacturers.create(adminUid, {
      nombre: 'Dell',
      nombreNormalizado: normalizeManufacturerName('Dell'),
      notas: null,
    });
  });

  afterAll(async () => {
    await clearFirestore();
    await deleteApp(app);
  });

  it('keeps model identity and catalog references atomic', async () => {
    const documentId = await models.create(adminUid, {
      nombre: 'Latitude 5500',
      nombreNormalizado: normalizeAssetModelText('Latitude 5500'),
      categoriaId: categoryId,
      fabricanteId: manufacturerId,
      modeloNo: 'LAT-5500',
      modeloNoNormalizado: normalizeAssetModelText('LAT-5500'),
      notas: 'Equipo institucional',
    });
    expect((await models.list(10))[0]).toMatchObject({
      documentId,
      nombre: 'Latitude 5500',
      categoria: { documentId: categoryId, nombre: 'Laptops' },
      fabricante: { documentId: manufacturerId, nombre: 'Dell' },
      activo: true,
      imagen: null,
    });
    expect(await models.listCatalogs()).toEqual({
      categorias: [{ documentId: categoryId, nombre: 'Laptops' }],
      fabricantes: [{ documentId: manufacturerId, nombre: 'Dell' }],
    });

    await expect(
      models.create(adminUid, {
        nombre: 'Nombre alterno',
        nombreNormalizado: normalizeAssetModelText('Nombre alterno'),
        categoriaId: categoryId,
        fabricanteId: manufacturerId,
        modeloNo: 'lat-5500',
        modeloNoNormalizado: normalizeAssetModelText('lat-5500'),
        notas: null,
      }),
    ).rejects.toMatchObject({ functionalCode: 'asset-model-identity-exists' });

    await expect(categories.delete(adminUid, categoryId)).rejects.toMatchObject({
      functionalCode: 'category-in-use',
    });
    await expect(manufacturers.delete(adminUid, manufacturerId)).rejects.toMatchObject({
      functionalCode: 'manufacturer-in-use',
    });

    await categories.setStatus(adminUid, categoryId, false);
    await models.update(adminUid, {
      documentId,
      nombre: 'Latitude 5500 vigente',
      nombreNormalizado: normalizeAssetModelText('Latitude 5500 vigente'),
      categoriaId: categoryId,
      fabricanteId: manufacturerId,
      modeloNo: 'LAT-5500',
      modeloNoNormalizado: normalizeAssetModelText('LAT-5500'),
      notas: null,
    });
    await models.setStatus(adminUid, documentId, false);
    expect((await models.list(10))[0]).toMatchObject({
      nombre: 'Latitude 5500 vigente',
      activo: false,
      categoria: { activo: false },
    });

    const deletion = await models.delete(adminUid, documentId);
    expect(deletion).toEqual({ cleanupRequired: true });
    expect((await firestore.collection('modelos_activos').get()).empty).toBe(true);
    expect((await firestore.collection('modelos_activos_claves').get()).empty).toBe(true);
    await categories.delete(adminUid, categoryId);
    await manufacturers.delete(adminUid, manufacturerId);
  });

  it('denies direct client access to model documents and binaries', async () => {
    const baseUrl = `http://${emulatorHost}/v1/projects/${projectId}/databases/(default)/documents`;
    const modelRead = await fetch(`${baseUrl}/modelos_activos`);
    const keyRead = await fetch(`${baseUrl}/modelos_activos_claves`);
    const operationRead = await fetch(`${baseUrl}/modelos_activos_operaciones_imagen`);
    const modelWrite = await fetch(`${baseUrl}/modelos_activos?documentId=forbidden`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fields: { nombre: { stringValue: 'No autorizado' } } }),
    });
    expect([modelRead.status, keyRead.status, operationRead.status, modelWrite.status]).toEqual([
      403, 403, 403, 403,
    ]);

    if (!storageHost) return;
    const bucket = `${projectId}.appspot.com`;
    const object = encodeURIComponent('modelos-activos/forbidden/original.webp');
    const storageRead = await fetch(`http://${storageHost}/v0/b/${bucket}/o/${object}?alt=media`);
    const storageWrite = await fetch(
      `http://${storageHost}/v0/b/${bucket}/o?name=${encodeURIComponent('modelos-activos/forbidden.webp')}`,
      { method: 'POST', headers: { 'content-type': 'image/webp' }, body: Buffer.from('forbidden') },
    );
    expect([storageRead.status, storageWrite.status]).toEqual([403, 403]);
  });
  it('ACT-004 moves existing active and archived category counts with the model', async () => {
    const source = await categories.create(adminUid, {
      nombre: 'Origen',
      nombreNormalizado: 'origen',
      notas: null,
    });
    const destination = await categories.create(adminUid, {
      nombre: 'Destino',
      nombreNormalizado: 'destino',
      notas: null,
    });
    const maker = await manufacturers.create(adminUid, {
      nombre: 'Prueba traslado',
      nombreNormalizado: 'prueba traslado',
      notas: null,
    });
    const draft = {
      nombre: 'Traslado',
      nombreNormalizado: 'traslado',
      categoriaId: source,
      fabricanteId: maker,
      modeloNo: null,
      modeloNoNormalizado: null,
      notas: null,
    };
    const model = await models.create(adminUid, draft);
    const batch = firestore.batch();
    for (const type of ['archived', 'deployable'])
      batch.set(firestore.doc('activos/transfer-' + type), { tipoEstado: type, modeloId: model });
    batch.update(firestore.doc('categorias/' + source), { cantidadActivos: 2 });
    await batch.commit();
    const asset = firestore.doc('activos/transfer-deployable');
    await asset.update({ mantenimientoProgramadoId: 'man-pendiente' });
    await expect(
      models.update(adminUid, { ...draft, documentId: model, categoriaId: destination }),
    ).rejects.toMatchObject({ functionalCode: 'asset-model-visit-pending' });
    expect((await firestore.doc('categorias/' + source).get()).get('cantidadActivos')).toBe(2);
    await asset.update({ mantenimientoProgramadoId: null });
    await models.update(adminUid, { ...draft, documentId: model, categoriaId: destination });
    expect((await firestore.doc('categorias/' + source).get()).get('cantidadActivos')).toBe(0);
    expect((await firestore.doc('categorias/' + destination).get()).get('cantidadActivos')).toBe(2);
  });
  it('CA-19 bounds each page and preserves all keys, selectors, reservations and concurrent uniqueness', async () => {
    const admin = { uid: adminUid, authorized: true, role: 'admin' } as const;
    const categoriaId = await categories.create(adminUid, {
      nombre: 'Cómputo',
      nombreNormalizado: normalizeCategoryName('Cómputo'),
      notas: null,
    });
    const fabricanteId = await manufacturers.create(adminUid, {
      nombre: 'Marca',
      nombreNormalizado: normalizeManufacturerName('Marca'),
      notas: null,
    });
    const draft = (i: number) => {
      const nombre = 'Serie ' + String(Math.floor(i / 2)).padStart(5, '0');
      return {
        nombre,
        nombreNormalizado: normalizeAssetModelText(nombre),
        categoriaId,
        fabricanteId,
        modeloNo: 'N' + i,
        modeloNoNormalizado: 'n' + i,
        notas: i === 736 ? 'Único' : null,
      };
    };
    const expected = new Set((await models.list(10)).map((row) => row.documentId));
    async function fill(from: number, to: number) {
      const batch = firestore.batch();
      for (let i = from; i <= to; i++) {
        const doc = firestore.collection('modelos_activos').doc();
        expected.add(doc.id);
        batch.create(doc, {
          ...draft(i),
          activo: i !== 2,
          imagen: null,
          fechaCreacion: new Date(),
          fechaActualizacion: new Date(),
        });
      }
      await batch.commit();
    }
    const page = (cursor: readonly string[] | null = null, query = '') =>
      listAssetModels(admin, { repository: models }, { cursor, query });
    async function walk(n: number, query = '') {
      const found: string[] = [];
      const ms: number[] = [];
      let bytes = 0;
      let cursor: readonly string[] | null = null;
      do {
        const start = performance.now();
        const result = await page(cursor, query);
        expect(result.catalogTotal).toBe(cursor ? null : n);
        ms.push(performance.now() - start);
        bytes = Math.max(bytes, Buffer.byteLength(JSON.stringify(result)));
        expect(result.items.length).toBeLessThanOrEqual(10);
        found.push(...result.items.map((m) => m.documentId));
        cursor = result.next;
      } while (cursor && ms.length <= n);
      if (!query) {
        expect(found).toHaveLength(n);
        expect(new Set(found)).toEqual(expected);
        expect(ms).toHaveLength(Math.ceil(n / 10));
        const first = ms[0];
        ms.sort((a, b) => a - b);
        console.log(
          'CA19',
          JSON.stringify({
            n,
            first,
            p50: ms[Math.floor(ms.length / 2)],
            p95: ms[Math.ceil(ms.length * 0.95) - 1],
            bytes,
            pages: ms.length,
          }),
        );
      }
      return found;
    }
    const seeded = expected.size;
    await fill(seeded + 1, 499);
    await walk(499);
    expected.add(await models.create(adminUid, draft(500)));
    await walk(500);
    const old = await page();
    const writes = await Promise.allSettled([
      models.create(adminUid, draft(501)),
      models.create(adminUid, draft(501)),
    ]);
    const created = writes.filter((w) => w.status === 'fulfilled');
    expect(created).toHaveLength(1);
    expected.add(created[0]!.value);
    await expect(page(old.next)).rejects.toMatchObject({ code: 'invalid-argument' });
    await walk(501);
    await fill(502, 735);
    const last = await models.create(adminUid, draft(736));
    expected.add(last);
    await walk(736);
    await walk(736);
    expect(await walk(736, 'unico')).toEqual([last]);
    expect(await walk(736, 'inexistente')).toEqual([]);
    // MOD-069 · the first response includes distant matches and exact filtered totals.
    expect(await page(null, ' ÚNICO ')).toMatchObject({
      matchTotal: 1,
      next: null,
      items: [{ documentId: last }],
    });
    expect(await page(null, 'inexistente')).toMatchObject({ matchTotal: 0, next: null, items: [] });
    const sparse = await page(null, '36');
    expect(sparse.items.length).toBe(10);
    expect(sparse.next).toBeTruthy();
    const allSparse = await walk(736, '36');
    expect(sparse.matchTotal).toBe(allSparse.length);
    expect(new Set(allSparse).size).toBe(allSparse.length);
    await expect(page(sparse.next, 'otra')).rejects.toMatchObject({ code: 'invalid-argument' });
    expect((await page(null, 'marca')).matchTotal).toBe(736 - seeded);
    const choose = (
      query: string,
      selected?: string,
      cursor: readonly string[] | null = null,
      context = 'create',
    ) =>
      firestore.runTransaction(
        (tx) => inventoryModels(firestore, tx, null, [context], { query, cursor }, selected),
        { readOnly: true },
      );
    expect(await choose('n736')).toMatchObject({
      modelMatches: 1,
      next: null,
      modelos: [{ id: last }],
    });
    expect(await choose('unico')).toMatchObject({ modelMatches: 0, next: null, modelos: [] });
    expect(await choose('n2', last, null, 'edit')).toMatchObject({
      modelos: expect.arrayContaining([expect.objectContaining({ id: last })]),
    });
    expect(await choose('sin coincidencias', last, null, 'edit')).toMatchObject({
      modelMatches: 0,
      next: null,
      modelos: [{ id: last }],
    });
    const eligible = await choose('marca');
    expect(eligible.modelMatches).toBe(735 - seeded);
    expect(eligible.modelos).toHaveLength(10);
    expect(eligible.modelos.some((m) => m.modeloNo === 'N2')).toBe(false);
    expect(eligible.next).toBeTruthy();
    await expect(choose('marca', last, eligible.next, 'edit')).rejects.toMatchObject({
      code: 'invalid-argument',
    });
    const more = await choose('marca', undefined, eligible.next);
    expect(new Set([...more.modelos, ...eligible.modelos].map((m) => m.id)).size).toBe(20);
    const head = await page();
    expect(await page()).toEqual(head);
    await expect(page(head.next, 'otra')).rejects.toMatchObject({ code: 'invalid-argument' });
    await expect(page(['bad'])).rejects.toMatchObject({ code: 'invalid-argument' });
    const select = () =>
      firestore.runTransaction((tx) => inventoryModels(firestore, tx, null, ['edit'], {}, last));
    expect((await select()).modelos[0]?.id).toBe(last);
    await models.update(adminUid, { ...draft(736), documentId: last, notas: 'Actualizado' });
    expect((await page(null, 'único')).matchTotal).toBe(0);
    expect((await page(null, 'actualizado')).matchTotal).toBe(1);
    await expect(page(sparse.next, '36')).rejects.toMatchObject({ code: 'invalid-argument' });
    await models.setStatus(adminUid, last, false);
    expect((await page()).catalogTotal).toBe(736);
    expect(await choose('n736')).toMatchObject({ modelMatches: 0, next: null, modelos: [] });
    expect((await select()).modeloAnterior).toBe(draft(736).nombre);
    await models.setStatus(adminUid, last, true);
    expected.add(await models.create(adminUid, draft(737)));
    await walk(737);
    await fill(738, 1000);
    await walk(1000);
    const beforeCategory = await page();
    await categories.setStatus(adminUid, categoriaId, false);
    await expect(page(beforeCategory.next)).rejects.toMatchObject({ code: 'invalid-argument' });
    await categories.setStatus(adminUid, categoriaId, true);
    const beforeManufacturer = await page();
    await manufacturers.setStatus(adminUid, fabricanteId, false);
    await expect(page(beforeManufacturer.next)).rejects.toMatchObject({ code: 'invalid-argument' });
    await firestore.doc('usuarios/admin').update({ activo: false });
    await expect(page()).rejects.toMatchObject({ functionsCode: 'permission-denied' });
  }, 120000);
  it('CA-08 CA-21 reads the edges of 7000 synthetic assets without disclosing another area', async () => {
    const uid = 'reader-boundary',
      identity = { uid, authorized: true, role: 'usuario' } as const;
    const profile = firestore.doc('usuarios/' + uid);
    await profile.set({
      uid,
      rol: 'usuario',
      activo: true,
      areaIds: ['room-A'],
      permisos: { activos: ['ver'] },
    });
    const query = (view = 'activo', cursor?: string[]) =>
      consultInventory(firestore, identity, {
        operation: 'list',
        view,
        pageSize: 10,
        ...(cursor ? { cursor } : {}),
      });
    for (const room of ['room-A', 'room-B']) {
      await firestore
        .doc('areas/' + room)
        .set({ activo: true, nombre: room, revisionBusquedaActivos: new Date() });
      for (let start = 0; start < 3500; start += 350) {
        const batch = firestore.batch();
        for (let j = start; j < start + 350; j++) {
          const placa = room + '-' + String(j).padStart(4, '0');
          batch.create(firestore.collection('activos').doc(placa), {
            placa,
            placaClave: placa.toLowerCase(),
            nombre: placa,
            areaId: room,
            asignado: false,
            tipoEstado: j < 3150 ? 'deployable' : 'archived',
          });
        }
        await batch.commit();
      }
      const first = await query();
      expect(first).toMatchObject({ total: 3150, items: expect.any(Array) });
      if (!('items' in first)) throw Error();
      expect(first.items).toHaveLength(10);
      expect(first.items.every((row) => row.area === 'room-A')).toBe(true);
    }
    for (const [view, search, expectedId] of [
      ['activo', '3149', 'room-A-3149'],
      ['historico', '3499', 'room-A-3499'],
    ] as const) {
      expect(
        await consultInventory(firestore, identity, {
          operation: 'list',
          view,
          search,
          pageSize: 10,
        }),
      ).toMatchObject({ total: 1, next: null, items: [{ id: expectedId }] });
    }
    const stamp = performance.now();
    const position = ['room-a-3147', 'room-A-3147'];
    await expect(query('activo', position)).rejects.toMatchObject({ code: 'invalid-argument' });
    const seal = inventoryCursorKey(
      await profile.get(),
      ['room-A'],
      [uid, identity.role, 'activo', undefined, 'todos', '', 10, undefined, position],
    );
    await profile.update({ ultimoAcceso: new Date() });
    const end = await query('activo', [...position, seal]);
    expect(end).toMatchObject({
      total: 3150,
      next: null,
      items: [{ id: 'room-A-3148' }, { id: 'room-A-3149' }],
    });
    expect(await query('historico')).toMatchObject({ total: 350 });
    await profile.update({ areaIds: ['room-A', 'room-B'] });
    expect(await query()).toMatchObject({ total: 6300 });
    expect(await query('historico')).toMatchObject({ total: 700 });
    await profile.update({ areaIds: [] });
    expect(await query()).toMatchObject({ total: 0, items: [], sinAreas: true });
    await profile.update({ activo: false });
    await expect(query()).rejects.toMatchObject({ code: 'permission-denied' });
    console.log('CA21 7000 six checks ms', Math.round(performance.now() - stamp));
  }, 120000);
  it('ACT-022 ACT-023 revalidates projected models, rows, active session and bundled area coverage', async () => {
    const uid = 'projected-user';
    const identity = { uid, role: 'usuario', authorized: true };
    const profile = firestore.doc('usuarios/' + uid);
    const area = firestore.doc('areas/projected');
    const revision = firestore.doc('control_catalogos/modelos');
    const batch = firestore.batch();
    batch.set(profile, {
      uid,
      rol: 'usuario',
      activo: true,
      permisos: { activos: ['ver'] },
      areaIds: [area.id],
    });
    batch.set(area, { nombre: 'Equipo', campusId: 'projected', revisionBusquedaActivos: 1 });
    batch.set(firestore.doc('campus/projected'), { codigo: 'SIT' });
    batch.set(revision, { version: 301 }, { merge: true });
    for (let i = 0; i < 110; i++) {
      const key = 'proj' + String(i).padStart(3, '0');
      batch.set(firestore.doc('modelos_activos/' + key), { nombre: 'Lápiz' });
      batch.set(firestore.doc('activos/' + key), {
        modeloId: key,
        placa: key,
        placaClave: key,
        areaId: area.id,
        tipoEstado: 'deployable',
        nombre: 'Original',
      });
    }
    await batch.commit();
    const read = (search: string, session = 1) =>
      consultInventory(
        firestore,
        identity,
        { operation: 'list', view: 'activo', includeAreas: true, search },
        session,
      );
    const results = await Promise.all([read('lapiz'), read('lapiz')]);
    expect(results[0]).toMatchObject({ total: 110, areas: [{ id: area.id, campus: 'SIT' }] });
    expect(results[1]).toEqual(results[0]);
    await expect(
      consultInventory(firestore, identity, {
        operation: 'list',
        view: 'activo',
        includeAreas: true,
        areaId: area.id,
      }),
    ).rejects.toMatchObject({ code: 'invalid-argument' });
    await firestore
      .batch()
      .update(firestore.doc('modelos_activos/proj109'), { nombre: 'Pluma' })
      .update(revision, { version: 302 })
      .commit();
    expect(await read('lapiz')).toMatchObject({ total: 109 });
    expect(await read('pluma')).toMatchObject({ total: 1 });
    expect(await read('con imagen')).toMatchObject({ total: 0 });
    await firestore
      .batch()
      .update(firestore.doc('modelos_activos/proj109'), { imagen: { version: 'photo' } })
      .update(revision, { revisionImagenes: 3 })
      .commit();
    expect(await read('con imagen')).toMatchObject({ total: 1 });
    await firestore
      .batch()
      .update(firestore.doc('activos/proj000'), { nombre: 'Actualizado' })
      .update(area, { revisionBusquedaActivos: 2 })
      .commit();
    expect(await read('original')).toMatchObject({ total: 109 });
    expect(await read('actualizado', 2)).toMatchObject({ total: 1 });
    await profile.update({ areaIds: [] });
    expect(await read('lapiz')).toMatchObject({ areas: [], total: 0, items: [] });
    await profile.update({ permisos: {} });
    await expect(read('pluma')).rejects.toMatchObject({ code: 'permission-denied' });
  });
});
