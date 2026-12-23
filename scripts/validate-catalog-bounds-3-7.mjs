// Independent, empty emulator. Prove institutional caps, consumers and paginated Modelos.
import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { listAuthorizedUsers, createAuthorizedUser } from '../functions/lib/admin-users.js';
import { createAdminUsersRepository } from '../functions/lib/firestore-repositories.js';
import { listCategories, createCategory } from '../functions/lib/admin-categories.js';
import { createAdminCategoriesRepository } from '../functions/lib/firestore-categories.repository.js';
import { listManufacturers, createManufacturer } from '../functions/lib/admin-manufacturers.js';
import { createAdminManufacturersRepository } from '../functions/lib/firestore-manufacturers.repository.js';
import { listCampuses, createCampus } from '../functions/lib/admin-campuses.js';
import { createAdminCampusesRepository } from '../functions/lib/firestore-campuses.repository.js';
import { listAreas, createArea, getAreaCatalogs } from '../functions/lib/admin-areas.js';
import { createAdminAreasRepository } from '../functions/lib/firestore-areas.repository.js';
import { listAssetModels, getAssetModelCatalogs } from '../functions/lib/admin-asset-models.js';
import { createAdminAssetModelsRepository } from '../functions/lib/firestore-asset-models.repository.js';

const projectId = 'demo-inventario-tup';
assert.equal(process.env.GCLOUD_PROJECT, projectId);
assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? '', /^(127\.0\.0\.1|localhost):8085$/);
const app = initializeApp({ projectId }),
  db = getFirestore(app);
const admin = { uid: 'admin', authorized: true, role: 'admin' };
const repos = {
  campus: createAdminCampusesRepository(db),
  areas: createAdminAreasRepository(db),
  categorias: createAdminCategoriesRepository(db),
  fabricantes: createAdminManufacturersRepository(db),
  usuarios: createAdminUsersRepository(db),
};
const models = createAdminAssetModelsRepository(db);
const id = (i) => 'qa' + String(i).padStart(5, '0');
const ts = new Date('2026-12-01T00:00:00Z');
function row(group, i) {
  const name = id(i);
  const base = {
    nombre: name,
    nombreNormalizado: name,
    activo: i !== 2,
    notas: null,
    fechaCreacion: ts,
    fechaActualizacion: ts,
  };
  if (group === 'usuarios')
    return {
      ...base,
      uid: i === 1 ? admin.uid : name,
      rol: i === 1 ? 'admin' : 'usuario',
      correo: name + '@example.invalid',
    };
  if (group === 'campus')
    return { ...base, codigo: name, codigoNormalizado: name, cantidadAreas: 0, cantidadActivos: 0 };
  if (group === 'areas') return { ...base, campusId: id(1) };
  if (group === 'categorias') return { ...base, cantidadActivos: 0 };
  if (group === 'modelos_activos')
    return {
      ...base,
      categoriaId: id(1),
      fabricanteId: id(1),
      modeloNo: null,
      modeloNoNormalizado: null,
      imagen: null,
    };
  return base;
}
async function seed(group, from, to) {
  for (let i = from; i <= to;) {
    const batch = db.batch();
    for (let k = 0; i <= to && k < 350; k++, i++)
      batch.create(db.doc(group + '/' + id(i)), row(group, i));
    await batch.commit();
  }
}
async function checkModels() {
  const sizes = [];
  const repository = {
    ...models,
    list: async (limit, after) => {
      const values = await models.list(limit, after);
      assert.ok(values.length <= limit && (limit === 11 || limit === 51));
      sizes.push(values.length);
      return values;
    },
  };
  let prior = 0;
  for (const n of [499, 500, 501, 736, 5000]) {
    await seed('modelos_activos', prior + 1, n);
    prior = n;
    const stamp = performance.now();
    const page = await listAssetModels(admin, { repository });
    const firstMs = performance.now() - stamp;
    const repeatedAt = performance.now();
    const same = await listAssetModels(admin, { repository });
    const repeatedMs = performance.now() - repeatedAt;
    assert.deepEqual(page, same);
    assert.equal(page.items.length, 10);
    assert.equal(page.items[1].activo, false);
    const next = await listAssetModels(admin, { repository }, { cursor: page.next });
    assert.equal(next.items[0].documentId, id(11));
    await assert.rejects(
      listAssetModels(admin, { repository }, { cursor: page.next, query: 'otra' }),
    );
    console.log(
      'models',
      n,
      'first, repeat, next',
      sizes.slice(-3),
      'ms',
      firstMs.toFixed(1),
      repeatedMs.toFixed(1),
      'bytes',
      Buffer.byteLength(JSON.stringify(page)),
    );
  }
  let cursor = null,
    reads = 0;
  const found = [];
  do {
    const result = await listAssetModels(admin, { repository }, { query: id(5000), cursor });
    cursor = result.next;
    found.push(...result.items);
    assert.ok(++reads <= 100);
  } while (cursor);
  assert.deepEqual(
    found.map((r) => r.documentId),
    [id(5000)],
  );
  console.log('progressive to last model', reads, Math.max(...sizes));
}
try {
  assert.equal((await db.listCollections()).length, 0);
  for (const group of Object.keys(repos)) await seed(group, 1, group === 'campus' ? 99 : 499);
  for (const [group, list, create, extra] of [
    ['campus', listCampuses, createCampus, { codigo: 'NEW' }],
    ['areas', listAreas, createArea, { campusId: id(1) }],
    ['categorias', listCategories, createCategory, {}],
    ['fabricantes', listManufacturers, createManufacturer, {}],
    [
      'usuarios',
      listAuthorizedUsers,
      createAuthorizedUser,
      { rol: 'usuario', activo: true, correo: 'nuevo@example.invalid' },
    ],
  ]) {
    const limit = group === 'campus' ? 100 : 500;
    const dep = { repository: repos[group], institutionalDomain: 'example.invalid' };
    for (const n of [limit - 1, limit]) {
      if (n === limit) await seed(group, n, n);
      const result = await list(admin, dep);
      assert.equal(result.total, n);
      assert.equal(new Set(result.items.map((v) => v.documentId)).size, n);
      assert.ok(result.items.some((v) => v.activo === false));
      if (group === 'campus') {
        assert.equal(
          (await getAreaCatalogs(admin, {}, { repository: repos.areas })).campuses.length,
          n - 1,
        );
        assert.equal(
          (await getAreaCatalogs(admin, { currentCampusId: id(2) }, { repository: repos.areas }))
            .campuses.length,
          n,
        );
      }
      if (['categorias', 'fabricantes'].includes(group))
        assert.equal(
          (await getAssetModelCatalogs(admin, { repository: models }))[group].length,
          n - 1,
        );
      console.log(group, n, result.total);
    }
    await assert.rejects(create(admin, { nombre: 'Nuevo', ...extra }, dep), {
      functionsCode: 'resource-exhausted',
    });
  }
  await checkModels();
  for (const [group, list] of [
    ['campus', listCampuses],
    ['areas', listAreas],
    ['usuarios', listAuthorizedUsers],
    ['categorias', listCategories],
    ['fabricantes', listManufacturers],
  ]) {
    const size = group === 'campus' ? 101 : 501;
    await seed(group, size, size);
    await assert.rejects(list(admin, { repository: repos[group] }), {
      functionsCode: 'resource-exhausted',
    });
    if (group === 'campus')
      await assert.rejects(getAreaCatalogs(admin, {}, { repository: repos.areas }), {
        functionsCode: 'failed-precondition',
      });
    if (['categorias', 'fabricantes'].includes(group))
      await assert.rejects(getAssetModelCatalogs(admin, { repository: models }), {
        functionsCode: 'failed-precondition',
      });
    console.log(group, size, 'rejected');
  }
} finally {
  await deleteApp(app);
}
