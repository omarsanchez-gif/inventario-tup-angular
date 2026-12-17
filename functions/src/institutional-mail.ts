export type Mail = { to: string; subject: string; text: string; html?: string };
export type DeliveryStatus = 'aceptado' | 'fallido' | 'incierto' | 'deshabilitado';
export const gmailSecret = 'MANTENIMIENTO_GMAIL_APP_PASSWORD';
export const sender = 'inventario@tecplayacar.edu.mx';

export function address(value: unknown, domain: string) {
  if (typeof value !== 'string' || value.length > 254) return null;
  const email = value.trim().toLowerCase();
  const [local, host, ...rest] = email.split('@');
  if (!local || !host || rest.length || host !== domain.trim().toLowerCase().replace(/^@/u, ''))
    return null;
  // Only a single institutional mailbox, never a display name or a recipient list.
  return local.length <= 64 && /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*$/u.test(local) ? email : null;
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

export async function deliverInstitutionalMail(mail: Mail): Promise<DeliveryStatus> {
  const password = process.env[gmailSecret]?.replace(/\s/gu, '');
  if (
    !password ||
    address(mail.to, 'tecplayacar.edu.mx') !== mail.to ||
    process.env['FUNCTIONS_EMULATOR'] === 'true' ||
    (process.env['GCLOUD_PROJECT'] ?? process.env['GOOGLE_CLOUD_PROJECT']) !== 'inventario-stg'
  ) {
    return 'deshabilitado';
  }
  const { createTransport } = await import('nodemailer');
  const client = createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: sender, pass: password },
    connectionTimeout: 6000,
    greetingTimeout: 6000,
    socketTimeout: 12000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  try {
    const response = await client.sendMail({
      from: sender,
      to: mail.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
    return response.accepted.includes(mail.to) ? 'aceptado' : 'fallido';
  } catch (error) {
    const failure = error as { responseCode?: number; code?: string };
    return failure.code === 'EAUTH' || (failure.responseCode ?? 0) >= 400 ? 'fallido' : 'incierto';
  } finally {
    client.close();
  }
}
