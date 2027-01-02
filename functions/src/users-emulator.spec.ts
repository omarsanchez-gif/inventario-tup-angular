import { initialTemplate } from './maintenance-template.js';
import { emptyActivities } from './maintenance-activities.js';
import { seedMaintenance, seedMaintenanceOverview } from '../../e2e/maintenance-fixture.js';
import { deliveryDay } from './responsiva-confirmation.js';
import sharp from 'sharp';
import { newTemplate } from './responsiva-template.js';
import { seedPdfTemplate } from '../../e2e/responsiva-pdf-fixture.js';
import { seedPersonal } from '../../e2e/personal-responsivas-fixture.js';
import { seedPending } from '../../e2e/responsivas-fixture.js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { deleteApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createHash, randomUUID } from 'node:crypto';
import { initializePlateSeries, seriesPath } from './inventory-series.js';
import { emptyPermissionMap } from './catalog-permissions.js';
import { createAdminUsersRepository } from './firestore-repositories.js';

// Mantener libre el bucle de eventos para que fetch procese el cierre de conexiones
// del emulador mientras se inspeccionan los procesos independientes.
const runProcess = promisify(execFile);
const authHost = process.env['FIREBASE_AUTH_EMULATOR_HOST'];
const firestoreHost = process.env['FIRESTORE_EMULATOR_HOST'];
const projectId = 'demo-inventario-tup';
const emulatorSuite = authHost && firestoreHost ? describe : describe.skip;
const functionsBaseUrl = `http://127.0.0.1:5001/${projectId}/us-central1`;

interface SignInResult {
  readonly idToken: string;
  readonly localId: string;
}

emulatorSuite('users auth, functions and firestore integration', () => {
  const app =
    getApps().find((candidate) => candidate.name === 'users-emulator-test') ??
    initializeApp({ projectId }, 'users-emulator-test');
  const auth = getAuth(app);
  const firestore = getFirestore(app);
  const repository = createAdminUsersRepository(firestore);

  async function clearEmulators(): Promise<void> {
    await Promise.all([
      fetch(`http://${authHost}/emulator/v1/projects/${projectId}/accounts`, {
        method: 'DELETE',
      }),
      fetch(
        `http://${firestoreHost}/emulator/v1/projects/${projectId}/databases/(default)/documents`,
        { method: 'DELETE' },
      ),
    ]);
  }

  const password = 'Synthetic-password-123!';
  async function createIdentity(
    email: string,
    claims: Readonly<Record<string, unknown>>,
  ): Promise<SignInResult> {
    const signUp = await fetch(
      `http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      },
    );
    expect(signUp.ok).toBe(true);
    const created = (await signUp.json()) as SignInResult;
    await auth.updateUser(created.localId, { emailVerified: true });
    await auth.setCustomUserClaims(created.localId, claims);

    return signIn(email);
  }

  async function signIn(email: string): Promise<SignInResult> {
    const signIn = await fetch(
      `http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake-api-key`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      },
    );
    expect(signIn.ok).toBe(true);
    return (await signIn.json()) as SignInResult;
  }

  async function callFunction(name: string, data: unknown, idToken?: string): Promise<Response> {
    return fetch(`${functionsBaseUrl}/${name}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(idToken ? { authorization: `Bearer ${idToken}` } : {}),
      },
      body: JSON.stringify({ data }),
    });
  }

  beforeAll(clearEmulators);

  afterAll(async () => {
    await clearEmulators();
    await deleteApp(app);
  });

  it('allows only a canonical admin callable and denies every direct client read', async () => {
    // El rechazo anónimo puede ejecutarse mientras se prepara la identidad de prueba.
    // Solo la consulta autenticada depende de la validación canónica, no de la lectura directa.
    const prepare = async () => {
      const admin = await createIdentity('admin@tecplayacar.edu.mx', {
        authorized: true,
        role: 'admin',
      });
      await firestore.collection('usuarios').doc('admin').set({
        uid: admin.localId,
        nombre: 'Administración',
        correo: 'admin@tecplayacar.edu.mx',
        rol: 'admin',
        activo: true,
        fechaCreacion: new Date(),
        ultimoAcceso: null,
      });

      return admin;
    };
    const ready = prepare();
    const [anonymous, directRead, list] = await Promise.all([
      callFunction('listAuthorizedUsers', {}),
      ready.then((admin) =>
        fetch(
          `http://${firestoreHost}/v1/projects/${projectId}/databases/(default)/documents/usuarios`,
          { headers: { authorization: `Bearer ${admin.idToken}` } },
        ),
      ),
      ready.then(async (admin) => {
        const bootstrap = await callFunction('bootstrapAuthorization', {}, admin.idToken);
        expect(bootstrap.status).toBe(200);
        return callFunction('listAuthorizedUsers', {}, admin.idToken);
      }),
    ]);
    expect(anonymous.status).toBe(401);
    expect(list.status).toBe(200);
    const listBody = (await list.json()) as { result?: { items?: readonly unknown[] } };
    expect(listBody.result?.items).toHaveLength(1);
    expect(directRead.status).toBe(403);
  }, 15_000);

  it.each(['bootstrapAuthorization', 'listAuthorizedUsers', 'setAuthorizedUserPermissions'])(
    'AUT-017 USR-022 starts %s without images or document services',
    async (target) => {
      const { stdout: output } = await runProcess(
        process.execPath,
        [
          '-e',
          `
       const functions=require('./functions');
       const loaded=Object.keys(require.cache).map(file=>file.split(require('node:path').sep).join('/'));
       const endpoint=functions[process.env.FUNCTION_TARGET].__endpoint;
       console.log(JSON.stringify({
         names:Object.keys(functions),
         bundle:loaded.some(file=>file.endsWith('/users.bundle.mjs')),
         extra:loaded.some(file=>['/sharp/','/pdfkit/','/firebase-admin/lib/storage/','/firebase-asset-model-images.service.js','/nodemailer/','/functions/lib/index.js'].some(part=>file.includes(part))),
         min:endpoint.minInstances?.constructor?.name==='ResetValue'?0:endpoint.minInstances??0,
         max:endpoint.maxInstances,
       }));
    `,
        ],
        { env: { ...process.env, FUNCTION_TARGET: target }, encoding: 'utf8' },
      );
      expect(JSON.parse(output)).toEqual({
        names: [target],
        bundle: true,
        extra: false,
        min: 0,
        max: 20,
      });
    },
  );

  describe.each([
    ['listCategories', 'categorias', 'list-categories'],
    ['listManufacturers', 'fabricantes', 'list-manufacturers'],
    ['listAssetModels', 'modelosActivos', 'list-asset-models'],
    ['listCampuses', 'campus', 'list-campuses'],
    ['listAreas', 'areas', 'list-areas'],
  ] as const)('CAT-030 FAB-026 MOD-065 CAM-041 ARE-061 %s', (name, module, bundle) => {
    it('loads only its bootstrap in the targeted process', async () => {
      const probe = `
      const functions = require('./functions');
      const loaded = Object.keys(require.cache).map(file => file.split(require('node:path').sep).join('/'));
      console.log(JSON.stringify({
        names: Object.keys(functions),
        minimum: functions[process.env.FUNCTION_TARGET].__endpoint.minInstances,
          loadsBundle: loaded.some(file => file.endsWith('/${bundle}.bundle.mjs')),
        loadsImages: loaded.some(file => file.includes('/sharp/') || file.includes('/firebase-admin/lib/storage/') || file.endsWith('/firebase-asset-model-images.service.js')),
        loadsStorageTrigger: loaded.some(file => file.endsWith('/firebase-functions/lib/v2/providers/storage.js')),
      }));
    `;
      const { stdout: output } = await runProcess(process.execPath, ['-e', probe], {
        env: { ...process.env, FUNCTION_TARGET: name },
        encoding: 'utf8',
      });
      expect(JSON.parse(output)).toEqual({
        names: [name],
        minimum: 0,
        loadsBundle: true,
        loadsImages: false,
        loadsStorageTrigger: false,
      });
    });

    it('returns the canonical profile and enforces revocation on the pilot callable', async () => {
      const navigation = { operation: 'authorizeNavigation' };
      expect((await callFunction(name, navigation)).status).toBe(401);
      expect((await callFunction(name, { ...navigation, uid: 'other' })).status).toBe(400);
      const email = `${module.toLowerCase()}-pilot@tecplayacar.edu.mx`;
      const user = await createIdentity(email, { authorized: true, role: 'usuario' });
      const ref = firestore.collection('usuarios').doc(`${module}-pilot`);
      await ref.set({
        uid: user.localId,
        nombre: 'Piloto',
        correo: email,
        rol: 'usuario',
        activo: true,
        permisos: { [module]: ['ver'] },
      });
      const standard = await callFunction('bootstrapAuthorization', {}, user.idToken);
      const pilot = await callFunction(name, navigation, user.idToken);
      expect(standard.status).toBe(200);
      expect(pilot.status).toBe(200);
      expect(await pilot.json()).toEqual(await standard.json());
      // Ejecuta el artefacto de producción contra Auth y Firestore del emulador.
      // El descubrimiento de Firebase también puede cargar el índice de todas las funciones.
      const checkBundle = `
      const listCatalog = require('./functions')[process.env.FUNCTION_TARGET];
      const auth = {
        uid: process.env.CATALOG_TEST_UID,
        token: { email: process.env.CATALOG_TEST_EMAIL, email_verified: true, authorized: true, role: 'usuario' },
      };
      (async () => {
        const profile = await listCatalog.run({ auth, data: { operation: 'authorizeNavigation' } });
        const list = await listCatalog.run({ auth, data: {} });
        console.log(JSON.stringify({ permissions: profile.permisos[process.env.CATALOG_TEST_MODULE], hasItems: Array.isArray(list.items) }));
      })().catch(error => { console.error(error); process.exitCode = 1; });
    `;
      const { stdout: bundledResult } = await runProcess(
        process.execPath,
        ['--env-file=functions/.env.demo-inventario-tup', '-e', checkBundle],
        {
          env: {
            ...process.env,
            FUNCTION_TARGET: name,
            CATALOG_TEST_UID: user.localId,
            CATALOG_TEST_EMAIL: email,
            CATALOG_TEST_MODULE: module,
          },
          encoding: 'utf8',
          timeout: 30_000,
        },
      );
      expect(JSON.parse(bundledResult.trim().split('\n').at(-1)!)).toEqual({
        permissions: ['ver'],
        hasItems: true,
      });
      await ref.update({ permisos: { [module]: [] } });
      const reduced = await callFunction(name, navigation, user.idToken);
      expect(await reduced.json()).toMatchObject({
        result: { claimsUpdated: false, permisos: { [module]: [] } },
      });
      expect((await callFunction(name, {}, user.idToken)).status).toBe(403);
      await ref.update({ activo: false });
      expect((await callFunction(name, navigation, user.idToken)).status).toBe(403);
    }, 60_000);
  });

  it('rejects usuario role and synchronizes deactivation through the callable', async () => {
    const admin = await createIdentity('admin-2@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const target = await createIdentity('target@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const regular = await createIdentity('regular@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    await Promise.all([
      firestore.collection('usuarios').doc('admin').set({
        uid: admin.localId,
        nombre: 'Administración',
        correo: 'admin-2@tecplayacar.edu.mx',
        rol: 'admin',
        activo: true,
        fechaCreacion: new Date(),
        ultimoAcceso: null,
      }),
      firestore.collection('usuarios').doc('target').set({
        uid: target.localId,
        nombre: 'Objetivo',
        correo: 'target@tecplayacar.edu.mx',
        rol: 'admin',
        activo: true,
        fechaCreacion: new Date(),
        ultimoAcceso: null,
      }),
      firestore.collection('usuarios').doc('regular').set({
        uid: regular.localId,
        nombre: 'Usuario',
        correo: 'regular@tecplayacar.edu.mx',
        rol: 'usuario',
        activo: true,
        fechaCreacion: new Date(),
        ultimoAcceso: null,
      }),
    ]);

    const denied = await callFunction('listAuthorizedUsers', {}, regular.idToken);
    expect(denied.status).toBe(403);

    const deactivated = await callFunction(
      'setAuthorizedUserStatus',
      { documentId: 'target', activo: false },
      admin.idToken,
    );
    expect(deactivated.status).toBe(200);
    expect((await firestore.collection('usuarios').doc('target').get()).data()?.['activo']).toBe(
      false,
    );
    expect((await auth.getUser(target.localId)).customClaims).toMatchObject({
      authorized: false,
      role: null,
    });
  }, 15_000);

  it('USR-020 protects the requester and grants only personal reads in concurrent creation', async ({
    onTestFinished,
  }) => {
    const operator = firestore.doc('usuarios/alta-concurrente');
    const adminUid = 'uid-alta-concurrente';
    const correo = 'alta-concurrente@tecplayacar.edu.mx';
    await operator.create({
      uid: adminUid,
      nombre: 'Administración',
      correo,
      rol: 'admin',
      activo: true,
    });
    onTestFinished(async () => {
      await operator.delete();
    });

    await expect(repository.setStatus(adminUid, operator.id, false)).rejects.toMatchObject({
      functionalCode: 'self-status-change-forbidden',
    });
    await expect(
      repository.update(adminUid, {
        documentId: operator.id,
        nombre: 'Administración',
        correo,
        rol: 'usuario',
      }),
    ).rejects.toMatchObject({ functionalCode: 'self-status-change-forbidden' });
    await expect(repository.prepareDeletion(adminUid, operator.id)).rejects.toMatchObject({
      functionalCode: 'self-delete-forbidden',
    });

    const duplicate = {
      nombre: 'Duplicado',
      correo: 'duplicate@tecplayacar.edu.mx',
      rol: 'usuario' as const,
      activo: true,
    };
    const concurrent = await Promise.allSettled([
      repository.create(adminUid, duplicate),
      repository.create(adminUid, duplicate),
    ]);
    expect(concurrent.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    const created = await firestore
      .collection('usuarios')
      .where('correo', '==', duplicate.correo)
      .get();
    onTestFinished(async () => {
      for (const user of created.docs) await user.ref.delete();
    });
    expect(created.size).toBe(1);
    expect(created.docs[0]?.get('areaIds') ?? []).toEqual([]);
    expect(created.docs[0]?.get('permisos')).toEqual({
      ...emptyPermissionMap(),
      misResponsivas: ['ver'],
      misMantenimientos: ['ver'],
    });
  }, 15_000);

  it('USR-045 USR-037 grants only personal reads at creation and respects revocation and role changes', async ({
    onTestFinished,
  }) => {
    const correo = 'alta-personal@tecplayacar.edu.mx';
    const adminEmail = 'alta-operador@tecplayacar.edu.mx';
    const admin = await createIdentity(adminEmail, { authorized: true, role: 'admin' });
    const operator = firestore.doc('usuarios/alta-operador');
    await operator.create({
      uid: admin.localId,
      nombre: 'Operador',
      correo: adminEmail,
      rol: 'admin',
      activo: true,
    });
    onTestFinished(async () => {
      await operator.delete();
      await auth.deleteUser(admin.localId);
    });
    const draft = { nombre: 'Prueba personal', correo, rol: 'usuario', activo: true };
    const create = (patch: object = {}) =>
      callFunction('createAuthorizedUser', { ...draft, ...patch }, admin.idToken);
    for (const fields of [{ permisos: { activos: ['ver'] } }, { areaIds: ['otra'] }]) {
      expect((await create(fields)).status).toBe(400);
    }
    const response = await create();
    expect(response.status).toBe(200);
    const { documentId } = (await response.json()).result;
    const profile = firestore.collection('usuarios').doc(documentId);
    onTestFinished(async () => {
      await profile.delete();
    });
    const empty = emptyPermissionMap();
    const personal = { ...empty, misResponsivas: ['ver'], misMantenimientos: ['ver'] };
    expect((await profile.get()).data()).toMatchObject({ uid: null, permisos: personal });
    await expect(auth.getUserByEmail(correo)).rejects.toMatchObject({
      code: 'auth/user-not-found',
    });
    const user = await createIdentity(correo, {});
    onTestFinished(async () => auth.deleteUser(user.localId));
    const bootstrap = async (token: string) => {
      const result = await callFunction('bootstrapAuthorization', {}, token);
      expect(result.status).toBe(200);
      return { areaIds: [], ...(await result.json()).result };
    };
    expect(await bootstrap(user.idToken)).toMatchObject({
      permisos: personal,
      areaIds: [],
      claimsUpdated: true,
    });
    const { idToken } = await signIn(correo);
    const ownDocuments = () =>
      callFunction(
        'listResponsivas',
        { operation: 'listMine', vista: 'vigentes', page: 1 },
        idToken,
      );
    const ownVisits = () =>
      callFunction(
        'listMaintenanceVisits',
        { operation: 'listMine', vista: 'programadas', page: 1, search: '' },
        idToken,
      );
    expect((await ownDocuments()).status).toBe(200);
    expect((await ownVisits()).status).toBe(200);
    expect((await callFunction('listResponsivas', { operation: 'list' }, idToken)).status).toBe(
      403,
    );
    expect((await callFunction('listMaintenanceVisits', {}, idToken)).status).toBe(403);
    expect((await callFunction('createAuthorizedUser', draft, idToken)).status).toBe(403);
    const save = (permisos: object) =>
      callFunction(
        'setAuthorizedUserPermissions',
        { documentId, permisos, versionPermisos: 5 },
        admin.idToken,
      );
    const onlyVisits = { ...empty, misMantenimientos: ['ver'] };
    expect((await save(onlyVisits)).status).toBe(200);
    expect((await ownDocuments()).status).toBe(403);
    expect((await ownVisits()).status).toBe(200);
    await repository.update(admin.localId, {
      documentId,
      nombre: 'Cambio de nombre',
      correo,
      rol: 'usuario',
    });
    expect((await bootstrap(idToken)).permisos).toEqual(onlyVisits);
    expect((await save(empty)).status).toBe(200);
    expect((await ownVisits()).status).toBe(403);
    await repository.setStatus(admin.localId, documentId, false);
    await repository.setStatus(admin.localId, documentId, true);
    expect((await bootstrap(idToken)).permisos).toEqual(empty);

    const other = await create({ correo: 'alta-admin@tecplayacar.edu.mx', rol: 'admin' });
    expect(other.status).toBe(200);
    const adminDoc = firestore.collection('usuarios').doc((await other.json()).result.documentId);
    onTestFinished(async () => {
      await adminDoc.delete();
    });
    expect((await adminDoc.get()).get('permisos')).toEqual(empty);
    await repository.update(admin.localId, {
      documentId: adminDoc.id,
      nombre: 'Cambio de rol',
      correo: 'alta-admin@tecplayacar.edu.mx',
      rol: 'usuario',
    });
    expect((await adminDoc.get()).data()).toMatchObject({ permisos: empty, areaIds: [] });

    const inactiveEmail = 'alta-inactiva@tecplayacar.edu.mx';
    const inactive = await create({ correo: inactiveEmail, activo: false });
    expect(inactive.status).toBe(200);
    const disabledDoc = firestore
      .collection('usuarios')
      .doc((await inactive.json()).result.documentId);
    onTestFinished(async () => {
      await disabledDoc.delete();
    });
    expect((await disabledDoc.get()).get('permisos')).toEqual(personal);
    const disabled = await createIdentity(inactiveEmail, {});
    onTestFinished(async () => auth.deleteUser(disabled.localId));
    expect((await callFunction('bootstrapAuthorization', {}, disabled.idToken)).status).toBe(403);
  }, 90000);

  it('RESP-007 RESP-008 protects both scopes across profile refresh, stale clients and revocation', async ({
    onTestFinished,
  }) => {
    onTestFinished(async () => {
      const batch = firestore.batch();
      for (const path of [
        'areas/resp2-a',
        'areas/resp2-b',
        'campus/resp2',
        'usuarios/resp2-admin',
        'usuarios/resp2-usuario',
      ]) {
        batch.delete(firestore.doc(path));
      }
      await batch.commit();
    });
    const make = async (role: 'admin' | 'usuario') => {
      const correo = 'resp2-' + role + '@tecplayacar.edu.mx';
      const identity = await createIdentity(correo, { authorized: true, role });
      onTestFinished(async () => auth.deleteUser(identity.localId));
      await firestore
        .doc('usuarios/resp2-' + role)
        .set({ uid: identity.localId, nombre: 'Prueba ' + role, correo, rol: role, activo: true });
      return identity.idToken;
    };
    const admin = await make('admin');
    const user = await make('usuario');
    const target = firestore.doc('usuarios/resp2-usuario');
    const grant = (permisos: object, areaIds: string[] = [], versionPermisos = 4, token = admin) =>
      callFunction(
        'setAuthorizedUserPermissions',
        { documentId: target.id, versionPermisos, permisos, areaIds },
        token,
      );
    const profile = async () => {
      const response = await callFunction('bootstrapAuthorization', {}, user);
      expect(response.status).toBe(200);
      const { result } = await response.json();
      return { areaIds: [], ...result };
    };
    const empty = emptyPermissionMap();
    const own = { ...empty, misResponsivas: ['ver'] };
    const general = { ...empty, responsivas: ['ver', 'generar', 'confirmarEntrega', 'anular'] };
    const legacy = {
      categorias: [],
      fabricantes: [],
      modelosActivos: [],
      campus: [],
      areas: [],
      activos: [],
    };
    expect((await profile()).permisos).toEqual(empty);
    expect((await grant(own, [], 4, user)).status).toBe(403);
    expect((await callFunction('setAuthorizedUserPermissions', {})).status).toBe(401);
    expect((await grant(legacy)).status).toBe(400);
    expect((await grant(legacy, [], 3)).status).toBe(200);
    expect((await grant(own, [], 3)).status).toBe(400);
    expect((await grant(own)).status).toBe(200);
    expect(await profile()).toMatchObject({ permisos: own, areaIds: [] });
    expect((await callFunction('listAuthorizedUsers', {}, user)).status).toBe(403);
    expect((await grant(legacy, [], 3)).status).toBe(400);
    expect((await target.get()).get('permisos')).toEqual(own);
    await firestore.doc('campus/resp2').set({ activo: true, codigo: 'RSP' });
    for (const id of ['resp2-a', 'resp2-b'])
      await firestore.doc('areas/' + id).set({ activo: true, campusId: 'resp2', nombre: id });
    for (const ids of [[], ['resp2-a'], ['resp2-a', 'resp2-b']]) {
      expect((await grant(general, ids)).status).toBe(200);
      expect(await profile()).toMatchObject({ permisos: general, areaIds: ids });
    }
    expect((await grant(empty, [], 3)).status).toBe(400);
    expect((await target.get()).get('areaIds')).toEqual(['resp2-a', 'resp2-b']);
    expect((await grant(empty)).status).toBe(200);
    expect(await profile()).toMatchObject({ permisos: empty, areaIds: [] });
    await target.update({ activo: false });
    expect((await callFunction('bootstrapAuthorization', {}, user)).ok).toBe(false);
  }, 60000);

  it('MAN-037 MAN-038 intersects asset and closure scopes before counting, including archived and reclassified equipment', async () => {
    const f = await seedMaintenanceOverview(firestore);
    const viewer = await createIdentity('lector-man14@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const profile = firestore.doc('usuarios/man14-lector');
    const pc = firestore.doc('activos/' + f.shared);
    const grant = { activos: ['ver'], mantenimientos: ['ver'] };
    const request = { operation: 'assetHistory', view: 'activo', activoId: pc.id, page: 1 };
    const call = (patch: object = {}) =>
      callFunction('listMaintenanceVisits', { ...request, ...patch }, viewer.idToken);
    const history = async (patch: object = {}) => {
      const response = await call(patch);
      expect(response.status).toBe(200);
      return (await response.json()).result;
    };
    const visits = Array.from({ length: 12 }, (_, i) =>
      firestore.doc('mantenimientos/man14-cierre-' + i),
    );
    const summary = {
      area: 'Laboratorio MAN',
      tecnico: 'Técnico QA',
      observaciones: '',
      pendientes: 1,
      total: 2,
    };
    try {
      await profile.create({
        uid: viewer.localId,
        activo: true,
        rol: 'usuario',
        areaIds: [f.area],
        permisos: grant,
      });
      const batch = firestore.batch();
      visits.forEach((ref, i) =>
        batch.create(ref, {
          activoId: pc.id,
          estado: 'realizada',
          invitacionId: 'privada',
          cierre: {
            ...summary,
            fechaRealizada: '2026-01-' + String(i + 1).padStart(2, '0'),
            areaId: i === 11 ? f.otherArea : f.area,
            custodio: 'Persona',
            hallazgos: [{ descripcion: 'Interna' }],
            observaciones: i === 11 ? 'Otra área' : '',
          },
        }),
      );
      batch.update(firestore.doc('mantenimientos/visita-' + pc.id), { franja: '09:00-10:00' });
      await batch.commit();
      expect((await callFunction('listMaintenanceVisits', request)).status).toBe(401);
      for (const patch of [
        { areaId: f.otherArea },
        { usuarioId: viewer.localId },
        { view: 'todos' },
        { page: 0 },
        { page: 1.1 },
        { activoId: 'a/b' },
      ])
        expect((await call(patch)).status).toBe(400);
      for (const permisos of [
        { activos: ['ver'] },
        { mantenimientos: ['ver'] },
        { activos: ['ver'], misMantenimientos: ['ver'] },
      ]) {
        await profile.update({ permisos });
        expect((await call()).status).toBe(403);
      }
      await profile.update({ permisos: grant, activo: false });
      expect((await call()).status).toBe(403);
      await profile.update({ activo: true });
      const programada = { fecha: '2026-01-02', franja: '09:00-10:00' };
      const first = await history();
      expect(first).toMatchObject({ page: 1, total: 11, programada });
      expect(first.items).toHaveLength(10);
      expect(first.items[0]).toEqual({ ...summary, fechaRealizada: '2026-01-11' });
      expect(await history({ page: 99 })).toEqual({
        page: 2,
        total: 11,
        programada,
        items: [{ ...summary, fechaRealizada: '2026-01-01' }],
      });
      expect(await history({ activoId: f.projector })).toEqual({
        page: 1,
        total: 0,
        programada: null,
        items: [],
      });
      expect((await call({ view: 'historico' })).status).toBe(404);
      await pc.update({ areaId: f.otherArea });
      expect((await call()).status).toBe(404);
      expect((await call({ activoId: 'man14-inexistente' })).status).toBe(404);
      await profile.update({ areaIds: [f.otherArea] });
      expect(await history()).toEqual({
        programada,
        page: 1,
        total: 1,
        items: [{ ...summary, fechaRealizada: '2026-01-12', observaciones: 'Otra área' }],
      });
      await profile.update({ areaIds: [f.area, f.otherArea] });
      await pc.update({ mantenimientoProgramadoId: 'visita-man-otra' });
      expect((await history()).programada).toBeNull();
      await pc.update({
        mantenimientoProgramadoId: 'visita-' + pc.id,
        modeloId: 'man-modelo-proyector',
      });
      expect(await history()).toMatchObject({ total: 12, programada: null });
      await pc.update({ tipoEstado: 'archived', modeloId: f.pcModel });
      expect((await call()).status).toBe(404);
      expect(await history({ view: 'historico' })).toMatchObject({ total: 12, programada: null });
      await profile.update({ areaIds: [] });
      expect((await call({ view: 'historico' })).status).toBe(404);
    } finally {
      await Promise.all([profile, ...visits].map((ref) => ref.delete()));
      await auth.deleteUser(viewer.localId);
      await f.cleanup();
    }
  }, 60_000);

  it('MAN-039 follows one maintenance cycle through invitation, PDF, activities, closure and resolution to the next visit', async () => {
    const f = await seedMaintenance(firestore);
    const email = 'custodio-man14@tecplayacar.edu.mx';
    const holder = await createIdentity(email, { authorized: true, role: 'usuario' });
    const operator = await createIdentity('tecnico-man14@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const tech = firestore.doc('usuarios/man14-tecnico'),
      person = firestore.doc('usuarios/man14-persona');
    const pc = firestore.doc('activos/' + f.assigned),
      custody = pc.collection('custodias').doc('man-entrega');
    const invoke = async (data: object, who = operator, fn = 'manageMaintenanceSchedule') => {
      const response = await callFunction(fn, data, who.idToken);
      const body = await response.json();
      expect(response.status, JSON.stringify(body.error)).toBe(200);
      return body.result;
    };
    const history = () =>
      invoke(
        { operation: 'assetHistory', view: 'activo', activoId: pc.id, page: 1 },
        operator,
        'listMaintenanceVisits',
      );
    const mine = (vista: string) =>
      invoke(
        { operation: 'listMine', vista, search: '', page: 1 },
        holder,
        'listMaintenanceVisits',
      );
    const book = (fecha: string) =>
      invoke({
        operation: 'save',
        activoId: pc.id,
        version: 0,
        visitaId: null,
        solicitudId: randomUUID(),
        fecha,
      });
    try {
      await tech.create({
        uid: operator.localId,
        rol: 'admin',
        activo: true,
        nombre: 'Técnico MAN14',
      });
      await person.create({
        uid: holder.localId,
        rol: 'usuario',
        activo: true,
        correo: email,
        areaIds: [],
        permisos: { misMantenimientos: ['ver'] },
      });
      await custody.create({
        usuarioId: person.id,
        nombre: 'Custodio QA',
        fechaEntrega: Timestamp.now(),
      });
      expect(await history()).toEqual({ page: 1, total: 0, programada: null, items: [] });
      const booked = await book('2099-03-01');
      const ref = firestore.doc('mantenimientos/' + booked.visita.id);
      expect((await history()).programada).toEqual({ fecha: '2099-03-01' });
      const invitacionId = (await mine('programadas')).items[0].invitacionId;
      expect(invitacionId).toBeTruthy();
      await invoke({ operation: 'moveInvitation', invitacionId, fecha: '2099-03-02' }, holder);
      expect((await history()).programada).toEqual({ fecha: '2099-03-02' });
      const target = { visitaId: ref.id, areaId: f.area };
      expect(
        (await invoke({ ...target, operation: 'visitPdf', fecha: '2099-03-02' })).pdfBase64,
      ).toMatch(/^JVBER/u);
      const actividades = emptyActivities().map((a) => ({
        ...a,
        estado: 'realizada',
        observacion: 'Nota interna',
      }));
      expect(actividades).toHaveLength(9);
      await invoke({
        ...target,
        operation: 'saveActivities',
        versionActividades: 0,
        actividades,
        solicitudId: randomUUID(),
      });
      const fechaRealizada = deliveryDay(new Date());
      const close = {
        ...target,
        operation: 'closeVisit',
        version: 2,
        versionActividades: 1,
        fechaRealizada,
        observaciones: 'Equipo revisado',
        hallazgos: ['Revisar cable'],
        solicitudId: randomUUID(),
      };
      await invoke(close);
      await invoke(close);
      const saved = await ref.get(),
        count = (await ref.collection('eventos').get()).size;
      expect(saved.get('cierre.avisoCorreo')).toBe('simulado');
      const item = {
        fechaRealizada,
        observaciones: close.observaciones,
        area: 'Laboratorio MAN',
        tecnico: 'Técnico MAN14',
        pendientes: 1,
        total: 1,
      };
      expect(await history()).toEqual({ page: 1, total: 1, programada: null, items: [item] });
      expect((await mine('programadas')).total).toBe(0);
      expect((await mine('realizadas')).items).toEqual([
        { fecha: fechaRealizada, equipo: pc.id, placa: pc.id, observaciones: close.observaciones },
      ]);
      expect((await ref.get()).updateTime).toEqual(saved.updateTime);
      expect((await ref.collection('eventos').get()).size).toBe(count);
      await invoke({
        ...target,
        operation: 'resolveFinding',
        version: 3,
        solicitudId: randomUUID(),
        indice: 0,
        solucion: 'Sustituido',
      });
      await custody.update({ fechaDevolucion: Timestamp.now() });
      await pc.update({ asignado: false, custodiaId: FieldValue.delete() });
      await book('2099-04-01');
      expect(await history()).toEqual({
        page: 1,
        total: 1,
        programada: { fecha: '2099-04-01' },
        items: [{ ...item, pendientes: 0 }],
      });
      expect((await mine('realizadas')).total).toBe(1);
    } finally {
      const visits = await firestore
        .collection('mantenimientos')
        .where('activoId', '==', pc.id)
        .get();
      for (const v of visits.docs) await firestore.recursiveDelete(v.ref);
      await Promise.all([custody, tech, person].map((ref) => ref.delete()));
      await auth.deleteUser(holder.localId);
      await auth.deleteUser(operator.localId);
      await f.cleanup();
    }
  }, 60_000);

  it('MAN-033 MAN-034 MAN-035 MAN-036 scopes appointments and completed visits to different deliveries without areas', async () => {
    const f = await seedMaintenanceOverview(firestore);
    const email = 'actual-man13@tecplayacar.edu.mx';
    const actor = await createIdentity(email, { authorized: true, role: 'usuario' });
    const admin = await createIdentity('admin-man13@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const person = firestore.doc('usuarios/man13-persona'),
      other = firestore.doc('usuarios/man13-admin');
    const duplicate = firestore.doc('usuarios/man13-duplicado');
    const asset = firestore.doc('activos/' + f.assigned),
      visit = firestore.doc('mantenimientos/visita-' + f.assigned);
    const custody = asset.collection('custodias').doc('man-entrega'),
      next = asset.collection('custodias').doc('nueva');
    const invitation = '3'.repeat(48);
    const query = { operation: 'listMine', vista: 'programadas', page: 1, search: '' };
    const call = (data: object, token = actor.idToken) =>
      callFunction('listMaintenanceVisits', data, token);
    const mine = async (patch: object = {}, token = actor.idToken) => {
      const response = await call({ ...query, ...patch }, token);
      expect(response.status).toBe(200);
      return (await response.json()).result;
    };
    const closed = { vista: 'realizadas' };
    const grant = { misMantenimientos: ['ver'] };
    const legacy = firestore.doc('mantenimientos/man13-anterior');
    const extra = Array.from({ length: 10 }, (_, i) =>
      firestore.doc('mantenimientos/man13-extra-' + i),
    );
    try {
      const data = {
        uid: actor.localId,
        correo: email,
        rol: 'usuario',
        activo: true,
        nombre: 'Nombre repetido',
        areaIds: [],
        permisos: grant,
      };
      await person.create(data);
      await other.create({ uid: admin.localId, rol: 'admin', activo: true, nombre: data.nombre });
      await custody.update({ usuarioId: person.id, nombre: data.nombre });
      const fecha = '2099-05-01';
      const row = { fecha, placa: f.assigned, equipo: f.assigned };
      await visit.update({
        fechaProgramada: fecha,
        invitacionId: invitation,
        usuarioCustodioId: person.id,
        custodiaId: custody.id,
        respuestaInvitacion: null,
      });
      expect((await callFunction('listMaintenanceVisits', query)).status).toBe(401);
      expect((await call({})).status).toBe(403);
      for (const change of [
        { usuarioId: other.id },
        { areaId: f.area },
        { activoId: asset.id },
        { visitaId: visit.id },
        { vista: 'pendientes' },
        { search: 'x'.repeat(151) },
        { page: 0 },
      ]) {
        expect((await call({ ...query, ...change })).status).toBe(400);
      }
      expect(await mine()).toEqual({
        page: 1,
        total: 1,
        items: [{ ...row, respuesta: 'pendiente', invitacionId: invitation }],
      });
      expect((await mine({}, admin.idToken)).total).toBe(0);
      expect((await mine({ search: f.shared })).total).toBe(0);
      await visit.update({ respuestaInvitacion: 'aceptada' });
      expect((await mine()).items).toEqual([{ ...row, respuesta: 'aceptada' }]);
      await visit.update({ fechaProgramada: '2000-01-01', respuestaInvitacion: null });
      expect((await mine()).items).toEqual([{ ...row, fecha: '2000-01-01', respuesta: 'vencida' }]);
      await visit.update({ fechaProgramada: fecha, custodiaId: 'otra' });
      expect((await mine()).items).toEqual([{ ...row, respuesta: 'ninguna' }]);
      await visit.update({ custodiaId: custody.id, usuarioCustodioId: other.id });
      expect((await mine()).items).toEqual([{ ...row, respuesta: 'ninguna' }]);
      await asset.update({ tipoEstado: 'archived' });
      expect((await mine()).total).toBe(0);
      await asset.update({ tipoEstado: 'deployable' });
      await custody.update({ fechaDevolucion: new Date() });
      expect((await mine()).total).toBe(0);
      await next.create({ usuarioId: person.id, nombre: data.nombre, fechaEntrega: new Date() });
      await asset.update({ custodiaId: next.id });
      await visit.update({
        versionActividades: 1,
        actividades: emptyActivities().map((a) => ({
          ...a,
          estado: 'realizada',
          observacion: 'Solo técnico',
        })),
      });
      const day = deliveryDay(new Date());
      const close = {
        operation: 'closeVisit',
        visitaId: visit.id,
        areaId: f.area,
        version: 1,
        versionActividades: 1,
        solicitudId: randomUUID(),
        fechaRealizada: day,
        observaciones: 'Revisión completa',
        hallazgos: ['Detalle interno'],
      };
      expect((await callFunction('manageMaintenanceSchedule', close, actor.idToken)).status).toBe(
        403,
      );
      expect((await callFunction('manageMaintenanceSchedule', close, admin.idToken)).ok).toBe(true);
      const saved = await visit.get();
      expect(saved.get('cierre')).toMatchObject({
        usuarioCustodioId: person.id,
        custodiaId: next.id,
      });
      await next.update({ fechaDevolucion: FieldValue.serverTimestamp() });
      await asset.update({ areaId: f.otherArea, custodiaId: custody.id });
      await custody.update({ fechaDevolucion: FieldValue.delete(), usuarioId: other.id });
      await legacy.create({
        estado: 'realizada',
        activoId: asset.id,
        usuarioCustodioId: person.id,
        fechaCierre: saved.get('fechaCierre'),
        cierre: {
          custodio: data.nombre,
          placa: 'ANTERIOR',
          fechaRealizada: day,
          observaciones: 'Oculto',
        },
      });
      const result = {
        fecha: day,
        placa: f.assigned,
        equipo: f.assigned,
        observaciones: close.observaciones,
      };
      expect(await mine(closed)).toEqual({ items: [result], total: 1, page: 1 });
      expect((await mine(closed, admin.idToken)).total).toBe(0);
      expect((await mine({ ...closed, search: 'interno' })).total).toBe(0);
      expect((await mine({ ...closed, search: 'revision' })).total).toBe(1);
      expect((await mine()).total).toBe(0);
      await next.update({ usuarioId: other.id });
      expect((await mine(closed)).total).toBe(0);
      await next.update({ usuarioId: person.id });
      const batch = firestore.batch();
      extra.forEach((ref, i) =>
        batch.create(ref, {
          estado: 'realizada',
          activoId: asset.id,
          fechaCierre: saved.get('fechaCierre'),
          cierre: {
            ...saved.get('cierre'),
            fechaRealizada: '2001-01-0' + ((i % 9) + 1),
            observaciones: '',
          },
        }),
      );
      await batch.commit();
      const first = await mine(closed);
      expect(first.total).toBe(11);
      expect(first.items).toHaveLength(10);
      expect(first.items[0]).toEqual(result);
      const last = await mine({ ...closed, page: 5 });
      expect(last.page).toBe(2);
      expect(last.items).toEqual([
        { ...result, fecha: '2001-01-01', observaciones: 'Sin observaciones' },
      ]);
      await duplicate.create(data);
      expect((await call(query)).status).toBe(403);
      await duplicate.delete();
      await person.update({ rol: 'admin' });
      expect((await call(query)).status).toBe(403);
      await person.update({ rol: 'usuario', activo: false });
      expect((await call(query)).status).toBe(403);
      await person.update({ activo: true, permisos: { mantenimientos: ['ver'] } });
      expect((await call({ ...query, ...closed })).status).toBe(403);
    } finally {
      await firestore.recursiveDelete(visit);
      await Promise.all(
        [person, other, duplicate, next, legacy, ...extra].map((ref) => ref.delete()),
      );
      await auth.deleteUser(actor.localId);
      await auth.deleteUser(admin.localId);
      await f.cleanup();
    }
  }, 90000);

  it('MAN-030 MAN-031 MAN-032 uses only the current custody, preserves closure and never recreates a notice', async () => {
    const f = await seedMaintenanceOverview(firestore);
    const actor = await createIdentity('operador-man12@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const profile = firestore.doc('usuarios/man12-admin');
    const person = firestore.doc('usuarios/man12-actual');
    const asset = firestore.doc('activos/' + f.assigned);
    const custody = asset.collection('custodias').doc('man-entrega');
    const run = (data: object) => callFunction('manageMaintenanceSchedule', data, actor.idToken);
    const email = 'actual@tecplayacar.edu.mx';
    const cases = [
      { activo: true, correo: email, status: 'simulado' },
      { activo: false, correo: email, status: 'sin_destinatario' },
      { activo: true, correo: 'usuario@example.org', status: 'sin_destinatario' },
      { activo: true, correo: email, status: 'sin_custodio', returned: true },
    ];
    const visits = cases.map((_, i) => firestore.doc('mantenimientos/qa-man12-' + i));
    try {
      await profile.create({
        uid: actor.localId,
        rol: 'admin',
        activo: true,
        nombre: 'Administrador',
      });
      await custody.update({ usuarioId: person.id });
      for (const [i, visit] of visits.entries()) {
        const scenario = cases[i];
        await person.set({
          activo: scenario.activo,
          correo: scenario.correo,
          areaIds: [],
          rol: 'usuario',
        });
        if (scenario.returned) await custody.update({ fechaDevolucion: new Date() });
        await asset.update({ mantenimientoProgramadoId: visit.id });
        await visit.create({
          activoId: f.assigned,
          areaId: f.area,
          fechaProgramada: '2026-01-01',
          estado: 'programada',
          usuarioCustodioId: 'anterior',
          custodiaId: 'anterior',
          version: 1,
          versionActividades: 1,
          actividades: emptyActivities().map((a) => ({
            ...a,
            estado: 'realizada',
            observacion: 'Interna',
          })),
        });
        const target = { areaId: f.area, visitaId: visit.id };
        const request = {
          operation: 'closeVisit',
          ...target,
          version: 1,
          versionActividades: 1,
          solicitudId: randomUUID(),
          fechaRealizada: deliveryDay(new Date()),
          observaciones: 'Equipo listo',
          hallazgos: ['Interno'],
        };
        expect((await run({ ...request, correo: email })).ok).toBe(false);
        const result = (await (await run(request)).json()).result;
        expect(result).toMatchObject({ avisoCorreo: scenario.status, version: 2 });
        expect(JSON.stringify(result)).not.toContain(email);
        await person.delete();
        expect((await (await run(request)).json()).result).toEqual(result);
        const event = (await visit.collection('eventos').get()).docs;
        expect(event).toHaveLength(1);
        expect(event[0].get('avisoCorreo')).toBe(scenario.status);
        expect(JSON.stringify(event[0].data())).not.toMatch(/@|Equipo listo|Interno/u);
        const solution = await run({
          ...target,
          operation: 'resolveFinding',
          version: 2,
          indice: 0,
          solicitudId: randomUUID(),
          solucion: 'Listo',
        });
        expect((await solution.json()).result.avisoCorreo).toBe(scenario.status);
        const events = await visit.collection('eventos').get();
        expect(events.docs.filter((d) => d.get('avisoCorreo'))).toHaveLength(1);
        await visit.update({ 'cierre.avisoCorreo': FieldValue.delete() });
        const old = await run({ ...target, operation: 'readClosure' });
        expect((await old.json()).result.avisoCorreo).toBe('sin_registro');
      }
    } finally {
      for (const visit of visits) await firestore.recursiveDelete(visit);
      await profile.delete();
      await person.delete();
      await auth.deleteUser(actor.localId);
      await f.cleanup();
    }
  }, 60000);

  it('MAN-044 confirms the versioned list once and never replaces a saved or concurrent record', async () => {
    const f = await seedMaintenanceOverview(firestore);
    const actor = await createIdentity('cierre44@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const operator = firestore.doc('usuarios/tecnico44'),
      visit = firestore.doc('mantenimientos/visita-' + f.shared),
      other = firestore.doc('mantenimientos/visita-' + f.assigned),
      template = firestore.doc('mantenimiento_plantillas/44');
    const ledger = firestore.doc('mantenimiento_cupos/2026-01-02');
    const run = (data: object) => callFunction('manageMaintenanceSchedule', data, actor.idToken);
    const close = {
      operation: 'closeVisit',
      areaId: f.area,
      visitaId: visit.id,
      version: 1,
      versionActividades: 0,
      sinAnomalias: true,
      solicitudId: randomUUID(),
      hallazgos: [],
      observaciones: 'Equipo listo',
      fechaRealizada: deliveryDay(new Date()),
    };
    const rows = [
      { id: 'primera', label: 'Revisar la pantalla' },
      { id: 'segunda', label: 'Revisar la batería' },
    ];
    try {
      await operator.create({
        uid: actor.localId,
        activo: true,
        rol: 'usuario',
        areaIds: [f.area],
        nombre: 'Técnico QA',
        permisos: { mantenimientos: ['ver'] },
      });
      await template.create({ plantilla: { actividades: rows }, version: 44 });
      await ledger.create({ ocupados: { '09:00-10:00': 2 } });
      await visit.update({ plantillaVersion: 44, franja: '09:00-10:00' });
      expect((await run(close)).status).toBe(403);
      await operator.update({
        'permisos.mantenimientos': ['ver', 'registrar'],
        areaIds: [f.otherArea],
      });
      expect((await run(close)).ok).toBe(false);
      await operator.update({ areaIds: [f.area] });
      for (const change of [
        { sinAnomalias: false },
        { sinAnomalias: 1 },
        { fechaRealizada: '2099-01-01' },
        { version: 2 },
        { hallazgos: ['Reparación'] },
        { actividades: [] },
        { versionActividades: 1 },
      ]) {
        expect((await run({ ...close, ...change })).ok).toBe(false);
      }
      const pending = emptyActivities();
      pending[0].observacion = 'Nota privada';
      await other.update({ versionActividades: 1, actividades: pending });
      for (const versionActividades of [0, 1])
        expect((await run({ ...close, visitaId: other.id, versionActividades })).ok).toBe(false);
      expect((await other.get()).get('actividades')).toEqual(pending);
      expect((await visit.collection('eventos').get()).empty).toBe(true);
      expect((await ledger.get()).get('ocupados')).toEqual({ '09:00-10:00': 2 });
      const rival = { ...close, solicitudId: randomUUID() };
      const results = await Promise.all([run(close), run(rival)]);
      expect(results.filter((r) => r.ok)).toHaveLength(1);
      const winner = results[0].ok ? close : rival;
      const replay = await run(winner);
      expect(replay.ok).toBe(true);
      const expected = rows.map(({ id }) => ({ id, estado: 'realizada', observacion: '' }));
      expect((await replay.json()).result).toMatchObject({
        version: 2,
        versionActividades: 1,
        actividades: expected,
        plantillaVersion: 44,
        observaciones: close.observaciones,
        hallazgos: [],
      });
      expect((await run({ ...winner, observaciones: 'Otro texto' })).ok).toBe(false);
      const updated = await visit.get();
      expect(updated.data()).toMatchObject({
        estado: 'realizada',
        versionActividades: 1,
        actividades: expected,
        actividadesPor: actor.localId,
        cerradoPor: actor.localId,
        plantillaVersion: 44,
      });
      expect(updated.get('actividadesActualizadasEn')).toEqual(updated.get('fechaCierre'));
      const events = await visit.collection('eventos').get();
      expect(events.size).toBe(1);
      expect(events.docs[0].data()).toMatchObject({
        accion: 'cerrarVisita',
        sinAnomalias: true,
        operadorUid: actor.localId,
      });
      expect((await ledger.get()).get('ocupados')).toEqual({ '09:00-10:00': 1 });
      expect(
        (await firestore.doc('activos/' + f.shared).get()).get('mantenimientoProgramadoId'),
      ).toBeUndefined();
    } finally {
      await firestore.recursiveDelete(visit);
      for (const ref of [operator, ledger, template]) await ref.delete();
      await f.cleanup();
    }
  }, 90000);

  it('MAN-027 invalidates a pending invitation when closing without findings or optional notes', async () => {
    const f = await seedMaintenanceOverview(firestore);
    const email = 'operador-man11@tecplayacar.edu.mx';
    const actor = await createIdentity(email, { authorized: true, role: 'admin' });
    const profile = firestore.doc('usuarios/man11-admin');
    const visit = firestore.doc('mantenimientos/visita-' + f.assigned);
    const custody = firestore.doc('activos/' + f.assigned + '/custodias/man-entrega');
    const invitacionId = 'd'.repeat(48);
    const run = (data: object) => callFunction('manageMaintenanceSchedule', data, actor.idToken);
    try {
      await profile.create({
        uid: actor.localId,
        activo: true,
        rol: 'admin',
        correo: email,
        nombre: 'Operador QA',
      });
      await custody.update({ usuarioId: profile.id });
      await visit.update({
        fechaProgramada: '2099-03-12',
        usuarioCustodioId: profile.id,
        custodiaId: custody.id,
        invitacionId,
        respuestaInvitacion: null,
        versionActividades: 1,
        actividades: emptyActivities().map((answer) => ({ ...answer, estado: 'realizada' })),
      });
      expect((await run({ operation: 'viewInvitation', invitacionId })).ok).toBe(true);
      const result = await run({
        operation: 'closeVisit',
        visitaId: visit.id,
        areaId: f.area,
        solicitudId: randomUUID(),
        version: 1,
        versionActividades: 1,
        fechaRealizada: deliveryDay(new Date()),
        observaciones: '',
        hallazgos: [],
      });
      expect(result.ok).toBe(true);
      expect((await result.json()).result).toMatchObject({
        version: 2,
        observaciones: '',
        hallazgos: [],
      });
      expect((await run({ operation: 'acceptInvitation', invitacionId })).status).toBe(404);
      const response = await callFunction(
        'listMaintenanceVisits',
        { vista: 'realizadas', search: 'sin hallazgos' },
        actor.idToken,
      );
      expect((await response.json()).result).toMatchObject({
        total: 1,
        items: [{ placa: f.assigned, custodio: 'Técnica de prueba' }],
      });
      expect((await visit.collection('eventos').get()).size).toBe(1);
    } finally {
      await firestore.recursiveDelete(visit);
      await profile.delete();
      await auth.deleteUser(actor.localId);
      await f.cleanup();
    }
  }, 60000);

  it('MAN-027 MAN-028 MAN-029 MAN-031 closes once, releases one place and tracks findings in the original area', async () => {
    const f = await seedMaintenanceOverview(firestore);
    const actor = await createIdentity('tecnico-man11@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const profile = firestore.doc('usuarios/man11-tecnico'),
      asset = firestore.doc('activos/' + f.shared);
    const visit = firestore.doc('mantenimientos/visita-' + f.shared);
    const ledger = firestore.doc('mantenimiento_cupos/2026-01-02');
    const run = (data: object) => callFunction('manageMaintenanceSchedule', data, actor.idToken);
    const list = async (data: object) =>
      (await (await callFunction('listMaintenanceVisits', data, actor.idToken)).json()).result;
    const target = { visitaId: visit.id, areaId: f.area };
    const read = { ...target, operation: 'readClosure' };
    const close = {
      ...target,
      operation: 'closeVisit',
      version: 1,
      versionActividades: 1,
      solicitudId: randomUUID(),
      fechaRealizada: deliveryDay(new Date()),
      observaciones: '',
      hallazgos: ['Tecla suelta', 'Cable dañado'],
    };
    const solution = {
      ...target,
      operation: 'resolveFinding',
      version: 2,
      indice: 0,
      solicitudId: randomUUID(),
      solucion: 'Tecla reemplazada',
    };
    let next = '';
    try {
      await profile.create({
        uid: actor.localId,
        nombre: 'Técnico QA',
        activo: true,
        rol: 'usuario',
        areaIds: [f.area],
        permisos: { mantenimientos: ['ver', 'registrar'] },
      });
      await ledger.create({ ocupados: { '09:00-10:00': 2 } });
      await visit.update({
        franja: '09:00-10:00',
        invitacionId: 'e'.repeat(48),
        respuestaInvitacion: null,
      });
      expect((await callFunction('manageMaintenanceSchedule', close)).status).toBe(401);
      expect((await run({ ...close, versionActividades: 0 })).ok).toBe(false);
      const answers = emptyActivities().map((a) => ({ ...a, estado: 'realizada' }));
      answers[0].estado = 'noAplica';
      await visit.update({ versionActividades: 1, actividades: answers });
      expect((await run(close)).ok).toBe(false);
      answers[0].observacion = 'Dispositivo no instalado';
      await visit.update({ actividades: answers });
      for (const change of [
        { fechaRealizada: '2099-02-20' },
        { fechaRealizada: '2026-02-30' },
        { hallazgos: [' '] },
        { hallazgos: Array(31).fill('x') },
        { observaciones: 'x'.repeat(1001) },
        { tecnico: 'otro' },
        { version: 2 },
        { versionActividades: 0 },
        { areaId: f.otherArea },
      ]) {
        expect((await run({ ...close, ...change })).ok).toBe(false);
      }
      await profile.update({ 'permisos.mantenimientos': ['ver', 'programar'] });
      expect((await run(close)).status).toBe(403);
      await profile.update({ 'permisos.mantenimientos': ['ver', 'registrar'] });
      expect((await ledger.get()).get('ocupados')).toEqual({ '09:00-10:00': 2 });
      const rival = { ...close, solicitudId: randomUUID(), observaciones: 'Otro cierre' };
      const race = await Promise.all([run(close), run(rival)]);
      expect(race.filter((r) => r.ok)).toHaveLength(1);
      const winner = race[0].ok ? close : rival;
      expect((await run(winner)).ok).toBe(true);
      expect((await run({ ...winner, hallazgos: [] })).ok).toBe(false);
      expect((await ledger.get()).get('ocupados')).toEqual({ '09:00-10:00': 1 });
      expect((await asset.get()).get('mantenimientoProgramadoId')).toBeUndefined();
      expect((await visit.get()).data()).toMatchObject({
        estado: 'realizada',
        version: 2,
        actividades: answers,
        cerradoPor: actor.localId,
        cierre: {
          areaId: f.area,
          tecnico: 'Técnico QA',
          pendientes: 2,
          custodio: null,
          observaciones: winner.observaciones,
          avisoCorreo: 'sin_custodio',
        },
      });
      expect((await run({ ...target, operation: 'readActivities' })).status).toBe(404);
      expect(
        (
          await run({
            ...target,
            operation: 'saveActivities',
            versionActividades: 1,
            actividades: answers,
            solicitudId: randomUUID(),
          })
        ).status,
      ).toBe(404);
      expect((await list({ search: f.shared })).total).toBe(0);
      const summary = await list({ vista: 'pendientes', search: '2 de 2' });
      expect(summary.total).toBe(1);
      expect(summary.items[0].cierre).toEqual({
        fechaRealizada: close.fechaRealizada,
        pendientes: 2,
        total: 2,
      });
      await profile.update({ 'permisos.mantenimientos': ['ver', 'programar'] });
      const booked = await run({
        operation: 'save',
        activoId: f.shared,
        areaId: f.area,
        visitaId: null,
        version: 0,
        fecha: '2099-05-04',
        solicitudId: randomUUID(),
      });
      expect(booked.ok).toBe(true);
      next = (await booked.json()).result.visita.id;
      expect(next).not.toBe(visit.id);
      await asset.update({ areaId: f.otherArea });
      await firestore.doc('areas/' + f.area).update({ activo: false, nombre: 'Área retirada' });
      expect((await visit.get()).get('cierre')).toMatchObject({
        areaId: f.area,
        campusId: 'synthetic-campus',
        area: 'Laboratorio MAN',
      });
      expect((await run(read)).ok).toBe(true);
      expect((await run(solution)).status).toBe(403);
      await profile.update({
        areaIds: [f.otherArea],
        'permisos.mantenimientos': ['ver', 'registrar'],
      });
      expect((await run(read)).status).toBe(404);
      expect((await run({ ...solution, areaId: f.otherArea })).status).toBe(404);
      expect((await list({ vista: 'realizadas' })).total).toBe(0);
      await profile.update({ areaIds: [f.area] });
      expect((await run({ ...solution, solucion: '  ' })).status).toBe(400);
      expect((await run({ ...solution, indice: 9 })).ok).toBe(false);
      const alternate = { ...solution, solicitudId: randomUUID(), solucion: 'Teclado nuevo' };
      const solved = await Promise.all([run(solution), run(alternate)]);
      expect(solved.filter((s) => s.ok)).toHaveLength(1);
      const accepted = solved[0].ok ? solution : alternate;
      expect((await run(accepted)).ok).toBe(true);
      expect((await run({ ...solution, indice: 1, solicitudId: randomUUID() })).ok).toBe(false);
      expect((await run({ ...solution, version: 3, solicitudId: randomUUID() })).ok).toBe(false);
      const detail = (await (await run(read)).json()).result;
      expect(detail.hallazgos).toMatchObject([
        { solucion: accepted.solucion, resueltoPor: 'Técnico QA' },
        { solucion: null },
      ]);
      expect(
        (
          await run({
            ...solution,
            version: 3,
            indice: 1,
            solicitudId: randomUUID(),
            solucion: 'Cable nuevo',
          })
        ).ok,
      ).toBe(true);
      expect((await list({ vista: 'pendientes' })).total).toBe(0);
      expect((await list({ vista: 'realizadas', search: 'todos resueltos' })).total).toBe(1);
      expect((await visit.collection('eventos').get()).size).toBe(3);
      expect((await asset.get()).get('mantenimientoProgramadoId')).toBe(next);
      await profile.update({ activo: false });
      expect((await run(read)).status).toBe(403);
    } finally {
      if (next) await firestore.recursiveDelete(firestore.doc('mantenimientos/' + next));
      await firestore.recursiveDelete(visit);
      await ledger.delete();
      await profile.delete();
      await auth.deleteUser(actor.localId);
      await f.cleanup();
    }
  }, 90000);

  it('MAN-024 MAN-025 MAN-042 limits one response to the current holder and transfers the last place atomically', async () => {
    const f = await seedMaintenance(firestore);
    const holderEmail = 'holder10@tecplayacar.edu.mx';
    const holder = await createIdentity(holderEmail, { authorized: true, role: 'usuario' });
    const operator = await createIdentity('operator10@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const user = firestore.doc('usuarios/man10-holder'),
      admin = firestore.doc('usuarios/man10-admin');
    const pc = firestore.doc('activos/' + f.assigned),
      second = firestore.doc('activos/' + f.shared);
    const contact = pc.collection('custodias').doc('man-entrega'),
      another = second.collection('custodias').doc('man-otra');
    const hours = firestore.doc('mantenimiento_configuracion/horarios');
    const day = '2099-03-01',
      other = '2099-03-08';
    const source = firestore.doc('mantenimiento_cupos/' + day),
      target = firestore.doc('mantenimiento_cupos/' + other);
    const run = (data: object, as = holder) =>
      callFunction('manageMaintenanceSchedule', data, as.idToken);
    const book = async (
      activoId: string,
      fecha: string,
      version = 0,
      visitaId: string | null = null,
      slot?: string,
    ) => {
      const result = await run(
        {
          operation: 'save',
          activoId,
          fecha,
          version,
          visitaId,
          solicitudId: randomUUID(),
          ...(slot ? { franja: slot, revisionHorario: 1 } : {}),
        },
        operator,
      );
      expect(result.status).toBe(200);
      const data = (await result.json()).result;
      expect(data.invitacionId).toBeUndefined();
      const ref = firestore.doc('mantenimientos/' + data.visita.id);
      const invitacionId = (await ref.get()).get('invitacionId');
      expect(invitacionId).toMatch(/^[a-f0-9]{48}$/u);
      return { ref, invitacionId };
    };
    const date = '2099-01-01';
    try {
      await admin.create({
        uid: operator.localId,
        rol: 'admin',
        activo: true,
        correo: 'operator10@tecplayacar.edu.mx',
      });
      await user.create({
        uid: holder.localId,
        rol: 'usuario',
        activo: true,
        correo: holderEmail,
        areaIds: [],
        permisos: {},
      });
      await second.update({ asignado: true, custodiaId: another.id });
      for (const custody of [contact, another])
        await custody.create({
          usuarioId: user.id,
          nombre: 'Prueba',
          fechaEntrega: Timestamp.now(),
        });
      const { ref, invitacionId } = await book(pc.id, date);
      const view = { operation: 'viewInvitation', invitacionId },
        accept = { ...view, operation: 'acceptInvitation' };
      expect((await callFunction('manageMaintenanceSchedule', view)).status).toBe(401);
      for (const op of [
        'viewInvitation',
        'acceptInvitation',
        'invitationSlots',
        'moveInvitation',
      ]) {
        const request = {
          operation: op,
          invitacionId,
          ...(op === 'moveInvitation' || op === 'invitationSlots' ? { fecha: other } : {}),
        };
        expect((await run(request, operator)).status).toBe(404);
      }
      expect((await run({ ...view, invitacionId: '0'.repeat(48) })).status).toBe(404);
      expect((await run({ ...view, usuarioCustodioId: user.id })).status).toBe(400);
      expect((await run({ operation: 'candidates' })).status).toBe(403);
      await user.update({ activo: false });
      expect((await run(view)).status).toBe(403);
      await user.update({ activo: true });
      await contact.update({ fechaDevolucion: Timestamp.now() });
      expect((await run(accept)).status).toBe(404);
      await contact.update({ fechaDevolucion: FieldValue.delete() });
      await pc.update({ custodiaId: 'renovada' });
      expect((await run(view)).status).toBe(404);
      await pc.update({ custodiaId: contact.id, tipoEstado: 'archived' });
      expect((await run(view)).status).toBe(404);
      await pc.update({ tipoEstado: 'deployable' });
      await ref.update({ fechaProgramada: '2021-02-02' });
      expect((await run(accept)).status).toBe(404);
      await ref.update({ fechaProgramada: date });
      expect((await (await run(view)).json()).result).toEqual({
        placa: pc.id,
        equipo: pc.id,
        fecha: date,
        hoy: deliveryDay(new Date()),
        respuesta: null,
      });
      expect((await ref.collection('eventos').get()).size).toBe(1);
      expect((await run({ ...accept, correo: 'otro@tecplayacar.edu.mx' })).status).toBe(400);
      const event = (id: string) =>
        ref
          .collection('eventos')
          .doc('respuesta-' + id)
          .get();
      expect((await event(invitacionId)).exists).toBe(false);
      for (const response of await Promise.all([run(accept), run(accept)])) {
        expect(response.status).toBe(200);
        expect((await response.json()).result).toEqual({
          placa: pc.id,
          equipo: pc.id,
          fecha: date,
          hoy: deliveryDay(new Date()),
          respuesta: 'aceptada',
        });
      }
      const receipt = await event(invitacionId);
      expect(receipt.get('avisoCorreo')).toBe('simulado');
      expect(JSON.stringify(receipt.data())).not.toContain('@');
      expect((await ref.collection('eventos').get()).size).toBe(2);
      expect((await ref.get()).get('version')).toBe(2);
      expect((await run({ operation: 'moveInvitation', invitacionId, fecha: other })).status).toBe(
        409,
      );
      const fresh = await book(pc.id, '2099-02-05', 2, ref.id);
      expect((await run(view)).status).toBe(404);
      const change = {
        operation: 'moveInvitation',
        invitacionId: fresh.invitacionId,
        fecha: '2099-02-06',
      };
      expect((await run({ ...change, fecha: '2000-01-01' })).status).toBe(400);
      expect((await run(change)).status).toBe(200);
      expect((await run(change)).status).toBe(200);
      expect((await ref.get()).get('version')).toBe(4);
      expect((await ref.get()).get('fechaProgramada')).toBe(change.fecha);
      expect((await event(fresh.invitacionId)).data()).toMatchObject({
        avisoCorreo: 'simulado',
        fechaAnterior: '2099-02-05',
        fechaNueva: change.fecha,
        accion: 'cambiarHorario',
      });
      expect((await event(invitacionId)).updateTime).toEqual(receipt.updateTime);
      await hours.create({
        revision: 1,
        franjas: [
          { dia: 7, inicio: '09:00', fin: '10:00', cupo: 1 },
          { dia: 7, inicio: '10:00', fin: '11:00', cupo: 1 },
        ],
      });
      const a = await book(pc.id, day, 4, ref.id, '09:00-10:00');
      const b = await book(second.id, day, 0, null, '10:00-11:00');
      await ref.update({ versionActividades: 2 });
      const edition = (await ref.get()).get('plantillaVersion');
      for (const inv of [a, b]) {
        const slots = await run({
          operation: 'invitationSlots',
          invitacionId: inv.invitacionId,
          fecha: day,
        });
        expect((await slots.json()).result).toEqual({ revision: 1, franjas: [] });
      }
      const move = (id: string, revisionHorario = 1) =>
        run({
          operation: 'moveInvitation',
          invitacionId: id,
          fecha: other,
          franja: '09:00-10:00',
          revisionHorario,
        });
      expect((await move(a.invitacionId, 2)).ok).toBe(false);
      const race = await Promise.all([move(a.invitacionId), move(b.invitacionId)]);
      expect(race.map((r) => r.status).sort()).toEqual([200, 429]);
      const winner = race[0]?.ok ? a : b,
        loser = winner === a ? b : a;
      expect((await move(winner.invitacionId)).status).toBe(200);
      const replyRef = (booking: typeof a) =>
        booking.ref.collection('eventos').doc('respuesta-' + booking.invitacionId);
      expect((await replyRef(winner).get()).get('avisoCorreo')).toBe('simulado');
      expect((await replyRef(loser).get()).exists).toBe(false);
      expect((await target.get()).get('ocupados')).toEqual({ '09:00-10:00': 1 });
      const previous = await loser.ref.get();
      expect(previous.get('fechaProgramada')).toBe(day);
      expect(previous.get('respuestaInvitacion')).toBeNull();
      expect((await source.get()).get('ocupados')).toEqual({ [previous.get('franja')]: 1 });
      expect(
        (await run({ operation: 'acceptInvitation', invitacionId: loser.invitacionId })).ok,
      ).toBe(true);
      expect((await source.get()).get('ocupados')).toEqual({ [previous.get('franja')]: 1 });
      expect((await ref.get()).get('versionActividades')).toBe(2);
      expect((await ref.get()).get('plantillaVersion')).toBe(edition);
      const general = await callFunction(
        'listMaintenanceVisits',
        { search: 'cambio confirmado' },
        operator.idToken,
      );
      const listing = (await general.json()).result;
      expect(listing.items).toHaveLength(1);
      expect(listing.items[0].respuesta).toBe('cambiada');
      expect(JSON.stringify(listing)).not.toContain(winner.invitacionId);
    } finally {
      for (const asset of [pc, second]) {
        const id = (await asset.get()).get('mantenimientoProgramadoId');
        if (id) await firestore.recursiveDelete(firestore.doc('mantenimientos/' + id));
      }
      for (const doc of [contact, another, admin, user, source, target, hours]) await doc.delete();
      await f.cleanup();
    }
  }, 90000);

  it('MAN-042 resolves only the latest scheduler with current area access without blocking the holder', async () => {
    const f = await seedMaintenance(firestore);
    const make = (name: string, role = 'usuario') =>
      createIdentity(name + '@tecplayacar.edu.mx', { authorized: true, role });
    const [owner, first, latest] = await Promise.all([
      make('custodio42'),
      make('admin42', 'admin'),
      make('tecnico42'),
    ]);
    const pc = firestore.doc('activos/' + f.assigned),
      contact = pc.collection('custodias').doc('man-entrega');
    const user = firestore.doc('usuarios/user42'),
      admin = firestore.doc('usuarios/admin42'),
      tech = firestore.doc('usuarios/tech42'),
      duplicate = firestore.doc('usuarios/copy42');
    const profile = {
      uid: latest.localId,
      activo: true,
      rol: 'usuario',
      areaIds: [f.area],
      permisos: { mantenimientos: ['ver', 'programar'] },
      correo: 'tecnico42@tecplayacar.edu.mx',
    };
    const run = (data: object, as: SignInResult) =>
      callFunction('manageMaintenanceSchedule', data, as.idToken);
    try {
      await user.create({
        uid: owner.localId,
        rol: 'usuario',
        activo: true,
        correo: 'custodio42@tecplayacar.edu.mx',
        areaIds: [],
      });
      await admin.create({
        uid: first.localId,
        rol: 'admin',
        activo: true,
        correo: 'admin42@tecplayacar.edu.mx',
      });
      await contact.create({ usuarioId: user.id, nombre: 'Prueba', fechaEntrega: Timestamp.now() });
      const save = (fecha: string, as: SignInResult, version = 0, visitaId: string | null = null) =>
        run(
          {
            operation: 'save',
            fecha,
            visitaId,
            version,
            solicitudId: randomUUID(),
            activoId: pc.id,
          },
          as,
        );
      const booked = await save('2099-05-01', first);
      expect(booked.status).toBe(200);
      const ref = firestore.doc('mantenimientos/' + (await booked.json()).result.visita.id);
      const cases = [
        'inactive',
        'no-permission',
        'different-area',
        'synthetic',
        'external',
        'missing',
        'duplicate',
        'valid',
      ];
      for (const [index, key] of cases.entries()) {
        await tech.set(profile);
        await duplicate.delete();
        const refreshed = await save('2099-06-0' + (index + 1), latest, index * 2 + 1, ref.id);
        expect(refreshed.status).toBe(200);
        const visit = await ref.get(),
          invitacionId = visit.get('invitacionId');
        expect(visit.get('actualizadoPor')).toBe(latest.localId);
        expect(visit.get('creadoPor')).toBe(first.localId);
        if (key === 'inactive') await tech.update({ activo: false });
        if (key === 'no-permission') await tech.update({ permisos: { mantenimientos: ['ver'] } });
        if (key === 'different-area') await pc.update({ areaId: f.otherArea });
        if (key === 'synthetic') await tech.update({ qaLote: 'prueba' });
        if (key === 'external') await tech.update({ correo: 'fuera@example.org' });
        if (key === 'missing') await tech.delete();
        if (key === 'duplicate') await duplicate.create(profile);
        if (key === 'valid') await admin.update({ activo: false });
        const reply = await run({ operation: 'acceptInvitation', invitacionId }, owner);
        expect(reply.status).toBe(200);
        expect((await reply.json()).result.respuesta).toBe('aceptada');
        const receipt = await ref
          .collection('eventos')
          .doc('respuesta-' + invitacionId)
          .get();
        expect(receipt.get('avisoCorreo')).toBe(key === 'valid' ? 'simulado' : 'sin_destinatario');
        expect(JSON.stringify(receipt.data())).not.toContain('@');
        if (key === 'different-area') await pc.update({ areaId: f.area });
      }
    } finally {
      const id = (await pc.get()).get('mantenimientoProgramadoId');
      if (id) await firestore.recursiveDelete(firestore.doc('mantenimientos/' + id));
      for (const doc of [contact, admin, user, tech, duplicate]) await doc.delete();
      await f.cleanup();
    }
  }, 90000);

  it('MAN-020 MAN-021 validates the current holder, shares one notice per request and never trusts client mail data', async () => {
    const f = await seedMaintenance(firestore);
    const person = await createIdentity('man9-operator@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const profile = firestore.doc('usuarios/man9-operator');
    const recipient = firestore.doc('usuarios/man9-recipient');
    const alternate = firestore.doc('usuarios/man9-alternate');
    const asset = firestore.doc('activos/' + f.assigned);
    const custody = asset.collection('custodias').doc('man-entrega');
    const address = 'man9-destino@tecplayacar.edu.mx';
    const send = (input: object) =>
      callFunction('manageMaintenanceSchedule', input, person.idToken);
    const initial = {
      operation: 'save',
      activoId: f.assigned,
      areaId: f.area,
      fecha: '2099-04-01',
      visitaId: null,
      version: 0,
      solicitudId: randomUUID(),
    };
    try {
      await profile.create({
        uid: person.localId,
        rol: 'usuario',
        activo: true,
        permisos: { mantenimientos: ['ver', 'programar'] },
        areaIds: [f.area],
      });
      await recipient.create({ activo: true, correo: address, areaIds: [] });
      await alternate.create({ activo: true, correo: 'invalid@example.net', areaIds: [] });
      await custody.create({
        usuarioId: recipient.id,
        nombre: 'Custodia inicial',
        fechaEntrega: Timestamp.now(),
      });
      for (const field of [
        'correo',
        'to',
        'avisoCorreo',
        'asunto',
        'message',
        'destinatario',
        'canal',
      ]) {
        expect((await send({ ...initial, [field]: address })).status).toBe(400);
      }
      expect((await send({ ...initial, activoId: 'man-otra' })).status).toBe(404);
      expect((await asset.get()).get('mantenimientoProgramadoId')).toBeUndefined();
      const results = await Promise.all([send(initial), send(initial)]);
      for (const r of results) {
        expect(r.status).toBe(200);
        const data = (await r.json()).result;
        expect(data.avisoCorreo).toBe('simulado');
        expect(JSON.stringify(data)).not.toContain('@');
      }
      const id = (await asset.get()).get('mantenimientoProgramadoId');
      const visit = firestore.doc('mantenimientos/' + id);
      const events = visit.collection('eventos');
      expect((await events.get()).size).toBe(1);
      const first = await events.doc(initial.solicitudId).get();
      expect(first.get('avisoCorreo')).toBe('simulado');
      expect(JSON.stringify(first.data())).not.toContain(address);
      expect(JSON.stringify((await visit.get()).data())).not.toContain(address);
      const change = async (version: number, status: string) => {
        const input = {
          ...initial,
          visitaId: id,
          version,
          solicitudId: randomUUID(),
          fecha: '2099-04-0' + (version + 1),
        };
        const response = await send(input);
        expect(response.ok).toBe(true);
        expect((await response.json()).result.avisoCorreo).toBe(status);
        expect((await events.doc(input.solicitudId).get()).get('avisoCorreo')).toBe(status);
        expect((await visit.get()).get('fechaProgramada')).toBe(input.fecha);
      };
      await recipient.update({ activo: false });
      await change(1, 'sin_destinatario');
      expect((await (await send(initial)).json()).result.avisoCorreo).toBe('simulado');
      await custody.update({ usuarioId: alternate.id });
      await change(2, 'sin_destinatario');
      await alternate.update({ correo: 'man9-otro@tecplayacar.edu.mx' });
      await change(3, 'simulado');
      await alternate.delete();
      await change(4, 'sin_destinatario');
      await custody.update({ fechaDevolucion: Timestamp.now() });
      await change(5, 'sin_custodio');
      await profile.update({ areaIds: [] });
      expect((await send(initial)).status).toBe(404);
      expect((await events.get()).size).toBe(6);
    } finally {
      const id = (await asset.get()).get('mantenimientoProgramadoId');
      if (id) await firestore.recursiveDelete(firestore.doc('mantenimientos/' + id));
      await Promise.all([
        custody.delete(),
        profile.delete(),
        recipient.delete(),
        alternate.delete(),
      ]);
      await f.cleanup();
    }
  }, 60000);

  it('MAN-017 MAN-018 MAN-019 guards weekly edits and reserves the final institutional place once', async () => {
    const f = await seedMaintenance(firestore);
    const root = await createIdentity('man8-admin@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const operator = await createIdentity('man8-operador@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const admin = firestore.doc('usuarios/man8-admin'),
      user = firestore.doc('usuarios/man8-operador');
    const config = firestore.doc('mantenimiento_configuracion/horarios');
    const date = '2099-03-01',
      other = '2099-03-08',
      a = '09:00-10:00',
      b = '10:00-11:00';
    const ledger = firestore.doc('mantenimiento_cupos/' + date),
      otherLedger = firestore.doc('mantenimiento_cupos/' + other);
    const call = (data: object, person = root) =>
      callFunction('manageMaintenanceSchedule', data, person.idToken);
    const save = {
      operation: 'saveHours',
      revision: 0,
      franjas: [
        { dia: 7, inicio: '09:00', fin: '10:00', cupo: 1 },
        { dia: 7, inicio: '10:00', fin: '11:00', cupo: 1 },
      ],
    };
    const availability = { operation: 'availability', fecha: date };
    const request = (activoId: string) => ({
      operation: 'save',
      activoId,
      fecha: date,
      version: 0,
      visitaId: null,
      solicitudId: randomUUID(),
    });
    const ids = [f.shared, 'man-otra'];
    try {
      await admin.set({ uid: root.localId, rol: 'admin', activo: true });
      await user.set({
        uid: operator.localId,
        rol: 'usuario',
        activo: true,
        areaIds: [f.area],
        permisos: { mantenimientos: ['ver', 'programar'] },
      });
      expect((await call(save, operator)).status).toBe(403);
      expect((await call({ operation: 'readHours' }, operator)).status).toBe(403);
      expect((await (await call(availability, operator)).json()).result).toEqual({
        revision: 0,
        franjas: [],
      });
      expect((await call({ ...save, franjas: [] })).status).toBe(400);
      expect((await call({ ...save, franjas: [save.franjas[0], save.franjas[0]] })).status).toBe(
        400,
      );
      const edits = await Promise.all([call(save), call(save)]);
      expect(edits.filter((r) => r.ok)).toHaveLength(1);
      expect((await config.get()).get('revision')).toBe(1);
      expect((await call(request(f.shared), operator)).ok).toBe(false);
      expect(
        (await call({ ...request(f.shared), franja: a, revisionHorario: 1, fecha: '2099-03-02' }))
          .ok,
      ).toBe(false);
      const candidates = ids.map((id) => ({ ...request(id), franja: a, revisionHorario: 1 }));
      expect((await call(candidates[1], operator)).status).toBe(404);
      const actors = [operator, root];
      const results = await Promise.all(candidates.map((req, i) => call(req, actors[i])));
      expect(results.map((r) => r.status).sort()).toEqual([200, 429]);
      const winner = results[0].ok ? 0 : 1,
        loser = 1 - winner;
      const current = (await results[winner].json()).result.visita;
      const ref = firestore.doc('mantenimientos/' + current.id);
      expect((await call(candidates[winner], actors[winner])).ok).toBe(true);
      expect((await call({ ...candidates[winner], franja: b }, actors[winner])).ok).toBe(false);
      expect((await ref.collection('eventos').get()).size).toBe(1);
      expect((await ledger.get()).get('ocupados')).toEqual({ [a]: 1 });
      const free = (await (await call(availability, operator)).json()).result;
      expect(free.franjas[0].disponibles).toBe(0);
      expect(JSON.stringify(free)).not.toContain('man-otra');
      expect((await call({ ...candidates[loser], franja: b })).ok).toBe(true);
      const move = {
        ...candidates[winner],
        franja: b,
        visitaId: ref.id,
        version: 1,
        solicitudId: randomUUID(),
      };
      expect((await call(move)).status).toBe(429);
      expect((await ref.get()).get('franja')).toBe(a);
      expect((await ledger.get()).get('ocupados')).toEqual({ [a]: 1, [b]: 1 });
      const capture = {
        operation: 'saveActivities',
        visitaId: ref.id,
        areaId: (await ref.get()).get('areaId'),
        solicitudId: randomUUID(),
        versionActividades: 0,
        actividades: emptyActivities(),
      };
      capture.actividades[0].estado = 'realizada';
      expect((await call(capture)).ok).toBe(true);
      expect(
        (
          await call({
            ...save,
            revision: 1,
            franjas: save.franjas.map((r) => ({ ...r, cupo: 2 })),
          })
        ).ok,
      ).toBe(true);
      expect((await call(move)).ok).toBe(false);
      expect((await call({ ...move, revisionHorario: 2 })).ok).toBe(true);
      expect((await ledger.get()).get('ocupados')).toEqual({ [b]: 2 });
      const next = {
        ...move,
        version: 2,
        revisionHorario: 2,
        fecha: other,
        solicitudId: randomUUID(),
      };
      expect((await call(next)).ok).toBe(true);
      expect((await call(next)).ok).toBe(true);
      expect((await ledger.get()).get('ocupados')).toEqual({ [b]: 1 });
      expect((await otherLedger.get()).get('ocupados')).toEqual({ [b]: 1 });
      expect((await ref.get()).data()).toMatchObject({
        franja: b,
        fechaProgramada: other,
        version: 3,
        plantillaVersion: 0,
        actividades: capture.actividades,
      });
      const pdf = {
        operation: 'visitPdf',
        visitaId: ref.id,
        fecha: other,
        areaId: capture.areaId,
        franja: b,
      };
      expect((await call(pdf)).ok).toBe(true);
      expect((await call({ ...pdf, franja: a })).ok).toBe(false);
      await user.update({ areaIds: [] });
      expect((await call(availability, operator)).status).toBe(403);
      await admin.update({ activo: false });
      expect((await call(save)).status).toBe(403);
    } finally {
      for (const id of ids) {
        const visit = (await firestore.doc('activos/' + id).get()).get('mantenimientoProgramadoId');
        if (visit) await firestore.recursiveDelete(firestore.doc('mantenimientos/' + visit));
      }
      await Promise.all([
        admin.delete(),
        user.delete(),
        config.delete(),
        ledger.delete(),
        otherLedger.delete(),
        auth.deleteUser(root.localId),
        auth.deleteUser(operator.localId),
      ]);
      await f.cleanup();
    }
  }, 90000);

  it('MAN-013 MAN-014 MAN-015 MAN-016 MAN-048 restricts publication and freezes each visit at scheduling even across changes', async () => {
    const f = await seedMaintenance(firestore);
    const id = await createIdentity('plantilla-man6@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const profile = firestore.doc('usuarios/man6-admin');
    const custody = firestore.doc('activos/' + f.assigned + '/custodias/man-entrega');
    const admin = (data: object) => callFunction('manageMaintenanceSettings', data, id.idToken);
    const run = (data: object) => callFunction('manageMaintenanceSchedule', data, id.idToken);
    const create = (activoId: string) => ({
      operation: 'save',
      activoId,
      visitaId: null,
      version: 0,
      fecha: '2099-03-01',
      solicitudId: randomUUID(),
    });
    const config = firestore.doc('mantenimiento_configuracion/plantilla');
    const versions = firestore.collection('mantenimiento_plantillas');
    try {
      await profile.set({ uid: id.localId, rol: 'usuario', activo: true });
      expect((await callFunction('manageMaintenanceSettings', { operation: 'read' })).status).toBe(
        401,
      );
      expect((await admin({ operation: 'read' })).status).toBe(403);
      await profile.update({ rol: 'admin' });
      const initial = initialTemplate();
      expect((await (await admin({ operation: 'read' })).json()).result).toMatchObject({
        version: 0,
        revision: 0,
        publicada: initial,
      });
      expect((await config.get()).exists).toBe(false);
      const png =
        'data:image/png;base64,' +
        (
          await sharp({ create: { width: 2, height: 2, channels: 3, background: 'white' } })
            .png()
            .toBuffer()
        ).toString('base64');
      const plantilla = {
        ...initial,
        logoInstitucion: png,
        logoUnidad: png,
        actividades: [{ id: 'pieza', label: 'Pieza de ejemplo' }, initial.actividades[0]],
      };
      const save = { operation: 'draft', revision: 0, plantilla };
      const previousNames = { institucion: 'Institución antigua', unidad: 'Unidad antigua' };
      for (const patch of [
        previousNames,
        { actividades: [] },
        { actividades: [...plantilla.actividades, { id: 'otra', label: ' PIEZA de ejemplo ' }] },
        { actividades: [...plantilla.actividades, { id: 'pieza', label: 'Repetida' }] },
        { titulo: ' ' },
        { logoUnidad: 'data:image/png;base64,QUJD' },
        { logoInstitucion: 'data:image/svg+xml;base64,QUJD' },
        { extra: true },
      ]) {
        expect((await admin({ ...save, plantilla: { ...plantilla, ...patch } })).status).toBe(400);
      }
      expect((await admin(save)).ok).toBe(true);
      const draft = (await config.get()).get('borrador');
      expect(draft).not.toHaveProperty('institucion');
      expect(draft).not.toHaveProperty('unidad');
      await config.update({ borrador: { ...draft, ...previousNames } });
      expect((await (await admin({ operation: 'read' })).json()).result.borrador).toEqual(draft);
      await custody.set({ usuarioId: 'demo', nombre: 'Persona QA', fechaEntrega: Timestamp.now() });
      const first = (await (await run(create(f.assigned))).json()).result.visita;
      const firstRef = firestore.doc('mantenimientos/' + first.id);
      expect((await firstRef.get()).get('plantillaVersion')).toBe(0);
      const publish = { ...save, operation: 'publish', revision: 1 };
      const race = await Promise.all([admin(publish), admin(publish)]);
      expect(race.filter((r) => r.ok)).toHaveLength(1);
      expect((await versions.get()).size).toBe(1);
      const saved = (await versions.doc('1').get()).get('plantilla');
      await versions.doc('1').update({ plantilla: { ...saved, ...previousNames } });
      const legacy = await versions.doc('1').get();
      expect(
        (await (await admin({ operation: 'version', version: 1 })).json()).result.plantilla,
      ).toEqual(saved);
      const request = create(f.shared);
      const visit = (await (await run(request)).json()).result.visita;
      const read = { operation: 'readActivities', visitaId: visit.id, areaId: f.area };
      const answers = emptyActivities(plantilla.actividades);
      expect((await (await run(read)).json()).result).toMatchObject({
        plantillaVersion: 1,
        definiciones: plantilla.actividades,
        actividades: answers,
      });
      answers[0].estado = 'realizada';
      const capture = {
        ...read,
        operation: 'saveActivities',
        actividades: answers,
        versionActividades: 0,
        solicitudId: randomUUID(),
      };
      expect((await run({ ...capture, actividades: emptyActivities() })).status).toBe(400);
      expect((await run(capture)).ok).toBe(true);
      expect((await admin({ ...publish, revision: 2, plantilla: initial })).ok).toBe(true);
      expect(
        (await (await admin({ operation: 'version', version: 1 })).json()).result.plantilla
          .actividades,
      ).toEqual(plantilla.actividades);
      expect((await (await admin({ operation: 'read' })).json()).result.historial).toHaveLength(2);
      expect(
        (
          await run({
            ...request,
            visitaId: visit.id,
            version: 1,
            fecha: '2099-03-23',
            solicitudId: randomUUID(),
          })
        ).ok,
      ).toBe(true);
      expect((await (await run(read)).json()).result).toMatchObject({
        plantillaVersion: 1,
        versionActividades: 1,
        actividades: answers,
      });
      expect(
        (await (await run({ ...read, visitaId: first.id })).json()).result.actividades,
      ).toEqual(emptyActivities());
      const pdf = { ...read, operation: 'visitPdf', fecha: '2099-03-23' };
      const snapshot = await firestore.doc('mantenimientos/' + visit.id).get();
      const response = await run(pdf);
      expect(response.status).toBe(200);
      const file = (await response.json()).result;
      expect(file.plantillaVersion).toBe(1);
      expect((await legacy.ref.get()).updateTime).toEqual(legacy.updateTime);
      expect(Buffer.from(file.pdfBase64, 'base64').toString('latin1')).toContain('/Subtype /Image');
      expect((await snapshot.ref.get()).updateTime).toEqual(snapshot.updateTime);
      expect((await snapshot.ref.collection('eventos').get()).size).toBe(3);
      expect((await run({ ...pdf, fecha: request.fecha })).status).toBe(400);
      expect((await run({ ...pdf, plantillaVersion: 2 })).status).toBe(400);
      expect(
        (await (await run({ ...pdf, visitaId: first.id, fecha: request.fecha })).json()).result
          .plantillaVersion,
      ).toBe(0);
      await profile.update({ activo: false });
      expect((await run(pdf)).status).toBe(403);
      expect((await admin({ ...save, revision: 3 })).status).toBe(403);
      expect((await config.get()).get('revision')).toBe(3);
      await profile.update({ activo: true });
      await versions.doc('1').delete();
      expect((await run(pdf)).status).toBe(400);
      expect((await run(read)).status).not.toBe(200);
    } finally {
      for (const key of [f.assigned, f.shared]) {
        const visit = (await firestore.doc('activos/' + key).get()).get(
          'mantenimientoProgramadoId',
        );
        if (visit) await firestore.recursiveDelete(firestore.doc('mantenimientos/' + visit));
      }
      await Promise.all([
        config.delete(),
        versions.doc('1').delete(),
        versions.doc('2').delete(),
        custody.delete(),
        profile.delete(),
        auth.deleteUser(id.localId),
      ]);
      await f.cleanup();
    }
  }, 90000);

  it('MAN-012 MAN-015 authorizes activity capture by current area and preserves independent schedule and activity versions', async () => {
    const fixture = await seedMaintenanceOverview(firestore);
    const user = await createIdentity('captura-man5@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const profile = firestore.doc('usuarios/man5-captura');
    const visit = firestore.doc('mantenimientos/visita-' + fixture.shared);
    const asset = firestore.doc('activos/' + fixture.shared);
    const read = { operation: 'readActivities', visitaId: visit.id, areaId: fixture.area };
    const run = (input: object) => callFunction('manageMaintenanceSchedule', input, user.idToken);
    try {
      await profile.set({
        uid: user.localId,
        activo: true,
        rol: 'usuario',
        areaIds: [fixture.area],
        permisos: { mantenimientos: ['ver', 'registrar'] },
      });
      const pdf = { ...read, operation: 'visitPdf', fecha: '2026-01-02' };
      expect((await callFunction('manageMaintenanceSchedule', pdf)).status).toBe(401);
      const initialPdf = (await (await run(pdf)).json()).result;
      expect(initialPdf.plantillaVersion).toBe(0);
      expect(initialPdf.pdfBase64).toMatch(/^JVBER/u);
      expect((await run({ ...pdf, visitaId: 'visita-' + fixture.archived })).status).toBe(404);
      const before = await run(read);
      expect(before.status).toBe(200);
      expect((await before.json()).result).toEqual({
        versionActividades: 0,
        actividades: emptyActivities(),
      });
      expect((await visit.get()).get('actividades')).toBeUndefined();
      const answers = emptyActivities();
      answers[0].estado = 'realizada';
      answers[1].estado = 'noAplica';
      answers[1].observacion = 'Equipo sin este conector';
      const save = {
        ...read,
        operation: 'saveActivities',
        versionActividades: 0,
        solicitudId: randomUUID(),
        actividades: answers,
      };
      for (const invalid of [
        answers.slice(1),
        [answers[0], ...answers.slice(0, -1)],
        answers.map((x) => (x.estado === 'noAplica' ? { ...x, observacion: '  ' } : x)),
        answers.map((x) => ({ ...x, estado: 'cerrada' })),
      ]) {
        expect((await run({ ...save, actividades: invalid })).status).toBe(400);
      }
      expect((await run({ ...read, visitaId: 'visita-' + fixture.projector })).status).toBe(404);
      expect((await run({ ...read, visitaId: 'visita-' + fixture.archived })).status).toBe(404);
      const second = {
        ...save,
        solicitudId: randomUUID(),
        actividades: answers.map((x) => ({ ...x, observacion: 'Otra captura' })),
      };
      const race = await Promise.all([run(save), run(second)]);
      expect(race.map((r) => r.status).sort()).toEqual([200, 400]);
      const winner = race[0].ok ? save : second;
      expect((await run(winner)).ok).toBe(true);
      expect((await run({ ...winner, actividades: emptyActivities() })).ok).toBe(false);
      expect((await visit.collection('eventos').get()).size).toBe(1);
      const update = {
        ...winner,
        versionActividades: 1,
        solicitudId: randomUUID(),
        actividades: emptyActivities().map((x) => ({ ...x, estado: 'realizada' })),
      };
      expect((await run(update)).ok).toBe(true);
      expect((await visit.get()).get('estado')).toBe('programada');
      const reschedule = {
        operation: 'save',
        activoId: fixture.shared,
        visitaId: visit.id,
        version: 1,
        fecha: '2099-03-20',
        solicitudId: randomUUID(),
      };
      expect((await run(reschedule)).status).toBe(403);
      await profile.update({ 'permisos.mantenimientos': ['ver', 'programar'] });
      expect((await run(read)).status).toBe(403);
      expect((await run(update)).status).toBe(403);
      expect((await run(pdf)).status).toBe(403);
      expect((await run(reschedule)).ok).toBe(true);
      expect((await visit.get()).data()).toMatchObject({
        version: 2,
        versionActividades: 2,
        actividades: update.actividades,
        estado: 'programada',
      });
      await profile.update({ 'permisos.mantenimientos': ['ver', 'registrar'] });
      await asset.update({ areaId: fixture.otherArea });
      expect((await run({ ...pdf, fecha: reschedule.fecha })).status).toBe(404);
      expect(
        (await run({ ...pdf, areaId: fixture.otherArea, fecha: reschedule.fecha })).status,
      ).toBe(404);
      expect((await run(read)).status).toBe(404);
      await profile.update({ areaIds: [fixture.area, fixture.otherArea] });
      expect((await run(update)).ok).toBe(false);
      expect((await run({ ...read, areaId: fixture.otherArea })).ok).toBe(true);
      await profile.update({ activo: false });
      expect((await run({ ...read, areaId: fixture.otherArea })).status).toBe(403);
    } finally {
      await firestore.recursiveDelete(visit);
      await profile.delete();
      await auth.deleteUser(user.localId);
      await fixture.cleanup();
    }
  }, 60000);

  it('AUD-FUN-001 cancela una sola vez con motivo, área actual, revisión de avances y sin perder la cita', async () => {
    const f = await seedMaintenanceOverview(firestore);
    const actor = await createIdentity('qa-cancelacion@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const profile = firestore.doc('usuarios/cancel-35'),
      asset = firestore.doc('activos/' + f.shared);
    const visit = firestore.doc('mantenimientos/visita-' + f.shared);
    const ledger = firestore.doc('mantenimiento_cupos/2026-01-02');
    const run = (data: object) => callFunction('manageMaintenanceSchedule', data, actor.idToken);
    const request = {
      operation: 'cancelVisit',
      visitaId: visit.id,
      areaId: f.area,
      version: 1,
      versionActividades: 0,
      solicitudId: randomUUID(),
      motivo: 'Baja del equipo',
    };
    try {
      await profile.set({
        uid: actor.localId,
        nombre: 'QA',
        rol: 'usuario',
        activo: true,
        areaIds: [f.area],
        permisos: { mantenimientos: ['programar'] },
      });
      await ledger.create({ ocupados: { '09:00-10:00': 2 } });
      await visit.update({
        franja: '09:00-10:00',
        invitacionId: 'f'.repeat(48),
        respuestaInvitacion: 'aceptada',
      });
      expect((await run(request)).status).toBe(403);
      await profile.update({ 'permisos.mantenimientos': ['ver', 'programar'] });
      expect((await run({ ...request, motivo: '   ' })).status).toBe(400);
      const exceptions = (
        await (
          await callFunction('listMaintenanceVisits', { vista: 'regularizar' }, actor.idToken)
        ).json()
      ).result;
      expect(exceptions.items.map((row: { placa: string }) => row.placa).sort()).toEqual(
        [f.projector, f.archived].sort(),
      );
      const legacy = { ...request, visitaId: 'visita-' + f.archived, solicitudId: randomUUID() };
      expect((await run(legacy)).ok).toBe(true);
      expect((await run(legacy)).ok).toBe(true);
      await asset.update({ areaId: f.otherArea });
      expect((await run(request)).ok).toBe(false);
      expect((await run({ ...request, areaId: f.otherArea })).status).toBe(403);
      await asset.update({ areaId: f.area });
      const activities = emptyActivities();
      await visit.update({ versionActividades: 1, actividades: activities });
      const reviewed = { ...request, versionActividades: 1 };
      expect((await run(reviewed)).status).toBe(403);
      await profile.update({ 'permisos.mantenimientos': ['ver', 'programar', 'registrar'] });
      expect((await run(request)).status).toBe(400);
      expect((await run({ ...reviewed, version: 2 })).status).toBe(400);
      expect((await ledger.get()).get('ocupados')).toEqual({ '09:00-10:00': 2 });
      const race = await Promise.all([
        run(reviewed),
        run(reviewed),
        run({ ...reviewed, solicitudId: randomUUID() }),
      ]);
      expect(race.filter((r) => r.ok).length).toBe(race[0].ok ? 2 : 1);
      expect(race[0].ok).toBe(race[1].ok);
      expect(race[0].ok).not.toBe(race[2].ok);
      const cancelled = await visit.get();
      expect(cancelled.data()).toMatchObject({
        estado: 'cancelada',
        invitacionId: null,
        version: 2,
        actividades: activities,
        cancelacion: { motivo: request.motivo, areaId: f.area, operadorUid: actor.localId },
      });
      expect(
        (
          await run({
            ...reviewed,
            solicitudId: cancelled.get('cancelacion.solicitudId'),
            motivo: 'Otro motivo',
          })
        ).ok,
      ).toBe(false);
      expect((await visit.collection('eventos').get()).size).toBe(1);
      expect((await asset.get()).get('mantenimientoProgramadoId')).toBeUndefined();
      expect((await ledger.get()).get('ocupados')).toEqual({ '09:00-10:00': 1 });
    } finally {
      for (const ref of [visit, firestore.doc('mantenimientos/visita-' + f.archived)]) {
        for (const row of (await ref.collection('eventos').get()).docs) await row.ref.delete();
      }
      await Promise.all([
        profile.delete(),
        ledger.delete(),
        auth.deleteUser(actor.localId),
        f.cleanup(),
      ]);
    }
  }, 60000);

  it('MAN-007 MAN-008 scopes the general agenda before filters, counts and pagination and follows a moved asset', async () => {
    const fixture = await seedMaintenanceOverview(firestore);
    const user = await createIdentity('lector-man4@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const admin = await createIdentity('admin-man4@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const profile = firestore.doc('usuarios/man4-lector'),
      supervisor = firestore.doc('usuarios/man4-admin');
    const request = (data: object = {}, token = user.idToken) =>
      callFunction('listMaintenanceVisits', data, token);
    const list = async (data: object = {}, token = user.idToken) => {
      const response = await request(data, token);
      expect(response.status).toBe(200);
      return (await response.json()).result;
    };
    try {
      await profile.set({
        uid: user.localId,
        activo: true,
        rol: 'usuario',
        areaIds: [fixture.area],
        permisos: { mantenimientos: ['ver'] },
      });
      await supervisor.set({ uid: admin.localId, activo: true, rol: 'admin' });
      expect((await callFunction('listMaintenanceVisits', {})).status).toBe(401);
      expect((await request({ page: 0 })).status).toBe(400);
      expect((await request({ uid: admin.localId })).status).toBe(400);
      const first = await list();
      expect(first.total).toBe(11);
      expect(first.items).toHaveLength(10);
      expect(first.items[0]).toMatchObject({
        placa: fixture.assigned,
        custodio: 'Técnica de prueba',
        fecha: '2026-01-01',
      });
      expect(await list({ page: 9 })).toMatchObject({ page: 2, items: [{ placa: 'man-fila-8' }] });
      expect(first.areas.map((a: { id: string }) => a.id)).toEqual([fixture.area]);
      expect(await list({ areaId: fixture.otherArea })).toMatchObject({ items: [], total: 0 });
      expect(await list({ search: 'tecnica' })).toMatchObject({ total: 1 });
      expect(await list({ search: '02/01/2026' })).toMatchObject({
        items: [{ placa: fixture.shared, custodio: null }],
      });
      expect((await list({}, admin.idToken)).total).toBe(12);
      const shared = firestore.doc('activos/' + fixture.shared);
      await shared.update({ areaId: fixture.otherArea });
      expect((await list({ search: fixture.shared })).total).toBe(0);
      await profile.update({ areaIds: [fixture.otherArea] });
      expect(await list({ search: fixture.shared })).toMatchObject({
        total: 1,
        items: [{ areaId: fixture.otherArea, fecha: '2026-01-02' }],
      });
      await profile.update({ areaIds: [fixture.area, fixture.otherArea] });
      expect((await list()).total).toBe(12);
      await firestore
        .doc('mantenimientos/visita-' + fixture.shared)
        .update({ activoId: fixture.assigned });
      expect((await list({ search: fixture.shared })).total).toBe(0);
      await profile.update({ areaIds: [] });
      expect(await list()).toEqual({ total: 0, page: 1, items: [], areas: [], sinAreas: true });
      await profile.update({ permisos: { misMantenimientos: ['ver'] } });
      expect((await request()).status).toBe(403);
    } finally {
      await Promise.all([
        profile.delete(),
        supervisor.delete(),
        auth.deleteUser(user.localId),
        auth.deleteUser(admin.localId),
        fixture.cleanup(),
      ]);
    }
  }, 60000);

  it('MAN-005 MAN-006 MAN-009 MAN-010 schedules eligible computers by area, serializes competing dates and preserves the visit', async () => {
    const fixture = await seedMaintenance(firestore);
    const person = await createIdentity('man-agenda@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const profile = firestore.doc('usuarios/man-agenda');
    const custody = firestore.doc('activos/' + fixture.assigned + '/custodias/man-entrega');
    const run = (data: object) => callFunction('manageMaintenanceSchedule', data, person.idToken);
    const find = (placa: string) => run({ operation: 'lookup', placa });
    const initial = (activoId: string) => ({
      operation: 'save',
      activoId,
      visitaId: null,
      version: 0,
      fecha: '2099-03-01',
      solicitudId: randomUUID(),
    });
    try {
      await profile.set({
        uid: person.localId,
        rol: 'usuario',
        activo: true,
        permisos: { mantenimientos: ['ver', 'programar'] },
        areaIds: [fixture.area],
      });
      await custody.set({
        usuarioId: 'custodio-sin-areas',
        nombre: 'Persona QA',
        fechaEntrega: Timestamp.now(),
      });
      expect(
        (
          await callFunction('manageMaintenanceSchedule', {
            operation: 'lookup',
            placa: fixture.shared,
          })
        ).status,
      ).toBe(401);
      for (const id of [fixture.archived, fixture.projector, 'man-otra', 'inexistente']) {
        expect((await find(id)).status).toBe(404);
        expect((await run(initial(id))).status).toBe(404);
      }
      expect((await (await find(fixture.shared.toUpperCase())).json()).result).toMatchObject({
        custodio: null,
        visita: null,
      });
      expect((await (await find(fixture.assigned)).json()).result.custodio).toBe('Persona QA');
      const list = async () => (await (await run({ operation: 'candidates' })).json()).result.items;
      expect((await list()).map((item: { id: string }) => item.id).sort()).toEqual(
        [fixture.shared, fixture.assigned].sort(),
      );
      expect((await run({ ...initial(fixture.shared), areaId: fixture.otherArea })).ok).toBe(false);
      expect((await run({ operation: 'candidates', areaId: fixture.otherArea })).status).toBe(400);
      const shared = initial(fixture.shared),
        assigned = initial(fixture.assigned);
      for (const date of ['2000-01-01', '2099-02-30'])
        expect((await run({ ...shared, fecha: date })).status).toBe(400);
      const other = { ...shared, solicitudId: randomUUID() };
      const race = await Promise.all([run(shared), run(other)]);
      expect(race.map((r) => r.status).sort()).toEqual([200, 400]);
      const winner = race[0].ok ? shared : other;
      const first = (await (await run(winner)).json()).result.visita;
      expect(first).toMatchObject({ fecha: winner.fecha, version: 1 });
      const change = {
        ...winner,
        visitaId: first.id,
        version: 1,
        fecha: '2099-03-02',
        solicitudId: randomUUID(),
      };
      const changed = await run(change);
      expect((await changed.json()).result.visita).toEqual({
        id: first.id,
        version: 2,
        fecha: change.fecha,
      });
      expect((await run(change)).ok).toBe(true);
      expect((await run({ ...change, fecha: '2099-03-03' })).ok).toBe(false);
      expect((await run({ ...change, solicitudId: randomUUID() })).ok).toBe(false);
      const ref = firestore.collection('mantenimientos').doc(first.id);
      expect((await ref.get()).data()).toMatchObject({
        activoId: fixture.shared,
        areaId: fixture.area,
        usuarioCustodioId: null,
        version: 2,
      });
      expect((await ref.collection('eventos').get()).size).toBe(2);
      expect((await ref.collection('eventos').doc(change.solicitudId).get()).data()).toMatchObject({
        accion: 'reprogramar',
        fechaAnterior: winner.fecha,
        fechaNueva: change.fecha,
        operadorUid: person.localId,
      });
      expect((await run(assigned)).ok).toBe(true);
      const assignedAsset = await firestore.doc('activos/' + fixture.assigned).get();
      expect(
        (
          await firestore
            .doc('mantenimientos/' + assignedAsset.get('mantenimientoProgramadoId'))
            .get()
        ).get('usuarioCustodioId'),
      ).toBe('custodio-sin-areas');
      await profile.update({ areaIds: [] });
      expect(await list()).toEqual([]);
      expect((await run(change)).status).toBe(404);
      await profile.update({
        areaIds: [fixture.area],
        'permisos.mantenimientos': ['ver', 'registrar'],
      });
      expect((await find(fixture.shared)).status).toBe(403);
      expect((await run(change)).status).toBe(403);
      const url =
        'http://' +
        firestoreHost +
        '/v1/projects/' +
        projectId +
        '/databases/(default)/documents/mantenimientos/' +
        first.id;
      expect(
        (await fetch(url, { headers: { Authorization: 'Bearer ' + person.idToken } })).status,
      ).toBe(403);
    } finally {
      for (const id of [fixture.assigned, fixture.shared]) {
        const asset = await firestore.doc('activos/' + id).get();
        if (asset.get('mantenimientoProgramadoId'))
          await firestore.recursiveDelete(
            firestore.doc('mantenimientos/' + asset.get('mantenimientoProgramadoId')),
          );
      }
      await custody.delete();
      await profile.delete();
      await auth.deleteUser(person.localId);
      await fixture.cleanup();
    }
  }, 60000);

  it('MAN-003 preserves maintenance grants across legacy editors and distinguishes both readings', async ({
    onTestFinished,
  }) => {
    const target = firestore.doc('usuarios/man2-custodio');
    const adminRef = firestore.doc('usuarios/man2-administrador');
    let admin = '';
    let user = '';
    for (const [ref, role] of [
      [adminRef, 'admin'],
      [target, 'usuario'],
    ] as const) {
      const correo = ref.id + '@tecplayacar.edu.mx';
      const identity = await createIdentity(correo, { authorized: true, role });
      onTestFinished(async () => {
        await ref.delete();
        await auth.deleteUser(identity.localId);
      });
      await ref.set({
        correo,
        nombre: ref.id,
        activo: true,
        rol: role,
        uid: identity.localId,
        areaIds: [],
      });
      if (role === 'admin') admin = identity.idToken;
      else user = identity.idToken;
    }
    const save = (permisos: object, versionPermisos = 5, token = admin) =>
      callFunction(
        'setAuthorizedUserPermissions',
        { documentId: target.id, permisos, versionPermisos },
        token,
      );
    const empty = emptyPermissionMap();
    const own = { ...empty, misMantenimientos: ['ver'] };
    const general = { ...empty, mantenimientos: ['ver', 'programar'] };
    const legacy = Object.fromEntries(
      Object.entries(empty).filter(
        ([key]) => !['misMantenimientos', 'mantenimientos'].includes(key),
      ),
    );
    const profile = async () => {
      const response = await callFunction('bootstrapAuthorization', {}, user);
      expect(response.ok).toBe(true);
      return (await response.json()).result.permisos;
    };
    expect(await profile()).toEqual(empty);
    expect((await save(own, 5, user)).status).toBe(403);
    expect((await save(legacy)).status).toBe(400);
    expect((await save(legacy, 4)).ok).toBe(true);
    expect((await save(own, 4)).status).toBe(400);
    expect((await save(own)).ok).toBe(true);
    expect((await save(legacy, 4)).ok).toBe(false);
    expect(await profile()).toEqual(own);
    expect((await target.get()).get('areaIds')).toEqual([]);
    expect((await save({ ...empty, mantenimientos: ['programar'] })).status).toBe(400);
    expect((await save({ ...own, misMantenimientos: ['ver', 'registrar'] })).status).toBe(400);
    expect((await save(general)).ok).toBe(true);
    expect(await profile()).toEqual(general);
    expect((await save({ ...empty, mantenimientos: ['ver', 'registrar'] })).ok).toBe(true);
    expect((await save(empty)).ok).toBe(true);
    expect(await profile()).toEqual(empty);
  }, 60000);

  it('AUT-017 USR-022 USR-024 USR-025 USR-026 USR-030 USR-034 CAM-032 CAM-037 CAT-025 CAT-026 CAT-027 applies canonical permissions immediately', async () => {
    const [admin, regular] = await Promise.all([
      createIdentity('permissions-admin@tecplayacar.edu.mx', { authorized: true, role: 'admin' }),
      createIdentity('permissions-user@tecplayacar.edu.mx', { authorized: true, role: 'usuario' }),
    ]);
    await Promise.all([
      firestore.collection('usuarios').doc('permissions-admin').set({
        uid: admin.localId,
        nombre: 'Admin permisos',
        correo: 'permissions-admin@tecplayacar.edu.mx',
        rol: 'admin',
        activo: true,
        fechaCreacion: new Date(),
        ultimoAcceso: null,
      }),
      firestore.collection('usuarios').doc('permissions-user').set({
        uid: regular.localId,
        nombre: 'Usuario permisos',
        correo: 'permissions-user@tecplayacar.edu.mx',
        rol: 'usuario',
        activo: true,
        fechaCreacion: new Date(),
        ultimoAcceso: null,
      }),
    ]);

    expect((await callFunction('listCategories', {}, regular.idToken)).status).toBe(403);
    await expect(
      repository.setPermissions(admin.localId, 'permissions-admin', {
        categorias: ['ver'],
        fabricantes: [],
        modelosActivos: [],
        campus: [],
        areas: [],
        activos: [],
        misResponsivas: [],
        responsivas: [],
        misMantenimientos: [],
        mantenimientos: [],
      }),
    ).rejects.toMatchObject({ functionalCode: 'user-permissions-self-forbidden' });
    const granted = await callFunction(
      'setAuthorizedUserPermissions',
      {
        documentId: 'permissions-user',
        permisos: {
          categorias: ['ver'],
          fabricantes: [],
          modelosActivos: [],
          campus: [],
          areas: ['ver'],
          activos: [],
        },
      },
      admin.idToken,
    );
    expect(granted.status).toBe(200);
    // Toda la matriz comprueba la misma concesión antes de intentar cambiarla.
    const [categories, campuses, areas, options, creation, bootstrap] = await Promise.all([
      callFunction('listCategories', {}, regular.idToken),
      callFunction('listCampuses', {}, regular.idToken),
      callFunction('listAreas', {}, regular.idToken),
      callFunction('getAreaCatalogs', {}, regular.idToken),
      callFunction('createCategory', { nombre: 'Sin permiso', notas: null }, regular.idToken),
      callFunction('bootstrapAuthorization', {}, regular.idToken),
    ]);
    expect(categories.status).toBe(200);
    expect(campuses.status).toBe(403);
    expect(areas.status).toBe(200);
    expect(options.status).toBe(200);
    expect(creation.status).toBe(403);
    expect(bootstrap.status).toBe(200);
    expect((await bootstrap.json()) as object).toMatchObject({
      result: {
        permisos: {
          categorias: ['ver'],
          fabricantes: [],
          modelosActivos: [],
          campus: [],
          areas: ['ver'],
          activos: [],
        },
      },
    });

    const legacyPayload = await callFunction(
      'setAuthorizedUserPermissions',
      {
        documentId: 'permissions-user',
        permisos: { categorias: [], fabricantes: [], modelosActivos: [], campus: [] },
      },
      admin.idToken,
    );
    expect(legacyPayload.status).toBe(400);
    expect(
      (await firestore.collection('usuarios').doc('permissions-user').get()).data()?.['permisos'],
    ).toEqual({
      categorias: ['ver'],
      fabricantes: [],
      modelosActivos: [],
      campus: [],
      areas: ['ver'],
      activos: [],
      misResponsivas: [],
      responsivas: [],
      misMantenimientos: [],
      mantenimientos: [],
    });

    const revoked = await callFunction(
      'setAuthorizedUserPermissions',
      {
        documentId: 'permissions-user',
        permisos: {
          categorias: [],
          fabricantes: [],
          modelosActivos: [],
          campus: [],
          areas: [],
          activos: [],
        },
      },
      admin.idToken,
    );
    expect(revoked.status).toBe(200);
    expect((await callFunction('listCategories', {}, regular.idToken)).status).toBe(403);

    await repository.setPermissions(admin.localId, 'permissions-user', {
      categorias: ['ver'],
      fabricantes: [],
      modelosActivos: [],
      campus: [],
      areas: [],
      activos: [],
      misResponsivas: [],
      responsivas: [],
      misMantenimientos: [],
      mantenimientos: [],
    });
    await repository.update(admin.localId, {
      documentId: 'permissions-user',
      nombre: 'Usuario permisos',
      correo: 'permissions-user@tecplayacar.edu.mx',
      rol: 'admin',
    });
    expect(
      (await firestore.collection('usuarios').doc('permissions-user').get()).data()?.['permisos'],
    ).toEqual({
      categorias: [],
      fabricantes: [],
      modelosActivos: [],
      campus: [],
      areas: [],
      activos: [],
      misResponsivas: [],
      responsivas: [],
      misMantenimientos: [],
      mantenimientos: [],
    });
  }, 20_000);
  it('RESP-001 enforces category permissions and revocation for the new flag', async () => {
    const email = 'responsiva-test@tecplayacar.edu.mx';
    const user = await createIdentity(email, { authorized: true, role: 'usuario' });
    const profile = firestore.doc('usuarios/responsiva-test');
    await profile.set({
      uid: user.localId,
      correo: email,
      rol: 'usuario',
      activo: true,
      nombre: 'Prueba',
      permisos: { categorias: ['ver'] },
    });
    const draft = { nombre: 'Tablet QA', requiereResponsiva: true };
    const create = () => callFunction('createCategory', draft, user.idToken);
    expect((await create()).status).toBe(403);
    await profile.update({ 'permisos.categorias': ['ver', 'crear'] });
    const created = await create();
    expect(created.status).toBe(200);
    const { documentId } = (await created.json()).result;
    const edit = () =>
      callFunction(
        'updateCategory',
        { ...draft, documentId, requiereResponsiva: false },
        user.idToken,
      );
    expect((await edit()).status).toBe(403);
    const list = async () =>
      (await (await callFunction('listCategories', {}, user.idToken)).json()).result.items;
    expect(await list()).toContainEqual(
      expect.objectContaining({ documentId, requiereResponsiva: true }),
    );
    await profile.update({ 'permisos.categorias': ['ver', 'editar'] });
    expect((await create()).status).toBe(403);
    expect((await edit()).status).toBe(200);
    expect(await list()).toContainEqual(
      expect.objectContaining({ documentId, requiereResponsiva: false }),
    );
    await profile.update({ 'permisos.categorias': ['editar'] });
    expect((await edit()).status).toBe(403);
    expect((await callFunction('listCategories', {}, user.idToken)).status).toBe(403);
  }, 30_000);

  it('ACT-025 authorizes a fresh inventory bundle and rechecks coverage on the same instance', async () => {
    const email = 'arranque-activos@tecplayacar.edu.mx';
    const user = await createIdentity(email, { authorized: true, role: 'usuario' });
    const ref = firestore.doc('usuarios/arranque-activos');
    const area = firestore.doc('areas/arranque-a');
    const navigation = { operation: 'authorizeNavigation' };
    expect((await callFunction('listInventoryAssets', navigation)).status).toBe(401);
    expect(
      (
        await callFunction(
          'listInventoryAssets',
          { ...navigation, areaIds: ['otra'] },
          user.idToken,
        )
      ).status,
    ).toBe(400);
    await area.set({ campusId: 'arranque', nombre: 'Autorizada' });
    await ref.set({
      uid: user.localId,
      correo: email,
      rol: 'usuario',
      activo: true,
      areaIds: [area.id],
      permisos: { activos: ['ver'] },
    });
    try {
      const probe = `
        const assert = require('node:assert/strict');
        const api = require('./functions');
        const fn = api.listInventoryAssets;
        const auth = { uid: process.env.ASSET_TEST_UID, token: {
          email: process.env.ASSET_TEST_EMAIL, email_verified: true, authorized: true, role: 'usuario',
        }};
        const run = data => fn.run({auth, data});
        const authorize = () => run({operation:'authorizeNavigation'});
        const areas = () => run({operation:'areas'});
        (async () => {
          assert.deepEqual(Object.keys(api), ['listInventoryAssets']);
          assert.equal(fn.__endpoint.minInstances, 0);
          const profile = await authorize();
          assert.equal(profile.uid, auth.uid);
          assert.equal(profile.claimsUpdated, false);
          assert.deepEqual(profile.permisos.activos, ['ver']);
          assert.deepEqual(profile.areaIds, ['arranque-a']);
          assert.deepEqual((await areas()).areas.map(a => a.id), ['arranque-a']);
          assert.equal((await run({operation:'list',view:'activo',areaId:'otra'})).total, 0);
          const loaded = Object.keys(require.cache).map(p => p.split(require('node:path').sep).join('/'));
          assert.ok(loaded.some(p => p.endsWith('/list-inventory.bundle.mjs')));
          assert.ok(!loaded.some(p => ['/google-gax/', '/@grpc/grpc-js/', '/@google-cloud/firestore-api/', '/@google-cloud/storage/'].some(pkg => p.includes(pkg))));
          // Change the canonical profile in the emulator while keeping the same process and token.
          const app = require('firebase-admin/app').initializeApp({projectId: 'demo-inventario-tup'}, 'act025');
          const db = require('firebase-admin/firestore').getFirestore(app);
          const ref = db.doc('usuarios/arranque-activos');
          await ref.update({areaIds: []});
          assert.deepEqual((await areas()).areas, []);
          assert.equal((await authorize()).areaIds, undefined);
          await ref.update({permisos: {activos: []}});
          await assert.rejects(areas, {code:'permission-denied'});
          await ref.update({activo:false});
          await assert.rejects(authorize, {code:'permission-denied'});
          await db.terminate();
        })().catch(error => {console.error(error); process.exitCode=1;});
      `;
      await runProcess(
        process.execPath,
        ['--env-file=functions/.env.demo-inventario-tup', '-e', probe],
        {
          env: {
            ...process.env,
            FUNCTION_TARGET: 'listInventoryAssets',
            ASSET_TEST_UID: user.localId,
            ASSET_TEST_EMAIL: email,
          },
          timeout: 30_000,
        },
      );
      expect((await ref.get()).get('ultimoAcceso')).toBeInstanceOf(Timestamp);
      expect((await auth.getUser(user.localId)).customClaims).toMatchObject({
        authorized: false,
        role: null,
      });
    } finally {
      await Promise.all([ref.delete(), area.delete()]);
    }
  }, 60_000);

  it('MAN-001 MAN-002 identifies computers by stable category within current coverage', async () => {
    const fixture = await seedMaintenance(firestore);
    const person = await createIdentity('man-sistemas@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const profile = firestore.doc('usuarios/man-sistemas');
    const read = (data: object) => callFunction('listInventoryAssets', data, person.idToken);
    const list = { operation: 'list', view: 'activo', soloMantenimiento: true };
    const details = (id: string, view = 'activo') => read({ operation: 'detail', view, id });
    const selected = async (data: object = list) => {
      const response = await read(data);
      expect(response.status).toBe(200);
      const result = (await response.json()).result;
      return {
        ids: result.items.map((x: { id: string }) => x.id),
        total: result.total,
        next: result.next,
      };
    };
    try {
      await profile.set({
        uid: person.localId,
        rol: 'usuario',
        activo: true,
        areaIds: [fixture.area],
        permisos: { ...emptyPermissionMap(), activos: ['ver'] },
      });
      expect(await selected()).toMatchObject({ ids: [fixture.shared, fixture.assigned], total: 2 });
      expect(await selected({ ...list, search: 'laptop', areaId: fixture.area })).toMatchObject({
        ids: [fixture.assigned],
        total: 1,
      });
      expect((await selected({ ...list, areaId: fixture.otherArea })).total).toBe(0);
      expect(
        (await (await details(fixture.assigned)).json()).result.item.elegibleMantenimiento,
      ).toBe(true);
      expect(
        (await (await details(fixture.projector)).json()).result.item.elegibleMantenimiento,
      ).toBe(false);
      expect(
        (await (await details(fixture.archived, 'historico')).json()).result.item
          .elegibleMantenimiento,
      ).toBe(false);
      expect(
        (await (await details('man-sin-modelo')).json()).result.item.elegibleMantenimiento,
      ).toBeNull();
      expect((await details('man-otra')).status).toBe(404);
      expect((await read({ ...list, view: 'historico' })).status).toBe(400);
      const extra = Array.from({ length: 11 }, (_, i) =>
        firestore.doc('activos/man-pagina-' + String(i).padStart(2, '0')),
      );
      const area = firestore.doc('areas/' + fixture.area);
      try {
        const more = firestore.batch();
        for (const ref of extra)
          more.create(ref, {
            placaClave: ref.id,
            placa: ref.id,
            nombre: ref.id,
            areaId: fixture.area,
            modeloId: fixture.pcModel,
            tipoEstado: 'deployable',
          });
        more.update(area, { revisionBusquedaActivos: FieldValue.serverTimestamp() });
        await more.commit();
        const first = await selected({ ...list, pageSize: 10 });
        expect(first.total).toBe(13);
        expect(first.ids).toHaveLength(10);
        const second = await selected({ ...list, pageSize: 10, cursor: first.next });
        expect(second.total).toBe(13);
        expect(new Set([...first.ids, ...second.ids]).size).toBe(13);
      } finally {
        const cleanup = firestore.batch();
        for (const ref of extra) cleanup.delete(ref);
        cleanup.update(area, { revisionBusquedaActivos: FieldValue.serverTimestamp() });
        await cleanup.commit();
      }
      const category = firestore.doc('categorias/' + fixture.computer);
      await category.update({ nombre: 'Equipo de cómputo' });
      await firestore.doc('categorias/' + fixture.other).update({ nombre: 'Computadora' });
      expect((await selected()).ids).toEqual([fixture.shared, fixture.assigned]);
      await firestore
        .doc('modelos_activos/' + fixture.pcModel)
        .update({ categoriaId: fixture.other });
      expect((await selected()).total).toBe(0);
      await category.delete();
      expect((await read(list)).status).toBe(400);
      await profile.update({ permisos: emptyPermissionMap() });
      expect((await read(list)).status).toBe(403);
    } finally {
      await fixture.cleanup();
      await profile.delete();
    }
  }, 60_000);

  it('ACT-001 ACT-022 checks the current coverage, both views, search, pages and direct detail', async () => {
    const admin = await createIdentity('inventory-admin@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const user = await createIdentity('inventory-user@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const batch = firestore.batch();
    batch.set(firestore.doc('usuarios/inv-admin'), {
      uid: admin.localId,
      activo: true,
      rol: 'admin',
    });
    batch.set(firestore.doc('usuarios/inv-user'), {
      uid: user.localId,
      activo: true,
      rol: 'usuario',
    });
    batch.set(firestore.doc('campus/inv'), { codigo: 'INV', activo: true });
    for (const key of ['a', 'b', 'c'])
      batch.set(firestore.doc('areas/inv-' + key), { nombre: key, campusId: 'inv', activo: true });
    for (let i = 0; i < 30; i++) {
      const key = 'p' + String(i).padStart(2, '0');
      batch.set(firestore.doc('activos/' + key), {
        tipoEstado: i === 28 ? 'archived' : 'deployable',
        estado: i === 28 ? 'Archivado' : 'Utilizable',
        areaId: 'inv-' + (i === 29 ? 'c' : i % 2 ? 'b' : 'a'),
        modeloId: 'inv-model',
        placa: key,
        placaClave: key,
        nombre: 'Mesa ' + key,
        nombreClave: 'mesa ' + key,
        precioCompra: 0,
      });
    }
    batch.set(firestore.doc('activos/unclassified'), {
      areaId: null,
      tipoEstado: 'deployable',
      placaClave: 'pendiente',
      nombreClave: 'pendiente',
    });
    await batch.commit();
    const permissions = { ...emptyPermissionMap(), activos: ['ver'] };
    const assign = (ids: string[], token = admin.idToken) =>
      callFunction(
        'setAuthorizedUserPermissions',
        { documentId: 'inv-user', permisos: permissions, areaIds: ids },
        token,
      );
    const read = (data: object, token = user.idToken) =>
      callFunction('listInventoryAssets', data, token);
    const list = { view: 'activo', operation: 'list' };
    expect((await callFunction('listInventoryAssets', list)).status).toBe(401);
    expect((await read(list)).status).toBe(403);
    expect((await assign(['inv-a', 'inv-b'], user.idToken)).status).toBe(403);
    expect((await assign(['inv-a', 'inv-b'])).status).toBe(200);
    expect((await assign(['invalid-area'])).status).toBe(400);
    const options = await (await read({ operation: 'areas' })).json();
    expect(options.result.areas.map((area: { id: string }) => area.id).sort()).toEqual([
      'inv-a',
      'inv-b',
    ]);
    const response = await read(list);
    expect(response.status).toBe(200);
    const first = (await response.json()).result;
    expect(first.total).toBe(28);
    expect(first.items).toHaveLength(25);
    // CAL-014. La identidad ordinaria no puede levantar el aislamiento con un parámetro.
    const incomplete = { operation: 'detail', view: 'activo', id: 'unclassified' };
    expect((await read(incomplete)).status).toBe(404);
    expect((await read({ ...incomplete, migration: true })).status).toBe(400);
    expect((await read({ ...list, includePending: true })).status).toBe(400);
    const direct = await fetch(
      `http://${firestoreHost}/v1/projects/${projectId}/databases/(default)/documents/activos/unclassified`,
      { headers: { authorization: `Bearer ${user.idToken}` } },
    );
    expect(direct.status).toBe(403);
    expect((await (await read(list)).json()).result).toEqual(first);
    expect((await (await read({ ...list, pageSize: 10 })).json()).result.items).toHaveLength(10);
    const filtered = { ...list, areaId: 'inv-a' };
    expect((await (await read(filtered)).json()).result.total).toBe(14);
    const second = (await (await read({ ...list, cursor: first.next })).json()).result;
    expect(second.items).toHaveLength(3);
    for (const request of [
      { ...filtered, cursor: first.next },
      { ...list, estado: 'Pendiente', cursor: first.next },
      { ...list, cursor: ['otro', ...first.next.slice(1)] },
      { ...list, cursor: first.next, view: 'historico' },
    ]) {
      expect((await read(request)).status).toBe(400);
    }
    expect((await read({ ...list, cursor: first.next }, admin.idToken)).status).toBe(400);
    expect((await (await read({ ...list, cursor: first.next })).json()).result).toEqual(second);
    expect(new Set([...first.items, ...second.items].map((x) => x.id)).size).toBe(28);
    expect((await (await read({ ...list, view: 'historico' })).json()).result.total).toBe(1);
    expect(
      (await (await read({ ...list, field: 'nombre', search: 'MESA P01' })).json()).result.items,
    ).toHaveLength(1);
    expect((await (await read({ ...list, areaId: 'inv-c' })).json()).result.total).toBe(0);
    expect((await (await read(list, admin.idToken)).json()).result.total).toBe(29);
    const detail = { operation: 'detail', view: 'historico', id: 'p28' };
    expect((await (await read(detail)).json()).result.item.precioCompra).toBe(0);
    expect((await read({ ...detail, view: 'activo' })).status).toBe(404);
    expect((await read({ ...detail, id: 'missing' })).status).toBe(404);
    expect((await assign(['inv-b'])).status).toBe(200);
    expect((await (await read(filtered)).json()).result).toMatchObject({
      items: [],
      total: 0,
      next: null,
    });
    expect((await read(detail)).status).toBe(404);
    expect((await read({ ...list, cursor: first.next })).status).toBe(400);
    expect((await (await read(list)).json()).result.total).toBe(14);
    expect((await assign([])).status).toBe(200);
    expect((await (await read(list)).json()).result).toMatchObject({
      items: [],
      total: 0,
      sinAreas: true,
    });
  }, 60_000);

  it('ACT-009 ACT-010 ACT-021 ACT-022 ACT-024 searches the visible columns and serves only authorized model thumbnails', async () => {
    const user = await createIdentity('busca@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const profile = firestore.doc('usuarios/busca'),
      area = firestore.doc('areas/busca-a');
    const photo = firestore.doc('modelos_activos/busca-modelo'),
      asset = firestore.doc('activos/busca-uno');
    const fields = {
      placa: 'ABC-0007',
      placaClave: 'abc-0007',
      numeroSerie: '00085-ÚNICA',
      asignado: false,
      nombre: 'Equipo portátil',
      nombreClave: 'equipo portátil',
      tipoEstado: 'deployable',
      estado: 'Utilizable',
      modeloId: photo.id,
      areaId: area.id,
    };
    const path = 'modelos-activos/' + photo.id + '/versiones/test-v1/thumbnail.webp';
    const object = getStorage(app)
      .bucket(projectId + '.appspot.com')
      .file(path);
    const bytes = Buffer.from(
      'UklGRjQAAABXRUJQVlA4ICgAAACQAQCdASoIAAgAAUAmJYgCdLoAA5gA/upl/8OVPp2d38bzea1YgAAA',
      'base64',
    );
    await object.save(bytes, { contentType: 'image/webp' });
    try {
      await Promise.all([
        profile.set({
          uid: user.localId,
          rol: 'usuario',
          activo: true,
          areaIds: [area.id],
          permisos: { activos: ['ver', 'editar'] },
        }),
        area.set({
          nombre: 'Almacén',
          campusId: 'busca',
          revisionBusquedaActivos: Timestamp.now(),
        }),
        firestore.doc('campus/busca').set({ codigo: 'SUR-08', nombre: 'Universidad Costera' }),
        firestore.doc('fabricantes/busca-f').set({ nombre: 'Órbita' }),
        firestore.doc('categorias/busca-c').set({ nombre: 'Medición' }),
        photo.set({
          nombre: 'Cámara Térmica',
          fabricanteId: 'busca-f',
          categoriaId: 'busca-c',
          modeloNo: 'Ref-0031',
          imagen: { version: 'test-v1', storageLayout: 'versioned-v2' },
        }),
        asset.set(fields),
        firestore.doc('activos/busca-fuera').set({ ...fields, areaId: 'busca-otra' }),
        firestore
          .doc('activos/busca-hist')
          .set({ ...fields, estado: 'Archivado', tipoEstado: 'archived' }),
      ]);
      const query = async (search: string, extra: object = {}) =>
        (
          await (
            await callFunction(
              'listInventoryAssets',
              { operation: 'list', view: 'activo', search, ...extra },
              user.idToken,
            )
          ).json()
        ).result;
      for (const term of [
        'c-00',
        'ORTÁT',
        'ERMI',
        'lizab',
        'macen',
        'r-08',
        'camara 007 sur',
        'SUR-08 · Almacén',
        '00085-unica',
        'orbita',
        'medicion',
        'ref-003',
        'costera',
        'con imagen',
      ]) {
        const result = await query(term);
        expect(result.items.map((item: { id: string }) => item.id)).toEqual([asset.id]);
        expect(result.total).toBe(1);
      }
      expect((await query('camara', { areaId: 'busca-otra' })).total).toBe(0);
      const combined = {
        pageSize: 10,
        campusId: 'busca',
        areaId: area.id,
        estado: 'Utilizable',
        categoriaId: 'busca-c',
        fabricanteId: 'busca-f',
        condicion: 'sinAsignacion',
        includeFilters: true,
      };
      expect(await query('00085 orbita', combined)).toMatchObject({
        total: 1,
        options: {
          categorias: [{ id: 'busca-c', nombre: 'Medición' }],
          fabricantes: [{ id: 'busca-f', nombre: 'Órbita' }],
        },
      });
      expect(await query('', { ...combined, areaId: 'busca-otra' })).toMatchObject({
        total: 0,
        items: [],
        options: { categorias: [], fabricantes: [] },
      });
      expect((await query('', { ...combined, campusId: 'ajeno' })).total).toBe(0);
      expect((await query('', { ...combined, condicion: 'persona' })).total).toBe(0);
      await firestore.doc('fabricantes/busca-f').update({ nombre: 'Nueva marca' });
      expect((await query('00085 orbita', combined)).total).toBe(0);
      const payload = { view: 'activo', ids: [asset.id, 'busca-fuera', 'busca-hist'] };
      const batch = { operation: 'thumbnails', ids: payload.ids };
      const active = async () =>
        (await (await callFunction('listInventoryAssets', batch, user.idToken)).json()).result
          .images;
      expect((await callFunction('listInventoryAssets', batch)).status).toBe(401);
      for (const invalid of [
        { view: 'historico' },
        { areaId: area.id },
        { path },
        { ids: [] },
        { ids: [asset.id, asset.id] },
        { ids: ['bad/id'] },
        { ids: Array.from({ length: 11 }, (_, n) => String(n)) },
      ]) {
        expect(
          (await callFunction('listInventoryAssets', { ...batch, ...invalid }, user.idToken))
            .status,
        ).toBe(400);
      }
      const thumbs = async () =>
        (await (await callFunction('getInventoryAssetThumbnails', payload, user.idToken)).json())
          .result.images;
      expect((await callFunction('getInventoryAssetThumbnails', payload)).status).toBe(401);
      const key = (await query('')).items[0].imagenClave;
      expect(key).toMatch(/^[\w-]{43}$/);
      expect(await thumbs()).toEqual([
        { ids: [asset.id], webp: bytes.toString('base64'), imagenClave: key },
      ]);
      expect(await active()).toEqual(await thumbs());
      // Exercise the targeted ESM bundle against Storage, not just the discovery entry point.
      const checkBundle = `
        const api = require('./functions');
        const read = api.listInventoryAssets;
        const auth = {uid:process.env.ASSET_TEST_UID,token:{authorized:true,role:'usuario'}};
        const storageLoaded = () => Object.keys(require.cache).some(file => file.split(require('node:path').sep).join('/').includes('/@google-cloud/storage/'));
        (async () => {
          await read.run({auth, data: {operation:'list',view:'activo'}});
          const before = storageLoaded();
          const result = await read.run({auth, data: JSON.parse(process.env.ASSET_TEST_BATCH)});
          console.log(JSON.stringify({names:Object.keys(api),min:read.__endpoint.minInstances,before,images:result.images}));
        })().catch(error => {console.error(error); process.exitCode=1;});
      `;
      const { stdout: output } = await runProcess(process.execPath, ['-e', checkBundle], {
        env: {
          ...process.env,
          FUNCTION_TARGET: 'listInventoryAssets',
          ASSET_TEST_UID: user.localId,
          ASSET_TEST_BATCH: JSON.stringify(batch),
          FIREBASE_CONFIG: JSON.stringify({ projectId, storageBucket: projectId + '.appspot.com' }),
        },
        encoding: 'utf8',
        timeout: 30_000,
      });
      expect(JSON.parse(output.trim().split('\n').at(-1)!)).toEqual({
        names: ['listInventoryAssets'],
        min: 0,
        before: false,
        images: [{ ids: [asset.id], webp: bytes.toString('base64'), imagenClave: key }],
      });
      await profile.update({ areaIds: [] });
      expect(await active()).toEqual([]);
      await profile.update({ areaIds: [area.id] });
      expect((await query('camara')).items[0].imagenClave).toBe(key);
      expect((await query('', { view: 'historico' })).items[0]).not.toHaveProperty('imagenClave');
      await photo.update({ 'imagen.version': 'test-v2' });
      expect(await active()).toEqual([]);
      expect((await query('')).items[0].imagenClave).not.toBe(key);
      await photo.update({ 'imagen.version': 'test-v1' });
      const { createAssetImagesService } = await import('./firebase-asset-model-images.service.js');
      const writer = createAssetImagesService(
        firestore,
        getStorage(app).bucket(projectId + '.appspot.com'),
      );
      const original = { contentType: 'image/webp', fileName: 'local.webp', bytes };
      await writer.set(user.localId, asset.id, original);
      await expect(writer.set(user.localId, 'busca-fuera', original)).rejects.toThrow();
      const stored = (await asset.get()).get('imagen');
      expect((await active())[0]).not.toHaveProperty('individual');
      await photo.update({ imagen: null });
      const [individual] = await active();
      expect(individual).toMatchObject({
        ids: [asset.id],
        individual: true,
        imagenClave: (await query('con imagen')).items[0].imagenClave,
      });
      expect(individual.webp).toBeTruthy();
      expect(individual.imagenClave).not.toBe(key);
      await photo.update({ imagen: { version: 'test-v2', storageLayout: 'versioned-v2' } });
      expect((await active())[0]).toMatchObject({ individual: true, noCache: true });
      await profile.update({ areaIds: [] });
      expect(await active()).toEqual([]);
      await profile.update({ areaIds: [area.id] });
      await photo.update({ imagen: { version: 'test-v1', storageLayout: 'versioned-v2' } });
      expect((await active())[0].webp).toBe(bytes.toString('base64'));
      expect((await asset.get()).get('imagen')).toEqual(stored);
      await writer.remove(user.localId, asset.id);
      expect((await query('optica')).total).toBe(0);
      await photo.update({ nombre: 'Óptica nueva' });
      expect((await query('termica')).total).toBe(0);
      expect((await query('optica')).total).toBe(1);
      expect((await query('')).items[0].modelo).toBe('Óptica nueva');
      expect(
        (
          await callFunction(
            'updateInventoryAssetStatus',
            {
              operation: 'update',
              id: asset.id,
              estado: 'Archivado',
              expectedVersion: 0,
              solicitudId: randomUUID(),
            },
            user.idToken,
          )
        ).status,
      ).toBe(200);
      expect((await query('optica')).total).toBe(0);
      expect((await query('optica', { view: 'historico' })).total).toBe(2);
      expect((await query('')).total).toBe(0);
      const add = firestore.batch();
      add.set(firestore.doc('activos/busca-nuevo'), {
        ...fields,
        placa: 'ACT022',
        placaClave: 'act022',
      });
      add.update(area, { revisionBusquedaActivos: FieldValue.serverTimestamp() });
      await add.commit();
      expect((await query('')).total).toBe(1);
      expect((await query('optica')).total).toBe(1);
      expect(await thumbs()).toEqual([]);
      expect(await active()).toEqual([]);
      await profile.update({ areaIds: [] });
      expect((await query('')).total).toBe(0);
      expect((await query('optica')).total).toBe(0);
      expect((await query('optica', { view: 'historico' })).total).toBe(0);
      expect(
        (
          await (
            await callFunction(
              'getInventoryAssetThumbnails',
              { ...payload, view: 'historico' },
              user.idToken,
            )
          ).json()
        ).result.images,
      ).toEqual([]);
      await profile.update({ 'permisos.activos': [] });
      expect(
        (
          await callFunction(
            'listInventoryAssets',
            { operation: 'list', view: 'activo' },
            user.idToken,
          )
        ).status,
      ).toBe(403);
      expect(
        (await callFunction('getInventoryAssetThumbnails', payload, user.idToken)).status,
      ).toBe(403);
      expect((await callFunction('listInventoryAssets', batch, user.idToken)).status).toBe(403);
    } finally {
      await object.delete({ ignoreNotFound: true });
    }
  }, 90000);

  it('ACT-011 edits the complete asset across authorized areas and transfers parent counts once', async () => {
    const user = await createIdentity('edicion-ficha@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const profile = firestore.doc('usuarios/edicion-ficha'),
      asset = firestore.doc('activos/edicion-ficha');
    const plate = 'FICHA-0001';
    const batch = firestore.batch();
    const a = 'ficha-a',
      b = 'ficha-b';
    batch.set(profile, {
      uid: user.localId,
      rol: 'usuario',
      activo: true,
      permisos: { activos: ['ver', 'editar'] },
      areaIds: [a, b],
    });
    batch.set(firestore.doc('fabricantes/' + a), { activo: true, nombre: 'QA' });
    for (const id of [a, b]) {
      const count = id === a ? 1 : 0;
      batch.set(firestore.doc('areas/' + id), { activo: true, nombre: id, campusId: id });
      batch.set(firestore.doc('campus/' + id), {
        activo: true,
        codigo: id,
        cantidadActivos: count,
      });
      batch.set(firestore.doc('categorias/' + id), { activo: true, cantidadActivos: count });
      batch.set(firestore.doc('modelos_activos/' + id), {
        activo: true,
        nombre: id,
        modeloNo: null,
        categoriaId: id,
        fabricanteId: a,
      });
    }
    batch.set(asset, {
      placa: plate,
      placaClave: plate.toLowerCase(),
      nombre: 'Inicial',
      areaId: a,
      modeloId: a,
      estado: 'Utilizable',
      tipoEstado: 'deployable',
      asignado: false,
      estadoOrigen: 'Legado',
    });
    await batch.commit();
    const call = (data: object) => callFunction('updateInventoryAssetStatus', data, user.idToken);
    const open = { operation: 'prepareEdit', id: asset.id };
    const prepared = (await (await call(open)).json()).result;
    expect(prepared).toMatchObject({
      placa: plate,
      version: 0,
      draft: { nombre: 'Inicial', asignado: false, precioCompra: null },
    });
    expect(prepared.areas.map((i: { id: string }) => i.id).sort()).toEqual([a, b]);
    const draft = {
      nombre: 'Ficha actualizada',
      areaId: b,
      modeloId: b,
      estado: 'Archivado',
      numeroSerie: 'S-1',
      notas: 'Revisado',
      precioCompra: 0,
      fechaCompra: '2025-12-01',
      fechaVerificacion: '2026-12-05',
      asignado: false,
    };
    const edit = {
      operation: 'edit',
      id: asset.id,
      draft,
      solicitudId: randomUUID(),
      expectedVersion: 0,
    };
    for (const invalid of [
      { placa: 'OTRA' },
      { nombre: '  ' },
      { areaId: '' },
      { estado: 'Asignado' },
      { fechaCompra: '2026-02-31' },
      { asignado: 'sí' },
      { asignado: true },
      { precioCompra: -1 },
    ])
      expect((await call({ ...edit, draft: { ...draft, ...invalid } })).status).toBe(400);
    await profile.update({ areaIds: [a] });
    expect((await call(edit)).status).toBe(403);
    await profile.update({ areaIds: [b] });
    expect((await call(open)).status).toBe(404);
    expect((await call(edit)).status).toBe(404);
    await profile.update({ areaIds: [a, b], 'permisos.activos': ['ver', 'crear'] });
    expect((await call(edit)).status).toBe(403);
    await profile.update({ 'permisos.activos': ['ver', 'editar'] });
    await asset.update({ mantenimientoProgramadoId: 'qa-visita' });
    for (const attempt of [
      edit,
      { ...edit, draft: { ...draft, estado: 'Utilizable' } },
      {
        operation: 'update',
        id: asset.id,
        estado: 'Archivado',
        solicitudId: randomUUID(),
        expectedVersion: 0,
      },
    ]) {
      const rejected = await call(attempt);
      expect(rejected.status).toBe(400);
      expect((await rejected.json()).error.details.code).toBe('visita-pendiente');
    }
    expect((await asset.collection('cambios_estado').get()).size).toBe(0);
    await asset.update({ mantenimientoProgramadoId: null });
    expect((await Promise.all([call(edit), call(edit)])).map((r) => r.status)).toEqual([200, 200]);
    expect((await asset.get()).data()).toMatchObject({
      ...draft,
      placa: plate,
      placaClave: plate.toLowerCase(),
      estadoOrigen: 'Legado',
      tipoEstado: 'archived',
      versionEstado: 1,
    });
    for (const kind of ['campus', 'categorias']) {
      expect((await firestore.doc(kind + '/' + a).get()).get('cantidadActivos')).toBe(0);
      expect((await firestore.doc(kind + '/' + b).get()).get('cantidadActivos')).toBe(1);
    }
    for (const id of [a, b])
      expect(
        (await firestore.doc('areas/' + id).get()).get('revisionBusquedaActivos'),
      ).toBeTruthy();
    expect((await asset.collection('cambios_estado').get()).size).toBe(1);
    expect(
      (await asset.collection('cambios_estado').doc(edit.solicitudId).get()).data(),
    ).toMatchObject({ areaAnterior: a, campusAnteriorId: a, areaId: b, campusId: b });
    expect((await call({ ...edit, solicitudId: randomUUID() })).status).toBe(400);
    const clear = {
      ...draft,
      estado: 'Pendiente',
      asignado: false,
      numeroSerie: '',
      notas: '',
      precioCompra: null,
      fechaCompra: '',
      fechaVerificacion: '',
    };
    expect(
      (await call({ ...edit, draft: clear, expectedVersion: 1, solicitudId: randomUUID() })).status,
    ).toBe(200);
    expect((await asset.get()).data()).toMatchObject({
      versionEstado: 2,
      asignado: false,
      numeroSerie: null,
      notas: null,
      precioCompra: null,
      fechaCompra: null,
      fechaVerificacion: null,
      placa: plate,
      tipoEstado: 'pending',
    });
  }, 90_000);

  it('RESP-003 RESP-004 rejects malformed references and rolls back every custody write on a pending record conflict', async ({
    onTestFinished,
  }) => {
    const key = 'resp3-conflict';
    const operator = await createIdentity(key + '@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const asset = firestore.doc('activos/' + key),
      person = firestore.doc('usuarios/' + key),
      area = firestore.doc('areas/' + key),
      model = firestore.doc('modelos_activos/' + key),
      category = firestore.doc('categorias/' + key),
      campus = firestore.doc('campus/' + key),
      profile = firestore.doc('usuarios/' + key + '-op');
    const request = {
      operation: 'assign',
      id: key,
      solicitudId: randomUUID(),
      recipientId: key,
      expectedVersion: 0,
      confirmarDisponibilidad: false,
    };
    const pending = firestore.doc(
      'responsivas/' +
        createHash('sha256')
          .update(JSON.stringify([key, request.solicitudId]))
          .digest('hex'),
    );
    const event = asset.collection('custodias').doc(request.solicitudId);
    onTestFinished(async () => {
      const cleanup = firestore.batch();
      for (const ref of [pending, event, asset, person, area, model, category, campus, profile])
        cleanup.delete(ref);
      await cleanup.commit();
      await auth.deleteUser(operator.localId);
    });
    const seed = firestore.batch();
    seed.set(profile, {
      uid: operator.localId,
      rol: 'usuario',
      activo: true,
      areaIds: [key],
      permisos: { activos: ['ver', 'asignar'] },
    });
    seed.set(person, { nombre: 'Prueba', activo: true, areaIds: [], rol: 'usuario' });
    seed.set(area, { nombre: 'Prueba', campusId: key });
    seed.set(asset, { modeloId: key, areaId: key, tipoEstado: 'deployable', asignado: false });
    await seed.commit();
    const assign = (data: object = request) =>
      callFunction('manageInventoryCustody', data, operator.idToken);
    const unchanged = async () =>
      (await firestore.getAll(asset, area, person, event)).map((doc) => doc.updateTime);
    const before = await unchanged();
    expect((await assign({ ...request, requiereResponsiva: false })).status).toBe(400);
    expect((await assign()).status).toBe(400);
    await model.set({ nombre: 'Prueba', categoriaId: key });
    expect((await assign()).status).toBe(400);
    await campus.set({ nombre: 'Centro', codigo: 'QA' });
    expect((await assign()).status).toBe(400);
    for (const value of ['true', null, 0]) {
      await category.set({ nombre: 'Prueba', requiereResponsiva: value });
      expect((await assign()).status).toBe(400);
    }
    expect(await unchanged()).toEqual(before);
    expect((await pending.get()).exists).toBe(false);
    await category.update({ requiereResponsiva: true });
    await pending.create({ original: true });
    const collision = await assign();
    expect(collision.status).toBe(400);
    expect((await collision.json()).error.status).toBe('FAILED_PRECONDITION');
    expect((await pending.get()).data()).toEqual({ original: true });
    expect(await unchanged()).toEqual(before);
    await pending.delete();
    const double = await Promise.all([assign(), assign()]);
    expect(double.map((r) => r.status)).toEqual([200, 200]);
    expect((await pending.get()).get('custodiaId')).toBe(event.id);
    expect((await asset.get()).get('versionEstado')).toBe(1);
    expect((await asset.collection('custodias').get()).size).toBe(1);
  }, 60000);

  it('RESP-002 RESP-003 RESP-004 ACT-012 ACT-013 ACT-014 ACT-015 ACT-016 ACT-017 ACT-018 ACT-019 ACT-020 USR-043 USR-044 delivers and returns to an area-less user with canonical access and atomic history', async () => {
    const operator = await createIdentity('custodia-op@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const admin = await createIdentity('custodia-admin@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const profile = firestore.doc('usuarios/custodia-op'),
      person = firestore.doc('usuarios/custodia-persona'),
      other = firestore.doc('usuarios/custodia-otra');
    const a = 'custodia-a',
      b = 'custodia-b';
    const asset = firestore.doc('activos/custodia-pc'),
      second = firestore.doc('activos/custodia-monitor');
    const data = {
      nombre: 'Rosario QA',
      rol: 'usuario',
      activo: true,
      areaIds: [],
      uid: null,
      permisos: emptyPermissionMap(),
    };
    const item = {
      modeloId: 'custodia-original',
      placa: 'QA-PC',
      placaClave: 'qa-pc',
      estado: 'Utilizable',
      tipoEstado: 'deployable',
      asignado: false,
      areaId: a,
    };
    const batch = firestore.batch();
    batch.set(firestore.doc('usuarios/custodia-admin'), {
      nombre: 'QA admin',
      activo: true,
      rol: 'admin',
      uid: admin.localId,
    });
    batch.set(profile, {
      nombre: 'QA operador',
      activo: true,
      rol: 'usuario',
      uid: operator.localId,
      areaIds: [a],
      permisos: { activos: ['ver', 'editar'] },
    });
    batch.set(person, { ...data, correo: 'qa-una@tecplayacar.edu.mx' });
    batch.set(other, { ...data, correo: 'qa-otra@tecplayacar.edu.mx' });
    for (let i = 1; i <= 12; i++) {
      const number = String(i).padStart(2, '0');
      batch.set(firestore.doc('usuarios/directorio-' + number), {
        ...data,
        nombre: 'Ñ' + number,
        correo: 'directorio-' + number + '@example.test',
        activo: i < 12,
      });
    }
    batch.set(asset, item);
    batch.set(second, { ...item, placa: 'QA-MONITOR' });
    batch.set(firestore.doc('campus/custodia-c'), { nombre: 'Centro', codigo: 'QA', activo: true });
    batch.set(firestore.doc('categorias/custodia-original'), { nombre: 'Legado', activo: true });
    batch.set(firestore.doc('modelos_activos/custodia-original'), {
      nombre: 'Anterior',
      categoriaId: 'custodia-original',
      activo: true,
    });
    for (const area of [a, b])
      batch.set(firestore.doc('areas/' + area), {
        nombre: area,
        campusId: 'custodia-c',
        activo: true,
      });
    await batch.commit();
    const op = (data: object, token = operator.idToken) =>
      callFunction('manageInventoryCustody', data, token);
    const search = { operation: 'search', id: asset.id, term: 'Rosario QA' };
    const give = {
      operation: 'assign',
      id: asset.id,
      recipientId: person.id,
      expectedVersion: 0,
      solicitudId: randomUUID(),
      confirmarDisponibilidad: false,
    };
    const detail = () =>
      callFunction(
        'listInventoryAssets',
        { operation: 'detail', view: 'activo', id: asset.id },
        operator.idToken,
      );
    const recipients = { operation: 'recipients', id: asset.id };
    const findHolder = async (term: string) => {
      const response = await callFunction(
        'listInventoryAssets',
        { operation: 'list', view: 'activo', search: term },
        operator.idToken,
      );
      expect(response.status).toBe(200);
      return (await response.json()).result.items;
    };
    expect((await op(recipients)).status).toBe(403);
    expect((await op({ ...search, term: '' })).status).toBe(403);
    expect((await op(search)).status).toBe(403);
    expect((await op(give)).status).toBe(403);
    const permissions = { ...emptyPermissionMap(), activos: ['ver', 'asignar'] };
    const grant = (versionPermisos: number, permisos: object) =>
      callFunction(
        'setAuthorizedUserPermissions',
        { documentId: profile.id, versionPermisos, permisos },
        admin.idToken,
      );
    expect((await grant(3, permissions)).status).toBe(200);
    expect((await grant(2, { ...permissions, activos: ['ver'] })).status).toBe(400);
    const directory = (await (await op({ ...search, term: '' })).json()).result;
    expect(directory.items).toHaveLength(10);
    expect(directory.total).toBeGreaterThan(10);
    const list = (await (await op(recipients)).json()).result.items;
    expect(list).toHaveLength(directory.total);
    expect(list).toContainEqual(expect.objectContaining({ id: 'directorio-11' }));
    expect(list).not.toContainEqual(expect.objectContaining({ id: 'directorio-12' }));
    const first = (await (await op({ ...search, term: 'directorio-', page: 1 })).json()).result;
    const secondPage = (await (await op({ ...search, term: 'directorio-', page: 2 })).json())
      .result;
    expect(first).toMatchObject({ total: 11, page: 1 });
    expect(first.items).toHaveLength(10);
    expect(secondPage).toMatchObject({ total: 11, page: 2, items: [{ id: 'directorio-11' }] });
    expect((await op({ ...search, term: 'ñ' })).status).toBe(200);
    expect((await op({ ...search, page: 0 })).status).toBe(400);
    expect((await op({ ...search, extra: true })).status).toBe(400);
    const people = (await (await op(search)).json()).result.items;
    expect(people).toHaveLength(2);
    expect(people[0].correo).not.toBe(people[1].correo);
    expect(Object.keys(people[0]).sort()).toEqual(['correo', 'id', 'nombre']);
    await person.update({ activo: false });
    expect((await op(give)).status).toBe(400);
    expect((await (await op(search)).json()).result.items).toHaveLength(1);
    await person.update({ activo: true });
    await profile.update({ areaIds: [b] });
    expect((await op(recipients)).status).toBe(404);
    expect((await op({ ...search, term: '' })).status).toBe(404);
    expect((await op(search)).status).toBe(404);
    expect((await op(give)).status).toBe(404);
    expect((await op(search, admin.idToken)).status).toBe(200);
    await profile.update({ areaIds: [a] });
    const rival = { ...give, solicitudId: randomUUID() };
    const race = await Promise.all([op(give), op(rival)]);
    expect(race.map((r) => r.status).sort()).toEqual([200, 400]);
    const winner = race[0].ok ? give : rival;
    expect((await op(winner)).status).toBe(200);
    expect((await asset.collection('custodias').get()).size).toBe(1);
    expect((await asset.get()).data()).toMatchObject({
      ...item,
      asignado: true,
      versionEstado: 1,
      custodiaId: winner.solicitudId,
      responsableNombre: data.nombre,
    });
    const firstEvent = asset.collection('custodias').doc(winner.solicitudId);
    const firstSnapshot = await firstEvent.get();
    expect(firstSnapshot.data()).toMatchObject({
      requiereResponsiva: false,
      responsivaId: null,
      modeloNombre: 'Anterior',
      categoriaNombre: 'Legado',
      areaEntrega: a,
      campusNombre: 'Centro',
    });
    expect(
      (await firestore.collection('responsivas').where('activoId', '==', asset.id).get()).empty,
    ).toBe(true);
    await asset.update({ responsableNombre: FieldValue.delete() });
    await profile.update({ 'permisos.activos': ['ver'] });
    expect(await findHolder('rosario qa')).toEqual([
      expect.objectContaining({ id: asset.id, responsableNombre: data.nombre }),
    ]);
    await profile.update({ areaIds: [b] });
    expect(await findHolder('rosario qa')).toEqual([]);
    await profile.update({ areaIds: [a], 'permisos.activos': ['ver', 'asignar'] });
    for (const tipoEstado of ['pending', 'undeployable', 'archived']) {
      await second.update({ tipoEstado });
      expect((await op({ ...give, id: second.id })).status).toBe(400);
    }
    const legacy = firestore.batch();
    legacy.update(second, { tipoEstado: 'deployable', asignado: true });
    legacy.update(firestore.doc('areas/' + a), {
      revisionBusquedaActivos: FieldValue.serverTimestamp(),
    });
    await legacy.commit();
    expect(await findHolder('por identificar')).toEqual([
      expect.objectContaining({ id: second.id, responsableNombre: null }),
    ]);
    expect((await op({ ...give, id: second.id })).status).toBe(400);
    await second.update({ asignado: null });
    expect((await op({ ...give, id: second.id })).status).toBe(400);
    expect((await op({ ...give, id: second.id, confirmarDisponibilidad: true })).status).toBe(200);
    expect((await person.get()).data()).toMatchObject(data);
    expect(
      (await callFunction('deleteAuthorizedUser', { documentId: person.id }, admin.idToken)).status,
    ).toBe(400);
    expect((await person.get()).get('activo')).toBe(true);
    expect(
      (
        await callFunction(
          'updateInventoryAssetStatus',
          {
            operation: 'update',
            id: asset.id,
            estado: 'Archivado',
            expectedVersion: 1,
            solicitudId: randomUUID(),
          },
          admin.idToken,
        )
      ).status,
    ).toBe(400);
    const prepared = (
      await (
        await callFunction(
          'updateInventoryAssetStatus',
          { operation: 'prepareEdit', id: asset.id },
          admin.idToken,
        )
      ).json()
    ).result;
    // Use valid parents for the normal edit that moves an open custody.
    const categoryDraft = { nombre: 'PC custodia QA', requiereResponsiva: false };
    const createdCategory = await callFunction('createCategory', categoryDraft, admin.idToken);
    expect(createdCategory.status).toBe(200);
    const { documentId } = (await createdCategory.json()).result;
    const campus = firestore.doc('campus/custodia-c'),
      cat = firestore.doc('categorias/' + documentId),
      model = firestore.doc('modelos_activos/custodia-mod');
    const parents = firestore.batch();
    parents.set(campus, { activo: true, cantidadActivos: 2, codigo: 'QA', nombre: 'Centro' });
    parents.update(cat, { cantidadActivos: 2 });
    parents.set(firestore.doc('fabricantes/custodia-f'), { activo: true, nombre: 'QA' });
    parents.set(model, {
      activo: true,
      categoriaId: cat.id,
      fabricanteId: 'custodia-f',
      nombre: 'PC',
    });
    for (const area of [a, b])
      parents.update(firestore.doc('areas/' + area), { activo: true, campusId: campus.id });
    parents.update(asset, { modeloId: model.id });
    await parents.commit();
    const draft = {
      ...prepared.draft,
      nombre: 'PC QA',
      areaId: b,
      modeloId: model.id,
      numeroSerie: '',
      notas: '',
      fechaCompra: '',
      fechaVerificacion: '',
    };
    const edit = (fields: object) =>
      callFunction(
        'updateInventoryAssetStatus',
        {
          operation: 'edit',
          id: asset.id,
          draft: { ...draft, ...fields },
          expectedVersion: 1,
          solicitudId: randomUUID(),
        },
        admin.idToken,
      );
    expect((await edit({ estado: 'Archivado' })).status).toBe(400);
    expect((await edit({ asignado: false })).status).toBe(400);
    expect((await edit({})).status).toBe(200);
    // RESP-001: configuring the category during a custody leaves the assigned asset intact.
    const beforeDecision = await asset.get();
    const change = await callFunction(
      'updateCategory',
      { ...categoryDraft, documentId, requiereResponsiva: true },
      admin.idToken,
    );
    expect(change.status).toBe(200);
    expect((await asset.get()).updateTime).toEqual(beforeDecision.updateTime);
    expect((await firstEvent.get()).updateTime).toEqual(firstSnapshot.updateTime);
    const back = {
      operation: 'return',
      id: asset.id,
      custodyId: winner.solicitudId,
      expectedVersion: 2,
      solicitudId: randomUUID(),
    };
    expect((await detail()).status).toBe(404);
    expect((await op(back)).status).toBe(404);
    await profile.update({ areaIds: [b] });
    await person.update({ activo: false });
    expect(await findHolder('rosario qa')).toEqual([
      expect.objectContaining({ id: asset.id, responsableNombre: data.nombre }),
    ]);
    expect((await op(back)).status).toBe(200);
    expect((await asset.get()).get('responsableNombre')).toBeNull();
    expect(await findHolder('rosario qa')).toEqual([]);
    const renewed = {
      ...give,
      recipientId: other.id,
      expectedVersion: 3,
      solicitudId: randomUUID(),
    };
    const competing = { ...renewed, solicitudId: randomUUID() };
    const attempts = await Promise.all([op(renewed), op(competing)]);
    expect(attempts.map((r) => r.status).sort()).toEqual([200, 400]);
    const deliveredRequest = attempts[0].ok ? renewed : competing;
    const delivery = await asset.collection('custodias').doc(deliveredRequest.solicitudId).get();
    const pendingId = createHash('sha256')
      .update(JSON.stringify([asset.id, delivery.id]))
      .digest('hex');
    expect(delivery.data()).toMatchObject({
      requiereResponsiva: true,
      responsivaId: pendingId,
      categoriaId: cat.id,
      categoriaNombre: categoryDraft.nombre,
      modeloId: model.id,
      modeloNombre: 'PC',
      areaNombre: b,
      campusCodigo: 'QA',
    });
    const pending = firestore.doc('responsivas/' + pendingId);
    const snapshot = await pending.get();
    expect(snapshot.data()).toEqual({
      activoId: asset.id,
      custodiaId: delivery.id,
      usuarioId: other.id,
      areaId: b,
      areaNombre: b,
      campusId: campus.id,
      campusNombre: 'Centro',
      fechaEntrega: delivery.get('fechaEntrega'),
      requiereResponsiva: true,
      estado: 'pendiente',
      version: 1,
      emisionVigenteId: null,
    });
    const forAsset = () =>
      firestore.collection('responsivas').where('activoId', '==', asset.id).get();
    expect((await forAsset()).size).toBe(1);
    for (const token of [operator.idToken, admin.idToken]) {
      const url = `http://${firestoreHost}/v1/projects/${projectId}/databases/(default)/documents/${pending.path}`;
      for (const method of ['GET', 'DELETE'])
        expect(
          (await fetch(url, { method, headers: { Authorization: 'Bearer ' + token } })).status,
        ).toBe(403);
    }
    await cat.update({ requiereResponsiva: false });
    expect(await (await op(deliveredRequest)).json()).toEqual({ result: { id: asset.id } });
    expect((await op({ ...deliveredRequest, recipientId: person.id })).status).toBe(400);
    expect((await pending.get()).updateTime).toEqual(snapshot.updateTime);
    expect((await delivery.ref.get()).updateTime).toEqual(delivery.updateTime);
    for (const collection of ['responsivas_folios', 'responsivas_configuracion']) {
      expect((await firestore.collection(collection).limit(1).get()).empty).toBe(true);
    }
    expect((await op(back)).status).toBe(200);
    expect((await asset.get()).get('custodiaId')).toBe(delivery.id);
    const history = (await (await detail()).json()).result.item.historial;
    expect(history).toHaveLength(2);
    expect(JSON.stringify(history)).not.toMatch(/responsiva/i);
    expect(history[1].devolucion).toBeTruthy();
    const giveBack = async (custodyId: string, expectedVersion: number) => {
      expect(
        (await op({ ...back, custodyId, expectedVersion, solicitudId: randomUUID() })).status,
      ).toBe(200);
    };
    await giveBack(delivery.id, 4);
    const exempt = { ...renewed, solicitudId: randomUUID(), expectedVersion: 5 };
    expect((await op(exempt)).status).toBe(200);
    expect(
      (await asset.collection('custodias').doc(exempt.solicitudId).get()).get('requiereResponsiva'),
    ).toBe(false);
    expect((await forAsset()).size).toBe(1);
    await giveBack(exempt.solicitudId, 6);
    await cat.update({ requiereResponsiva: true });
    const repeat = { ...renewed, solicitudId: randomUUID(), expectedVersion: 7 };
    expect((await op(repeat)).status).toBe(200);
    expect((await forAsset()).docs.map((doc) => doc.get('custodiaId')).sort()).toEqual(
      [delivery.id, repeat.solicitudId].sort(),
    );
    expect((await pending.get()).updateTime).toEqual(snapshot.updateTime);
    expect(
      (await asset.collection('custodias').doc(winner.solicitudId).get()).data(),
    ).toMatchObject({
      areaEntrega: a,
      areaDevolucion: b,
      uidEntrega: operator.localId,
      uidDevolucion: operator.localId,
    });
    expect((await campus.get()).get('cantidadActivos')).toBe(2);
    expect((await cat.get()).get('cantidadActivos')).toBe(2);
    const racePerson = firestore.doc('usuarios/custodia-concurrente');
    const raceAsset = firestore.doc('activos/custodia-concurrente');
    await racePerson.set({ ...data, correo: 'qa-race@tecplayacar.edu.mx' });
    await raceAsset.set({ ...item, areaId: b });
    const [delivered, removed] = await Promise.all([
      op({ ...give, id: raceAsset.id, recipientId: racePerson.id, solicitudId: randomUUID() }),
      callFunction('deleteAuthorizedUser', { documentId: racePerson.id }, admin.idToken),
    ]);
    expect([delivered.status, removed.status].sort()).toEqual([200, 400]);
    expect((await racePerson.get()).exists).toBe(delivered.ok);
    expect((await raceAsset.collection('custodias').get()).size).toBe(delivered.ok ? 1 : 0);
    expect((await grant(3, { ...permissions, activos: ['ver'] })).status).toBe(200);
    expect((await op(recipients)).status).toBe(403);
    expect((await op({ ...search, term: '' })).status).toBe(403);
    expect((await op(search)).status).toBe(403);
    expect((await op(back)).status).toBe(403);
  }, 120_000);

  it('ACT-008 archives and restores only in canonical coverage, with versioned atomic history', async () => {
    const editor = await createIdentity('estado-editor@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const admin = await createIdentity('estado-admin@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const profile = firestore.doc('usuarios/estado-editor');
    const asset = firestore.doc('activos/estado-test');
    const other = firestore.doc('activos/estado-fuera');
    const fields = {
      areaId: 'estado-a',
      placa: 'QA-007',
      asignado: true,
      estadoOrigen: 'Original',
      precioCompra: 42,
      estado: 'Utilizable',
      tipoEstado: 'deployable',
    };
    await Promise.all([
      profile.set({
        uid: editor.localId,
        rol: 'usuario',
        activo: true,
        areaIds: ['estado-a'],
        permisos: { activos: ['ver', 'crear'] },
      }),
      firestore
        .doc('usuarios/estado-admin')
        .set({ uid: admin.localId, rol: 'admin', activo: true }),
      ...['a', 'b'].map((key) => firestore.doc('areas/estado-' + key).set({ nombre: key })),
      asset.set(fields),
      other.set({ ...fields, areaId: 'estado-b' }),
    ]);
    const prepare = { operation: 'prepare', id: asset.id };
    const update = {
      operation: 'update',
      id: asset.id,
      estado: 'Archivado',
      expectedVersion: 0,
      solicitudId: randomUUID(),
    };
    const call = (data: object, token = editor.idToken) =>
      callFunction('updateInventoryAssetStatus', data, token);
    expect((await callFunction('updateInventoryAssetStatus', prepare)).status).toBe(401);
    expect((await call(prepare)).status).toBe(403);
    expect((await call(update)).status).toBe(403);
    await profile.update({ 'permisos.activos': ['ver', 'editar'] });
    const prepared = await call(prepare);
    expect((await prepared.json()).result).toMatchObject({ estado: 'Utilizable', version: 0 });
    for (const id of [other.id, 'inexistente']) {
      expect((await call({ ...prepare, id })).status).toBe(404);
      expect((await call({ ...update, id })).status).toBe(404);
    }
    expect((await call({ ...update, areaId: 'estado-a' })).status).toBe(400);
    expect((await call({ ...update, estado: 'Asignado' })).status).toBe(400);
    await profile.update({ areaIds: [] });
    expect((await call(update)).status).toBe(404);
    await profile.update({ areaIds: ['estado-a'] });
    expect((await call({ ...update, estado: 'Utilizable' })).status).toBe(200);
    expect((await asset.collection('cambios_estado').get()).size).toBe(0);
    expect((await Promise.all([call(update), call(update)])).map((r) => r.status)).toEqual([
      200, 200,
    ]);
    const archived = await asset.get();
    expect(archived.data()).toEqual({
      ...fields,
      estado: 'Archivado',
      tipoEstado: 'archived',
      versionEstado: 1,
    });
    const log = await asset.collection('cambios_estado').doc(update.solicitudId).get();
    expect(log.data()).toMatchObject({
      uid: editor.localId,
      areaId: 'estado-a',
      anterior: 'Utilizable',
      nuevo: 'Archivado',
      tipoAnterior: 'deployable',
      tipoNuevo: 'archived',
      version: 1,
    });
    expect(log.get('fecha').toMillis()).toBeGreaterThan(0);
    expect((await call({ ...update, solicitudId: randomUUID(), estado: 'Pendiente' })).status).toBe(
      400,
    );
    const restore = {
      ...update,
      expectedVersion: 1,
      estado: 'Pendiente',
      solicitudId: randomUUID(),
    };
    const responses = await Promise.all([
      call(restore),
      call({ ...restore, estado: 'Utilizable', solicitudId: randomUUID() }),
    ]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 400]);
    const failed = responses.find((r) => !r.ok)!;
    expect((await failed.json()).error.status).toBe('FAILED_PRECONDITION');
    expect((await asset.collection('cambios_estado').get()).size).toBe(2);
    expect((await asset.get()).get('versionEstado')).toBe(2);
    expect((await call({ ...update, id: other.id }, admin.idToken)).status).toBe(200);
  }, 90_000);

  it('ACT-003 ACT-004 ACT-005 ACT-006 enforces scoped creation, optional notes, global plates and atomic counters', async () => {
    const user = await createIdentity('writer-test@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const profile = firestore.doc('usuarios/maker-test');
    const campus = firestore.doc('campus/create-test'),
      category = firestore.doc('categorias/create-test');
    const batch = firestore.batch();
    batch.set(profile, {
      uid: user.localId,
      activo: true,
      rol: 'usuario',
      areaIds: ['create-a'],
      permisos: { activos: ['ver', 'editar'] },
    });
    batch.set(campus, { codigo: 'QA', activo: true, cantidadActivos: 1 });
    batch.set(category, { nombre: 'QA', activo: true, cantidadActivos: 1 });
    batch.set(firestore.doc('fabricantes/create-test'), { nombre: 'QA', activo: true });
    batch.set(firestore.doc('modelos_activos/create-test'), {
      nombre: 'Modelo',
      modeloNo: null,
      activo: true,
      categoriaId: 'create-test',
      fabricanteId: 'create-test',
    });
    for (const id of ['a', 'b'])
      batch.set(firestore.doc('areas/create-' + id), {
        nombre: id,
        campusId: 'create-test',
        activo: true,
      });
    batch.set(firestore.doc('activos/old-archive'), {
      placa: '000-LEG',
      placaClave: '000-leg',
      nombre: 'Anterior',
      nombreClave: 'anterior',
      areaId: 'create-b',
      modeloId: 'create-test',
      estado: 'Archivado',
      tipoEstado: 'archived',
    });
    await batch.commit();
    const draft = {
      placa: '000-Mix',
      nombre: 'Bien sintético',
      areaId: 'create-a',
      modeloId: 'create-test',
      estado: 'Utilizable',
    };
    const create = (data: object) => callFunction('createInventoryAsset', data, user.idToken);
    expect((await callFunction('createInventoryAsset', draft)).status).toBe(401);
    expect((await create(draft)).status).toBe(403);
    await profile.update({ 'permisos.activos': ['ver', 'crear'] });
    const options = await (
      await callFunction('getInventoryAssetCreateCatalogs', {}, user.idToken)
    ).json();
    expect(options.result.areas.map((a: { id: string }) => a.id)).toEqual(['create-a']);
    expect(options.result.placaAutomatica).toBe(false);
    for (const estado of ['Batidor de globo', 'SARTENES INDUCCIÓN', 'Termo con congelantes']) {
      expect(options.result.estados).not.toContain(estado);
      expect((await create({ ...draft, estado })).status).toBe(400);
    }
    expect((await create({ ...draft, areaId: 'create-b' })).status).toBe(403);
    for (const data of [
      { placa: '' },
      { nombre: '   ' },
      { areaId: '' },
      { fechaCompra: '2026-02-30' },
      { precioCompra: -1 },
    ])
      expect((await create({ ...draft, ...data })).status).toBe(400);
    expect((await create({ ...draft, placa: ' 000-leg ' })).status).toBe(409);
    const review = firestore.doc('revision_inventario/activos');
    const reservation = review
      .collection('reservas')
      .doc(createHash('sha256').update('privada').digest('hex'));
    await review.create({ estado: 'cargando' });
    try {
      expect((await create(draft)).status).toBe(400);
      await reservation.create({ placaClave: 'privada' });
      await review.update({ estado: 'verificado' });
      expect((await create({ ...draft, placa: ' PRIVADA ' })).status).toBe(409);
    } finally {
      await reservation.delete();
      await review.delete();
    }
    const attempts = await Promise.all([create(draft), create({ ...draft, placa: ' 000-mIX ' })]);
    expect(attempts.map((x) => x.status).sort()).toEqual([200, 409]);
    const ok = attempts.find((x) => x.ok)!;
    const { result } = await ok.json();
    const stored = (await firestore.collection('activos').doc(result.id).get()).data();
    expect(stored).toMatchObject({
      placaClave: '000-mix',
      notas: null,
      numeroSerie: null,
      fechaCompra: null,
      fechaVerificacion: null,
      precioCompra: null,
      asignado: false,
      creadoPor: user.localId,
    });
    expect(
      (await create({ ...draft, placa: '000-ARC', estado: 'Archivado', precioCompra: 0 })).status,
    ).toBe(200);
    expect((await create({ ...draft, placa: '000-arc' })).status).toBe(409);
    await profile.update({ areaIds: [] });
    expect((await create({ ...draft, placa: 'nueva' })).status).toBe(403);
    expect((await campus.get()).get('cantidadActivos')).toBe(3);
    expect((await category.get()).get('cantidadActivos')).toBe(3);
    const cut = { lote: 'corte-emulador', ultimaPlaca: 'QA-0099', placas: ['QA-0099'] };
    await initializePlateSeries(firestore, cut);
    try {
      await profile.update({ areaIds: ['create-a'] });
      const catalogs = await (
        await callFunction('getInventoryAssetCreateCatalogs', {}, user.idToken)
      ).json();
      expect(catalogs.result.placaAutomatica).toBe(true);
      expect((await create(draft)).status).toBe(400);
      const auto = { ...draft, placa: undefined, solicitudId: randomUUID() };
      expect((await create({ ...auto, areaId: 'create-b' })).status).toBe(403);
      const responses = await Promise.all([
        create(auto),
        create(auto),
        create({ ...auto, solicitudId: randomUUID() }),
      ]);
      expect(responses.map((x) => x.status)).toEqual([200, 200, 200]);
      const [one, retry, two] = await Promise.all(
        responses.map(async (x) => (await x.json()).result.id as string),
      );
      expect(one).toBe(retry);
      const stored = await Promise.all(
        [one, two].map((id) => firestore.collection('activos').doc(id!).get()),
      );
      expect(stored.map((x) => x.get('placa')).sort()).toEqual(['QA-0100', 'QA-0101']);
      await initializePlateSeries(firestore, cut);
      await expect(initializePlateSeries(firestore, { ...cut, lote: 'otro' })).rejects.toThrow();
      const seq = firestore.doc(seriesPath);
      expect((await seq.get()).get('ultimaPlaca')).toBe('QA-0101');
      expect((await category.get()).get('cantidadActivos')).toBe(5);
      const archived = firestore.doc('activos/qa-colision-corte');
      await archived.set({ placa: 'QA-0102', placaClave: 'qa-0102', tipoEstado: 'archived' });
      expect((await create({ ...auto, solicitudId: randomUUID() })).status).toBe(409);
      expect((await seq.get()).get('ultimaPlaca')).toBe('QA-0101');
    } finally {
      await firestore.doc(seriesPath).delete();
    }
  }, 90_000);
  it('CAL-013 searches visible delivery states without leaking another delivery area or retaining revoked access', async () => {
    const user = await createIdentity('cal-013@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const profile = firestore.doc('usuarios/cal-013');
    const { a, b, ids, cleanup } = await seedPending(firestore);
    const query = async (search: string) => {
      const response = await callFunction(
        'listInventoryAssets',
        { operation: 'list', view: 'activo', search, includeAreas: true },
        user.idToken,
      );
      expect(response.status).toBe(200);
      return (await response.json()).result;
    };
    try {
      await profile.set({
        uid: user.localId,
        activo: true,
        rol: 'usuario',
        areaIds: [a, b],
        permisos: { activos: ['ver'], responsivas: ['ver'] },
      });
      await firestore.doc('areas/' + a).update({ revisionBusquedaActivos: 1 });
      await firestore.doc('areas/' + b).update({ revisionBusquedaActivos: 1 });
      const record = firestore.doc('responsivas/' + ids[10]);
      await record.update({ estado: 'por_firmar', emisionVigenteId: 'inicial', folio: 'CAL-013' });
      expect(await query('R4-10 firmar entregar')).toMatchObject({
        total: 1,
        items: [{ campus: 'R4', responsiva: 'Por firmar y entregar' }],
      });
      const term = 'fírmada entregada r4-10';
      expect((await query(term)).total).toBe(0);
      await record.update({ estado: 'firmada_entregada' });
      expect(await query(term)).toMatchObject({
        total: 1,
        items: [{ placa: 'R4-10', responsiva: 'Firmada y entregada' }],
      });
      expect((await query('firmada pendiente')).total).toBe(0);
      await profile.update({ areaIds: [b] });
      expect((await query(term)).total).toBe(0);
      expect((await query('R4-10')).items[0]).not.toHaveProperty('responsiva');
      await profile.update({ areaIds: [a, b] });
      await record.update({ estado: 'anulada', emisionVigenteId: null });
      expect((await query('anulada')).total).toBe(1);
      await profile.update({ permisos: { activos: ['ver'] } });
      expect((await query('anulada')).total).toBe(0);
    } finally {
      await profile.delete();
      await cleanup();
    }
  });
  it('RESP-010 RESP-011 scopes pending deliveries, filters, detail and inventory labels independently', async () => {
    const user = await createIdentity('r4-usuario@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const admin = await createIdentity('r4-admin@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const profile = firestore.doc('usuarios/r4-usuario'),
      global = firestore.doc('usuarios/r4-admin');
    const { a, b, category, ids, cleanup } = await seedPending(firestore);
    const list = { operation: 'list' };
    const call = (data: object, token = user.idToken) =>
      callFunction('listResponsivas', data, token);
    const result = async (data: object, token = user.idToken) => {
      const response = await call(data, token);
      expect(response.status).toBe(200);
      return (await response.json()).result;
    };
    const inventory = async (data: object) =>
      (
        await (
          await callFunction('listInventoryAssets', { view: 'activo', ...data }, user.idToken)
        ).json()
      ).result;
    const detail = (index: number) => ({ operation: 'detail', id: ids[index] });
    try {
      await global.set({ uid: admin.localId, rol: 'admin', activo: true });
      await profile.set({
        uid: user.localId,
        rol: 'usuario',
        activo: true,
        areaIds: [a],
        permisos: { misResponsivas: ['ver'], activos: ['ver'] },
      });
      expect((await callFunction('listResponsivas', list)).status).toBe(401);
      expect((await call(list)).status).toBe(403);
      expect((await call(detail(0))).status).toBe(403);
      const inventoryRequest = { operation: 'list', areaId: a, search: 'R4-00' };
      expect((await inventory(inventoryRequest)).items[0]).not.toHaveProperty('responsiva');
      await profile.update({ permisos: { responsivas: ['ver'] } });
      const first = await result(list);
      expect(first).toMatchObject({
        total: 11,
        page: 1,
        sinAreas: false,
        areas: [{ id: a }],
        categorias: [{ id: category }],
      });
      expect(first.items).toHaveLength(10);
      expect(JSON.stringify(first)).not.toMatch(
        /Restringida|Exclusiva|privadas|usuarioId|custodiaId/u,
      );
      const second = await result({ ...list, page: 2 });
      expect(second.items).toHaveLength(1);
      expect(new Set([...first.items, ...second.items].map((row) => row.id)).size).toBe(11);
      expect((await result({ ...list, areaId: b })).total).toBe(0);
      expect((await result({ ...list, search: 'Restringida' })).total).toBe(0);
      expect(
        (
          await result({
            ...list,
            search: 'nandu computacion cuatro ser-10',
            desde: '2026-12-07',
            hasta: '2026-12-07',
            areaId: a,
            categoriaId: category,
          })
        ).total,
      ).toBe(1);
      expect((await result({ ...list, desde: '2026-12-08' })).total).toBe(0);
      expect((await result(detail(10))).item).toMatchObject({
        areaId: a,
        placa: 'R4-10',
        fecha: '2026-12-07',
        marca: 'Marca Ñandú',
      });
      for (const i of [11, 12, 13, 14]) expect((await call(detail(i))).status).toBe(404);
      for (const input of [
        { page: 0 },
        { cursor: ['x'] },
        { hasta: '2026-02-30' },
        { usuarioId: 'r4-person' },
        { desde: '2026-12-08', hasta: '2026-12-07' },
      ])
        expect((await call({ ...list, ...input })).status).toBe(400);
      expect((await result({ ...list, search: 'R4-' }, admin.idToken)).total).toBe(12);
      expect((await result(detail(11), admin.idToken)).item.areaId).toBe(b);
      expect((await result(detail(15))).item.cierre).toBe('Cerrada sin emisión');
      expect(
        (await result({ ...list, vista: 'cerradas' })).items.map((r: { id: string }) => r.id),
      ).toContain(ids[15]);
      await profile.update({ areaIds: [a, b], 'permisos.activos': ['ver'] });
      expect((await result(list)).total).toBe(12);
      expect((await inventory(inventoryRequest)).items[0].responsiva).toBe('Pendiente');
      expect((await inventory({ ...inventoryRequest, search: 'Pendiente' })).total).toBe(10);
      const item = async (i: number) =>
        (await inventory({ operation: 'detail', id: 'r4-asset-' + i })).item;
      expect((await item(12)).responsiva).toBe('No requiere');
      expect((await item(13)).responsiva).toBe('Por revisar');
      expect(await item(14)).not.toHaveProperty('responsiva');
      expect((await item(10)).responsiva).toBe('Pendiente');
      const queryB = { operation: 'list', areaId: b, search: 'R4-10' };
      expect((await inventory(queryB)).items[0].responsiva).toBe('Pendiente');
      await profile.update({ areaIds: [b] });
      expect((await inventory(queryB)).items[0]).not.toHaveProperty('responsiva');
      expect(await item(10)).not.toHaveProperty('responsiva');
      expect((await inventory({ ...queryB, search: 'pendiente' })).total).toBe(1);
      expect((await call(detail(10))).status).toBe(404);
      expect(await result({ ...list, page: 2 })).toMatchObject({ total: 1, page: 1 });
      await profile.update({ areaIds: [] });
      expect(await result(list)).toMatchObject({
        items: [],
        total: 0,
        sinAreas: true,
        areas: [],
        categorias: [],
      });
      await profile.update({ areaIds: [a], 'permisos.responsivas': [] });
      expect((await call(detail(0))).status).toBe(403);
      expect((await inventory(inventoryRequest)).items[0]).not.toHaveProperty('responsiva');
      await profile.update({ activo: false, 'permisos.responsivas': ['ver'] });
      expect((await call(list)).status).toBe(403);
    } finally {
      await Promise.all([cleanup(), profile.delete(), global.delete()]);
    }
  }, 90000);
  it('RESP-012 RESP-014 RESP-015 RESP-016 RESP-030 RESP-031 RESP-034 emits one private original, recovers reserved work and enforces delivery scope', async () => {
    const user = await createIdentity('r6-operador@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const profile = firestore.doc('usuarios/r6-operator');
    const fixture = await seedPending(firestore),
      setup = await seedPdfTemplate(firestore);
    const ids = [fixture.ids[0]!, fixture.ids[1]!],
      bucket = getStorage(app).bucket(projectId + '.appspot.com');
    const original = (id: string) => bucket.file('responsivas/' + id + '/inicial/original.pdf');
    const pdf = (operation: string, id = ids[0]!, more: object = {}) =>
      callFunction('manageResponsivaPdf', { operation, id, ...more }, user.idToken);
    const ok = async (resp: Promise<Response>) => {
      const response = await resp;
      const body = await response.json();
      expect(response.status, JSON.stringify(body.error)).toBe(200);
      return body.result;
    };
    const series = firestore.doc('responsivas_configuracion/serie'),
      asset = firestore.doc('activos/r4-asset-0');
    try {
      await profile.set({
        uid: user.localId,
        activo: true,
        rol: 'usuario',
        areaIds: [fixture.a],
        permisos: { responsivas: ['ver', 'generar'] },
      });
      expect(
        (await callFunction('manageResponsivaPdf', { operation: 'prepare', id: ids[0] })).status,
      ).toBe(401);
      expect((await pdf('prepare', fixture.ids[11])).status).toBe(404);
      await asset.update({ numeroSerie: null, precioCompra: null });
      const defaults = await ok(pdf('prepare'));
      expect(defaults.precioCompraCentavos).toBeNull();
      expect(defaults.moneda).toBe(setup.template.identidad.moneda);
      expect(defaults.otorgante).toEqual(setup.template.otorgante);
      expect(defaults.vistoBueno).toEqual(setup.template.vistoBueno);
      expect(defaults).not.toHaveProperty('usuarios');
      const form = {
        ...defaults.formulario,
        estadoFisico: 'Usado',
        accesorios: 'Sin accesorios',
        observaciones: 'Observación con acentos.',
      };
      const preview = (id: string) => ok(pdf('preview', id, { formulario: form }));
      const save = (id: string, review: string) =>
        pdf('issue', id, { formulario: form, revisionPrevia: review });
      expect(
        (await pdf('preview', ids[0], { formulario: { ...form, estadoFisico: '' } })).status,
      ).toBe(400);
      for (const [key, value] of Object.entries({
        valorCentavos: 999,
        moneda: 'USD',
        otorganteId: 'otro',
        vistoBuenoId: 'otro',
        cargoOtorgante: 'Otro',
        cargoVistoBueno: 'Otro',
      })) {
        expect(
          (await pdf('preview', ids[0], { formulario: { ...form, [key]: value } })).status,
        ).toBe(400);
      }
      const previous = await preview(ids[0]!);
      expect(previous.datosOficiales.precioCompraCentavos).toBeNull();
      const withoutAccessories = {
        clase: form.clase,
        estadoFisico: form.estadoFisico,
        observaciones: form.observaciones,
      };
      for (const formulario of [
        withoutAccessories,
        { ...form, accesorios: '' },
        { ...form, accesorios: ' \t\n ' },
        { ...form, accesorios: 'a'.repeat(1501) },
      ]) {
        const invalidPreview = await pdf('preview', ids[0], { formulario });
        const invalidIssue = await pdf('issue', ids[0], {
          formulario,
          revisionPrevia: previous.revisionPrevia,
        });
        for (const reply of [invalidPreview, invalidIssue]) {
          expect(reply.status).toBe(400);
          expect((await reply.json()).error.status).toBe('INVALID_ARGUMENT');
        }
      }
      expect((await firestore.doc('responsivas/' + ids[0]).get()).get('folio')).toBeFalsy();
      expect(Buffer.from(previous.pdf, 'base64').subarray(0, 5).toString()).toBe('%PDF-');
      expect((await series.get()).get('ultimoReservado')).toBe(232);
      expect((await original(ids[0]!).exists())[0]).toBe(false);
      await asset.update({ precioCompra: 125.75 });
      expect((await save(ids[0]!, previous.revisionPrevia)).status).toBe(400);
      const config = firestore.doc('responsivas_configuracion/plantilla'),
        v2 = firestore.doc('responsivas_plantillas/2');
      const stamp = async () => (await preview(ids[0]!)).revisionPrevia;
      const beforePublish = await stamp();
      await v2.set({ version: 2, plantilla: setup.template });
      await config.update({ version: 2 });
      expect((await save(ids[0]!, beforePublish)).status).toBe(400);
      const beforeRename = await stamp();
      await firestore.doc('usuarios/r6-giver').update({ nombre: 'Otorgante actualizado' });
      expect((await save(ids[0]!, beforeRename)).status).toBe(400);
      expect((await pdf('prepare')).status).toBe(400);
      await firestore
        .doc('usuarios/r6-giver')
        .update({ nombre: setup.template.otorgante.nombre, activo: false });
      const inactive = await pdf('preview', ids[0], { formulario: form });
      expect(inactive.status).toBe(400);
      expect((await inactive.json()).error.message).toContain('Configuraciones');
      await firestore.doc('usuarios/r6-giver').update({ activo: true });
      const beforeImage = await stamp(),
        model = firestore.doc('modelos_activos/r4-model');
      const image = bucket.file('modelos-activos/r4-model/versiones/r6/thumbnail.webp');
      const bytes = await sharp({
        create: { width: 50, height: 38, channels: 3, background: 'blue' },
      })
        .webp()
        .toBuffer();
      await image.save(bytes, { resumable: false });
      await model.update({ imagen: { version: 'r6', storageLayout: 'versioned-v2' } });
      expect((await save(ids[0]!, beforeImage)).status).toBe(400);
      await image.delete();
      await model.update({ imagen: FieldValue.delete() });
      await config.update({ version: 1 });
      await v2.delete();
      const p = (await preview(ids[0]!)).revisionPrevia;
      await firestore.doc('activos/r4-asset-1').update({ precioCompra: 0 });
      const zeroPreview = await preview(ids[1]!);
      expect(zeroPreview.datosOficiales.precioCompraCentavos).toBe(0);
      const q = zeroPreview.revisionPrevia;
      const [first, second, retry] = await Promise.all([
        ok(save(ids[0]!, p)),
        ok(save(ids[1]!, q)),
        ok(save(ids[0]!, p)),
      ]);
      expect(first.folio).toBe(retry.folio);
      expect([first.folio, second.folio].sort()).toEqual(['QA-233', 'QA-234']);
      const id = ids[0]!,
        doc = firestore.doc('responsivas/' + id),
        emission = doc.collection('emisiones').doc('inicial');
      const stored = (await emission.get()).data()!;
      expect(stored['datos']).toMatchObject({
        origenValor: 'precioCompra',
        otorgante: setup.template.otorgante.nombre,
        vistoBueno: setup.template.vistoBueno.nombre,
        formulario: {
          valorCentavos: 12575,
          moneda: setup.template.identidad.moneda,
          cargoOtorgante: setup.template.otorgante.cargo,
          cargoVistoBueno: setup.template.vistoBueno.cargo,
        },
      });
      expect((await asset.get()).get('precioCompra')).toBe(125.75);
      expect((await doc.get()).get('estado')).toBe('por_firmar');
      const file = await ok(pdf('download'));
      expect(createHash('sha256').update(Buffer.from(file.pdf, 'base64')).digest('hex')).toBe(
        stored['sha256'],
      );
      // Reconstruct each interruption boundary using the frozen reservation and private object.
      await doc.update({ estado: 'pendiente', emisionVigenteId: null });
      await emission.update({
        fase: 'reservada',
        imagen: '',
        generation: FieldValue.delete(),
        sha256: FieldValue.delete(),
      });
      expect((await pdf('download')).status).toBe(400);
      expect((await ok(pdf('recover'))).folio).toBe(first.folio);
      expect((await ok(pdf('download'))).pdf).toBe(file.pdf);
      const other = firestore.doc('responsivas/' + ids[1]),
        secondEmission = other.collection('emisiones').doc('inicial');
      expect((await secondEmission.get()).get('datos.formulario.valorCentavos')).toBe(0);
      await other.update({ estado: 'pendiente', emisionVigenteId: null });
      await secondEmission.update({
        fase: 'reservada',
        imagen: '',
        generation: FieldValue.delete(),
        sha256: FieldValue.delete(),
      });
      await original(ids[1]!).delete();
      expect((await ok(pdf('recover', ids[1]))).folio).toBe(second.folio);
      expect((await series.get()).get('ultimoReservado')).toBe(234);
      await firestore.doc('usuarios/r6-giver').update({ activo: false });
      await asset.update({ nombre: 'Cambio posterior' });
      await profile.update({ permisos: { responsivas: ['ver'] } });
      expect((await ok(pdf('download'))).pdf).toBe(file.pdf);
      expect((await pdf('prepare')).status).toBe(403);
      expect((await pdf('download', id, { path: 'otro.pdf' })).status).toBe(400);
      const host = process.env['FIREBASE_STORAGE_EMULATOR_HOST'];
      const url =
        'http://' + host + '/v0/b/' + bucket.name + '/o/' + encodeURIComponent(original(id).name);
      expect([401, 403]).toContain(
        (await fetch(url + '?alt=media', { headers: { Authorization: 'Bearer ' + user.idToken } }))
          .status,
      );
      const uploadUrl =
        'http://' +
        host +
        '/v0/b/' +
        bucket.name +
        '/o?uploadType=media&name=' +
        encodeURIComponent('responsivas/' + id + '/inicial/firmado.pdf');
      expect([401, 403]).toContain(
        (
          await fetch(uploadUrl, {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + user.idToken, 'content-type': 'application/pdf' },
            body: 'QA',
          })
        ).status,
      );
      await profile.update({ areaIds: [fixture.b] });
      expect((await pdf('download')).status).toBe(404);
    } finally {
      for (const id of ids) {
        await original(id).delete({ ignoreNotFound: true });
        await firestore.doc('responsivas/' + id + '/emisiones/inicial').delete();
      }
      await Promise.all(
        ['QA-233', 'QA-234'].map((n) => firestore.doc('responsivas_folios/' + n).delete()),
      );
      await profile.delete();
      await setup.cleanup();
      await fixture.cleanup();
    }
  }, 180000);
  it('RESP-019 RESP-020 RESP-021 RESP-022 preserves originals, handles returns and competing corrections by delivery area', async () => {
    const identity = await createIdentity('r9-gestion@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const person = firestore.doc('usuarios/r4-person');
    const fixture = await seedPending(firestore, Timestamp.fromMillis(Date.now() - 86400000));
    const template = await seedPdfTemplate(firestore);
    const ids = fixture.ids.slice(0, 4);
    const series = firestore.doc('responsivas_configuracion/serie');
    const bucket = getStorage(app).bucket(projectId + '.appspot.com');
    const perms = {
      responsivas: ['ver', 'anular', 'generar', 'confirmarEntrega'],
      misResponsivas: ['ver'],
      activos: ['ver', 'asignar'],
    };
    const record = (n: number) => firestore.doc('responsivas/' + ids[n]);
    const call = (name: string, data: object) => callFunction(name, data, identity.idToken);
    const pdf = (op: string, n: number, extra: object = {}) =>
      call('manageResponsivaPdf', { operation: op, id: ids[n], ...extra });
    const ok = async (p: Promise<Response>) => {
      const r = await p,
        body = await r.json();
      expect(r.status, JSON.stringify(body.error)).toBe(200);
      return body.result;
    };
    const form = {
      clase: 'Equipo',
      estadoFisico: 'Usado',
      accesorios: 'Cargador',
      observaciones: '',
    };
    const preview = (n: number) => ok(pdf('preview', n, { formulario: form }));
    const issue = (n: number, revisionPrevia: string) =>
      pdf('issue', n, { formulario: form, revisionPrevia });
    const annul = (n: number, folio: string, version: number, motivo = 'Corrección QA') =>
      pdf('annul', n, { folio, version, motivo });
    const sign = (n: number, folio: string, version: number) =>
      pdf('confirmDelivery', n, {
        folio,
        version,
        firmas: true,
        entrega: true,
        observaciones: 'Evidencia QA',
        fechaEfectiva: deliveryDay(new Date()),
      });
    const back = async (n: number) => {
      const r = await record(n).get();
      return call('manageInventoryCustody', {
        operation: 'return',
        id: r.get('activoId'),
        custodyId: r.get('custodiaId'),
        expectedVersion: 0,
        solicitudId: randomUUID(),
      });
    };
    const detail = async (n: number) =>
      (await ok(call('listResponsivas', { operation: 'detail', id: ids[n] }))).item;
    try {
      await person.set({
        uid: identity.localId,
        rol: 'usuario',
        activo: true,
        nombre: 'Operadora QA',
        areaIds: [fixture.a],
        permisos: perms,
      });
      await ok(back(0));
      expect((await detail(0)).cierre).toBe('Cerrada sin emisión');
      const review = await preview(1);
      const first = await ok(issue(1, review.revisionPrevia));
      const original = await ok(pdf('download', 1));
      expect((await annul(1, first.folio, 3, '  ')).status).toBe(400);
      await person.update({ 'permisos.responsivas': ['ver'] });
      expect((await annul(1, first.folio, 3)).status).toBe(403);
      await person.update({ permisos: perms });
      const args = [annul(1, first.folio, 3), sign(1, first.folio, 3)];
      const race = await Promise.all(args);
      expect(race.map((r) => r.status).sort()).toEqual([200, 400]);
      if (race[1]!.status === 200) await ok(annul(1, first.folio, 4));
      const r = await record(1).get();
      expect(r.get('estado')).toBe('pendiente');
      expect((await detail(1)).historial.map((e: { accion: string }) => e.accion)).toContain(
        'Anulación',
      );
      const byOldFolio = await ok(
        call('listResponsivas', {
          operation: 'list',
          estado: 'con_anulaciones',
          search: first.folio,
        }),
      );
      expect(byOldFolio.items.map((row: { id: string }) => row.id)).toEqual([ids[1]]);
      const historical = await ok(pdf('downloadHistory', 1, { emisionId: 'inicial' }));
      expect(historical.pdf).toBe(original.pdf);
      expect((await pdf('downloadMine', 1, { folio: first.folio })).status).toBe(400);
      let personal = await ok(
        call('listResponsivas', { operation: 'listMine', vista: 'historico', page: 1 }),
      );
      expect(personal.items).toContainEqual(
        expect.objectContaining({ folio: first.folio, estado: 'anulada', estadoFisico: 'Usado' }),
      );
      expect(personal.items[0]).not.toHaveProperty('motivo');
      expect((await issue(1, review.revisionPrevia)).status).toBe(400);
      const second = await ok(issue(1, (await preview(1)).revisionPrevia));
      expect(second.folio).not.toBe(first.folio);
      expect((await record(1).get()).get('estado')).toBe('por_firmar');
      const active = await ok(pdf('download', 1, { folio: second.folio }));
      expect(active.nombre).toBe(second.folio + '.pdf');
      expect((await pdf('downloadMine', 1, { folio: first.folio })).status).toBe(400);
      const replacements = (await record(1).collection('emisiones').get()).docs;
      expect(replacements).toHaveLength(2);
      expect(replacements.find((e) => e.id !== 'inicial')?.get('sustituyeId')).toBe('inicial');
      const version = (await record(1).get()).get('version');
      await ok(sign(1, second.folio, version));
      await firestore.doc('activos/r4-asset-1').update({ areaId: fixture.b });
      expect((await back(1)).status).toBe(404);
      await person.update({ areaIds: [fixture.b], permisos: { activos: ['ver', 'asignar'] } });
      await ok(back(1));
      await person.update({ permisos: perms });
      expect((await pdf('download', 1)).status).toBe(404);
      expect((await annul(1, second.folio, version + 1)).status).toBe(404);
      await person.update({ areaIds: [fixture.a] });
      await firestore.doc('areas/' + fixture.a).update({ activo: false });
      expect((await ok(pdf('download', 1, { folio: second.folio }))).pdf).toEqual(active.pdf);
      expect((await detail(1)).cierre).toBe('Cerrada');
      await firestore.doc('areas/' + fixture.a).update({ activo: true });
      const done = await Promise.all([
        annul(1, second.folio, version + 1),
        annul(1, second.folio, version + 1),
      ]);
      expect(done.map((r) => r.status)).toEqual([200, 200]);
      expect((await record(1).get()).get('estado')).toBe('anulada');
      expect((await pdf('prepare', 1)).status).toBe(404);
      expect(
        (await detail(1)).historial.filter((e: { accion: string }) => e.accion === 'Anulación'),
      ).toHaveLength(2);
      await person.update({ areaIds: [] });
      personal = await ok(
        call('listResponsivas', { operation: 'listMine', vista: 'historico', page: 1 }),
      );
      expect(personal.items.filter((i: { estado: string }) => i.estado === 'anulada')).toHaveLength(
        2,
      );
      await person.update({ areaIds: [fixture.a] });
      await ok(issue(2, (await preview(2)).revisionPrevia));
      await ok(back(2));
      expect((await detail(2)).cierre).toBe('Cerrada sin confirmación');
      const pending = await preview(3);
      const [issuing, returned] = await Promise.all([issue(3, pending.revisionPrevia), back(3)]);
      expect(returned.status).toBe(200);
      expect([200, 400, 404]).toContain(issuing.status);
      const closed = await record(3).get();
      expect((await pdf('recover', 3)).status).toBe(404);
      expect((await record(3).get()).updateTime).toEqual(closed.updateTime);
      expect((await detail(3)).cierre).toBe(
        issuing.status === 200 ? 'Cerrada sin confirmación' : 'Cerrada sin emisión',
      );
      expect((await series.get()).get('ultimoReservado')).toBeGreaterThanOrEqual(235);
    } finally {
      for (const id of ids) {
        const ref = firestore.doc('responsivas/' + id);
        const reservations = await firestore
          .collection('responsivas_folios')
          .where('expedienteId', '==', id)
          .get();
        for (const doc of reservations.docs) await doc.ref.delete();
        await firestore.recursiveDelete(ref);
        await bucket.deleteFiles({ prefix: 'responsivas/' + id + '/' });
      }
      await Promise.all([person.delete(), fixture.cleanup(), template.cleanup()]);
    }
  }, 120000);
  it('RESP-005 RESP-006 RESP-017 RESP-035 limits personal records to each canonical owner, including closed deliveries', async () => {
    const user = await createIdentity('r8-persona@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const admin = await createIdentity('r8-admin@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const a = firestore.doc('usuarios/r8-person'),
      b = firestore.doc('usuarios/r8-other');
    const fixture = await seedPersonal(firestore, app, a.id, b.id);
    const list = (token = user.idToken, vista = 'vigentes', extra: object = {}) =>
      callFunction('listResponsivas', { operation: 'listMine', vista, page: 1, ...extra }, token);
    const down = (id: string, token = user.idToken, extra: object = {}) =>
      callFunction('manageResponsivaPdf', { operation: 'downloadMine', id, ...extra }, token);
    const ok = async (p: Promise<Response>) => {
      const r = await p,
        body = await r.json();
      expect(r.status, JSON.stringify(body.error)).toBe(200);
      return body.result;
    };
    try {
      const profile = {
        nombre: 'Persona homónima QA',
        activo: true,
        areaIds: [],
        permisos: { misResponsivas: ['ver'] },
      };
      await a.set({ ...profile, rol: 'usuario', uid: null });
      await b.set({ ...profile, rol: 'admin', uid: admin.localId });
      expect((await list()).status).toBe(403);
      await a.update({ uid: user.localId, nombre: 'Nombre actualizado' });
      const current = await ok(list()),
        prior = await ok(list(user.idToken, 'historico'));
      expect(current.total).toBe(1);
      expect(prior.total).toBe(1);
      expect(current.items[0]).toMatchObject({
        id: fixture.active.id,
        activo: 'Equipo al emitir V',
        estadoFisico: 'Seminuevo',
        estado: 'por_firmar',
      });
      expect(Object.keys(current.items[0]).sort()).toEqual(
        ['id', 'activo', 'placa', 'estado', 'folio', 'fechaEntrega', 'estadoFisico'].sort(),
      );
      expect(prior.items[0].id).toBe(fixture.closed.id);
      expect((await ok(list(admin.idToken))).items[0].id).toBe(fixture.foreign.id);
      expect(prior.items[0].estadoFisico).toBeNull();
      for (const id of [
        fixture.active.id,
        fixture.closed.id,
        fixture.foreign.id,
        fixture.pending.id,
        'f'.repeat(64),
      ]) {
        expect((await down(id)).status).toBe(400);
        expect((await down(id, admin.idToken)).status).toBe(400);
      }
      for (const operation of ['download', 'downloadHistory']) {
        const params = operation === 'downloadHistory' ? { emisionId: 'inicial' } : {};
        const reply = await callFunction(
          'manageResponsivaPdf',
          { operation, id: fixture.active.id, ...params },
          user.idToken,
        );
        expect(reply.status).toBe(403);
      }
      for (const extra of [{ usuarioId: b.id }, { cursor: fixture.foreign.id }, { page: -1 }])
        expect((await list(user.idToken, 'vigentes', extra)).status).toBe(400);
      expect((await down(fixture.active.id, user.idToken, { ruta: 'otro.pdf' })).status).toBe(400);
      await a.update({ permisos: { responsivas: ['ver'] } });
      expect((await list()).status).toBe(403);
      expect((await down(fixture.closed.id)).status).toBe(400);
      await a.update({ activo: false, permisos: { misResponsivas: ['ver'] } });
      expect((await list()).status).toBe(403);
      expect(
        (
          await callFunction('listResponsivas', {
            operation: 'listMine',
            vista: 'vigentes',
            page: 1,
          })
        ).status,
      ).toBe(401);
    } finally {
      await fixture.cleanup();
      await a.delete();
      await b.delete();
    }
  }, 120000);
  it('RESP-018 RESP-036 confirms one issued delivery with canonical area, permission and an immutable event', async () => {
    const user = await createIdentity('r7-operador@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const fixture = await seedPending(firestore),
      id = fixture.ids[10]!;
    const profile = firestore.doc('usuarios/r7-operador'),
      record = firestore.doc('responsivas/' + id);
    const event = record.collection('eventos').doc('confirmar-inicial'),
      emission = record.collection('emisiones').doc('inicial');
    const notice = record.collection('avisos').doc('inicial');
    const before = (await record.get()).data()!;
    const recipient = firestore.doc('usuarios/' + before['usuarioId']);
    const custody = firestore.doc(
      'activos/' + before['activoId'] + '/custodias/' + before['custodiaId'],
    );
    const day = '2020-02-29',
      date = Timestamp.fromDate(new Date('2020-03-01T04:59:00Z'));
    const args = {
      operation: 'confirmDelivery',
      id,
      folio: 'QA-R7',
      version: 3,
      firmas: true,
      entrega: true,
      fechaEfectiva: day,
      observaciones: ' Anotación interna ',
    };
    const call = (override: object = {}) =>
      callFunction('manageResponsivaPdf', { ...args, ...override }, user.idToken);
    try {
      await profile.set({
        uid: user.localId,
        nombre: 'Operador QA',
        rol: 'usuario',
        activo: true,
        areaIds: [fixture.a],
        permisos: { responsivas: ['ver', 'generar'] },
      });
      await recipient.set({
        activo: true,
        rol: 'usuario',
        areaIds: [],
        correo: 'persona-qa@tecplayacar.edu.mx',
        permisos: { misResponsivas: ['ver'] },
      });
      await custody.update({ fechaEntrega: date });
      await record.update({ fechaEntrega: date });
      expect((await callFunction('manageResponsivaPdf', args)).status).toBe(401);
      expect((await call()).status).toBe(403);
      await profile.update({ permisos: { responsivas: ['ver', 'confirmarEntrega'] } });
      expect((await call()).status).toBe(400);
      await record.update({
        estado: 'por_firmar',
        emisionVigenteId: 'inicial',
        folio: args.folio,
        version: 3,
      });
      await emission.set({ fase: 'reservada', folio: args.folio });
      expect((await call()).status).toBe(400);
      await emission.update({ fase: 'emitida', generation: '100', sha256: 'a'.repeat(64) });
      await profile.update({ areaIds: [fixture.b] });
      expect((await call()).status).toBe(404);
      await profile.update({ areaIds: [fixture.a] });
      for (const bad of [
        { firmas: false },
        { entrega: false },
        { fechaEfectiva: '2020-02-28' },
        { fechaEfectiva: '2020-02-30' },
        { fechaEfectiva: '2999-12-31' },
        { observaciones: 'x'.repeat(1501) },
        { archivo: 'firmado.pdf' },
        { correo: 'otro@tecplayacar.edu.mx' },
        { version: 2 },
        { folio: 'QA-OTRO' },
      ])
        expect((await call(bad)).status).toBe(400);
      await custody.update({ fechaDevolucion: Timestamp.now() });
      expect((await call()).status).toBe(404);
      await custody.update({ fechaDevolucion: FieldValue.delete() });
      expect((await event.get()).exists).toBe(false);
      expect((await notice.get()).exists).toBe(false);
      const custodyTime = (await custody.get()).updateTime;
      const results = await Promise.all([call(), call()]);
      expect(results.map((r) => r.status)).toEqual([200, 200]);
      const statuses = await Promise.all(
        results.map(async (r) => (await r.json()).result.avisoCorreo),
      );
      expect(statuses.sort()).toEqual(['simulado', 'ya_confirmada']);
      const receipt = await notice.get();
      expect(receipt.get('estado')).toBe('simulado');
      expect(Object.keys(receipt.data()!).sort()).toEqual(['estado', 'fechaCreacion']);
      expect((await call()).status).toBe(200);
      expect((await notice.get()).updateTime).toEqual(receipt.updateTime);
      const audit = await event.get();
      expect(audit.data()).toMatchObject({
        folio: args.folio,
        emisionId: 'inicial',
        operadorId: profile.id,
        operadorNombre: 'Operador QA',
        firmas: true,
        entrega: true,
        fechaEfectiva: day,
        observaciones: 'Anotación interna',
        versionAnterior: 3,
        version: 4,
      });
      expect(audit.get('fechaRegistro')).toBeInstanceOf(Timestamp);
      expect((await call({ observaciones: 'Otro contenido' })).status).toBe(400);
      expect((await event.get()).updateTime).toEqual(audit.updateTime);
      expect((await record.get()).data()).toMatchObject({
        estado: 'firmada_entregada',
        version: 4,
      });
      expect((await custody.get()).updateTime).toEqual(custodyTime);
      await profile.update({ permisos: { responsivas: ['ver'] } });
      expect((await call()).status).toBe(403);
      const result = await callFunction(
        'listResponsivas',
        { operation: 'list', estado: 'firmada_entregada' },
        user.idToken,
      );
      const list = (await result.json()).result;
      expect(list.firmadas).toBe(1);
      expect(list.items[0]).not.toHaveProperty('confirmacion');
      const detail = await callFunction(
        'listResponsivas',
        { operation: 'detail', id },
        user.idToken,
      );
      expect((await detail.json()).result.item.confirmacion.observaciones).toBe(
        'Anotación interna',
      );
      await profile.update({ areaIds: [fixture.b] });
      expect(
        (await callFunction('listResponsivas', { operation: 'detail', id }, user.idToken)).status,
      ).toBe(404);
    } finally {
      await notice.delete();
      await recipient.delete();
      await event.delete();
      await emission.delete();
      await profile.delete();
      await fixture.cleanup();
    }
  }, 120000);
  it('RESP-026 RESP-027 protects template settings, keeps immutable signer snapshots and prevents series rollback', async () => {
    const admin = await createIdentity('r5-admin@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const user = await createIdentity('r5-user@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const manager = firestore.doc('usuarios/r5-admin'),
      person = firestore.doc('usuarios/r5-user');
    const state = firestore.doc('responsivas_configuracion/plantilla'),
      series = firestore.doc('responsivas_configuracion/serie');
    const version = firestore.doc('responsivas_plantillas/1'),
      version2 = firestore.doc('responsivas_plantillas/2');
    const taken = firestore.doc('responsivas_folios/QA-0233');
    const call = (data: object, token = admin.idToken) =>
      callFunction('manageResponsivaSettings', data, token);
    const read = { operation: 'read', page: 1 };
    const noSeries = async () => {
      expect((await series.get()).exists).toBe(false);
      expect((await version.get()).exists).toBe(false);
    };
    const template = newTemplate();
    const draft = { operation: 'draft', revision: 0, plantilla: template };
    const publish = { ...draft, operation: 'publish', confirmarSerie: true, revision: 1 };
    const history = { operation: 'version', version: 1 };
    try {
      await manager.set({ activo: true, nombre: 'Admin R5', rol: 'admin', uid: admin.localId });
      await person.set({
        activo: true,
        nombre: 'Persona R5',
        rol: 'usuario',
        uid: user.localId,
        permisos: { responsivas: ['ver', 'generar'] },
      });
      expect((await callFunction('manageResponsivaSettings', read)).status).toBe(401);
      for (const data of [read, draft, publish, history])
        expect((await call(data, user.idToken)).status).toBe(403);
      expect((await (await call(read)).json()).result).toMatchObject({
        version: 0,
        revision: 0,
        serie: null,
        borrador: null,
        historial: [],
      });
      expect((await call({ ...read, uid: admin.localId })).status).toBe(400);
      expect(
        (await call({ ...draft, plantilla: { ...template, administrador: true } })).status,
      ).toBe(400);
      template.diseno.puntos = 42;
      expect((await call(draft)).status).toBe(400);
      template.diseno.puntos = 11;
      template.textos.pie.texto = '{{secreto}}';
      expect((await call(draft)).status).toBe(400);
      template.textos.pie.texto = '{{placa}}';
      for (const logo of [
        'https://example.org/logo',
        'data:image/svg+xml;base64,PHN2Zz4=',
        'data:image/png;base64,ZmFrZQ==',
      ]) {
        expect((await call({ ...draft, plantilla: { ...template, logo } })).status).toBe(400);
      }
      template.logo =
        'data:image/png;base64,' +
        (
          await sharp({ create: { width: 720, height: 300, channels: 3, background: 'blue' } })
            .png()
            .toBuffer()
        ).toString('base64');
      expect((await call(draft)).status).toBe(200);
      await noSeries();
      const stored = (await state.get()).get('borrador.logo');
      expect((await sharp(Buffer.from(stored.split(',')[1], 'base64')).metadata()).width).toBe(640);
      expect((await call(publish)).status).toBe(400);
      Object.assign(template.identidad, { razonSocial: 'QA', direccion: 'Dirección QA' });
      Object.assign(template.otorgante, { id: manager.id, nombre: 'Admin R5', cargo: 'Dirección' });
      Object.assign(template.vistoBueno, {
        id: person.id,
        nombre: 'Persona R5',
        cargo: 'Coordinación',
      });
      template.serie = { prefijo: 'QA-', digitos: 4, corte: 232 };
      expect((await call({ ...publish, confirmarSerie: false })).status).toBe(400);
      await person.update({ activo: false });
      expect((await call(publish)).status).toBe(400);
      await person.update({ activo: true, nombre: 'Nuevo nombre' });
      expect((await call(publish)).status).toBe(400);
      await person.update({ nombre: 'Persona R5' });
      await taken.set({ test: true });
      expect((await call(publish)).status).toBe(400);
      await noSeries();
      await taken.delete();
      const responses = await Promise.all([call(publish), call(publish)]);
      expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
      expect((await series.get()).get('ultimoReservado')).toBe(232);
      expect((await taken.get()).exists).toBe(false);
      const first = (await (await call(history)).json()).result.plantilla;
      expect(first.otorgante.nombre).toBe('Admin R5');
      template.serie.corte = 231;
      expect((await call({ ...publish, revision: 2 })).status).toBe(400);
      template.serie.corte = 300;
      template.textos.pie.texto = 'Versión nueva';
      expect((await call({ ...publish, revision: 2 })).status).toBe(200);
      expect((await call({ ...draft, revision: 3, plantilla: first })).status).toBe(400);
      first.serie.corte = 300;
      expect((await call({ ...draft, revision: 3, plantilla: first })).status).toBe(200);
      const final = (await (await call(read)).json()).result;
      expect(final).toMatchObject({
        version: 2,
        revision: 4,
        serie: { corte: 300 },
        borrador: { textos: { pie: { texto: '{{placa}}' } } },
        publicada: { textos: { pie: { texto: 'Versión nueva' } } },
      });
      expect(final.historial.map((v: { version: number }) => v.version)).toEqual([2, 1]);
      expect((await version.get()).get('plantilla.serie.corte')).toBe(232);
      expect((await firestore.collection('responsivas_folios').get()).empty).toBe(true);
      await manager.update({ rol: 'usuario' });
      expect((await call(read)).status).toBe(403);
      await manager.update({ rol: 'admin', activo: false });
      expect((await call({ ...publish, revision: 4 })).status).toBe(403);
    } finally {
      await Promise.all(
        [manager, person, state, series, version, version2, taken].map((ref) => ref.delete()),
      );
    }
  }, 90000);
  it('CA-20 DEC-MIG-025 to 028 atomic routes, access, documents, visit review and retries', async () => {
    const operator = await createIdentity('op-routes@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
    const admin = await createIdentity('admin-routes@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const id = 'qa-routes',
      areas = ['qa-a', 'qa-b', 'qa-c'],
      asset = firestore.doc('activos/' + id);
    const profile = firestore.doc('usuarios/qa-routes-op');
    const person = firestore.doc('usuarios/qa-routes-person'),
      other = firestore.doc('usuarios/qa-routes-other');
    const visit = firestore.doc('mantenimientos/qa-routes');
    const cup = firestore.doc('mantenimiento_cupos/2030-01-01');
    const batch = firestore.batch();
    const permisos = { activos: ['ver', 'asignar'], mantenimientos: ['ver', 'registrar'] };
    batch.set(profile, {
      uid: operator.localId,
      rol: 'usuario',
      activo: true,
      areaIds: areas,
      permisos,
    });
    batch.set(firestore.doc('usuarios/qa-routes-admin'), {
      uid: admin.localId,
      rol: 'admin',
      activo: true,
    });
    for (const p of [person, other])
      batch.set(p, {
        rol: 'usuario',
        activo: true,
        nombre: p.id,
        correo: p.id + '@tecplayacar.edu.mx',
        areaIds: [],
      });
    for (const area of areas) {
      batch.set(firestore.doc('areas/' + area), { nombre: 'Sala', activo: true, campusId: area });
      batch.set(firestore.doc('campus/' + area), {
        codigo: area,
        activo: true,
        nombre: area,
        cantidadActivos: area === areas[0] ? 1 : 0,
      });
    }
    batch.set(asset, {
      tipoEstado: 'deployable',
      areaId: areas[0],
      modeloId: id,
      placa: id,
      nombre: id,
      asignado: false,
      mantenimientoProgramadoId: id,
    });
    batch.set(firestore.doc('modelos_activos/' + id), { categoriaId: id, nombre: 'Computadora' });
    batch.set(firestore.doc('categorias/' + id), {
      nombre: 'Computadora',
      requiereResponsiva: true,
      cantidadActivos: 1,
    });
    const when = { fechaProgramada: '2030-01-01', franja: '09:00-10:00', plantillaVersion: 2 };
    batch.set(visit, { ...when, estado: 'programada', version: 1, activoId: id });
    batch.set(cup, { reservas: { [id]: when.franja } });
    const done = firestore.doc('mantenimientos/qa-routes-done');
    batch.set(done, {
      activoId: id,
      estado: 'realizada',
      cierre: {
        areaId: areas[0],
        custodio: 'Anterior',
        hallazgos: [{ descripcion: 'Pendiente', solucion: null }],
      },
    });
    await batch.commit();
    const frozen = await Promise.all([cup, done].map(async (d) => (await d.get()).updateTime));
    const op = (data: object, token = operator.idToken) =>
      callFunction('manageInventoryCustody', data, token);
    const impact = async () =>
      (await (await op({ id, operation: 'impact' })).json()).result.impact.token;
    const options = (await (await op({ id, operation: 'physical' })).json()).result.items;
    expect(new Set(options.map((r: { campus: string }) => r.campus))).toEqual(new Set(areas));
    let custody: string | null = null,
      version = 0;
    const revision = async (target: string) =>
      (await (await op({ id, operation: 'physical' })).json()).result.items.find(
        (r: { id: string }) => r.id === target,
      ).revisionDestino;
    const make = async (target?: string, review = false) => ({
      id,
      expectedVersion: version,
      solicitudId: randomUUID(),
      operation: !target ? 'return' : custody ? 'transfer' : 'assign',
      ...(custody ? { custodyId: custody } : { confirmarDisponibilidad: false }),
      ...(target ? { recipientId: target } : {}),
      ...(target && areas.includes(target)
        ? { destination: 'area', revisionDestino: await revision(target) }
        : {}),
      revisionVisita: await impact(),
      ...(review ? { revisado: true } : {}),
    });
    const move = async (target?: string, review = false, token = operator.idToken) => {
      const input = await make(target, review);
      const prior = await visit.get();
      const before = prior.get('invitacionId');
      const response = await op(input, token);
      expect(response.status, await response.text()).toBe(200);
      const snapshot = await visit.get();
      expect(snapshot.data()).toMatchObject({
        ...when,
        version: prior.get('version') + 1,
        respuestaInvitacion: null,
      });
      if (target && !areas.includes(target) && target !== other.id)
        expect(snapshot.get('invitacionId')).toMatch(/^[a-f0-9]{48}$/u);
      else expect(snapshot.get('invitacionId')).toBeNull();
      if (before) expect(snapshot.get('invitacionId')).not.toBe(before);
      expect((await op(input, token)).status).toBe(200);
      expect((await visit.get()).updateTime).toEqual(snapshot.updateTime);
      const tampered =
        target && areas.includes(target) ? areas.find((a) => a !== target) : 'tamper';
      expect((await op({ ...input, recipientId: tampered }, token)).status).toBe(400);
      expect((await visit.get()).updateTime).toEqual(snapshot.updateTime);
      if (custody) {
        const out = await asset.collection('custodias').doc(custody).get();
        expect(out.get('vigencia')).toBe(target ? 'transferida' : 'devuelta');
        if (target)
          expect(out.get('fechaDevolucion')).toEqual(
            (await asset.collection('custodias').doc(input.solicitudId).get()).get('fechaEntrega'),
          );
      }
      custody = target ? input.solicitudId : null;
      version++;
      expect((await asset.get()).data()).toMatchObject({
        areaId: areas[0],
        versionEstado: version,
        custodiaId: custody,
        asignado: !!target,
        areaDestinoId: target && areas.includes(target) ? target : null,
      });
      return input;
    };
    const give = await move(person.id);
    const first = await asset.collection('custodias').doc(give.solicitudId).get();
    const doc = firestore.doc('responsivas/' + first.get('responsivaId'));
    await doc.update({
      estado: 'firmada_entregada',
      emisionVigenteId: 'inicial',
      folio: 'QA-SINTETICO',
    });
    const signed = (await doc.get()).updateTime;
    expect((await doc.get()).get('campusId')).toBe(areas[0]);
    expect((await op(await make(person.id))).status).toBe(400);
    const obsolete = await make(other.id);
    await visit.update({ respuestaInvitacion: 'aceptada', version: 3 }); // a reply competes with the prepared change
    expect((await op(obsolete)).status).toBe(400);

    const request = await make(other.id);
    await other.update({ activo: false });
    expect((await op(request)).status).toBe(400);
    await other.update({ activo: true, correo: 'invalido' });
    const advance = {
      versionActividades: 1,
      actividades: [{ estado: 'realizada', observacion: 'Conservar' }],
    };
    await visit.update(advance);
    expect((await op({ ...request, revisado: true })).status).toBe(400);
    expect((await op(await make(other.id))).status).toBe(400);
    const reviewed = await make(other.id, true);
    for (const change of [
      { activo: false },
      { 'permisos.activos': ['ver'] },
      { 'permisos.activos': ['asignar'] },
      { 'permisos.mantenimientos': ['ver'] },
      { areaIds: [] },
    ]) {
      await profile.update(change);
      expect([403, 404]).toContain((await op(reviewed)).status);
      await profile.update({ activo: true, permisos, areaIds: areas });
    }
    expect((await asset.get()).get('custodiaId')).toBe(give.solicitudId);
    const toOther = await move(other.id, true);
    const notice = await visit
      .collection('eventos')
      .doc('custodia-' + toOther.solicitudId)
      .get();
    expect(notice.data()).toMatchObject({
      respuestaAnterior: 'aceptada',
      avisoCorreo: 'sin_destinatario',
    });
    expect((await doc.get()).updateTime).toEqual(signed);
    expect((await first.ref.get()).get('estadoDocumentalAlDevolver')).toBe('firmada_entregada');
    expect((await first.ref.get()).get('campusDevolucionId')).toBe(areas[0]);
    const toArea = await make(areas[1], true);
    const location = firestore.doc('areas/' + areas[1]);
    const intact = async () =>
      Promise.all([visit, asset, doc, cup].map(async (ref) => (await ref.get()).updateTime));
    const beforeChange = await intact();
    await location.update({ campusId: areas[2] });
    expect((await op(toArea)).status).toBe(400);
    expect(await intact()).toEqual(beforeChange);
    expect(
      (await asset.collection('operaciones_custodia').doc(toArea.solicitudId).get()).exists,
    ).toBe(false);
    expect((await make(areas[1], true)).revisionDestino).not.toEqual(toArea.revisionDestino);
    await location.update({ campusId: areas[1] });
    await profile.update({ areaIds: [areas[0]] });
    expect((await op(toArea)).status).toBe(403);
    await profile.update({ areaIds: areas });
    await other.update({ activo: false });
    await move(areas[1], true);
    const between = await make(areas[2], true);
    await profile.update({ areaIds: [areas[0], areas[2]] });
    expect((await op(between)).status).toBe(403);
    await profile.update({ areaIds: areas });
    await move(areas[2], true);
    await move(person.id, true);
    await move(undefined, true);
    await move(areas[0], true);
    await move(undefined, true);
    expect((await visit.get()).data()).toMatchObject(advance);
    expect(await Promise.all([cup, done].map(async (d) => (await d.get()).updateTime))).toEqual(
      frozen,
    );
    expect((await visit.collection('eventos').get()).size).toBe(8);
    expect((await asset.collection('custodias').get()).size).toBe(6);
    expect((await firestore.collection('responsivas').where('activoId', '==', id).get()).size).toBe(
      3,
    );
    for (const path of ['categorias/' + id, 'campus/' + areas[0]])
      expect((await firestore.doc(path).get()).get('cantidadActivos')).toBe(1);
    await asset.update({ mantenimientoProgramadoId: null });
    const start = {
      operation: 'assign',
      id,
      expectedVersion: 8,
      recipientId: person.id,
      solicitudId: randomUUID(),
      confirmarDisponibilidad: false,
    };
    expect((await op(start, admin.idToken)).status).toBe(200);
    const shared = { id, custodyId: start.solicitudId, expectedVersion: 9 };
    const race = await Promise.all([
      op({
        ...shared,
        operation: 'transfer',
        destination: 'area',
        revisionDestino: await revision(areas[1]),
        recipientId: areas[1],
        solicitudId: randomUUID(),
      }),
      op({ ...shared, operation: 'return', solicitudId: randomUUID() }),
    ]);
    expect(race.map((r) => r.status).sort()).toEqual([200, 400]);
    expect((await asset.get()).get('versionEstado')).toBe(10);
    if (!(await asset.get()).get('custodiaId')) {
      expect((await op({ ...start, expectedVersion: 10, solicitudId: randomUUID() })).ok).toBe(
        true,
      );
    }
    const current = await asset.get();
    const moves = await Promise.all(
      [areas[0], areas[2]].map(async (destinationId) => ({
        operation: 'transfer',
        destination: 'area',
        id,
        custodyId: current.get('custodiaId'),
        expectedVersion: current.get('versionEstado'),
        recipientId: destinationId,
        revisionDestino: await revision(destinationId),
        solicitudId: randomUUID(),
      })),
    );
    const attempts = await Promise.all(moves.map((input) => op(input)));
    expect(attempts.map((r) => r.status).sort()).toEqual([200, 400]);
    const winner = attempts[0].ok ? moves[0] : moves[1];
    expect((await op(winner)).ok).toBe(true);
    expect((await asset.get()).data()).toMatchObject({
      custodiaId: winner.solicitudId,
      areaDestinoId: winner.recipientId,
      versionEstado: current.get('versionEstado') + 1,
    });
    expect(
      (await asset.collection('custodias').doc(current.get('custodiaId')).get()).get('siguiente'),
    ).toBe(winner.solicitudId);
    expect(
      (await asset.collection('custodias').where('vigencia', '==', 'vigente').get()).size,
    ).toBe(1);
  }, 120000);
  it('CA-06 historical dates include null and absent rows and a current return keeps them unknown', async () => {
    const user = await createIdentity('qa-fecha@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const id = 'qa-fecha',
      asset = firestore.doc('activos/' + id),
      links = asset.collection('custodias');
    const batch = firestore.batch();
    batch.set(firestore.doc('usuarios/' + id), { uid: user.localId, activo: true, rol: 'admin' });
    batch.set(firestore.doc('areas/' + id), { nombre: id });
    batch.set(asset, { areaId: id, custodiaId: 'h1', asignado: true, tipoEstado: 'deployable' });
    const common = {
      nombre: 'Histórico',
      usuarioId: 'p',
      procedencia: 'historica',
      acreditada: true,
      fechaIncorporacion: Timestamp.now(),
    };
    batch.set(links.doc('h1'), { ...common, vigencia: 'vigente' });
    batch.set(links.doc('h2'), {
      ...common,
      fechaEntrega: null,
      vigencia: 'devuelta',
      fechaDevolucion: null,
    });
    batch.set(links.doc('h3'), { ...common, fechaEntrega: Timestamp.now(), vigencia: 'devuelta' });
    await batch.commit();
    const detail = async (view = 'activo') =>
      (
        await (
          await callFunction('listInventoryAssets', { id, view, operation: 'detail' }, user.idToken)
        ).json()
      ).result.item.historial;
    expect((await detail()).map((r: { id: string }) => r.id)).toEqual(['h3', 'h1', 'h2']);
    const back = {
      id,
      operation: 'return',
      solicitudId: randomUUID(),
      custodyId: 'h1',
      expectedVersion: 0,
    };
    expect(
      (
        await callFunction(
          'manageInventoryCustody',
          { ...back, procedencia: 'historica' },
          user.idToken,
        )
      ).status,
    ).toBe(400);
    expect((await callFunction('manageInventoryCustody', back, user.idToken)).status).toBe(200);
    await asset.update({ tipoEstado: 'archived' });
    const history = await detail('historico');
    expect(history[1]).toMatchObject({
      entrega: null,
      salida: 'devuelta',
      devolucion: expect.any(String),
      incorporacion: expect.any(String),
    });
    expect(history[2]).toMatchObject({ entrega: null, salida: 'devuelta', devolucion: null });
    expect((await links.doc('h1').get()).get('fechaEntrega')).toBeUndefined();
  }, 60000);
});
