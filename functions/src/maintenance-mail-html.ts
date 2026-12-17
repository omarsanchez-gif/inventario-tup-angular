import { escape, table, label, paragraph, mailLayout } from './institutional-mail-html.js';
import { invitationRoute, validInvitationId } from './maintenance-invitation.js';
import { showInterval } from './maintenance-hours.js';
import { formatVisitDate } from './maintenance-overview.js';

interface Appointment {
  fecha: string;
  franja?: string;
}

type Content = {
  placa: string;
  equipo: string;
  title: string;
  introduction: string;
} & (
  | {
      kind: 'invitation';
      rescheduled: boolean;
      current: Appointment;
      invitationId: string;
      prompt: string;
    }
  | { kind: 'reply'; current: Appointment; previous?: Appointment }
  | { kind: 'completion'; date: string; observations: string }
);

export const maintenanceSignature = 'Coordinación de Sistemas · Tecnológico Universitario Playacar';

export function invitationUrl(id: string) {
  if (!validInvitationId(id)) throw new Error('Invitación no disponible.');
  return 'https://inventario-stg.web.app' + invitationRoute(id);
}

function scheduleLine(visit: Appointment) {
  const time = visit.franja
    ? showInterval(visit.franja) + ' · Hora de Cancún'
    : 'Sin franja horaria definida';
  return escape(formatVisitDate(visit.fecha)) + ' · ' + escape(time);
}

function details(content: Content) {
  const completed = content.kind === 'completion';
  const caption = completed
    ? 'Fecha de realización'
    : content.kind === 'invitation'
      ? 'Fecha y horario estimado'
      : content.previous
        ? 'Nueva cita confirmada'
        : 'Cita confirmada';
  const date = completed ? content.date : content.current.fecha;
  const previous =
    content.kind === 'reply' && content.previous
      ? `<tr><td style="border-top:1px solid #cad5e0;padding:14px 20px"><p style="${label}">Cita anterior</p>
       <p style="margin:4px 0 0;font-size:15px;line-height:22px;color:#536579">${scheduleLine(content.previous)}</p></td></tr>`
      : '';
  const time = completed
    ? ''
    : `<p style="${paragraph}margin-top:3px">${
        content.current.franja
          ? escape(showInterval(content.current.franja)) + ' · Hora de Cancún'
          : 'Sin franja horaria definida'
      }</p>`;
  return `<table ${table} style="margin-top:22px;border:1px solid #d7e2ec;border-radius:12px;border-spacing:0;table-layout:fixed">
    <tr><td bgcolor="#edf3f8" style="padding:17px 20px;border-radius:11px 11px 0 0">
      <p style="${label}color:#155887">${caption}</p>
      <p style="margin:4px 0 0;font-size:23px;line-height:30px;color:#123a63;font-weight:bold">${escape(formatVisitDate(date))}</p>${time}
    </td></tr>
    ${previous}
    <tr><td style="border-top:1px solid #d7e2ec;padding:16px 20px">
      <p style="${label}">Equipo</p>
      <p style="${paragraph}margin:3px 0 9px;font-weight:bold;color:#152536">${escape(content.equipo)}</p>
      <p style="margin:0;font-size:14px;line-height:21px;color:#536579">Placa &nbsp;<strong style="color:#123a63">${escape(content.placa)}</strong></p>
    </td></tr>
  </table>`;
}

function action(content: Content) {
  if (content.kind === 'completion')
    return `<p style="${label}margin-top:22px">Observaciones generales</p>
      <p style="${paragraph}margin-top:5px">${escape(content.observations)}</p>`;
  if (content.kind !== 'invitation') return '';
  return `<p style="${paragraph}margin:20px 0">${escape(content.prompt)}</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="max-width:100%"><tr>
      <td bgcolor="#1769aa" align="center" style="border-radius:8px;mso-padding-alt:14px 22px">
      <a style="display:inline-block;padding:14px 22px;color:#ffffff;font-size:16px;line-height:22px;font-weight:bold;text-decoration:none" href="${escape(invitationUrl(content.invitationId))}">Revisar y responder</a>
      </td></tr></table>
      <p style="margin:14px 0 0;color:#536579;font-size:14px;line-height:21px">Abrir la invitación no modifica la cita. Ten el equipo disponible durante la visita.</p>`;
}

// Inline styles and presentation tables keep the message readable without remote resources.
export function maintenanceMailHtml(content: Content): string {
  const badge =
    content.kind === 'completion'
      ? 'Servicio concluido'
      : content.kind === 'reply'
        ? content.previous
          ? 'Cambio confirmado'
          : 'Visita aceptada'
        : content.rescheduled
          ? 'Visita reprogramada'
          : 'Visita programada';
  return mailLayout({
    title: content.title,
    introduction: content.introduction,
    badge,
    highlight: content.kind === 'invitation',
    body: details(content) + action(content),
  });
}
