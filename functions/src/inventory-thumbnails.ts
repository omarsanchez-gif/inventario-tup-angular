import { HttpsError } from 'firebase-functions/v2/https';
import type { AdminIdentity } from './admin-users.js';
import { firestore } from './authorization-runtime.js';
import { resolvePhotos, type PhotoRow } from './inventory-photo-resolver.js';
import { warn } from 'firebase-functions/logger';
import { inventoryImageKey } from './inventory-image-key.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { assignedAreas, inventoryViewTypes, validDocumentId } from './inventory-scope.js';

export async function readInventoryThumbnails(
  caller: AdminIdentity | null,
  data: { view?: unknown; ids?: unknown } | null,
) {
  if (!caller) throw new HttpsError('unauthenticated', 'Inicie sesión.');
  const denied = () => new HttpsError('permission-denied', 'Acceso denegado.');
  if (!caller.authorized) throw denied();
  const { ids, view } = data ?? {};
  if (
    Object.keys(data ?? {}).some((k) => k !== 'ids' && k !== 'view') ||
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 10 ||
    !ids.every(validDocumentId) ||
    new Set(ids).size !== ids.length ||
    (view !== 'activo' && view !== 'historico')
  )
    throw new HttpsError('invalid-argument', 'Solicitud de miniaturas inválida.');
  const snapshot = () =>
    firestore.runTransaction(
      async (tx) => {
        const profiles = await tx.get(
          firestore.collection('usuarios').where('uid', '==', caller.uid).limit(2),
        );
        const profile = profiles.size === 1 ? profiles.docs[0]?.data() : undefined;
        if (
          !profile ||
          profile['rol'] !== caller.role ||
          !canonicalPermissionFromData(profile, 'activos', 'ver')
        )
          throw denied();
        const coverage = assignedAreas(profile['areaIds']);
        const types = inventoryViewTypes(view);
        const assets = await tx.getAll(...ids.map((id) => firestore.collection('activos').doc(id)));
        const eligible = assets.filter(
          (a) =>
            a.exists &&
            validDocumentId(a.get('areaId')) &&
            types.includes(a.get('tipoEstado')) &&
            (profile['rol'] === 'admin' || coverage.includes(a.get('areaId'))),
        );
        const areaIds = [...new Set<string>(eligible.map((a) => a.get('areaId')))];
        if (!areaIds.length) return [];
        const areas = new Set(
          (
            await tx.getAll(...areaIds.map((id) => firestore.collection('areas').doc(id)), {
              fieldMask: ['campusId'],
            })
          )
            .filter((a) => a.exists)
            .map((a) => a.id),
        );
        const visible = eligible.filter((a) => areas.has(a.get('areaId')));
        const keys = [
          ...new Set<string>(visible.map((a) => a.get('modeloId')).filter(validDocumentId)),
        ];
        const models = keys.length
          ? await tx.getAll(...keys.map((id) => firestore.collection('modelos_activos').doc(id)), {
              fieldMask: ['imagen'],
            })
          : [];
        const photos = new Map(models.map((m) => [m.id, m.get('imagen')]));
        return visible.map((a): PhotoRow => {
          const model = a.get('modeloId');
          const common = photos.get(model);
          return {
            id: a.id,
            model,
            common,
            own: a.get('imagen'),
            key: inventoryImageKey(a.id, a.data()!, common),
          };
        });
      },
      { readOnly: true },
    );
  const rows = await snapshot();
  if (!rows.length) return { images: [] };
  const results = await resolvePhotos(
    rows,
    async (path, generation) => {
      const { getStorage } = await import('firebase-admin/storage');
      const [bytes] = await getStorage()
        .bucket()
        .file(path, { generation })
        .download({ start: 0, end: 256 * 1024 });
      return bytes;
    },
    (incident) => warn('inventory.photo', incident),
  );
  if (results.some((r) => r.result.state === 'denied')) throw denied();
  // Storage is outside Firestore. Do not release a stale batch after a move or revocation.
  const latest = new Map((await snapshot()).map((r) => [r.id, r.key]));
  const groups = new Map<
    string,
    {
      ids: string[];
      webp: string;
      imagenClave?: string;
      individual?: boolean;
      keys?: string[];
      noCache?: boolean;
    }
  >();
  const defaults: string[] = [];
  for (const r of results) {
    if (latest.get(r.id) !== r.key) continue;
    if (r.result.state === 'temporary') continue;
    if (r.result.state !== 'valid') {
      defaults.push(r.id);
      continue;
    }
    const groupId = r.individual ? 'a:' + r.id : 'm:' + r.model;
    const group = groups.get(groupId) ?? {
      ids: [] as string[],
      webp: r.result.webp,
      ...(view === 'activo' ? { imagenClave: r.key } : {}),
      ...(r.individual ? { individual: true } : {}),
      ...(!r.cacheable ? { noCache: true } : {}),
    };
    if (view === 'activo' && (group.keys || group.imagenClave !== r.key)) {
      group.keys ??= group.ids.map(() => group.imagenClave!);
      group.keys.push(r.key);
    }
    group.ids.push(r.id);
    groups.set(groupId, group);
  }
  return { images: [...groups.values()], ...(defaults.length ? { defaults } : {}) };
}
