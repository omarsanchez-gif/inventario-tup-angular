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
  custodyBatch: unknown;
};
type Channel = 'simulado' | 'prueba' | 'deshabilitado';
export type Mail = { to: string; subject: string; text: string };
export type DeliveryStatus = 'aceptado' | 'fallido' | 'incierto' | 'deshabilitado';
type Notice =
  | { status: 'procesando'; mail: Mail }
  | { status: 'simulado' | 'deshabilitado' | 'sin_destinatario' | 'sin_custodio' };

export function noticeMode(
  env: NodeJS.ProcessEnv,
  context: RecipientContext,
  version: number,
): Channel {
  const project = env['GCLOUD_PROJECT'] ?? env['GOOGLE_CLOUD_PROJECT'];
  if (env['FUNCTIONS_EMULATOR'] === 'true' || project === 'demo-inventario-tup') return 'simulado';
  if (project !== 'inventario-stg') return 'deshabilitado';
  const batch = env['MANTENIMIENTO_GMAIL_PRUEBA'];
  if (!batch) return 'simulado';
  return /^qa-man9-[a-z0-9-]{1,40}$/u.test(batch) &&
    context.assetId === batch + '-E' &&
    context.assetBatch === batch &&
    context.userBatch === batch &&
    context.custodyBatch === batch &&
    (version === 0 || version === 1)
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

function address(value: unknown, domain: string) {
  if (typeof value !== 'string' || value.length > 254) return null;
  const email = value.trim().toLowerCase();
  const [local, host, ...rest] = email.split('@');
  if (!local || !host || rest.length || host !== domain.trim().toLowerCase().replace(/^@/u, ''))
    return null;
  // Only a single institutional mailbox, never a display name or a recipient list.
  return local.length <= 64 && /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*$/u.test(local) ? email : null;
}

export function noticeMessage(input: Booking, asset: Pick<ScheduleEquipment, 'placa' | 'nombre'>) {
  const action = input.visitaId ? 'reprogramado' : 'programado';
  const clean = (v: string) => String(v).replace(/\s+/gu, ' ').trim();
  const when = input.franja
    ? 'Horario estimado: ' + showInterval(input.franja) + ' (hora de Cancún).'
    : 'La visita aún no tiene una franja horaria definida.';
  return {
    subject: 'Mantenimiento preventivo ' + action,
    text: [
      'Se ha ' + action + ' el mantenimiento preventivo de tu computadora.',
      '',
      'Placa: ' + clean(asset.placa),
      'Equipo: ' + (clean(asset.nombre) || 'Computadora'),
      'Fecha: ' + formatVisitDate(input.fecha),
      when,
      '',
      'Por favor, ten el equipo disponible durante la visita.',
      'Coordinación de Sistemas',
      'Tecnológico Universitario Playacar',
    ].join('\n'),
  };
}

export function noticeForHolder(
  input: Booking,
  asset: Equipment,
  recipient: Recipient | null,
  domain: string,
): Mail | { status: 'sin_custodio' | 'sin_destinatario' } {
  if (!recipient) return { status: 'sin_custodio' };
  const to = recipient.activo === true ? address(recipient.correo, domain) : null;
  if (!to) return { status: 'sin_destinatario' };
  return { to, ...noticeMessage(input, asset) };
}

export function prepareNotice(
  input: Booking,
  asset: Equipment,
  recipient: Recipient | null,
  domain: string,
  mode: Channel,
): Notice {
  const message = noticeForHolder(input, asset, recipient, domain);
  if ('status' in message) return message;
  if (mode !== 'prueba') return { status: mode };
  // Staging always redirects this synthetic batch to the authorized mailbox.
  return {
    status: 'procesando',
    mail: {
      to: 'inventario@' + domain,
      subject: '[Prueba TUP] ' + message.subject,
      text: message.text,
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
