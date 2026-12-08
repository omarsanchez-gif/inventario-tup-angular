import { inject, Injectable } from '@angular/core';
import { FIREBASE_FUNCTIONS } from '../../core/firebase/firebase.tokens';
import { catalogReadCallable } from '../../core/firebase/catalog-read-callable';

export interface Filters {
  search: string;
  areaId: string;
  categoriaId: string;
  desde: string;
  hasta: string;
}
interface Option {
  id: string;
  nombre: string;
}
interface Pending {
  id: string;
  fecha: string;
  placa: string;
  activo: string;
  receptor: string;
  campus: string;
  area: string;
}
export interface Detail extends Pending {
  serie: string;
  modelo: string;
  categoria: string;
  marca: string;
  entrega: string;
}
export interface Results {
  items: Pending[];
  total: number;
  page: number;
  sinAreas: boolean;
  areas: Option[];
  categorias: Option[];
}

@Injectable({ providedIn: 'root' })
export class ResponsivasGateway {
  private readonly functions = inject(FIREBASE_FUNCTIONS);
  async list(filters: Filters, page: number) {
    return (
      await catalogReadCallable<object, Results>(
        this.functions,
        'listResponsivas',
      )({ operation: 'list', ...filters, page })
    ).data;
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
