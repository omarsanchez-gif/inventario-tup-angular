import { getStorage } from 'firebase-admin/storage';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { firestore, adminIdentity } from './authorization-runtime.js';
import { assetModelImagePaths } from './asset-model-image-storage.js';
import { inventoryImageKey } from './inventory-image-key.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import { assignedAreas, inventoryViewTypes, validDocumentId } from './inventory-scope.js';

export const getInventoryAssetThumbnails = onCall(
  { region: 'us-central1', invoker: 'public', minInstances: 0, maxInstances: 20 },
  async (request) => {
    const caller = adminIdentity(request.auth);
    if (!caller) throw new HttpsError('unauthenticated', 'Inicie sesión.');
    const denied = () => new HttpsError('permission-denied', 'Acceso denegado.');
    if (!caller.authorized) throw denied();
    const { ids, view } = request.data ?? {};
    if (
      Object.keys(request.data ?? {}).some((k) => k !== 'ids' && k !== 'view') ||
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > 10 ||
      !ids.every(validDocumentId) ||
      new Set(ids).size !== ids.length ||
      !['activo', 'historico'].includes(view)
    )
      throw new HttpsError('invalid-argument', 'Solicitud de miniaturas inválida.');
    const images = await firestore.runTransaction(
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
        const grouped = new Map<string, string[]>();
        for (const a of eligible) {
          const model = a.get('modeloId');
          if (!areas.has(a.get('areaId')) || !validDocumentId(model)) continue;
          const group = grouped.get(model) ?? [];
          group.push(a.id);
          grouped.set(model, group);
        }
        if (!grouped.size) return [];
        const models = await tx.getAll(
          ...[...grouped.keys()].map((m) => firestore.collection('modelos_activos').doc(m)),
          { fieldMask: ['imagen'] },
        );
        return models.flatMap((model) => {
          const info = model.get('imagen');
          if (!info || !validDocumentId(info.version)) return [];
          const path = assetModelImagePaths(model.id, {
            version: info.version,
            storageLayout: info.storageLayout === 'versioned-v2' ? 'versioned-v2' : 'legacy-v1',
          }).thumbnail;
          return [
            {
              ids: grouped.get(model.id)!,
              imagenClave: view === 'activo' ? inventoryImageKey(model.id, info) : undefined,
              path,
              generation:
                typeof info.thumbnailGeneration === 'string' ? info.thumbnailGeneration : undefined,
            },
          ];
        });
      },
      { readOnly: true },
    );
    const results = await Promise.all(
      images.map(async (image) => {
        try {
          const maxBytes = 256 * 1024;
          const [bytes] = await getStorage()
            .bucket()
            .file(image.path, { generation: image.generation })
            .download({ start: 0, end: maxBytes });
          if (
            bytes.length > maxBytes ||
            bytes.toString('ascii', 0, 4) !== 'RIFF' ||
            bytes.toString('ascii', 8, 12) !== 'WEBP'
          )
            return [];
          return [
            {
              ids: image.ids,
              webp: bytes.toString('base64'),
              ...(image.imagenClave ? { imagenClave: image.imagenClave } : {}),
            },
          ];
        } catch {
          return [];
        }
      }),
    );
    return { images: results.flat() };
  },
);
