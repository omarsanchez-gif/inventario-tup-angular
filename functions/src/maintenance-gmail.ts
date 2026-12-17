import {
  deliverInstitutionalMail,
  sender,
  type Mail,
  type DeliveryStatus,
} from './institutional-mail.js';
export { gmailSecret } from './institutional-mail.js';

export async function deliverMaintenanceMail(mail: Mail): Promise<DeliveryStatus> {
  const allowed = process.env['MANTENIMIENTO_GMAIL_PRUEBA']
    ? mail.to === sender
    : process.env['MANTENIMIENTO_GMAIL_INSTITUCIONAL'] === 'invitaciones';
  return allowed ? deliverInstitutionalMail(mail) : 'deshabilitado';
}
