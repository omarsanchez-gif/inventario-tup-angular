import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import type {
  PersonalItem,
  PersonalPage,
  PersonalView,
} from '../../../../functions/src/responsiva-document';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SessionScope } from '../../core/auth/session-scope';
import { ResponsivasGateway } from '../responsivas/responsivas.gateway';

@Injectable()
export class PersonalFacade {
  private readonly auth = inject(AuthFacade);
  private readonly session = inject(SessionScope);
  private readonly gateway = inject(ResponsivasGateway);
  private readonly document = inject(DOCUMENT);
  private readonly uid = computed(() =>
    this.auth.can('misResponsivas', 'ver') ? this.auth.user()?.uid : null,
  );
  readonly view = signal<PersonalView>('vigentes');
  readonly result = signal<PersonalPage | null>(null);
  readonly loading = signal(false);
  readonly downloading = signal('');
  readonly error = signal('');
  readonly notice = signal('');
  private sequence = 0;
  constructor() {
    const destroy = inject(DestroyRef);
    destroy.onDestroy(this.session.registerInvalidationListener(() => this.clear()));
    destroy.onDestroy(
      this.session.registerCapabilityListener('misResponsivas', (change) => {
        if (change.action === 'ver' && !change.allowed) this.clear();
      }),
    );
    destroy.onDestroy(() => this.clear());
    effect(() => {
      const uid = this.uid();
      untracked(() => {
        this.clear();
        this.view.set('vigentes');
        if (uid) void this.list();
      });
    });
  }
  private clear() {
    this.sequence++;
    this.result.set(null);
    this.error.set('');
    this.notice.set('');
    this.downloading.set('');
    this.loading.set(false);
  }
  private request() {
    const n = ++this.sequence,
      uid = this.uid(),
      cap = this.session.captureCapability('misResponsivas', 'ver');
    return () =>
      !!uid && uid === this.uid() && n === this.sequence && this.session.isCapabilityCurrent(cap);
  }
  select(view: PersonalView) {
    if (view === this.view()) return;
    this.view.set(view);
    void this.list();
  }
  refresh() {
    if (!this.downloading()) void this.list(this.result()?.page ?? 1);
  }
  async list(page = 1) {
    this.clear();
    if (!this.uid()) return;
    const current = this.request();
    this.loading.set(true);
    try {
      const data = await this.gateway.mine(this.view(), page);
      if (current()) this.result.set(data);
    } catch (e) {
      if (current()) {
        this.error.set('No se pudieron consultar sus responsivas.');
        await this.auth.revalidatePermissionDenial(e);
      }
    } finally {
      if (current()) this.loading.set(false);
    }
  }
  async download(row: PersonalItem) {
    if (
      row.estado === 'anulada' ||
      !this.uid() ||
      this.downloading() ||
      !this.result()?.items.some((r) => r.id === row.id)
    )
      return;
    const current = this.request();
    this.downloading.set(row.id);
    this.error.set('');
    this.notice.set('');
    try {
      const file = await this.gateway.downloadMine(row.id, row.folio);
      if (!current()) return;
      const bytes = Uint8Array.from(atob(file.pdf), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      try {
        const anchor = this.document.createElement('a');
        anchor.href = url;
        anchor.download = file.nombre;
        anchor.click();
        this.notice.set('Descarga iniciada para ' + row.folio + '.');
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (e) {
      if (current()) {
        this.error.set('No se pudo descargar el original. Actualice la lista y vuelva a intentar.');
        await this.auth.revalidatePermissionDenial(e);
      }
    } finally {
      if (current()) this.downloading.set('');
    }
  }
}
