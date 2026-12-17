import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  deliverInstitutionalMail,
  finishNotice,
  gmailSecret,
  sender,
} from './institutional-mail.js';
import { prepareDeliveryNotice } from './responsiva-notification.js';

const smtp = vi.hoisted(() => ({ sendMail: vi.fn(), close: vi.fn() }));
vi.mock('nodemailer', () => ({ createTransport: vi.fn(() => smtp) }));
const env = { GCLOUD_PROJECT: 'inventario-stg', RESPONSIVAS_GMAIL_ENTREGA: 'activo' };
const ctx = {
  id: '1'.repeat(64),
  folio: 'TUP-SIS-240',
  email: 'Persona@tecplayacar.edu.mx',
  active: true,
  canRead: true,
  self: false,
  batch: undefined,
  relatedBatches: [undefined, undefined, undefined],
  syntheticUser: false,
};
const prepare = (patch: Partial<Parameters<typeof prepareDeliveryNotice>[1]> = {}) =>
  prepareDeliveryNotice(env, { ...ctx, ...patch });
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe('RESP-037 aviso al confirmar la firma y entrega', () => {
  it('usa el correo institucional, un enlace fijo sin identidad y el folio escapado', () => {
    const notice = prepare({ folio: 'QA<test>&"' });
    if (notice.status !== 'procesando') throw Error('Se esperaba un aviso');
    const msg = notice.mail;
    expect(msg.to).toBe('persona@tecplayacar.edu.mx');
    expect(Object.keys(msg).sort()).toEqual(['html', 'subject', 'text', 'to']);
    const url = 'https://inventario-stg.web.app/responsivas/mis-responsivas';
    expect(msg.text).toContain(url);
    expect(msg.html).toContain('href="' + url + '"');
    expect(msg.html).toContain('QA&lt;test&gt;&amp;&quot;');
    expect(msg.html).toContain('Firmada y entregada');
    expect(msg.html).not.toMatch(/<test>|storage|\.pdf|observaciones|<img|persona@/iu);
    const limited = prepare({ canRead: false });
    expect(limited.status === 'procesando' && limited.mail.text).toContain('solicita acceso');
    expect(limited.status === 'procesando' && limited.mail.html).not.toContain('href=');
  });
  it('evita direcciones externas, inactivas o múltiples y simula fuera del canal autorizado', () => {
    for (const email of [
      undefined,
      '',
      'a@otro.test',
      'a@tecplayacar.edu.mx,b@tecplayacar.edu.mx',
      'a\nb@tecplayacar.edu.mx',
    ]) {
      expect(prepare({ email })).toEqual({ status: 'sin_destinatario' });
    }
    expect(prepare({ active: false })).toEqual({ status: 'sin_destinatario' });
    expect(prepareDeliveryNotice({ ...env, FUNCTIONS_EMULATOR: 'true' }, ctx)).toEqual({
      status: 'simulado',
    });
    expect(prepareDeliveryNotice({ GCLOUD_PROJECT: 'inventario-stg' }, ctx)).toEqual({
      status: 'simulado',
    });
    expect(prepareDeliveryNotice({ ...env, GCLOUD_PROJECT: 'otro' }, ctx)).toEqual({
      status: 'deshabilitado',
    });
    expect(prepare({ syntheticUser: true })).toEqual({ status: 'simulado' });
    expect(prepare({ relatedBatches: ['lote'] })).toEqual({ status: 'simulado' });
  });
  it('restringe la muestra al expediente, lote, titular y casilla de prueba', () => {
    const batch = '01234567-abcd-4321-8abc-111111111111';
    const fixture = {
      ...ctx,
      folio: 'QA-R3-01234567-V',
      batch,
      relatedBatches: [batch, batch, batch],
      self: true,
    };
    const testEnv = { ...env, RESPONSIVAS_GMAIL_MUESTRA: ctx.id };
    expect(prepareDeliveryNotice(testEnv, fixture)).toMatchObject({
      status: 'procesando',
      mail: { to: sender },
    });
    expect(prepareDeliveryNotice(env, fixture)).toEqual({ status: 'simulado' });
    for (const patch of [
      { self: false },
      { id: '2'.repeat(64) },
      { folio: 'QA-R3-otro' },
      { relatedBatches: [batch, null, batch] },
    ]) {
      expect(prepareDeliveryNotice(testEnv, { ...fixture, ...patch })).toEqual({
        status: 'simulado',
      });
    }
  });
  it('registra aceptación, fallo o incertidumbre sin segundo intento SMTP', async () => {
    const notice = prepare();
    if (notice.status !== 'procesando') throw Error('Se esperaba un aviso');
    vi.stubEnv('GCLOUD_PROJECT', 'inventario-stg');
    vi.stubEnv('FUNCTIONS_EMULATOR', 'false');
    vi.stubEnv(gmailSecret, 'prueba-local');
    const record = vi.fn(async () => {});
    smtp.sendMail
      .mockResolvedValueOnce({ accepted: [notice.mail.to] })
      .mockRejectedValueOnce({ responseCode: 550 })
      .mockRejectedValueOnce(new Error('timeout'));
    for (const status of ['aceptado', 'fallido', 'incierto']) {
      expect(await finishNotice(notice.mail, deliverInstitutionalMail, record)).toBe(status);
      expect(record).toHaveBeenLastCalledWith(status);
    }
    expect(smtp.sendMail).toHaveBeenCalledTimes(3);
    expect(smtp.sendMail).toHaveBeenCalledWith({ ...notice.mail, from: sender });
    const send = vi.fn(async () => 'aceptado' as const);
    expect(
      await finishNotice(notice.mail, send, async () => {
        throw Error('registro');
      }),
    ).toBe('incierto');
    expect(send).toHaveBeenCalledTimes(1);
  });
});
