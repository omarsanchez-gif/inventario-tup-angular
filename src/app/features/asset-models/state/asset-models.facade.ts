import { inject, Injectable, signal } from '@angular/core';

import { SessionScope, type CapabilityContext } from '../../../core/auth/session-scope';
import { AuthFacade } from '../../../core/auth/auth.facade';
import { isPermissionDenied } from '../../../core/auth/permission-denied';
import type { InventoryAssetModel } from '../../../shared/models/inventory-asset-model';
import type { PermissionAction } from '../../../shared/models/catalog-permissions';
import {
  ASSET_MODELS_GATEWAY,
  type AssetModelCatalogs,
  type AssetModelDraft,
  type AssetModelsListResult,
  type AssetModelImageAccess,
  type AssetModelUpdate,
} from '../data/asset-models.gateway';

interface FunctionalError {
  readonly details?: { readonly functionalCode?: string };
}

function errorMessage(error: unknown): string {
  const code = (error as FunctionalError)?.details?.functionalCode;
  const messages: Record<string, string> = {
    'asset-model-identity-exists': 'Ya existe un Modelo con esa identidad para el Fabricante.',
    'asset-model-category-unavailable': 'La Categoría seleccionada ya no está disponible.',
    'asset-model-manufacturer-unavailable': 'El Fabricante seleccionado ya no está disponible.',
    'asset-model-visit-pending':
      'Solicite a Sistemas cerrar o cancelar las visitas antes de reclasificar el modelo.',
    'asset-model-in-use': 'El Modelo está en uso y debe desactivarse en lugar de eliminarse.',
    'asset-model-cursor-stale': 'El catálogo cambió. Vuelva a buscar.',
    'asset-model-capacity-exceeded': 'Se alcanzó el límite de Modelos soportado.',
    'asset-model-reconciliation-required': 'El Modelo requiere reconciliación antes de continuar.',
    'asset-model-image-reconciliation-required':
      'La imagen requiere reconciliación antes de continuar.',
    'asset-model-not-found': 'El Modelo ya no existe. Actualice el listado.',
    'asset-model-image-too-large': 'La imagen supera el límite de 2 MiB.',
    'asset-model-image-type-not-allowed': 'Use una imagen JPEG, PNG, WebP o AVIF.',
    'asset-model-image-invalid': 'El archivo no contiene una imagen válida.',
  };
  return code
    ? (messages[code] ?? 'No fue posible completar la operación.')
    : 'No fue posible completar la operación.';
}

export interface AssetModelSaveResult {
  readonly documentId: string;
  readonly dataSaved: true;
  readonly listRefreshed: boolean;
}

@Injectable({ providedIn: 'root' })
export class AssetModelsFacade {
  private readonly gateway = inject(ASSET_MODELS_GATEWAY);
  private readonly sessionScope = inject(SessionScope);
  private readonly auth = inject(AuthFacade);
  private readonly modelsState = signal<readonly InventoryAssetModel[]>([]);
  private readonly queryState = signal('');
  private readonly loadingState = signal(false);
  private readonly savingState = signal(false);
  private readonly errorState = signal<string | null>(null);
  private readonly successState = signal<string | null>(null);
  private operationGeneration = 0;
  private activeAction: PermissionAction | null = null;

  readonly models = this.modelsState.asReadonly();
  readonly query = this.queryState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly saving = this.savingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly success = this.successState.asReadonly();
  readonly filteredModels = this.models;
  readonly page = signal(1);
  readonly hasNext = signal(false);
  readonly matchTotal = signal<number | null>(null);
  readonly catalogTotal = signal<number | null>(null);
  private cursors: (readonly string[] | null)[] = [null];
  private readGeneration = 0;
  private acceptPage(page: number, result: AssetModelsListResult) {
    if (page === 1) this.catalogTotal.set(result.catalogTotal ?? null);
    this.matchTotal.set(result.matchTotal ?? null);
    this.page.set(page);
    this.modelsState.set(result.items);
    this.cursors.length = page;
    this.hasNext.set(!!result.next);
    if (result.next) this.cursors.push(result.next);
  }

  constructor() {
    this.sessionScope.registerInvalidationListener(() => this.resetPrivateState());
    this.sessionScope.registerCapabilityListener('modelosActivos', (change) => {
      if (change.action === 'ver' && !change.allowed) this.resetPrivateState();
      else if (!change.allowed && this.activeAction === change.action) {
        this.operationGeneration += 1;
        this.activeAction = null;
        this.savingState.set(false);
        this.clearMessages();
      }
    });
  }

  setQuery(query: string): void {
    this.queryState.set(query);
    this.matchTotal.set(null);
    this.catalogTotal.set(null);
    this.cursors = [null];
    this.readGeneration++;
    this.modelsState.set([]);
    this.hasNext.set(false);
    this.page.set(1);
    this.loadingState.set(true);
  }

  async load(page = 1): Promise<void> {
    if (page < 1 || page > this.cursors.length) return;
    const generation = ++this.readGeneration;
    const context = this.sessionScope.captureCapability('modelosActivos', 'ver');
    if (!this.auth.can('modelosActivos', 'ver')) return;
    this.loadingState.set(true);
    this.errorState.set(null);
    try {
      const list = await this.gateway.list(this.queryState(), this.cursors[page - 1]);
      if (generation === this.readGeneration && this.isCurrent(context))
        this.acceptPage(page, list);
    } catch (error) {
      await this.revalidateDenial(error);
      if (generation === this.readGeneration && this.isCurrent(context)) {
        this.errorState.set(errorMessage(error));
        this.acceptPage(1, { items: [], next: null });
      }
    } finally {
      if (generation === this.readGeneration && this.isCurrent(context))
        this.loadingState.set(false);
    }
  }

  async loadCatalogs(): Promise<AssetModelCatalogs> {
    try {
      return await this.gateway.catalogs();
    } catch (error) {
      await this.revalidateDenial(error);
      throw error;
    }
  }

  async save(input: AssetModelDraft | AssetModelUpdate): Promise<AssetModelSaveResult | null> {
    const action = 'documentId' in input ? 'editar' : 'crear';
    const context = this.sessionScope.captureCapability('modelosActivos', action);
    if (!this.auth.can('modelosActivos', action)) return null;
    const operation = ++this.operationGeneration;
    this.activeAction = action;
    this.savingState.set(true);
    this.clearMessages();
    let documentId: string;
    try {
      documentId = 'documentId' in input ? input.documentId : await this.gateway.create(input);
      if ('documentId' in input) await this.gateway.update(input);
    } catch (error) {
      await this.revalidateDenial(error);
      if (this.isOperationCurrent(context, operation)) this.errorState.set(errorMessage(error));
      if (this.isOperationCurrent(context, operation)) {
        this.savingState.set(false);
        this.activeAction = null;
      }
      return null;
    }
    if (!this.isOperationCurrent(context, operation)) return null;
    try {
      if (!(await this.reloadModels(context, operation))) return null;
      if (!this.isOperationCurrent(context, operation)) return null;
      this.successState.set('Modelo guardado correctamente.');
      return { documentId, dataSaved: true, listRefreshed: true };
    } catch (error) {
      await this.revalidateDenial(error);
      if (!this.isOperationCurrent(context, operation)) return null;
      this.errorState.set(
        'El Modelo quedó guardado, pero el listado no pudo actualizarse. Puede continuar con la imagen.',
      );
      return { documentId, dataSaved: true, listRefreshed: false };
    } finally {
      if (this.isOperationCurrent(context, operation)) {
        this.savingState.set(false);
        this.activeAction = null;
      }
    }
  }

  async setImage(documentId: string, file: File, base64: string): Promise<boolean> {
    return this.mutate(
      'editar',
      () => this.gateway.setImage(documentId, file, base64),
      'Imagen guardada correctamente.',
    );
  }

  async removeImage(documentId: string): Promise<boolean> {
    return this.mutate(
      'editar',
      () => this.gateway.removeImage(documentId),
      'Imagen eliminada correctamente.',
    );
  }

  async setStatus(model: InventoryAssetModel): Promise<boolean> {
    return this.mutate(
      'cambiarEstado',
      () => this.gateway.setStatus(model.documentId, !model.activo),
      model.activo ? 'Modelo desactivado.' : 'Modelo activado.',
    );
  }

  async delete(model: InventoryAssetModel): Promise<boolean> {
    return this.mutate(
      'eliminar',
      () => this.gateway.delete(model.documentId),
      'Modelo eliminado correctamente.',
    );
  }

  async imageAccess(
    documentId: string,
    variant: 'thumbnail' | 'original' | 'both',
  ): Promise<AssetModelImageAccess> {
    const context = this.sessionScope.captureCapability('modelosActivos', 'ver');
    if (!this.auth.can('modelosActivos', 'ver')) {
      throw { details: { functionalCode: 'permission-denied' } };
    }
    try {
      const result = await this.gateway.imageAccess(documentId, variant);
      if (!this.isCurrent(context)) throw { details: { functionalCode: 'permission-denied' } };
      return result;
    } catch (error) {
      if (this.sessionScope.isCapabilityCurrent(context)) await this.revalidateDenial(error);
      throw error;
    }
  }

  clearMessages(): void {
    this.errorState.set(null);
    this.successState.set(null);
  }

  reportImageReadError(): void {
    this.errorState.set('No fue posible cargar una imagen temporal.');
  }

  private async reloadModels(context: CapabilityContext, operation: number): Promise<boolean> {
    const generation = ++this.readGeneration;
    this.catalogTotal.set(null);
    const result = await this.gateway.list(this.queryState());
    if (!this.isOperationCurrent(context, operation)) return false;
    if (generation === this.readGeneration) {
      this.acceptPage(1, result);
      this.loadingState.set(false);
    }
    return true;
  }

  private async mutate(
    action: 'editar' | 'cambiarEstado' | 'eliminar',
    operation: () => Promise<void>,
    successMessage: string,
  ): Promise<boolean> {
    const context = this.sessionScope.captureCapability('modelosActivos', action);
    if (!this.auth.can('modelosActivos', action)) return false;
    const operationGeneration = ++this.operationGeneration;
    this.activeAction = action;
    this.savingState.set(true);
    this.clearMessages();
    try {
      await operation();
      if (!this.isOperationCurrent(context, operationGeneration)) return false;
      if (!(await this.reloadModels(context, operationGeneration))) return false;
      this.successState.set(successMessage);
      return true;
    } catch (error) {
      await this.revalidateDenial(error);
      if (this.isOperationCurrent(context, operationGeneration))
        this.errorState.set(errorMessage(error));
      return false;
    } finally {
      if (this.isOperationCurrent(context, operationGeneration)) {
        this.savingState.set(false);
        this.activeAction = null;
      }
    }
  }

  private resetPrivateState(): void {
    this.readGeneration++;
    this.matchTotal.set(null);
    this.catalogTotal.set(null);
    this.cursors = [null];
    this.page.set(1);
    this.hasNext.set(false);
    this.operationGeneration += 1;
    this.activeAction = null;
    this.modelsState.set([]);
    this.queryState.set('');
    this.loadingState.set(false);
    this.savingState.set(false);
    this.clearMessages();
  }

  private isCurrent(context: CapabilityContext): boolean {
    return (
      this.sessionScope.isCapabilityCurrent(context) &&
      this.auth.can('modelosActivos', context.action)
    );
  }

  private isOperationCurrent(context: CapabilityContext, operation: number): boolean {
    return this.operationGeneration === operation && this.isCurrent(context);
  }

  private async revalidateDenial(error: unknown): Promise<void> {
    if (isPermissionDenied(error)) await this.auth.revalidatePermissionDenial(error);
  }
}
