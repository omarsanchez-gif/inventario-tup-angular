import { httpsCallable } from 'firebase/functions';
import { inject, Injectable } from '@angular/core';
import { FIREBASE_FUNCTIONS } from '../../core/firebase/firebase.tokens';
import { catalogReadCallable, stagingCallable } from '../../core/firebase/catalog-read-callable';

export const inventoryPageSize = 10;
export type InventoryView = 'activo' | 'historico';
export type Cursor = readonly [string, string, string];
export interface InventoryItem {
  responsiva?:
    'No requiere' | 'Pendiente' | 'Por revisar' | 'Por firmar y entregar' | 'Firmada y entregada';
  id: string;
  placa: string | null;
  nombre: string | null;
  estado: string | null;
  asignado: boolean | null;
  area: string | null;
  campus: string | null;
  modelo: string | null;
  tieneImagen: boolean;
  imagenClave?: string;
  version: number;
  tipoEstado: string;
  custodiaId: string | null;
  responsableNombre: string | null;
}
export interface CustodyEntry {
  procedencia?: 'historica' | 'tup';
  tipoDestino?: 'area' | 'persona';
  anterior?: string | null;
  salida?: 'vigente' | 'devuelta' | 'transferida' | 'revision';
  id: string;
  nombre: string;
  entrega: string | null;
  incorporacion?: string | null;
  devolucion: string | null;
  operadorEntrega: string | null;
  operadorDevolucion: string | null;
}
export interface CustodyImpact {
  token: string;
  review: boolean;
  canReview: boolean;
  fecha?: string;
  franja?: string | null;
}
export interface Recipient {
  id: string;
  nombre: string;
  correo?: string;
  campus?: string;
  revisionDestino?: string;
}
export interface InventoryDetail extends InventoryItem {
  historial: readonly CustodyEntry[];
  elegibleMantenimiento?: boolean | null;
  categoria: string | null;
  fabricante: string | null;
  numeroSerie: string | null;
  notas: string | null;
  precioCompra: number | null;
  fechaCompra: string | null;
  fechaVerificacion: string | null;
}
export type InventoryChoices = Record<
  'categorias' | 'fabricantes',
  readonly { id: string; nombre: string }[]
>;
export interface InventoryFilter {
  campusId?: string;
  categoriaId?: string;
  fabricanteId?: string;
  estado?: string;
  condicion?: string;
  includeFilters?: true;
  soloMantenimiento?: true;
  view: InventoryView;
  search: string;
  areaId?: string;
}
export interface InventoryPageResult {
  options?: InventoryChoices;
  areas?: readonly AreaOption[];
  items: readonly InventoryItem[];
  total: number;
  next: Cursor | null;
  sinAreas: boolean;
}
export interface AreaOption {
  campusId?: string;
  id: string;
  nombre: string;
  campus: string;
}
export interface AssetDraft {
  placa?: string;
  solicitudId?: string;
  nombre: string;
  areaId: string;
  modeloId: string;
  estado: string;
  numeroSerie: string;
  notas: string;
  precioCompra: number | null;
  fechaCompra: string;
  fechaVerificacion: string;
}
export interface AssetCreateCatalogs {
  placaAutomatica: boolean;
  areas: readonly AreaOption[];
  next?: readonly string[] | null;
  modelMatches?: number | null;
  modeloAnterior?: string | null;
  modelos: readonly { id: string; nombre: string; modeloNo: string | null; fabricante: string }[];
  estados: readonly string[];
}
export type EditableDraft = Omit<AssetDraft, 'placa' | 'solicitudId'> & {
  asignado: boolean | null;
};
export interface EditOptions extends Omit<AssetCreateCatalogs, 'placaAutomatica'> {
  custodiaAbierta: boolean;
  placa: string | null;
  version: number;
  draft: { [K in keyof EditableDraft]: EditableDraft[K] | null };
}
export interface CreatedAsset {
  id: string;
  view: InventoryView;
}
@Injectable({ providedIn: 'root' })
export class InventoryGateway {
  private readonly functions = inject(FIREBASE_FUNCTIONS);
  async recipients(id: string, physical = false) {
    return (
      await stagingCallable<object, { items: Recipient[] }>(
        this.functions,
        'manageInventoryCustody',
      )({ operation: physical ? 'physical' : 'recipients', id })
    ).data;
  }
  async impact(id: string) {
    return (
      await stagingCallable<object, { impact: CustodyImpact | null }>(
        this.functions,
        'manageInventoryCustody',
      )({ operation: 'impact', id })
    ).data.impact;
  }
  async changeCustody(
    input: {
      id: string;
      expectedVersion: number;
      solicitudId: string;
      revisionDestino?: string;
      revisionVisita?: string;
      revisado?: boolean;
    } & (
      | { operation: 'transfer'; custodyId: string; recipientId: string; destination?: 'area' }
      | {
          operation: 'assign';
          destination?: 'area';
          recipientId: string;
          confirmarDisponibilidad: boolean;
        }
      | { operation: 'return'; custodyId: string }
    ),
  ) {
    await stagingCallable(this.functions, 'manageInventoryCustody')(input);
  }
  async thumbnails(view: InventoryView, ids: string[]) {
    type Thumbnails = {
      defaults?: string[];
      images: {
        ids: string[];
        webp: string;
        imagenClave?: string;
        keys?: string[];
        individual?: boolean;
        noCache?: boolean;
        fallback?: boolean;
      }[];
    };
    function images({ images, defaults }: Thumbnails) {
      if (defaults?.length) images.push({ ids: defaults, webp: '', fallback: true });
      return images;
    }
    if (view === 'activo')
      return images(await this.read<Thumbnails>({ operation: 'thumbnails', ids }));
    const historical = catalogReadCallable<object, Thumbnails>(
      this.functions,
      'getInventoryAssetThumbnails',
    );
    return images((await historical({ view, ids })).data);
  }
  async prepareEdit(id: string, page: object = {}) {
    return (
      await httpsCallable<object, EditOptions>(
        this.functions,
        'updateInventoryAssetStatus',
      )({ operation: 'prepareEdit', id, page })
    ).data;
  }
  async edit(id: string, draft: EditableDraft, expectedVersion: number, solicitudId: string) {
    return (
      await httpsCallable<object, CreatedAsset>(
        this.functions,
        'updateInventoryAssetStatus',
      )({ operation: 'edit', id, draft, expectedVersion, solicitudId })
    ).data;
  }
  async createCatalogs(page: object = {}): Promise<AssetCreateCatalogs> {
    return (
      await httpsCallable<object, AssetCreateCatalogs>(
        this.functions,
        'getInventoryAssetCreateCatalogs',
      )(page)
    ).data;
  }
  async create(draft: AssetDraft): Promise<CreatedAsset> {
    return (
      await httpsCallable<AssetDraft, CreatedAsset>(this.functions, 'createInventoryAsset')(draft)
    ).data;
  }
  private async read<T>(input: object): Promise<T> {
    return (await catalogReadCallable<object, T>(this.functions, 'listInventoryAssets')(input))
      .data;
  }
  list(filter: InventoryFilter, cursor: Cursor | null, includeAreas = false) {
    return this.read<InventoryPageResult>({
      operation: 'list',
      pageSize: inventoryPageSize,
      ...(includeAreas ? { includeAreas: true } : {}),
      ...filter,
      ...(cursor ? { cursor } : {}),
    });
  }
  detail(view: InventoryView, id: string) {
    return this.read<{ item: InventoryDetail }>({ operation: 'detail', view, id });
  }
  areas() {
    return this.read<{ areas: readonly AreaOption[] }>({ operation: 'areas' });
  }
}
