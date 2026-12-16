import { visitCanBeAnswered } from './maintenance-hours.js';
import { invitationRoute } from './maintenance-invitation.js';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { deliverMaintenanceMail, gmailSecret } from './maintenance-gmail.js';
import {
  completionForHolder,
  prepareCompletionNotice,
  finishNotice,
  noticeMessage,
  noticeForHolder,
  noticeMode,
  prepareNotice,
  prepareReplyNotice,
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
const invitationId = 'a'.repeat(48);
const context = { assetId: batch + '-E', assetBatch: batch, userBatch: batch, custodyBatch: batch };
const env = { GCLOUD_PROJECT: 'inventario-stg', MANTENIMIENTO_GMAIL_PRUEBA: batch };
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('Avisos de mantenimiento', () => {
  it('MAN-030 uses the real date and general observations only, with a single active institutional recipient', () => {
    const closure = {
      fechaRealizada: '2026-12-14',
      observaciones: '  Equipo listo.\nRevisión completa. ',
      hallazgos: ['Interno'],
      tecnico: 'Personal',
      actividades: [{ observacion: 'Interna' }],
    };
    expect(completionForHolder(closure, pc, recipient, domain)).toEqual({
      to: recipient.correo,
      subject: 'Mantenimiento preventivo concluido',
      html: expect.stringContaining('Equipo listo.<br>Revisión completa.'),
      text: 'Placa: QA-1\nEquipo: Equipo de prueba\nFecha de realización: 14/12/2026\nObservaciones: Equipo listo.\nRevisión completa.',
    });
    const message = completionForHolder({ ...closure, observaciones: '  ' }, pc, recipient, domain);
    expect(prepareCompletionNotice(message, domain, 'simulado')).toEqual({ status: 'simulado' });
    expect(prepareCompletionNotice(message, domain, 'deshabilitado')).toEqual({
      status: 'deshabilitado',
    });
    const test = prepareCompletionNotice(message, domain, 'prueba');
    expect(test).toEqual({
      status: 'procesando',
      mail: {
        to,
        subject: '[Prueba TUP] Mantenimiento preventivo concluido',
        html: expect.stringContaining('Sin observaciones'),
        text: expect.stringContaining('Observaciones: Sin observaciones'),
      },
    });
    for (const address of [
      null,
      { ...recipient, activo: false },
      { activo: true, correo: to + ',otra@' + domain },
    ]) {
      const invalid = completionForHolder(closure, pc, address, domain);
      expect(prepareCompletionNotice(invalid, domain, 'prueba')).toEqual({
        status: address ? 'sin_destinatario' : 'sin_custodio',
      });
    }
  });
  it('MAN-030 MAN-031 isolates the closure batch from every invitation and other visits', () => {
    const key = 'qa-man12-gmail-20261215';
    const testEnv = { ...env, MANTENIMIENTO_GMAIL_PRUEBA: key };
    const c = {
      assetId: key + '-E',
      assetBatch: key,
      userBatch: key,
      custodyBatch: key,
      visitId: key,
      visitBatch: key,
    };
    expect(noticeMode(testEnv, c, 'cierre')).toBe('prueba');
    for (const field of Object.keys(c))
      expect(noticeMode(testEnv, { ...c, [field]: 'otro' }, 'cierre')).toBe('deshabilitado');
    for (const v of [0, 1, 2]) expect(noticeMode(testEnv, c, v)).toBe('deshabilitado');
    expect(noticeMode(env, context, 'cierre')).toBe('deshabilitado');
    expect(noticeMode({ ...testEnv, FUNCTIONS_EMULATOR: 'true' }, c, 'cierre')).toBe('simulado');
    expect(noticeMode({ GCLOUD_PROJECT: 'inventario-stg' }, c, 'cierre')).toBe('simulado');
  });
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
  }, 20000);
  it('MAN-020 describes only the current booking and labels an estimated Cancun interval', () => {
    const first = noticeMessage(input, pc);
    expect(first.subject).toBe('Invitación de mantenimiento · Visita programada');
    for (const field of [pc.placa, pc.nombre, '01/03/2099', 'no tiene una franja'])
      expect(first.text).toContain(field);
    expect(first.text).not.toMatch(/https?:|@|[0-9]{2}:[0-9]{2}/u);
    const next = noticeMessage(
      { ...input, version: 1, visitaId: 'v', fecha: '2099-03-02', franja: '10:00-11:00' },
      pc,
    );
    expect(next.subject).toBe('Invitación de mantenimiento · Visita reprogramada');
    expect(next.text).toContain('02/03/2099');
    expect(next.text).toContain('10:00 – 11:00 (hora de Cancún)');
    expect(next.text).not.toContain('01/03/2099');
  });
  it('MAN-020 excludes inactive, external, malformed and multiple recipients', () => {
    expect(prepareNotice(input, pc, null, domain, 'prueba', invitationId).status).toBe(
      'sin_custodio',
    );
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
      expect(
        prepareNotice(input, pc, { activo: true, correo }, domain, 'prueba', invitationId),
      ).toEqual({
        status: 'sin_destinatario',
      });
    }
    expect(
      prepareNotice(input, pc, { ...recipient, activo: false }, domain, 'prueba', invitationId)
        .status,
    ).toBe('sin_destinatario');
    expect(prepareNotice(input, pc, recipient, domain, 'simulado', invitationId)).toEqual({
      status: 'simulado',
    });
    const result = prepareNotice(input, pc, recipient, domain, 'prueba', invitationId);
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
  it('MAN-024 MAN-041 provides one same-origin, read-only invitation in both formats and prevents a second staging send', () => {
    const key = 'qa-man10-invitation',
      c = { assetId: key + '-E', assetBatch: key, userBatch: key, custodyBatch: key };
    const testEnv = { ...env, MANTENIMIENTO_GMAIL_PRUEBA: key };
    expect(noticeMode(testEnv, c, 0)).toBe('prueba');
    expect(noticeMode(testEnv, c, 1)).toBe('deshabilitado');
    expect(noticeMode(testEnv, { ...c, userBatch: null }, 0)).toBe('deshabilitado');
    const notice = prepareNotice(
      input,
      { ...pc, nombre: '<a href="other">Ejemplo</a>' },
      recipient,
      domain,
      'prueba',
      invitationId,
    );
    if (notice.status !== 'procesando') throw Error('Expected a single invitation');
    const url = 'https://inventario-stg.web.app/mantenimiento/invitacion/' + invitationId;
    expect(notice.mail.to).toBe(to);
    expect(notice.mail.text).toContain(url);
    expect(notice.mail.html).toContain('href="' + url + '"');
    expect(notice.mail.html?.match(/<a /gu)).toHaveLength(1);
    expect(notice.mail.html).toContain('Revisar y responder');
    expect(notice.mail.html).toContain('&lt;a href=&quot;other&quot;&gt;Ejemplo&lt;/a&gt;');
    for (const booking of [input, { ...input, visitaId: 'cita', version: 1 }]) {
      const result = prepareNotice(booking, pc, recipient, domain, 'prueba', invitationId);
      if (result.status !== 'procesando') throw Error('Missing invitation');
      expect(result.mail.subject).toContain('Invitación de mantenimiento');
      for (const part of [result.mail.text, result.mail.html]) {
        expect(part).toContain('Invitación de mantenimiento');
        expect(part).toContain('cambiar el horario, entra al Sistema de Inventario TUP');
        expect(part).toContain('cuenta institucional');
        expect(part).toContain('confirma tu respuesta en el sistema');
        expect(part).toContain(url);
        expect(part).not.toMatch(/acceptInvitation|moveInvitation|\?action=/u);
      }
    }
    expect(invitationRoute('//otro.example')).toBe('/dashboard');
    expect(invitationRoute(invitationId + '?next=/usuarios')).toBe('/dashboard');
  });
  it('MAN-041 MAN-042 limits the reply message to the confirmed visit and excludes private data', () => {
    const visit = {
      placa: pc.placa,
      equipo: pc.nombre,
      fecha: input.fecha,
      hoy: '2098-12-31',
      respuesta: 'aceptada' as const,
      invitacionId: invitationId,
      observaciones: 'privado',
    };
    for (const email of [null, '', 'x@example.org', to + ',otro@' + domain]) {
      expect(prepareReplyNotice(visit, email, domain, 'prueba')).toEqual({
        status: 'sin_destinatario',
      });
    }
    expect(prepareReplyNotice(visit, recipient.correo, domain, 'simulado')).toEqual({
      status: 'simulado',
    });
    const notice = prepareReplyNotice(visit, recipient.correo, domain, 'prueba');
    if (notice.status !== 'procesando') throw Error('Missing confirmation');
    expect(notice.mail.to).toBe(to);
    expect(notice.mail.subject).toContain('Mantenimiento aceptado');
    for (const text of [pc.placa, pc.nombre, '01/03/2099', 'Sin franja'])
      expect(notice.mail.text).toContain(text);
    expect(notice.mail.text).not.toMatch(/privado|@|https?:|invitacionId|2098/u);
    expect(notice.mail.text).not.toContain(invitationId);
    expect(
      prepareReplyNotice({ ...visit, franja: '10:00-11:00' }, recipient.correo, domain, 'prueba'),
    ).toMatchObject({ mail: { text: expect.stringContaining('10:00 – 11:00 (hora de Cancún)') } });
  });
  it('MAN-041 MAN-042 separates institutional invitations, replies and the two approved QA sends', async () => {
    const institutional = {
      GCLOUD_PROJECT: 'inventario-stg',
      MANTENIMIENTO_GMAIL_INSTITUCIONAL: 'invitaciones',
    };
    const normal = {
      assetId: 'equipo',
      userBatch: undefined,
      custodyBatch: undefined,
      assetBatch: undefined,
    };
    for (const event of [0, 1, 3, 'aceptada', 'cambiada'] as const) {
      expect(noticeMode(institutional, normal, event)).toBe('institucional');
      expect(noticeMode(institutional, context, event)).toBe('simulado');
      expect(noticeMode({ ...institutional, FUNCTIONS_EMULATOR: 'true' }, normal, event)).toBe(
        'simulado',
      );
      expect(noticeMode({ ...institutional, GCLOUD_PROJECT: 'otro' }, normal, event)).toBe(
        'deshabilitado',
      );
      expect(noticeMode({ GCLOUD_PROJECT: 'inventario-stg' }, normal, event)).toBe('simulado');
    }
    expect(noticeMode(institutional, normal, 'cierre')).toBe('simulado');
    const key = 'qa-man-respuesta-20261216',
      trial = { ...institutional, MANTENIMIENTO_GMAIL_PRUEBA: key };
    const qa = {
      ...normal,
      assetId: key + '-E',
      assetBatch: key,
      custodyBatch: key,
      ownBooking: true,
    };
    for (const event of [0, 'aceptada'] as const) {
      expect(noticeMode(trial, qa, event)).toBe('prueba');
      for (const field of ['assetId', 'assetBatch', 'custodyBatch', 'ownBooking'])
        expect(noticeMode(trial, { ...qa, [field]: undefined }, event)).toBe('deshabilitado');
    }
    for (const event of [1, 'cambiada', 'cierre'] as const)
      expect(noticeMode(trial, qa, event)).toBe('deshabilitado');
    const invitation = prepareNotice(input, pc, recipient, domain, 'institucional', invitationId);
    if (invitation.status !== 'procesando') throw Error('Missing invitation');
    expect(invitation.mail.to).toBe(recipient.correo);
    expect(invitation.mail.subject).toBe('Invitación de mantenimiento · Visita programada');
    const scheduler = 'sistemas@' + domain;
    const visit = {
      placa: pc.placa,
      equipo: pc.nombre,
      fecha: input.fecha,
      hoy: '2098-12-31',
      respuesta: 'cambiada' as const,
      franja: '09:00-10:00',
    };
    const changed = prepareReplyNotice(visit, scheduler, domain, 'institucional', {
      fecha: '2099-02-28',
      franja: '16:00-17:00',
    });
    if (changed.status !== 'procesando') throw Error('Missing update');
    expect(changed.mail.to).toBe(scheduler);
    expect(changed.mail.subject).toBe('Cambio de horario de mantenimiento confirmado');
    expect(changed.mail.text).toContain(
      'Cita anterior: 28/02/2099 · 16:00 – 17:00 (hora de Cancún)',
    );
    expect(changed.mail.text).toContain(
      'Nueva cita confirmada: 01/03/2099 · 09:00 – 10:00 (hora de Cancún)',
    );
    expect(changed.mail.text).not.toMatch(/@|https?:/u);
    const accepted = prepareReplyNotice(
      { ...visit, respuesta: 'aceptada' },
      scheduler,
      domain,
      'institucional',
    );
    if (accepted.status !== 'procesando') throw Error('Missing acceptance');
    expect(accepted.mail.to).toBe(scheduler);
    expect(accepted.mail.text).not.toContain('Cita anterior');
    for (const [name, value] of Object.entries(institutional)) vi.stubEnv(name, value);
    vi.stubEnv('FUNCTIONS_EMULATOR', 'false');
    vi.stubEnv('MANTENIMIENTO_GMAIL_PRUEBA', undefined);
    vi.stubEnv(gmailSecret, 'ficticia');
    for (const mail of [invitation.mail, accepted.mail, changed.mail]) {
      smtp.sendMail.mockResolvedValueOnce({ accepted: [mail.to] });
      expect(await deliverMaintenanceMail(mail)).toBe('aceptado');
      expect(smtp.sendMail).toHaveBeenLastCalledWith({ ...mail, from: to });
    }
    for (const other of ['personal@example.org', scheduler + ',' + to, scheduler + '\nBcc: ' + to])
      expect(await deliverMaintenanceMail({ ...changed.mail, to: other })).toBe('deshabilitado');
    vi.stubEnv('MANTENIMIENTO_GMAIL_PRUEBA', key);
    expect(await deliverMaintenanceMail(changed.mail)).toBe('deshabilitado');
    vi.stubEnv('MANTENIMIENTO_GMAIL_PRUEBA', undefined);
    vi.stubEnv('GCLOUD_PROJECT', 'otro');
    expect(await deliverMaintenanceMail(accepted.mail)).toBe('deshabilitado');
    expect(smtp.sendMail).toHaveBeenCalledTimes(3);
  });
  it('MAN-025 expires at the start of the interval or at local midnight when only a date exists', () => {
    const now = new Date('2026-12-16T04:00:00Z'),
      today = '2026-12-15';
    expect(visitCanBeAnswered(today, undefined, today, now)).toBe(true);
    expect(visitCanBeAnswered('2026-12-14', undefined, today, now)).toBe(false);
    expect(visitCanBeAnswered(today, '23:00-23:30', today, now)).toBe(false);
    expect(visitCanBeAnswered(today, '23:01-23:45', today, now)).toBe(true);
  });
  it('MAN-021 MAN-031 sends only to the test mailbox and never retries rejected or uncertain responses', async () => {
    const mail = { to, ...noticeMessage(input, pc) };
    for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
    vi.stubEnv('FUNCTIONS_EMULATOR', 'false');
    vi.stubEnv(gmailSecret, '');
    expect(await deliverMaintenanceMail(mail)).toBe('deshabilitado');
    vi.stubEnv(gmailSecret, 'ficticia');
    expect(await deliverMaintenanceMail({ ...mail, to: recipient.correo })).toBe('deshabilitado');
    expect(smtp.sendMail).not.toHaveBeenCalled();
    const record = vi.fn(async () => {});
    smtp.sendMail
      .mockResolvedValueOnce({ accepted: [to] })
      .mockRejectedValueOnce({ responseCode: 550 })
      .mockRejectedValueOnce(new Error('timeout'));
    for (const status of ['aceptado', 'fallido', 'incierto']) {
      expect(await finishNotice(mail, deliverMaintenanceMail, record)).toBe(status);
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

describe('MAN-045 institutional mail layout and delivery', () => {
  it('MAN-045 renders five equivalent, safe HTML messages with a single invitation action', async () => {
    const asset = { placa: 'QA & <Z>', nombre: 'PC <img src="x"> "A"' },
      confirmed = {
        placa: asset.placa,
        equipo: asset.nombre,
        fecha: input.fecha,
        franja: '10:00-11:00',
        hoy: '2098-03-01',
        respuesta: 'aceptada' as const,
      },
      closed = {
        fechaRealizada: input.fecha,
        observaciones: 'Listo.\n<script>alert(1)</script> & café',
        tecnico: 'INTERNO',
        hallazgos: ['INTERNO'],
      };
    const notices = [
      prepareNotice(input, asset, recipient, domain, 'institucional', invitationId),
      prepareNotice(
        { ...input, visitaId: 'v', version: 1, franja: confirmed.franja },
        asset,
        recipient,
        domain,
        'institucional',
        invitationId,
      ),
      prepareReplyNotice(confirmed, to, domain, 'institucional'),
      prepareReplyNotice({ ...confirmed, respuesta: 'cambiada' }, to, domain, 'institucional', {
        fecha: '2099-02-28',
        franja: '13:00-14:00',
      }),
      prepareCompletionNotice(
        completionForHolder(closed, asset, recipient, domain),
        domain,
        'institucional',
      ),
    ];
    const { createTransport } = await vi.importActual<typeof import('nodemailer')>('nodemailer');
    const stream = createTransport({ streamTransport: true, buffer: true });
    for (const [i, result] of notices.entries()) {
      if (result.status !== 'procesando') throw Error('Missing notice');
      const mail = result.mail,
        html = mail.html ?? '';
      expect(mail.to).toBe(i === 2 || i === 3 ? to : recipient.correo);
      expect(html).toContain('Coordinación de Sistemas');
      expect(html).toContain('QA &amp; &lt;Z&gt;');
      expect(html).toContain('01/03/2099');
      expect(html).toContain('viewport');
      expect(html).not.toMatch(/INTERNO|<img|<script|<iframe|<form|@tecplayacar|url\(/iu);
      expect(mail.text).toContain(asset.placa);
      expect(mail.text).toContain('01/03/2099');
      expect(mail.text).not.toContain('INTERNO');
      expect(html.match(/href=/gu) ?? []).toHaveLength(i < 2 ? 1 : 0);
      expect(html.includes(invitationId)).toBe(i < 2);
      if (i === 0) expect(html).toContain('Sin franja horaria definida');
      if (i === 1) expect(html).toContain('Visita reprogramada');
      if (i === 3)
        for (const v of [
          'Cita anterior',
          'Nueva cita confirmada',
          '28/02/2099',
          '13:00 – 14:00',
          '10:00 – 11:00',
        ])
          expect(html).toContain(v);
      if (i === 4)
        expect(html).toContain('Listo.<br>&lt;script&gt;alert(1)&lt;/script&gt; &amp; café');
      const mime = await stream.sendMail({ ...mail, from: to });
      expect(mime.envelope.to).toEqual([mail.to]);
      const source = mime.message.toString();
      for (const v of ['multipart/alternative', 'text/plain', 'text/html'])
        expect(source).toContain(v);
      expect(source).not.toMatch(/^Bcc:|^Cc:|Content-Disposition: attachment/imu);
    }
  }, 20000);
  it('MAN-045 enables completion independently and isolates the three test messages', async () => {
    const live = {
      GCLOUD_PROJECT: 'inventario-stg',
      MANTENIMIENTO_GMAIL_INSTITUCIONAL: 'invitaciones',
      MANTENIMIENTO_GMAIL_CONCLUSION: 'activo',
    };
    const normal = {
      assetId: 'pc',
      assetBatch: undefined,
      userBatch: undefined,
      custodyBatch: undefined,
    };
    expect(noticeMode(live, normal, 'cierre')).toBe('institucional');
    for (const field of ['MANTENIMIENTO_GMAIL_CONCLUSION', 'MANTENIMIENTO_GMAIL_INSTITUCIONAL'])
      expect(noticeMode({ ...live, [field]: '' }, normal, 'cierre')).toBe('simulado');
    expect(noticeMode({ ...live, FUNCTIONS_EMULATOR: 'true' }, normal, 'cierre')).toBe('simulado');
    expect(noticeMode({ ...live, GCLOUD_PROJECT: 'otro' }, normal, 'cierre')).toBe('deshabilitado');
    const key = 'qa-man-html-test',
      trial = { ...live, MANTENIMIENTO_GMAIL_MUESTRA: key };
    const qa = {
      ...normal,
      assetId: key + '-E',
      assetBatch: key,
      custodyBatch: key,
      ownBooking: true,
    };
    for (const action of [0, 'aceptada', 'cierre'] as const) {
      expect(noticeMode(trial, qa, action)).toBe('prueba');
      expect(noticeMode(trial, normal, action)).toBe('institucional');
      expect(noticeMode(live, qa, action)).toBe('simulado');
      for (const field of ['assetId', 'assetBatch', 'custodyBatch', 'ownBooking'])
        expect(noticeMode(trial, { ...qa, [field]: undefined }, action)).toBe('simulado');
    }
    for (const action of [1, 'cambiada'] as const)
      expect(noticeMode(trial, qa, action)).toBe('simulado');
    const result = prepareCompletionNotice(
      completionForHolder(
        { fechaRealizada: input.fecha, observaciones: '' },
        pc,
        recipient,
        domain,
      ),
      domain,
      noticeMode(live, normal, 'cierre'),
    );
    if (result.status !== 'procesando') throw Error('Missing completion');
    for (const [key, value] of Object.entries(live)) vi.stubEnv(key, value);
    vi.stubEnv('FUNCTIONS_EMULATOR', 'false');
    vi.stubEnv('MANTENIMIENTO_GMAIL_PRUEBA', undefined);
    vi.stubEnv(gmailSecret, 'ficticia');
    smtp.sendMail.mockResolvedValueOnce({ accepted: [recipient.correo] });
    expect(await deliverMaintenanceMail(result.mail)).toBe('aceptado');
    expect(smtp.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: recipient.correo,
        html: expect.stringContaining('Sin observaciones'),
      }),
    );
  });
});
