import type { NoticeStatus } from '../../../../functions/src/maintenance-schedule';

export const noticeLabels: Record<NoticeStatus, string> = {
  simulado: 'Correo simulado. No se envió.',
  sin_custodio: 'Sin custodio. No se envió correo.',
  sin_destinatario: 'Sin destinatario activo con correo institucional válido. No se envió correo.',
  deshabilitado: 'Envío de correo deshabilitado.',
  procesando: 'Aviso en proceso.',
  aceptado: 'Aviso aceptado por el servicio de correo.',
  fallido: 'El servicio rechazó el aviso. La visita se conservó.',
  incierto: 'Envío sin confirmar. La visita se conservó.',
  sin_registro: 'Sin registro del aviso.',
};
