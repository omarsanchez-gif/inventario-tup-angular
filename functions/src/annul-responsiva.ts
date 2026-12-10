import { FieldValue } from 'firebase-admin/firestore';
import type { AdminIdentity } from './admin-users.js';
import { firestore as db } from './authorization-runtime.js';
import { access, exact, conflict, invalid } from './responsiva-emission-data.js';
import { emissionSlot } from './responsiva-scope.js';

export async function annulResponsiva(caller: AdminIdentity, input: unknown) {
  exact(input, ['operation', 'id', 'folio', 'version', 'motivo']);
  const { id, folio, version, motivo } = input;
  if (
    typeof id !== 'string' ||
    !/^[a-f0-9]{64}$/u.test(id) ||
    typeof folio !== 'string' ||
    !folio ||
    typeof version !== 'number' ||
    !Number.isSafeInteger(version) ||
    version < 1 ||
    typeof motivo !== 'string' ||
    !motivo.trim() ||
    motivo.length > 1500
  )
    return invalid('Indique el folio y el motivo de la anulación.');
  return db.runTransaction(async (tx) => {
    const { record, custody, operator, operatorName } = await access(tx, caller, id, 'anular');
    const audit = record.ref.collection('eventos').doc('anular-' + version);
    const slot = emissionSlot(record);
    const original = record.ref.collection('emisiones').doc(slot);
    const [event, emission] = await tx.getAll(audit, original);
    if (
      event?.exists &&
      event.get('operadorId') === operator &&
      event.get('folio') === folio &&
      event.get('motivo') === motivo.trim()
    )
      return { folio };
    if (
      record.get('version') !== version ||
      record.get('folio') !== folio ||
      record.get('emisionVigenteId') !== slot ||
      !['por_firmar', 'firmada_entregada'].includes(record.get('estado')) ||
      emission?.get('fase') !== 'emitida' ||
      emission.get('folio') !== folio ||
      !emission.get('generation') ||
      !emission.get('sha256') ||
      emission.get('anulacion')
    )
      return conflict('El folio o su estado cambió. Actualice el expediente.');
    const next = !custody.get('fechaDevolucion') ? 'sustitucion-' + (version + 1) : null;
    const anulacion = {
      motivo: motivo.trim(),
      operadorId: operator,
      operadorNombre: operatorName,
      fechaRegistro: FieldValue.serverTimestamp(),
      estadoAnterior: record.get('estado'),
    };
    tx.create(audit, {
      ...anulacion,
      accion: 'anular',
      emisionId: slot,
      folio,
      versionAnterior: version,
      version: version + 1,
      siguienteEmisionId: next,
    });
    tx.update(original, { anulacion, siguienteEmisionId: next });
    tx.update(record.ref, {
      version: version + 1,
      emisionVigenteId: null,
      estado: next ? 'pendiente' : 'anulada',
      tieneAnulaciones: true,
      ...(next
        ? { folio: FieldValue.delete(), emisionActualId: next, sustituyeId: slot }
        : { estadoAlCierre: record.get('estado') }),
    });
    return { folio };
  });
}
