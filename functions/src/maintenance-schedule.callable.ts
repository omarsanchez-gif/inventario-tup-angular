import { cancelVisit, parseCancellation } from './maintenance-cancellation.js';
import type { CancelVisit } from './maintenance-overview.js';
import { isOpenCustody } from './custody-evidence.js';
import { validInterval, type HoursRequest, type WindowHours } from './maintenance-hours.js';
import { hoursOperation, reserve } from './maintenance-capacity.js';
import { currentHolderNames } from './inventory-search.js';
import type { VisitPdfRequest, VisitPdfResult } from './maintenance-overview.js';
import { currentTemplateVersion, visitTemplate } from './maintenance-versions.js';
import { parseInvitation, respondToInvitation } from './maintenance-invitation-record.js';
import { createHash, randomBytes } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { deliverMaintenanceMail, gmailSecret } from './maintenance-gmail.js';
import {
  address,
  finishNotice,
  prepareNotice,
  noticeMode,
  recordedNotice,
} from './maintenance-notification.js';
import { adminIdentity, firestore as db, institutionalDomain } from './authorization-runtime.js';
import { canonicalPermissionFromData } from './catalog-permissions.js';
import {
  assignedAreas,
  inventoryViewTypes,
  normalizeInventoryKey,
  validDocumentId,
} from './inventory-scope.js';
import {
  validVisitDate,
  type ScheduleEquipment,
  type ScheduleRequest,
} from './maintenance-schedule.js';
import type { ClosureRequest } from './maintenance-closure.js';
import { parseClosure, closeVisit, closedVisit } from './maintenance-closure-record.js';
import { activityRecord, parseActivityRequest } from './maintenance-activity-record.js';
import type { ActivityRequest } from './maintenance-activities.js';
import { listScheduleCandidates } from './maintenance-candidates.js';
import { deliveryDay } from './responsiva-confirmation.js';

function invalid(): never {
  throw new HttpsError('invalid-argument', 'Revise la placa y la fecha de la visita.');
}
function unavailable(): never {
  throw new HttpsError('not-found', 'Equipo no disponible para mantenimiento.');
}
function conflict(): never {
  throw new HttpsError('failed-precondition', 'La agenda cambió. Vuelva a consultar el equipo.');
}
function denied(): never {
  throw new HttpsError(
    'permission-denied',
    'Se requiere el permiso de mantenimiento correspondiente.',
  );
}
function parse(
  data: unknown,
):
  | ScheduleRequest
  | ActivityRequest
  | VisitPdfRequest
  | HoursRequest
  | ClosureRequest
  | CancelVisit {
  if (!data || typeof data !== 'object' || Array.isArray(data)) invalid();
  const fields = data as Record<string, unknown>;
  const { operation, placa, activoId, visitaId, version, fecha, solicitudId, areaId } = fields;
  const { franja, revisionHorario, revision } = fields;
  const count = Object.keys(fields).length;
  if (operation === 'cancelVisit') return parseCancellation(fields);
  if (operation === 'readClosure' || operation === 'closeVisit' || operation === 'resolveFinding')
    return parseClosure(fields);
  if (operation === 'readHours' && count === 1) return { operation };
  if (
    operation === 'saveHours' &&
    count === 3 &&
    typeof revision === 'number' &&
    Number.isSafeInteger(revision) &&
    revision >= 0 &&
    Array.isArray(fields['franjas'])
  )
    return { operation, revision, franjas: fields['franjas'] as WindowHours[] };
  if (operation === 'availability' && count === 2 && validVisitDate(fecha))
    return { operation, fecha };
  if (
    operation === 'visitPdf' &&
    (franja === undefined ? count === 4 : validInterval(franja) && count === 5) &&
    validDocumentId(visitaId) &&
    validDocumentId(areaId) &&
    validVisitDate(fecha)
  )
    return { operation, visitaId, areaId, fecha, ...(validInterval(franja) ? { franja } : {}) };
  if (operation === 'readActivities' || operation === 'saveActivities')
    return parseActivityRequest(fields);
  if (operation === 'candidates' && Object.keys(fields).length === 1) return { operation };
  if (
    operation === 'lookup' &&
    Object.keys(fields).length === 2 &&
    typeof placa === 'string' &&
    placa.trim() &&
    placa.length <= 120
  )
    return { operation, placa: normalizeInventoryKey(placa) };
  if (
    operation === 'save' &&
    (areaId === undefined || validDocumentId(areaId)) &&
    (franja === undefined
      ? revisionHorario === undefined
      : validInterval(franja) &&
        Number.isSafeInteger(revisionHorario) &&
        typeof revisionHorario === 'number' &&
        revisionHorario > 0) &&
    count === 6 + (areaId === undefined ? 0 : 1) + (franja === undefined ? 0 : 2) &&
    validDocumentId(activoId) &&
    typeof version === 'number' &&
    Number.isSafeInteger(version) &&
    version >= 0 &&
    (version === 0 ? visitaId === null : validDocumentId(visitaId)) &&
    (visitaId === null || typeof visitaId === 'string') &&
    validVisitDate(fecha) &&
    typeof solicitudId === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(solicitudId)
  )
    return {
      operation,
      activoId,
      visitaId,
      version,
      fecha,
      solicitudId,
      ...(typeof areaId === 'string' ? { areaId } : {}),
      ...(validInterval(franja) && typeof revisionHorario === 'number'
        ? { franja, revisionHorario }
        : {}),
    };
  return invalid();
}
export const manageMaintenanceSchedule = onCall(
  {
    region: 'us-central1',
    invoker: 'public',
    minInstances: 0,
    maxInstances: 20,
    secrets:
      process.env['MANTENIMIENTO_GMAIL_PRUEBA'] ||
      process.env['MANTENIMIENTO_GMAIL_INSTITUCIONAL'] === 'invitaciones'
        ? [gmailSecret]
        : [],
  },
  async (request) => {
    const identity = adminIdentity(request.auth);
    if (!identity) throw new HttpsError('unauthenticated', 'Se requiere iniciar sesión.');
    if (!identity.authorized) denied();
    const invitation = parseInvitation(request.data);
    if (invitation) {
      const token = request.auth?.token,
        domain = institutionalDomain.value();
      const result = await respondToInvitation(
        db,
        invitation,
        identity,
        token?.email_verified === true ? address(token.email, domain) : null,
        domain,
      );
      if ('mail' in result && result.mail) {
        await finishNotice(result.mail, deliverMaintenanceMail, async (status) => {
          await result.receipt.update({
            avisoCorreo: status,
            fechaAviso: FieldValue.serverTimestamp(),
          });
        });
        return result.confirmation;
      }
      return result;
    }
    const input = parse(request.data);
    const closing =
      input.operation === 'closeVisit' ||
      input.operation === 'resolveFinding' ||
      input.operation === 'readClosure';
    const capturing =
      closing ||
      input.operation === 'visitPdf' ||
      input.operation === 'readActivities' ||
      input.operation === 'saveActivities';
    const result = await db.runTransaction(
      async (tx) => {
        const profiles = await tx.get(
          db.collection('usuarios').where('uid', '==', identity.uid).limit(2),
        );
        const profile = profiles.size === 1 ? profiles.docs[0]?.data() : undefined;
        if (
          !profile ||
          profile['rol'] !== identity.role ||
          !canonicalPermissionFromData(
            profile,
            'mantenimientos',
            input.operation === 'readClosure' ? 'ver' : capturing ? 'registrar' : 'programar',
          ) ||
          (capturing && !canonicalPermissionFromData(profile, 'mantenimientos', 'ver'))
        )
          denied();
        if (input.operation === 'cancelVisit')
          return cancelVisit(db, tx, input, identity.uid, profile);
        if (
          input.operation === 'saveHours' ||
          input.operation === 'readHours' ||
          input.operation === 'availability'
        ) {
          if (
            identity.role !== 'admin' &&
            (input.operation !== 'availability' || !assignedAreas(profile['areaIds']).length)
          )
            denied();
          return hoursOperation(tx, db, input, identity.uid);
        }
        const categoryId = process.env['MANTENIMIENTO_CATEGORIA_ID'];
        if (!validDocumentId(categoryId))
          throw new HttpsError('failed-precondition', 'Revise la configuración de Computadora.');
        if (input.operation === 'candidates')
          return {
            items: await listScheduleCandidates(
              db,
              tx,
              categoryId,
              identity.role === 'admin' ? null : assignedAreas(profile['areaIds']),
            ),
          };
        const assets = db.collection('activos');
        const matching =
          input.operation === 'lookup'
            ? await tx.get(assets.where('placaClave', '==', input.placa).limit(2))
            : null;
        const activityVisit = capturing
          ? await tx.get(db.collection('mantenimientos').doc(input.visitaId))
          : null;
        const name = profile['nombre'];
        const operator =
          typeof name === 'string' && name.trim() ? name.trim() : 'Personal de Sistemas';
        if (
          closing &&
          (input.operation !== 'closeVisit' || activityVisit?.get('estado') === 'realizada')
        ) {
          if (!activityVisit?.exists) unavailable();
          return closedVisit(
            tx,
            activityVisit,
            input,
            identity.uid,
            operator,
            identity.role === 'admin' ? null : assignedAreas(profile['areaIds']),
          );
        }
        const linkedAsset = activityVisit?.get('activoId');
        if (capturing && !validDocumentId(linkedAsset)) unavailable();
        const asset = capturing
          ? await tx.get(assets.doc(linkedAsset))
          : input.operation === 'save'
            ? await tx.get(assets.doc(input.activoId))
            : matching?.size === 1
              ? matching.docs[0]
              : null;
        if (!asset?.exists) unavailable();
        const areaId = asset.get('areaId'),
          modelId = asset.get('modeloId');
        if (
          !validDocumentId(areaId) ||
          !validDocumentId(modelId) ||
          !inventoryViewTypes('activo').includes(asset.get('tipoEstado')) ||
          (identity.role !== 'admin' && !assignedAreas(profile['areaIds']).includes(areaId))
        )
          unavailable();
        if (capturing && input.areaId !== areaId) unavailable();
        if (input.operation === 'save' && input.areaId && input.areaId !== areaId) conflict();
        const [model, category, area] = await tx.getAll(
          db.collection('modelos_activos').doc(modelId),
          db.collection('categorias').doc(categoryId),
          db.collection('areas').doc(areaId),
        );
        if (
          !model?.exists ||
          !category?.exists ||
          !area?.exists ||
          model.get('categoriaId') !== categoryId
        )
          unavailable();
        if (capturing) {
          if (
            !activityVisit?.exists ||
            activityVisit.get('estado') !== 'programada' ||
            asset.get('mantenimientoProgramadoId') !== activityVisit.id ||
            !validVisitDate(activityVisit.get('fechaProgramada'))
          )
            unavailable();
          if (input.operation === 'visitPdf') {
            if (
              input.fecha !== activityVisit.get('fechaProgramada') ||
              input.franja !== activityVisit.get('franja')
            )
              conflict();
            const [edition, holders] = await Promise.all([
              visitTemplate(tx, activityVisit),
              currentHolderNames(tx, [asset]),
            ]);
            const placa = asset.get('placa'),
              areaName = area.get('nombre');
            if (
              typeof placa !== 'string' ||
              !placa.trim() ||
              typeof areaName !== 'string' ||
              !areaName.trim()
            )
              unavailable();
            return {
              sheet: {
                ...edition,
                franja: input.franja,
                placa,
                equipo: String(asset.get('nombre') ?? ''),
                area: areaName,
                custodio: holders.get(asset.id) ?? null,
                fecha: input.fecha,
              },
            };
          }
          if (input.operation === 'closeVisit')
            return closeVisit(
              tx,
              activityVisit,
              asset,
              area,
              input,
              identity.uid,
              operator,
              institutionalDomain.value(),
            );
          return activityRecord(tx, activityVisit, input, identity.uid);
        }
        const custodyId = asset.get('custodiaId');
        const custody = validDocumentId(custodyId)
          ? await tx.get(asset.ref.collection('custodias').doc(custodyId))
          : null;
        const holder =
          custody && isOpenCustody(custody) && custody.get('tipoDestino') !== 'area'
            ? custody.data()
            : null;
        const pendingId = asset.get('mantenimientoProgramadoId');
        if (pendingId != null && !validDocumentId(pendingId)) conflict();
        const visits = db.collection('mantenimientos');
        const pending = pendingId ? await tx.get(visits.doc(pendingId)) : null;
        if (
          pending &&
          (!pending.exists ||
            pending.get('activoId') !== asset.id ||
            pending.get('estado') !== 'programada' ||
            !Number.isSafeInteger(pending.get('version')) ||
            pending.get('version') < 1 ||
            !validVisitDate(pending.get('fechaProgramada')))
        )
          conflict();
        const result: ScheduleEquipment = {
          id: asset.id,
          placa: asset.get('placa'),
          nombre: asset.get('nombre') ?? '',
          area: area.get('nombre') ?? '',
          custodio: holder?.['nombre'] ?? null,
          visita: pending
            ? {
                id: pending.id,
                fecha: pending.get('fechaProgramada'),
                ...(pending.get('franja') ? { franja: pending.get('franja') } : {}),
                version: pending.get('version'),
              }
            : null,
        };
        if (input.operation === 'lookup') return result;
        const newId = createHash('sha256')
          .update(JSON.stringify([asset.id, identity.uid, input.solicitudId]))
          .digest('hex');
        const visitRef = pending?.ref ?? visits.doc(newId);
        const receipt = visitRef.collection('eventos').doc(input.solicitudId);
        const prior = await tx.get(receipt);
        if (prior.exists) {
          if (
            !pending ||
            prior.get('operadorUid') !== identity.uid ||
            prior.get('fechaNueva') !== input.fecha ||
            prior.get('franjaNueva') !== input.franja ||
            prior.get('revisionHorario') !== input.revisionHorario ||
            prior.get('versionAnterior') !== input.version ||
            (input.visitaId ?? newId) !== pending.id
          )
            conflict();
          return { ...result, avisoCorreo: recordedNotice(prior.get('avisoCorreo')) };
        }
        if (
          (result.visita?.id ?? null) !== input.visitaId ||
          (result.visita?.version ?? 0) !== input.version
        )
          conflict();
        if (
          input.fecha < deliveryDay(new Date()) ||
          (input.fecha === result.visita?.fecha && input.franja === result.visita?.franja)
        )
          invalid();
        const plantillaVersion = pending ? undefined : await currentTemplateVersion(tx, db);
        const personId = holder?.['usuarioId'];
        const hasHolder = asset.get('asignado') === true && validDocumentId(personId);
        const recipient = hasHolder ? await tx.get(db.collection('usuarios').doc(personId)) : null;
        const invitationId = randomBytes(24).toString('hex');
        const notice = prepareNotice(
          input,
          result,
          hasHolder ? { activo: recipient?.get('activo'), correo: recipient?.get('correo') } : null,
          institutionalDomain.value(),
          noticeMode(
            process.env,
            {
              assetId: asset.id,
              assetBatch: asset.get('qaLote'),
              userBatch: recipient?.get('qaLote'),
              ownBooking: recipient?.id === profiles.docs[0]?.id,
              custodyBatch: holder?.['qaLote'],
            },
            input.version,
          ),
          invitationId,
        );
        await reserve(tx, db, input, result.visita);
        const version = input.version + 1;
        const stamp = FieldValue.serverTimestamp();
        const context = {
          areaId,
          areaNombre: area.get('nombre') ?? null,
          campusId: area.get('campusId') ?? null,
          custodiaId: holder ? custodyId : null,
          usuarioCustodioId: holder?.['usuarioId'] ?? null,
        };
        const update = {
          ...context,
          invitacionId:
            notice.status === 'procesando' || notice.status === 'simulado' ? invitationId : null,
          respuestaInvitacion: null,
          fechaProgramada: input.fecha,
          ...(input.franja ? { franja: input.franja, revisionHorario: input.revisionHorario } : {}),
          version,
          programadoPor: identity.uid,
          actualizadoPor: identity.uid,
          fechaActualizacion: stamp,
        };
        if (pending) tx.update(visitRef, update);
        else {
          tx.create(visitRef, {
            plantillaVersion,
            ...update,
            activoId: asset.id,
            placa: result.placa,
            estado: 'programada',
            creadoPor: identity.uid,
            fechaCreacion: stamp,
          });
          tx.update(asset.ref, { mantenimientoProgramadoId: visitRef.id });
        }
        tx.create(receipt, {
          ...context,
          avisoCorreo: notice.status,
          accion: pending ? 'reprogramar' : 'programar',
          operadorUid: identity.uid,
          fechaAnterior: result.visita?.fecha ?? null,
          fechaNueva: input.fecha,
          ...(input.franja
            ? {
                franjaAnterior: result.visita?.franja ?? null,
                franjaNueva: input.franja,
                revisionHorario: input.revisionHorario,
              }
            : {}),
          versionAnterior: input.version,
          version,
          fechaRegistro: stamp,
        });
        const confirmation = {
          ...result,
          avisoCorreo: notice.status,
          visita: {
            id: visitRef.id,
            fecha: input.fecha,
            version,
            ...(input.franja ? { franja: input.franja } : {}),
          },
        };
        return notice.status === 'procesando'
          ? { confirmation, mail: notice.mail, receipt }
          : confirmation;
      },
      input.operation === 'availability' ||
        input.operation === 'readHours' ||
        input.operation === 'candidates' ||
        input.operation === 'readClosure' ||
        input.operation === 'readActivities' ||
        input.operation === 'visitPdf'
        ? { readOnly: true }
        : { readOnly: false },
    );
    if ('mail' in result && result.mail) {
      const { confirmation, receipt, mail } = result;
      const avisoCorreo = await finishNotice(mail, deliverMaintenanceMail, async (status) => {
        const stamp = FieldValue.serverTimestamp();
        const batch = db.batch();
        batch.update(receipt, { avisoCorreo: status, fechaAviso: stamp });
        if ('closureRef' in result && result.closureRef) {
          batch.update(result.closureRef, {
            'cierre.avisoCorreo': status,
            'cierre.fechaAviso': stamp,
          });
        }
        await batch.commit();
      });
      return { ...confirmation, avisoCorreo };
    }
    if ('sheet' in result && result.sheet) {
      const { renderMaintenance } = await import('./maintenance-pdf.js');
      const { sheet } = result;
      const pdf = await renderMaintenance(sheet);
      return {
        pdfBase64: pdf.toString('base64'),
        placa: sheet.placa,
        plantillaVersion: sheet.version,
      } satisfies VisitPdfResult;
    }
    return result;
  },
);
