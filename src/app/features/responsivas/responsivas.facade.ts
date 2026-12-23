import { DOCUMENT } from '@angular/common';
import type {
  DeliveryInput,
  PdfBytes,
  Preparation,
} from '../../../../functions/src/responsiva-document';
import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import {
  ResponsivasGateway,
  type Detail,
  type Filters,
  type Results,
  type Pending,
} from './responsivas.gateway';

import {
  deliveryDay,
  validConfirmation,
  type DeliveryConfirmation,
} from '../../../../functions/src/responsiva-confirmation';

const emptyConfirmation = (): DeliveryConfirmation => ({
  firmas: false,
  entrega: false,
  fechaEfectiva: '',
  observaciones: '',
});
const empty: Filters = { search: '', areaId: '', categoriaId: '', desde: '', hasta: '' };

@Injectable()
export class ResponsivasFacade {
  private readonly gateway = inject(ResponsivasGateway);
  private readonly auth = inject(AuthFacade);
  private readonly session = inject(SessionScope);
  private readonly scope = computed(() => {
    const user = this.auth.user();
    return user && this.auth.can('responsivas', 'ver')
      ? JSON.stringify([
          user.uid,
          user.rol,
          user.areaIds,
          this.auth.can('responsivas', 'generar'),
          this.canConfirm(),
          this.canAnnul(),
        ])
      : '';
  });
  private readonly document = inject(DOCUMENT);
  readonly canGenerate = computed(() => this.auth.can('responsivas', 'generar'));
  readonly canConfirm = computed(() => this.auth.can('responsivas', 'confirmarEntrega'));
  readonly canAnnul = computed(() => this.auth.can('responsivas', 'anular'));
  readonly annulling = signal<Pending | null>(null);
  readonly reason = signal('');
  readonly confirming = signal<Pending | null>(null);
  readonly confirmation = signal(emptyConfirmation());
  readonly today = () => deliveryDay(new Date());
  readonly ready = computed(() => {
    const row = this.confirming();
    return (
      !!row && this.canConfirm() && validConfirmation(this.confirmation(), row.fecha, this.today())
    );
  });
  readonly activePdf = signal<Pending | null>(null);
  readonly preparation = signal<Preparation | null>(null);
  readonly form = signal<DeliveryInput | null>(null);
  readonly hasAccessories = computed(() => !!this.form()?.accesorios.trim());
  readonly accessoriesTouched = signal(false);
  readonly showAccessoriesError = computed(
    () => this.accessoriesTouched() && !this.hasAccessories(),
  );
  readonly previewUrl = signal('');
  private revision = '';
  readonly processing = signal(false);
  readonly pdfError = signal('');
  readonly notice = signal('');
  private sequence = 0;
  private timer?: ReturnType<typeof setTimeout>;
  readonly filters = signal(empty);
  readonly results = signal<Results | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly selected = signal('');
  readonly detail = signal<Detail | null>(null);
  readonly detailError = signal(false);
  readonly filtered = computed(() => Object.values(this.filters()).some(Boolean));

  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.session.registerInvalidationListener(() => this.clear()));
    destroy.onDestroy(
      this.session.registerCapabilityListener('responsivas', (change) => {
        if (
          (change.action === 'ver' ||
            change.action === 'generar' ||
            change.action === 'confirmarEntrega' ||
            change.action === 'anular') &&
          !change.allowed
        )
          this.clear();
      }),
    );
    destroy.onDestroy(() => this.clear());
    effect(() => {
      const scope = this.scope();
      untracked(() => {
        this.clear();
        if (scope) void this.list();
      });
    });
  }
  private clear() {
    this.close();
    this.notice.set('');
    this.filters.set(empty);
    this.loading.set(false);
    this.error.set('');
    this.results.set(null);
  }
  close() {
    clearTimeout(this.timer);
    this.sequence++;
    this.selected.set('');
    this.detail.set(null);
    this.detailError.set(false);
    this.discardPreview();
    this.activePdf.set(null);
    this.annulling.set(null);
    this.reason.set('');
    this.confirming.set(null);
    this.confirmation.set(emptyConfirmation());
    this.preparation.set(null);
    this.form.set(null);
    this.accessoriesTouched.set(false);
    this.pdfError.set('');
    this.processing.set(false);
  }
  private currentRequest() {
    const id = ++this.sequence;
    const scope = this.scope();
    const context = this.session.captureCapability('responsivas', 'ver');
    return () =>
      id === this.sequence &&
      !!scope &&
      this.scope() === scope &&
      this.session.isCapabilityCurrent(context);
  }
  change(filter: Partial<Filters>, debounce = false) {
    this.close();
    this.filters.update((f) => ({ ...f, ...filter }));
    if (debounce) {
      this.loading.set(true);
      this.error.set('');
      this.timer = setTimeout(() => void this.list(), 300);
    } else void this.list();
  }
  reset() {
    this.filters.set(empty);
    this.change({});
  }
  refresh() {
    if (
      !this.scope() ||
      this.loading() ||
      this.activePdf() ||
      this.annulling() ||
      this.confirming() ||
      this.processing()
    )
      return;
    if (this.selected()) void this.open(this.selected());
    else void this.list(this.results()?.page ?? 1);
  }
  async list(page = 1) {
    this.close();
    if (!this.scope()) return;
    const filters = this.filters();
    if (filters.desde && filters.hasta && filters.desde > filters.hasta) {
      this.error.set('La fecha inicial debe ser anterior o igual a la final.');
      this.loading.set(false);
      return;
    }
    const current = this.currentRequest();
    this.loading.set(true);
    this.error.set('');
    try {
      const result = await this.gateway.list(filters, page);
      if (current()) this.results.set(result);
    } catch (error) {
      if (current()) {
        this.results.set(null);
        this.error.set('No se pudieron consultar las responsivas.');
        await this.auth.revalidatePermissionDenial(error);
      }
    } finally {
      if (current()) this.loading.set(false);
    }
  }
  private discardPreview() {
    const url = this.previewUrl();
    if (url) URL.revokeObjectURL(url);
    this.previewUrl.set('');
    this.revision = '';
  }
  private pdfUrl(file: PdfBytes) {
    const data = Uint8Array.from(atob(file.pdf), (c) => c.charCodeAt(0));
    return URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
  }
  private async work(task: (current: () => boolean) => Promise<void>) {
    if (this.processing() || !this.scope()) return;
    const current = this.currentRequest();
    this.processing.set(true);
    this.pdfError.set('');
    try {
      await task(current);
    } catch (err) {
      if (current()) {
        const e = err as { code?: string; message?: string };
        if (e.code === 'functions/failed-precondition') this.discardPreview();
        this.pdfError.set(
          e.code?.startsWith('functions/') && e.code !== 'functions/internal'
            ? (e.message ?? 'Error de emisión.')
            : 'No se pudo completar la operación. Actualice la lista y vuelva a intentar.',
        );
        await this.auth.revalidatePermissionDenial(err);
      }
    } finally {
      if (current()) this.processing.set(false);
    }
  }
  async start(row: Pending) {
    this.close();
    this.notice.set('');
    this.activePdf.set(row);
    if (row.folio) return;
    await this.work(async (current) => {
      const result = await this.gateway.prepare(row.id);
      if (current()) {
        this.preparation.set(result);
        this.form.set(result.formulario);
      }
    });
  }
  patch(values: Partial<DeliveryInput>) {
    if (this.processing()) return;
    this.discardPreview();
    this.pdfError.set('');
    this.form.update((f) => (f ? { ...f, ...values } : null));
  }
  async preview() {
    const form = this.form(),
      row = this.activePdf();
    if (!form || !row || !this.canGenerate() || !this.hasAccessories()) return;
    this.discardPreview();
    await this.work(async (current) => {
      const result = await this.gateway.preview(row.id, form);
      if (current()) {
        this.preparation.set({ ...result.datosOficiales, formulario: form });
        this.revision = result.revisionPrevia;
        this.previewUrl.set(this.pdfUrl(result));
      }
    });
  }
  async issue() {
    const row = this.activePdf(),
      form = this.form();
    if (
      !row ||
      !this.canGenerate() ||
      (!row.folio && (!form || !this.hasAccessories() || !this.revision))
    )
      return;
    await this.work(async (current) => {
      const result = row.folio
        ? await this.gateway.recover(row.id, row.folio)
        : await this.gateway.issue(row.id, form!, this.revision);
      if (current()) {
        this.notice.set(
          'Responsiva ' + result.folio + ' generada. Puede descargar el PDF original.',
        );
        await this.list(this.results()?.page);
      }
    });
  }
  startConfirmation(row: Pending) {
    if (!this.canConfirm() || row.estado !== 'por_firmar') return;
    this.close();
    this.notice.set('');
    this.confirming.set(row);
  }
  patchConfirmation(values: Partial<DeliveryConfirmation>) {
    if (!this.processing()) this.confirmation.update((form) => ({ ...form, ...values }));
  }
  async confirmDelivery() {
    const row = this.confirming(),
      form = this.confirmation();
    if (!row || !this.ready()) return;
    await this.work(async (current) => {
      const result = await this.gateway.confirm(row, form);
      if (current()) {
        let message = 'Firma y entrega confirmadas para ' + result.folio + '.';
        switch (result.avisoCorreo) {
          case 'aceptado':
            message += ' El servicio de correo aceptó el aviso al receptor.';
            break;
          case 'sin_destinatario':
            message +=
              ' No se envió el aviso. Revise el perfil y el correo institucional del receptor.';
            break;
          case 'incierto':
            message += ' No se pudo verificar el envío del aviso.';
            break;
          case 'deshabilitado':
          case 'fallido':
            message += ' No se pudo enviar el aviso al receptor.';
            break;
          case 'simulado':
            message += ' Envío de prueba simulado.';
        }
        this.notice.set(message);
        await this.list(this.results()?.page);
      }
    });
  }
  startAnnul(row: Pending) {
    if (!this.canAnnul() || !['por_firmar', 'firmada_entregada'].includes(row.estado)) return;
    this.close();
    this.notice.set('');
    this.annulling.set(row);
  }
  async annul() {
    const row = this.annulling(),
      motivo = this.reason().trim();
    if (!row || !motivo || !this.canAnnul()) return;
    await this.work(async (current) => {
      await this.gateway.annul(row, motivo);
      if (current()) {
        this.notice.set('Folio ' + row.folio + ' anulado.');
        await this.list(this.results()?.page);
      }
    });
  }
  async download(row: Pending, historical?: { id: string; folio: string }) {
    this.close();
    this.notice.set('');
    await this.work(async (current) => {
      const file = historical
        ? await this.gateway.downloadHistory(row.id, historical.id)
        : await this.gateway.download(row.id, row.folio);
      if (!current()) return;
      const url = this.pdfUrl(file),
        anchor = this.document.createElement('a');
      anchor.href = url;
      anchor.download = file.nombre;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.notice.set('Descarga iniciada para ' + (historical?.folio ?? row.folio) + '.');
    });
  }
  async open(id: string) {
    if (!this.scope()) return;
    this.selected.set(id);
    this.detail.set(null);
    this.detailError.set(false);
    const current = this.currentRequest();
    try {
      const detail = await this.gateway.detail(id);
      if (current()) this.detail.set(detail);
    } catch (error) {
      if (current()) {
        this.detailError.set(true);
        await this.auth.revalidatePermissionDenial(error);
      }
    }
  }
}
