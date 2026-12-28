import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validate } from './categorias.mjs';
import { authorize, check, root, revision, sha } from './core.mjs';
const demo = 'demo-inventario-tup',
  stage = 'inventario-stg';
const localHost = /^127\.0\.0\.1:[1-9]\d{3,4}$/;
const require = createRequire(import.meta.url);
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

async function request(url, token, body) {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  check(response.ok, 'Fallo de servicio ' + response.status);
  return response.json();
}
export async function staging(opts, plan) {
  const fab = opts.module === 'fabricantes';
  check(
    opts.project === stage &&
      opts.database === '(default)' &&
      ((opts.module === 'categorias' && plan?.body?.module === 'categorias') ||
        (fab && (plan?.body?.module === 'fabricantes' || (!plan && opts.action === 'inspect')))),
    'Destino implícito o no autorizado',
  );
  check(
    !process.env.FIRESTORE_EMULATOR_HOST &&
      !process.env.FIREBASE_TOKEN &&
      !process.env.GOOGLE_APPLICATION_CREDENTIALS,
    'Entorno ambiguo',
  );
  const alias = read('.firebaserc').projects;
  check(alias.staging === stage && alias.default === demo, 'Alias inesperado');
  const auth = require('firebase-tools/lib/auth'),
    api = require('firebase-tools/lib/apiv2');
  const account = auth.getProjectDefaultAccount(root);
  check(
    account?.user.email_verified &&
      account.user.email === read('firebase.json').auth.providers.googleSignIn.supportEmail,
    'Cuenta local no autorizada',
  );
  auth.setActiveAccount({}, account);
  const token = () => api.getAccessToken();
  const get = (url, body) => request('https://' + url, token, body);
  const me = await get('www.googleapis.com/oauth2/v2/userinfo?fields=email,verified_email');
  check(me.verified_email && me.email === account.user.email, 'Sesión de Sistemas distinta');
  const project = await get(
    'firebase.googleapis.com/v1beta1/projects/' + stage + '?fields=projectId,projectNumber,state',
  );
  check(
    project.projectId === stage &&
      project.projectNumber === '719448906735' &&
      project.state === 'ACTIVE',
    'Proyecto distinto',
  );
  const id = 'projects/' + stage + '/databases/(default)';
  const [db, fn, h] = await Promise.all([
    get('firestore.googleapis.com/v1/' + id + '?fields=name,locationId,type'),
    get(
      'cloudfunctions.googleapis.com/v2/projects/' +
        stage +
        (fab
          ? '/locations/us-central1/functions/listManufacturers?fields=state,serviceConfig(revision)'
          : '/locations/us-central1/functions/listCategories?fields=state,serviceConfig(revision,environmentVariables)'),
    ),
    get(
      'firebasehosting.googleapis.com/v1beta1/sites/' +
        stage +
        '/releases?pageSize=1&fields=releases(version(name))',
    ),
  ]);
  check(
    db.name === id && db.locationId === 'us-central1' && db.type === 'FIRESTORE_NATIVE',
    'Base inesperada',
  );
  const deployed = { service: fn.serviceConfig?.revision, hosting: h.releases?.[0]?.version.name };
  if (fab)
    check(
      fn.state === 'ACTIVE' &&
        deployed.service &&
        deployed.hosting &&
        (!plan ||
          (deployed.service === plan.body.service && deployed.hosting === plan.body.hosting)),
      'Revisión de Fabricantes inesperada',
    );
  else
    check(
      fn.state === 'ACTIVE' &&
        fn.serviceConfig.revision === plan.body.service &&
        fn.serviceConfig.environmentVariables?.MANTENIMIENTO_CATEGORIA_ID ===
          plan.body.before.protected &&
        h.releases?.[0]?.version.name === plan.body.hosting,
      'Revisión desplegada o categoría distinta',
    );
  const permissions = [
    'datastore.databases.get',
    'datastore.entities.list',
    'datastore.entities.get',
  ];
  if (['apply', 'resume'].includes(opts.action)) permissions.push('datastore.entities.create');
  const iam = await get(
    'cloudresourcemanager.googleapis.com/v1/projects/' + stage + ':testIamPermissions',
    { permissions },
  );
  check(
    permissions.every((p) => iam.permissions?.includes(p)),
    'Permisos insuficientes',
  );
  const identity = sha(me.email);
  const verifyLot = fab ? (await import('./lote-fabricantes.mjs')).guard : null;
  if (fab && plan) check(identity === plan.body.identity, 'Operador distinto');
  const gate = () => {
    check(['apply', 'resume'].includes(opts.action), 'Solo lectura');
    if (fab) return verifyLot(plan, opts, identity);
    validate(plan, opts.confirm, revision());
    authorize(plan, opts, identity);
  };
  const store = adapter(stage, token, plan, null, gate, fab);
  return fab
    ? { identity, deployed, store: plan ? store : { read: store.read } }
    : { identity, store };
}
export function emulator(plan, host) {
  check(localHost.test(host) && Number(host.split(':')[1]) <= 65535, 'Se exige emulador local');
  return adapter(demo, async () => 'owner', plan, host, null, plan?.body?.module === 'fabricantes');
}
function encode(data) {
  return Object.fromEntries(
    Object.entries(data).map(([k, v]) => [
      k,
      v === null
        ? { nullValue: null }
        : typeof v === 'string'
          ? { stringValue: v }
          : typeof v === 'boolean'
            ? { booleanValue: v }
            : { integerValue: String(v) },
    ]),
  );
}
function decode(doc) {
  const row = { id: doc.name.split('/').at(-1), modified: doc.updateTime, created: doc.createTime };
  for (const [field, v] of Object.entries(doc.fields)) {
    check(!Object.hasOwn(row, field) && field !== '__proto__', 'Campo reservado');
    const value =
      v.stringValue ??
      v.booleanValue ??
      v.timestampValue ??
      (v.integerValue !== undefined ? Number(v.integerValue) : v.nullValue);
    check(value !== undefined, 'Tipo inesperado');
    row[field] = value;
  }
  return row;
}
function adapter(project, token, approved, host, gate, fab = false) {
  const prefix = 'projects/' + project + '/databases/(default)/documents';
  const url = (host ? 'http://' + host : 'https://firestore.googleapis.com') + '/v1/' + prefix;
  const post = (name, data) => request(url + ':' + name, token, data);
  async function read(transaction) {
    const load = async (collection) => {
      const data = await post('runQuery', {
        structuredQuery: { from: [{ collectionId: collection }], limit: 501 },
        ...(transaction ? { transaction } : {}),
      });
      const rows = data.filter((r) => r.document).map((r) => decode(r.document));
      check(rows.length <= 500, 'Lectura incompleta o capacidad excedida');
      return rows.sort((x, y) => x.id.localeCompare(y.id));
    };
    if (fab) return { items: await load('fabricantes'), keys: await load('fabricantes_nombres') };
    const categories = await load('categorias');
    const keys = await load('categorias_nombres');
    return { categories, keys, protected: approved.body.before.protected };
  }
  return {
    read,
    async create(plan, beforeCommit) {
      check(plan === approved && typeof beforeCommit === 'function', 'Plan distinto');
      if (project === stage) gate();
      const writes = [];
      for (const e of plan.body.entries) {
        const put = (collection, id, data, dates = []) => {
          check(/^[a-f0-9]+$/.test(id), 'Ruta no autorizada');
          writes.push({
            update: { name: prefix + '/' + collection + '/' + id, fields: encode(data) },
            currentDocument: { exists: false },
            ...(dates.length
              ? {
                  updateTransforms: dates.map((fieldPath) => ({
                    fieldPath,
                    setToServerValue: 'REQUEST_TIME',
                  })),
                }
              : {}),
          });
        };
        if (fab) {
          put('fabricantes', e.id, e.data, ['fechaCreacion', 'fechaActualizacion']);
          put('fabricantes_nombres', e.key, {
            fabricanteId: e.id,
            nombreNormalizado: e.data.nombreNormalizado,
          });
          continue;
        }
        put('categorias', e.id, e.data, ['fechaCreacion', 'fechaActualizacion']);
        put('categorias_nombres', e.key, {
          categoriaId: e.id,
          nombreNormalizado: e.data.nombreNormalizado,
        });
      }
      check(
        (fab
          ? writes.length > 0 &&
            writes.length <= 500 &&
            writes.length === plan.body.entries.length * 2
          : writes.length === 230) && Buffer.byteLength(JSON.stringify(writes)) < 9 * 1024 * 1024,
        'Lote fuera del límite transaccional',
      );
      const { transaction } = await post('beginTransaction', { options: { readWrite: {} } });
      check(transaction, 'No se abrió la transacción');
      let sent = false;
      try {
        const snapshot = await read(transaction);
        await beforeCommit(snapshot);
        if (project === stage) gate();
        sent = true;
        await post('commit', { transaction, writes });
      } finally {
        if (!sent) await post('rollback', { transaction }).catch(() => {});
      }
    },
  };
}
