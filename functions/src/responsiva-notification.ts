import { address, sender, type Mail } from './institutional-mail.js';
import { escape, label, mailLayout, paragraph, table } from './institutional-mail-html.js';

const personalUrl = 'https://inventario-stg.web.app/responsivas/mis-responsivas';

interface NoticeContext {
  id: string;
  folio: string;
  active: boolean;
  email: unknown;
  canRead: boolean;
  self: boolean;
  batch: unknown;
  relatedBatches: unknown[];
  syntheticUser: boolean;
}

type Notice =
  | { status: 'procesando'; mail: Mail }
  | { status: 'simulado' | 'deshabilitado' | 'sin_destinatario' };

function message(to: string, number: string, canRead: boolean): Mail {
  const folio = number.replace(/\s+/gu, ' ').trim();
  const subject = 'Tu responsiva ha sido firmada y entregada';
  const introduction =
    'Se generó una responsiva a tu nombre y se confirmó la firma y entrega del equipo.';
  const instruction = canRead
    ? 'Inicia sesión con tu cuenta institucional para consultar el registro en Mis responsivas.'
    : 'Para consultar el registro en Mis responsivas, solicita acceso a la Coordinación de Sistemas.';
  const body = `<table ${table} bgcolor="#edf3f8" style="margin:20px 0;border-radius:10px;table-layout:fixed">
    <tr><td style="padding:18px 20px">
    <p style="${label}">Folio</p>
    <p style="margin:4px 0 0;color:#123a63;font-size:21px;line-height:28px;font-weight:bold">${escape(folio)}</p>
    </td></tr></table>
    <p style="${paragraph}">${escape(instruction)}</p>
    ${canRead ? `<a style="display:inline-block;margin-top:20px;padding:14px 22px;background-color:#1769aa;color:#ffffff;border-radius:8px;text-decoration:none;font-size:16px;font-weight:bold" href="${personalUrl}">Ver mis responsivas</a>` : ''}`;
  return {
    to,
    subject,
    text: [
      subject,
      introduction,
      'Folio: ' + folio,
      instruction,
      ...(canRead ? [personalUrl] : []),
      'Coordinación de Sistemas · Tecnológico Universitario Playacar',
    ].join('\n\n'),
    html: mailLayout({
      title: 'Responsiva de equipo',
      introduction,
      badge: 'Firmada y entregada',
      body,
    }),
  };
}

export function prepareDeliveryNotice(env: NodeJS.ProcessEnv, ctx: NoticeContext): Notice {
  const email = address(ctx.email, 'tecplayacar.edu.mx');
  if (!ctx.active || !email) return { status: 'sin_destinatario' };
  const project = env['GCLOUD_PROJECT'] ?? env['GOOGLE_CLOUD_PROJECT'];
  if (env['FUNCTIONS_EMULATOR'] === 'true' || project === 'demo-inventario-tup')
    return { status: 'simulado' };
  if (project !== 'inventario-stg') return { status: 'deshabilitado' };
  if (env['RESPONSIVAS_GMAIL_ENTREGA'] !== 'activo') return { status: 'simulado' };

  const sample = env['RESPONSIVAS_GMAIL_MUESTRA'];
  if (
    sample &&
    ctx.id === sample &&
    /^[a-f0-9]{64}$/u.test(sample) &&
    ctx.self &&
    typeof ctx.batch === 'string' &&
    /^[a-f0-9-]{36}$/u.test(ctx.batch) &&
    ctx.relatedBatches.length === 3 &&
    ctx.relatedBatches.every((b) => b === ctx.batch) &&
    ctx.folio === 'QA-R3-' + ctx.batch.slice(0, 8).toUpperCase() + '-V'
  ) {
    return { status: 'procesando', mail: message(sender, ctx.folio, ctx.canRead) };
  }
  if (
    ctx.batch != null ||
    ctx.relatedBatches.some((b) => b != null) ||
    ctx.syntheticUser ||
    ctx.folio.startsWith('QA-') ||
    ctx.id === sample
  )
    return { status: 'simulado' };
  return { status: 'procesando', mail: message(email, ctx.folio, ctx.canRead) };
}
