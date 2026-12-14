import { afterEach, describe, it, expect, vi } from 'vitest';
import { deliverTestMail, gmailSecret } from './maintenance-gmail.js';
import {
  finishNotice,
  noticeMessage,
  noticeForHolder,
  noticeMode,
  prepareNotice,
  recordedNotice,
} from './maintenance-notification.js';

const smtp = vi.hoisted(() => ({ sendMail: vi.fn(), close: vi.fn() }));
vi.mock('nodemailer', () => ({ createTransport: vi.fn(() => smtp) }));
const input = {
  operation: 'save' as const,
  activoId: 'pc',
  fecha: '2099-03-01',
  version: 0,
  visitaId: null,
  solicitudId: 'test',
};
const pc = { placa: 'QA-1', nombre: 'Equipo de prueba' };
const domain = 'tecplayacar.edu.mx',
  to = 'inventario@' + domain;
const recipient = { activo: true, correo: 'persona@' + domain };
const batch = 'qa-man9-e2e';
const context = { assetId: batch + '-E', assetBatch: batch, userBatch: batch, custodyBatch: batch };
const env = { GCLOUD_PROJECT: 'inventario-stg', MANTENIMIENTO_GMAIL_PRUEBA: batch };
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('Avisos de mantenimiento', () => {
  it('MAN-020 produces a single-recipient MIME message locally before applying the staging restriction', async () => {
    const mail = noticeForHolder(input, pc, recipient, domain);
    if ('status' in mail) throw Error('Missing holder');
    expect(mail.to).toBe(recipient.correo);
    const { createTransport } = await vi.importActual<typeof import('nodemailer')>('nodemailer');
    const output = await createTransport({ streamTransport: true, buffer: true }).sendMail({
      ...mail,
      from: to,
    });
    expect(output.envelope.to).toEqual([recipient.correo]);
    const source = output.message.toString();
    expect(source).toContain('Content-Type: text/plain');
    expect(source).not.toMatch(/^Bcc:|^Cc:|Content-Disposition: attachment/imu);
  });
  it('MAN-020 describes only the current booking and labels an estimated Cancun interval', () => {
    const first = noticeMessage(input, pc);
    expect(first.subject).toBe('Mantenimiento preventivo programado');
    for (const field of [pc.placa, pc.nombre, '01/03/2099', 'no tiene una franja'])
      expect(first.text).toContain(field);
    expect(first.text).not.toMatch(/https?:|@|[0-9]{2}:[0-9]{2}/u);
    const next = noticeMessage(
      { ...input, version: 1, visitaId: 'v', fecha: '2099-03-02', franja: '10:00-11:00' },
      pc,
    );
    expect(next.subject).toContain('reprogramado');
    expect(next.text).toContain('02/03/2099');
    expect(next.text).toContain('10:00 – 11:00 (hora de Cancún)');
    expect(next.text).not.toContain('01/03/2099');
  });
  it('MAN-020 excludes inactive, external, malformed and multiple recipients', () => {
    expect(prepareNotice(input, pc, null, domain, 'prueba').status).toBe('sin_custodio');
    for (const correo of [
      undefined,
      '',
      'fake@sub.' + domain,
      'person@example.com',
      'a@' + domain + ',otra@' + domain,
      'a@' + domain + '\\nBcc: x@' + domain,
      '<test@' + domain + '>',
      'x..y@' + domain,
    ]) {
      expect(prepareNotice(input, pc, { activo: true, correo }, domain, 'prueba')).toEqual({
        status: 'sin_destinatario',
      });
    }
    expect(prepareNotice(input, pc, { ...recipient, activo: false }, domain, 'prueba').status).toBe(
      'sin_destinatario',
    );
    expect(prepareNotice(input, pc, recipient, domain, 'simulado')).toEqual({ status: 'simulado' });
    const result = prepareNotice(input, pc, recipient, domain, 'prueba');
    expect(result).toMatchObject({
      status: 'procesando',
      mail: { to, subject: expect.stringContaining('[Prueba TUP]') },
    });
    expect(JSON.stringify(result)).not.toContain(recipient.correo);
  });
  it('MAN-021 never activates without the correct project, synthetic references and version', () => {
    for (const version of [0, 1]) expect(noticeMode(env, context, version)).toBe('prueba');
    expect(noticeMode(env, context, 2)).toBe('deshabilitado');
    for (const field of Object.keys(context))
      expect(noticeMode(env, { ...context, [field]: '' }, 0)).toBe('deshabilitado');
    expect(noticeMode({ ...env, GCLOUD_PROJECT: 'otra' }, context, 0)).toBe('deshabilitado');
    expect(noticeMode({ ...env, FUNCTIONS_EMULATOR: 'true' }, context, 0)).toBe('simulado');
    expect(noticeMode({ GCLOUD_PROJECT: 'inventario-stg' }, context, 0)).toBe('simulado');
    expect(recordedNotice(undefined)).toBe('sin_registro');
    expect(recordedNotice('no-conocido')).toBe('sin_registro');
  });
  it('MAN-021 sends only to the test mailbox and never retries rejected or uncertain responses', async () => {
    const mail = { to, ...noticeMessage(input, pc) };
    for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
    vi.stubEnv('FUNCTIONS_EMULATOR', 'false');
    vi.stubEnv(gmailSecret, '');
    expect(await deliverTestMail(mail)).toBe('deshabilitado');
    vi.stubEnv(gmailSecret, 'ficticia');
    expect(await deliverTestMail({ ...mail, to: recipient.correo })).toBe('deshabilitado');
    expect(smtp.sendMail).not.toHaveBeenCalled();
    const record = vi.fn(async () => {});
    smtp.sendMail
      .mockResolvedValueOnce({ accepted: [to] })
      .mockRejectedValueOnce({ responseCode: 550 })
      .mockRejectedValueOnce(new Error('timeout'));
    for (const status of ['aceptado', 'fallido', 'incierto']) {
      expect(await finishNotice(mail, deliverTestMail, record)).toBe(status);
      expect(record).toHaveBeenLastCalledWith(status);
    }
    expect(smtp.sendMail).toHaveBeenCalledTimes(3);
    expect(smtp.sendMail).toHaveBeenCalledWith({ ...mail, from: to });
    expect(smtp.close).toHaveBeenCalledTimes(3);
    const send = vi.fn(async () => 'aceptado' as const);
    expect(
      await finishNotice(mail, send, async () => {
        throw new Error('registro');
      }),
    ).toBe('incierto');
    expect(send).toHaveBeenCalledTimes(1);
  });
});
