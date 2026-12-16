import { address, type Mail, type DeliveryStatus } from './maintenance-notification.js';

export const gmailSecret = 'MANTENIMIENTO_GMAIL_APP_PASSWORD';

export async function deliverMaintenanceMail(mail: Mail): Promise<DeliveryStatus> {
  const sender = 'inventario@tecplayacar.edu.mx';
  const trial = process.env['MANTENIMIENTO_GMAIL_PRUEBA'];
  const allowed = trial
    ? mail.to === sender
    : process.env['MANTENIMIENTO_GMAIL_INSTITUCIONAL'] === 'invitaciones' &&
      address(mail.to, 'tecplayacar.edu.mx') === mail.to;
  const password = process.env[gmailSecret]?.replace(/\s/gu, '');
  if (
    !password ||
    !allowed ||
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
