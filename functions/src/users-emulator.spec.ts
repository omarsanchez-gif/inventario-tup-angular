import { execFileSync } from 'node:child_process';
import { deleteApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createAdminUsersRepository } from './firestore-repositories.js';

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

  async function createIdentity(
    email: string,
    claims: Readonly<Record<string, unknown>>,
  ): Promise<SignInResult> {
    const password = 'Synthetic-password-123!';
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

    const anonymous = await callFunction('listAuthorizedUsers', {});
    expect(anonymous.status).toBe(401);

    const bootstrap = await callFunction('bootstrapAuthorization', {}, admin.idToken);
    expect(bootstrap.status).toBe(200);

    const list = await callFunction('listAuthorizedUsers', {}, admin.idToken);
    expect(list.status).toBe(200);
    const listBody = (await list.json()) as { result?: { items?: readonly unknown[] } };
    expect(listBody.result?.items).toHaveLength(1);

    const directRead = await fetch(
      `http://${firestoreHost}/v1/projects/${projectId}/databases/(default)/documents/usuarios`,
      { headers: { authorization: `Bearer ${admin.idToken}` } },
    );
    expect(directRead.status).toBe(403);
  }, 15_000);

  describe.each([
    ['listCategories', 'categorias', 'list-categories'],
    ['listManufacturers', 'fabricantes', 'list-manufacturers'],
    ['listAssetModels', 'modelosActivos', 'list-asset-models'],
    ['listCampuses', 'campus', 'list-campuses'],
    ['listAreas', 'areas', 'list-areas'],
  ] as const)('CAT-030 FAB-026 MOD-065 CAM-041 ARE-061 %s', (name, module, bundle) => {
    it('loads only its bootstrap in the targeted process', () => {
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
      const output = execFileSync(process.execPath, ['-e', probe], {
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
      const bundledResult = execFileSync(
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

  it('USR-020 protects the requester and creates users with empty permissions', async () => {
    const adminSnapshot = await firestore.collection('usuarios').doc('admin').get();
    const admin = adminSnapshot.data();
    expect(admin?.['uid']).toEqual(expect.any(String));
    const adminUid = admin?.['uid'] as string;

    await expect(repository.setStatus(adminUid, 'admin', false)).rejects.toMatchObject({
      functionalCode: 'self-status-change-forbidden',
    });
    await expect(
      repository.update(adminUid, {
        documentId: 'admin',
        nombre: 'Administración',
        correo: 'admin-2@tecplayacar.edu.mx',
        rol: 'usuario',
      }),
    ).rejects.toMatchObject({ functionalCode: 'self-status-change-forbidden' });
    await expect(repository.prepareDeletion(adminUid, 'admin')).rejects.toMatchObject({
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
    expect(
      (await firestore.collection('usuarios').where('correo', '==', duplicate.correo).get()).size,
    ).toBe(1);
    const created = await firestore
      .collection('usuarios')
      .where('correo', '==', duplicate.correo)
      .limit(1)
      .get();
    expect(created.docs[0]?.data()['permisos']).toEqual({
      categorias: [],
      fabricantes: [],
      modelosActivos: [],
      campus: [],
      areas: [],
    });
  }, 15_000);

  it('AUT-017 USR-022 USR-024 USR-025 USR-026 USR-030 USR-034 CAM-032 CAM-037 CAT-025 CAT-026 CAT-027 applies canonical permissions immediately', async () => {
    const admin = await createIdentity('permissions-admin@tecplayacar.edu.mx', {
      authorized: true,
      role: 'admin',
    });
    const regular = await createIdentity('permissions-user@tecplayacar.edu.mx', {
      authorized: true,
      role: 'usuario',
    });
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
        },
      },
      admin.idToken,
    );
    expect(granted.status).toBe(200);
    expect((await callFunction('listCategories', {}, regular.idToken)).status).toBe(200);
    expect((await callFunction('listCampuses', {}, regular.idToken)).status).toBe(403);
    expect((await callFunction('listAreas', {}, regular.idToken)).status).toBe(200);
    expect((await callFunction('getAreaCatalogs', {}, regular.idToken)).status).toBe(200);
    expect(
      (
        await callFunction(
          'createCategory',
          { nombre: 'Sin permiso', notas: null },
          regular.idToken,
        )
      ).status,
    ).toBe(403);

    const bootstrap = await callFunction('bootstrapAuthorization', {}, regular.idToken);
    expect(bootstrap.status).toBe(200);
    expect((await bootstrap.json()) as object).toMatchObject({
      result: {
        permisos: {
          categorias: ['ver'],
          fabricantes: [],
          modelosActivos: [],
          campus: [],
          areas: ['ver'],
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
    });
    await repository.update(admin.localId, {
      documentId: 'permissions-user',
      nombre: 'Usuario permisos',
      correo: 'permissions-user@tecplayacar.edu.mx',
      rol: 'admin',
    });
    expect(
      (await firestore.collection('usuarios').doc('permissions-user').get()).data()?.['permisos'],
    ).toEqual({ categorias: [], fabricantes: [], modelosActivos: [], campus: [], areas: [] });
  }, 20_000);
});
