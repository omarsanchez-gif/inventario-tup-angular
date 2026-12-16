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

const escape = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replace(/\r\n?|\n/gu, '<br>');

export const maintenanceSignature = 'Coordinación de Sistemas · Tecnológico Universitario Playacar';

export function invitationUrl(id: string) {
  if (!validInvitationId(id)) throw new Error('Invitación no disponible.');
  return 'https://inventario-stg.web.app' + invitationRoute(id);
}

const table = 'role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"';
const label = 'margin:0;color:#536579;font-size:13px;line-height:19px;font-weight:bold;';
const paragraph = 'margin:0;color:#334d66;font-size:16px;line-height:24px;';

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
  const badgeStyle =
    content.kind === 'invitation'
      ? 'background-color:#e9f2fc;color:#14598e'
      : 'background-color:#e6f5ed;color:#1f6b45';
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(content.title)}</title>
<style>@media only screen and (max-width:480px){.outer{padding:8px!important}.inner{padding:22px 18px!important}.title{font-size:23px!important;line-height:29px!important}}</style></head>
<body style="margin:0;padding:0;background-color:#f4f7fa;font-family:Arial,Helvetica,sans-serif">
<table ${table} bgcolor="#f4f7fa"><tr><td class="outer" align="center" style="padding:28px 12px">
  <table ${table} bgcolor="#ffffff" style="max-width:580px;table-layout:fixed;border:1px solid #dce5ee;border-radius:16px;text-align:left;font-family:Arial,Helvetica,sans-serif;overflow-wrap:anywhere;word-break:break-word">
    <tr><td bgcolor="#123a63" style="padding:20px 24px;border-radius:15px 15px 0 0;border-bottom:4px solid #f4b942">
      <table ${table}><tr>
        <td width="78" style="vertical-align:middle;color:#ffffff;font: bold 30px Georgia,serif;letter-spacing:-1px">TUP</td>
        <td style="border-left:1px solid #6c89a6;padding-left:17px;color:#ffffff;font-size:15px;line-height:21px;font-weight:bold">Tecnológico Universitario<br>Playacar</td>
      </tr></table>
    </td></tr>
    <tr><td class="inner" style="padding:30px 32px">
      <span style="display:inline-block;padding:5px 11px;font-size:13px;line-height:18px;border-radius:16px;font-weight:bold;${badgeStyle}">${badge}</span>
      <h1 class="title" style="margin:14px 0 10px;font-size:26px;line-height:33px;color:#0c2947">${escape(content.title)}</h1>
      <p style="${paragraph}">${escape(content.introduction)}</p>
      ${details(content)}
      ${action(content)}
    </td></tr>
    <tr><td style="padding:20px 24px;border-top:1px solid #e4eaf0;text-align:center;color:#536579;font-size:13px;line-height:20px">
      <strong style="color:#123a63;font-size:14px">Coordinación de Sistemas</strong><br>Sistema Institucional de Inventario TUP
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}
