import type { NoticeStatus } from '../../../../functions/src/maintenance-schedule';
import { noticeLabels } from './notice-labels';

export function scheduleNotice(
  mode: 'programar' | 'reprogramar',
  date: string,
  slot: string,
  confirmed: { placa: string; status: NoticeStatus }[],
  failures: string[],
) {
  const total = confirmed.length + failures.length;
  const sent = confirmed.filter((row) => row.status === 'aceptado').length;
  const success = total > 0 && sent === total;
  const action = mode === 'programar' ? 'programado' : 'reprogramado';

  function heading() {
    if (!confirmed.length) return 'Programación sin confirmar';
    if (failures.length) return 'Programación parcial';
    if (success) return total === 1 ? 'Invitación enviada' : 'Invitaciones enviadas';
    if (sent) return 'Envío parcial de invitaciones';
    return total === 1 ? 'Mantenimiento ' + action : 'Mantenimientos ' + action + 's';
  }

  return {
    heading: heading(),
    success,
    total,
    sent,
    date,
    slot,
    confirmed: confirmed.map(({ placa, status }) => ({
      placa,
      aviso:
        status === 'aceptado'
          ? total === 1
            ? 'Mantenimiento ' + action
            : 'Invitación enviada'
          : noticeLabels[status],
    })),
    failures,
  };
}
