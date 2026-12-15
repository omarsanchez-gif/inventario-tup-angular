export const invitationPath = 'mantenimiento/invitacion';
export function validInvitationId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{48}$/u.test(value);
}
export const invitationRoute = (id: string | null | undefined) =>
  validInvitationId(id) ? '/' + invitationPath + '/' + id : '/dashboard';

export type InvitationReply = 'aceptada' | 'cambiada';
export interface InvitationView {
  placa: string;
  equipo: string;
  fecha: string;
  franja?: string;
  respuesta: InvitationReply | null;
  hoy: string;
}
export interface InvitationOptions {
  revision: number;
  franjas: string[];
}
export type InvitationRequest = { invitacionId: string } & (
  | { operation: 'viewInvitation' }
  | { operation: 'invitationSlots'; fecha: string }
  | { operation: 'acceptInvitation' }
  | { operation: 'moveInvitation'; fecha: string; franja?: string; revisionHorario?: number }
);
