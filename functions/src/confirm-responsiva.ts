import { canonicalPermissionFromData } from './catalog-permissions.js';
import { deliverInstitutionalMail, finishNotice } from './institutional-mail.js';
import { prepareDeliveryNotice } from './responsiva-notification.js';
import { emissionSlot } from './responsiva-scope.js';
import { FieldValue } from 'firebase-admin/firestore';
import type { AdminIdentity } from './admin-users.js';
import { firestore as db } from './authorization-runtime.js';
import { access, conflict, exact, invalid } from './responsiva-emission-data.js';
import {
  deliveryDay,
  validConfirmation,
  type DeliveryConfirmation,
} from './responsiva-confirmation.js';

export async function confirmDelivery(caller: AdminIdentity, input: unknown) {
  exact(input, [
    'operation',
    'id',
    'version',
    'folio',
    'firmas',
    'entrega',
    'fechaEfectiva',
    'observaciones',
  ]);
  const { id, version, folio, firmas, entrega, fechaEfectiva, observaciones } = input;
  if (
    typeof id !== 'string' ||
    !/^[a-f0-9]{64}$/u.test(id) ||
    typeof folio !== 'string' ||
    !folio ||
    typeof version !== 'number' ||
    !Number.isSafeInteger(version) ||
    version < 1 ||
    typeof observaciones !== 'string' ||
    typeof fechaEfectiva !== 'string' ||
    firmas !== true ||
    entrega !== true
  )
    return invalid('Revise los datos de la confirmación.');
  const form: DeliveryConfirmation = { firmas, entrega, fechaEfectiva, observaciones };
  const result = await db.runTransaction(async (tx) => {
    const { record, custody, asset, operator, operatorName } = await access(
      tx,
      caller,
      id,
      'confirmarEntrega',
    );
    if (
      !validConfirmation(
        form,
        deliveryDay(custody.get('fechaEntrega').toDate()),
        deliveryDay(new Date()),
      )
    )
      return invalid('Marque ambas comprobaciones y revise la fecha efectiva y las observaciones.');
    const slot = emissionSlot(record);
    const receipt = record.ref.collection('avisos').doc(slot);
    const eventRef = record.ref.collection('eventos').doc('confirmar-' + slot);
    const [emission, event] = await tx.getAll(
      record.ref.collection('emisiones').doc(slot),
      eventRef,
    );
    if (
      record.get('emisionVigenteId') !== slot ||
      record.get('folio') !== folio ||
      emission?.get('fase') !== 'emitida' ||
      emission.get('folio') !== folio ||
      !emission.get('generation') ||
      !emission.get('sha256')
    )
      return conflict('Se requiere una emisión vigente con su PDF original.');
    const notes = observaciones.trim();
    if (
      record.get('estado') === 'firmada_entregada' &&
      event?.exists &&
      event.get('operadorId') === operator &&
      event.get('versionAnterior') === version &&
      event.get('folio') === folio &&
      event.get('fechaEfectiva') === fechaEfectiva &&
      event.get('observaciones') === notes
    )
      return { avisoCorreo: 'ya_confirmada' };
    if (record.get('estado') !== 'por_firmar' || record.get('version') !== version || event?.exists)
      return conflict('La responsiva cambió. Actualice la lista para consultar la confirmación.');
    const person = await tx.get(db.collection('usuarios').doc(record.get('usuarioId')));
    const notice = prepareDeliveryNotice(process.env, {
      id,
      folio,
      active: person.get('activo') === true,
      email: person.get('correo'),
      canRead: canonicalPermissionFromData(person.data(), 'misResponsivas', 'ver'),
      self: person.id === operator,
      batch: record.get('qaRun') ?? record.get('qaLote'),
      relatedBatches: [asset, custody, emission].map((d) => d.get('qaRun') ?? d.get('qaLote')),
      syntheticUser: person.get('qaRun') != null || person.get('qaLote') != null,
    });
    tx.create(receipt, { estado: notice.status, fechaCreacion: FieldValue.serverTimestamp() });
    tx.create(eventRef, {
      accion: 'confirmarEntrega',
      emisionId: slot,
      folio,
      operadorId: operator,
      operadorNombre: operatorName,
      firmas,
      entrega,
      fechaEfectiva,
      observaciones: notes,
      fechaRegistro: FieldValue.serverTimestamp(),
      versionAnterior: version,
      version: version + 1,
    });
    tx.update(record.ref, { estado: 'firmada_entregada', version: version + 1 });
    return notice.status === 'procesando'
      ? { mail: notice.mail, receipt }
      : { avisoCorreo: notice.status };
  });
  // Only the winning transaction carries a message. Replays never contact Gmail.
  if (!result.mail) return { folio, avisoCorreo: result.avisoCorreo };
  const avisoCorreo = await finishNotice(result.mail, deliverInstitutionalMail, async (estado) => {
    await result.receipt.update({ estado, fechaResultado: FieldValue.serverTimestamp() });
  });
  return { folio, avisoCorreo };
}
