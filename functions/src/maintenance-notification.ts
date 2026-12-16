import {
  invitationRoute,
  validInvitationId,
  type InvitationView,
} from './maintenance-invitation.js';
import { showInterval } from './maintenance-hours.js';
import { formatVisitDate } from './maintenance-overview.js';
import type { NoticeStatus, ScheduleEquipment, ScheduleRequest } from './maintenance-schedule.js';

type Booking = Extract<ScheduleRequest, { operation: 'save' }>;
type Recipient = { activo: unknown; correo: unknown };

type Equipment = Pick<ScheduleEquipment, 'placa' | 'nombre'>;
type RecipientContext = {
  assetId: string;
  assetBatch: unknown;
  userBatch: unknown;
  ownBooking?: boolean;
  custodyBatch: unknown;
  visitId?: string;
  visitBatch?: unknown;
};
type Channel = 'simulado' | 'prueba' | 'institucional' | 'deshabilitado';
export type Mail = { to: string; subject: string; text: string; html?: string };
export type DeliveryStatus = 'aceptado' | 'fallido' | 'incierto' | 'deshabilitado';
type Notice =
  | { status: 'procesando'; mail: Mail }
  | { status: 'simulado' | 'deshabilitado' | 'sin_destinatario' | 'sin_custodio' };

export function noticeMode(
  env: NodeJS.ProcessEnv,
  context: RecipientContext,
  version: number | 'cierre' | 'aceptada' | 'cambiada',
): Channel {
  const project = env['GCLOUD_PROJECT'] ?? env['GOOGLE_CLOUD_PROJECT'];
  if (env['FUNCTIONS_EMULATOR'] === 'true' || project === 'demo-inventario-tup') return 'simulado';
  if (project !== 'inventario-stg') return 'deshabilitado';
  const batch = env['MANTENIMIENTO_GMAIL_PRUEBA'];
  if (!batch) {
    if (
      env['MANTENIMIENTO_GMAIL_INSTITUCIONAL'] !== 'invitaciones' ||
      version === 'cierre' ||
      context.assetBatch != null ||
      context.custodyBatch != null ||
      context.userBatch != null
    )
      return 'simulado';
    return 'institucional';
  }
  if (batch === 'qa-man-respuesta-20261216') {
    return context.assetId === batch + '-E' &&
      context.assetBatch === batch &&
      context.custodyBatch === batch &&
      context.ownBooking === true &&
      (version === 0 || version === 'aceptada')
      ? 'prueba'
      : 'deshabilitado';
  }
  const eligible =
    (/^qa-man9-[a-z0-9-]{1,40}$/u.test(batch) && (version === 0 || version === 1)) ||
    (/^qa-man10-[a-z0-9-]{1,40}$/u.test(batch) && version === 0) ||
    (version === 'cierre' &&
      /^qa-man12-[a-z0-9-]{1,40}$/u.test(batch) &&
      context.visitId === batch &&
      context.visitBatch === batch);
  return eligible &&
    context.assetId === batch + '-E' &&
    context.assetBatch === batch &&
    context.userBatch === batch &&
    context.custodyBatch === batch
    ? 'prueba'
    : 'deshabilitado';
}

export function recordedNotice(status: unknown): NoticeStatus {
  switch (status) {
    case 'simulado':
    case 'procesando':
    case 'aceptado':
    case 'fallido':
    case 'incierto':
    case 'sin_custodio':
    case 'sin_destinatario':
    case 'deshabilitado':
      return status;
    default:
      return 'sin_registro';
  }
}

export function address(value: unknown, domain: string) {
  if (typeof value !== 'string' || value.length > 254) return null;
  const email = value.trim().toLowerCase();
  const [local, host, ...rest] = email.split('@');
  if (!local || !host || rest.length || host !== domain.trim().toLowerCase().replace(/^@/u, ''))
    return null;
  // Only a single institutional mailbox, never a display name or a recipient list.
  return local.length <= 64 && /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*$/u.test(local) ? email : null;
}

const invitationTitle = 'Invitación de mantenimiento';
const clean = (v: string) => String(v).replace(/\s+/gu, ' ').trim();

export function noticeMessage(input: Booking, asset: Pick<ScheduleEquipment, 'placa' | 'nombre'>) {
  const action = input.visitaId ? 'reprogramada' : 'programada';
  const when = input.franja
    ? 'Horario estimado: ' + showInterval(input.franja) + ' (hora de Cancún).'
    : 'La visita aún no tiene una franja horaria definida.';
  return {
    subject: invitationTitle + ' · Visita ' + action,
    text: [
      'Tu visita de mantenimiento preventivo ha sido ' + action + '.',
      '',
      'Placa: ' + clean(asset.placa),
      'Equipo: ' + (clean(asset.nombre) || 'Computadora'),
      'Fecha: ' + formatVisitDate(input.fecha),
      when,
      '',
      'Por favor, ten el equipo disponible durante la visita.',
    ].join('\n'),
  };
}

function holderAddress(
  recipient: Recipient | null,
  domain: string,
): { to: string } | { status: 'sin_custodio' | 'sin_destinatario' } {
  if (!recipient) return { status: 'sin_custodio' } as const;
  const to = recipient.activo === true ? address(recipient.correo, domain) : null;
  if (!to) return { status: 'sin_destinatario' } as const;
  return { to } as const;
}

export function completionForHolder(
  closure: { fechaRealizada: string; observaciones: string },
  asset: Equipment,
  recipient: Recipient | null,
  domain: string,
): Mail | { status: 'sin_custodio' | 'sin_destinatario' } {
  const destination = holderAddress(recipient, domain);
  if ('status' in destination) return destination;
  return {
    to: destination.to,
    subject: 'Mantenimiento preventivo concluido',
    text: [
      'Placa: ' + clean(asset.placa),
      'Equipo: ' + (clean(asset.nombre) || 'Computadora'),
      'Fecha de realización: ' + formatVisitDate(closure.fechaRealizada),
      'Observaciones: ' + (closure.observaciones.trim() || 'Sin observaciones'),
    ].join('\n'),
  };
}

export function prepareCompletionNotice(
  message: ReturnType<typeof completionForHolder>,
  domain: string,
  mode: Channel,
): Notice {
  if ('status' in message) return message;
  if (mode === 'institucional') return { status: 'simulado' };
  if (mode !== 'prueba') return { status: mode };
  return {
    status: 'procesando',
    mail: {
      to: 'inventario@' + domain,
      subject: '[Prueba TUP] ' + message.subject,
      text: message.text,
    },
  };
}

export function noticeForHolder(
  input: Booking,
  asset: Equipment,
  recipient: Recipient | null,
  domain: string,
): Mail | { status: 'sin_custodio' | 'sin_destinatario' } {
  const destination = holderAddress(recipient, domain);
  if ('status' in destination) return destination;
  return { ...destination, ...noticeMessage(input, asset) };
}

export function prepareNotice(
  input: Booking,
  asset: Equipment,
  recipient: Recipient | null,
  domain: string,
  mode: Channel,
  invitationId: string,
): Notice {
  const message = noticeForHolder(input, asset, recipient, domain);
  if ('status' in message) return message;
  if (mode !== 'prueba' && mode !== 'institucional') return { status: mode };
  if (!validInvitationId(invitationId)) return { status: 'deshabilitado' };
  const url = 'https://inventario-stg.web.app' + invitationRoute(invitationId);
  const prompt =
    'Para aceptar la visita o cambiar el horario, entra al Sistema de Inventario TUP con tu cuenta institucional. ' +
    'Elige «Aceptar visita» o «Cambiar horario» y confirma tu respuesta en el sistema. Solo puedes responder una vez.';
  const signature = 'Coordinación de Sistemas · Tecnológico Universitario Playacar';
  const body = message.text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('\n', '<br>');
  return {
    status: 'procesando',
    mail: {
      to: mode === 'prueba' ? 'inventario@' + domain : message.to,
      subject: (mode === 'prueba' ? '[Prueba TUP] ' : '') + message.subject,
      text:
        invitationTitle +
        '\n\n' +
        message.text +
        '\n\n' +
        prompt +
        '\nRevisar y responder: ' +
        url +
        '\n\n' +
        signature,
      html:
        '<div lang="es" style="font:16px/1.5 Arial,sans-serif;color:#162b43"><h1 style="font-size:22px">' +
        invitationTitle +
        '</h1><p>' +
        body +
        '</p><p>' +
        prompt +
        '</p><a style="display:inline-block;background:#1569ae;color:white;padding:12px 18px;border-radius:6px" href="' +
        url +
        '">Revisar y responder</a><p>' +
        signature +
        '</p></div>',
    },
  };
}

export function prepareReplyNotice(
  visit: InvitationView,
  destination: string | null,
  domain: string,
  mode: Channel,
  previous?: Pick<InvitationView, 'fecha' | 'franja'>,
): Notice {
  const to = address(destination, domain);
  if (!to) return { status: 'sin_destinatario' };
  if (mode !== 'prueba' && mode !== 'institucional') return { status: mode };
  const when = (v: Pick<InvitationView, 'fecha' | 'franja'>) =>
    formatVisitDate(v.fecha) +
    ' · ' +
    (v.franja ? showInterval(v.franja) + ' (hora de Cancún)' : 'Sin franja horaria definida');
  return {
    status: 'procesando',
    mail: {
      to: mode === 'prueba' ? 'inventario@' + domain : to,
      subject:
        (mode === 'prueba' ? '[Prueba TUP] ' : '') +
        (previous ? 'Cambio de horario de mantenimiento confirmado' : 'Mantenimiento aceptado'),
      text: [
        previous
          ? 'El custodio cambió y confirmó la cita de mantenimiento que programaste.'
          : 'El custodio aceptó la visita de mantenimiento que programaste.',
        '',
        'Placa: ' + clean(visit.placa),
        'Equipo: ' + (clean(visit.equipo) || 'Computadora'),
        ...(previous
          ? ['Cita anterior: ' + when(previous), 'Nueva cita confirmada: ' + when(visit)]
          : ['Cita confirmada: ' + when(visit)]),
      ].join('\n'),
    },
  };
}

export async function finishNotice(
  mail: Mail,
  send: (mail: Mail) => Promise<DeliveryStatus>,
  record: (outcome: DeliveryStatus) => Promise<void>,
): Promise<DeliveryStatus> {
  let status: DeliveryStatus;
  try {
    status = await send(mail);
  } catch {
    status = 'incierto';
  }
  // An ambiguous response is never retried automatically: SMTP may already have accepted it.
  try {
    await record(status);
  } catch {
    return 'incierto';
  }
  return status;
}
