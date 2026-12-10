import { inject, Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';
import type {
  DeliveryInput,
  PdfBytes,
  OfficialDetails,
  Preparation,
} from '../../../../functions/src/responsiva-document';
import { FIREBASE_FUNCTIONS } from '../../core/firebase/firebase.tokens';
import { catalogReadCallable } from '../../core/firebase/catalog-read-callable';

import type {
  DeliveryConfirmation,
  DocumentState,
} from '../../../../functions/src/responsiva-confirmation';

import type { PersonalPage, PersonalView } from '../../../../functions/src/responsiva-document';
export interface Filters {
  vista?: 'vigentes' | 'cerradas';
  search: string;
  areaId: string;
  categoriaId: string;
  estado?: string;
  desde: string;
  hasta: string;
}
interface Option {
  id: string;
  nombre: string;
}
export interface Pending {
  cierre?: string;
  sustitucion?: boolean;
  estado: DocumentState;
  version: number;
  folio: string;
  id: string;
  fecha: string;
  placa: string;
  activo: string;
  receptor: string;
  campus: string;
  area: string;
}
export interface Detail extends Pending {
  historial?: import('../../../../functions/src/responsiva-confirmation').HistoryEvent[];
  serie: string;
  modelo: string;
  categoria: string;
  marca: string;
  entrega: string;
  confirmacion?: {
    fechaEfectiva: string;
    operadorNombre: string;
    fechaRegistro: string;
    observaciones: string;
  };
}
export interface Results {
  items: Pending[];
  total: number;
  pendientes: number;
  porFirmar: number;
  firmadas: number;
  page: number;
  sinAreas: boolean;
  areas: Option[];
  categorias: Option[];
}

@Injectable({ providedIn: 'root' })
export class ResponsivasGateway {
  private readonly functions = inject(FIREBASE_FUNCTIONS);
  async mine(vista: PersonalView, page: number) {
    return (
      await catalogReadCallable<object, PersonalPage>(
        this.functions,
        'listResponsivas',
      )({ operation: 'listMine', vista, page })
    ).data;
  }
  downloadMine(id: string, folio: string) {
    return this.pdf<PdfBytes>({ operation: 'downloadMine', id, folio });
  }
  async list(filters: Filters, page: number) {
    return (
      await catalogReadCallable<object, Results>(
        this.functions,
        'listResponsivas',
      )({ operation: 'list', ...filters, page })
    ).data;
  }
  private async pdf<T>(data: object) {
    return (
      await httpsCallable<object, T>(this.functions, 'manageResponsivaPdf', { timeout: 100000 })(
        data,
      )
    ).data;
  }
  prepare(id: string) {
    return this.pdf<Preparation>({ operation: 'prepare', id });
  }
  preview(id: string, formulario: DeliveryInput) {
    return this.pdf<PdfBytes & { revisionPrevia: string; datosOficiales: OfficialDetails }>({
      operation: 'preview',
      id,
      formulario,
    });
  }
  issue(id: string, formulario: DeliveryInput, revisionPrevia: string) {
    return this.pdf<{ folio: string }>({ operation: 'issue', id, formulario, revisionPrevia });
  }
  recover(id: string, folio: string) {
    return this.pdf<{ folio: string }>({ operation: 'recover', id, folio });
  }
  confirm(row: Pending, form: DeliveryConfirmation) {
    return this.pdf<{ folio: string }>({
      operation: 'confirmDelivery',
      id: row.id,
      version: row.version,
      folio: row.folio,
      ...form,
    });
  }
  annul(row: Pending, motivo: string) {
    return this.pdf<{ folio: string }>({
      operation: 'annul',
      id: row.id,
      folio: row.folio,
      version: row.version,
      motivo,
    });
  }
  downloadHistory(id: string, emisionId: string) {
    return this.pdf<PdfBytes>({ operation: 'downloadHistory', id, emisionId });
  }
  download(id: string, folio: string) {
    return this.pdf<PdfBytes>({ operation: 'download', id, folio });
  }
  async detail(id: string) {
    return (
      await catalogReadCallable<object, { item: Detail }>(
        this.functions,
        'listResponsivas',
      )({ operation: 'detail', id })
    ).data.item;
  }
}
