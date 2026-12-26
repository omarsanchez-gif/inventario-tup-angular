import { signal, type WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { InventoryCategory } from '../../../shared/models/inventory-category';
import { CategoriesFacade } from '../state/categories.facade';
import { CategoriesPage } from './categories-page';
import { AuthFacade } from '../../../core/auth/auth.facade';
import { SessionScope } from '../../../core/auth/session-scope';
import { emptyPermissionMap } from '../../../shared/models/catalog-permissions';

describe('CategoriesPage', () => {
  const category: InventoryCategory = {
    documentId: 'category-1',
    nombre: 'Laptops',
    notas: 'Equipos portátiles',
    requiereResponsiva: true,
    activo: true,
    cantidadActivos: 41,
    fechaCreacion: '2026-11-07T12:00:00.000Z',
    fechaActualizacion: '2026-11-07T12:00:00.000Z',
  };
  let fixture: ComponentFixture<CategoriesPage>;
  let element: HTMLElement;
  let authCan: ReturnType<typeof vi.fn>;
  let categories: {
    load: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    setStatus: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    clearMessages: ReturnType<typeof vi.fn>;
    setQuery: ReturnType<typeof vi.fn>;
    query: WritableSignal<string>;
    loading: WritableSignal<boolean>;
    saving: WritableSignal<boolean>;
    error: WritableSignal<string | null>;
    success: WritableSignal<string | null>;
    filteredCategories: WritableSignal<readonly InventoryCategory[]>;
  };

  beforeEach(async () => {
    HTMLDialogElement.prototype.showModal = function (): void {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function (): void {
      this.removeAttribute('open');
    };
    categories = {
      load: vi.fn().mockResolvedValue(undefined),
      create: vi.fn().mockResolvedValue(true),
      update: vi.fn().mockResolvedValue(true),
      setStatus: vi.fn().mockResolvedValue(true),
      delete: vi.fn().mockResolvedValue(true),
      clearMessages: vi.fn(),
      setQuery: vi.fn(),
      query: signal(''),
      loading: signal(false),
      saving: signal(false),
      error: signal(null),
      success: signal(null),
      filteredCategories: signal([category]),
    };
    authCan = vi.fn().mockReturnValue(true);

    await TestBed.configureTestingModule({
      imports: [CategoriesPage],
      providers: [
        { provide: CategoriesFacade, useValue: categories },
        { provide: AuthFacade, useValue: { can: authCan } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoriesPage);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
  });

  function textButton(label: string): HTMLButtonElement {
    const result = [...element.querySelectorAll<HTMLButtonElement>('button')].find(
      (button) => button.textContent?.trim() === label,
    );
    if (!result) throw new Error(`No se encontró ${label}.`);
    return result;
  }

  function action(label: string): HTMLButtonElement {
    const result = element.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    if (!result) throw new Error(`No se encontró ${label}.`);
    return result;
  }

  it('shows the derived asset quantity and accessible icon actions', () => {
    const row = element.querySelector('tbody tr')!;
    expect(row.textContent).toContain('Laptops');
    expect(row.textContent).toContain('41');

    const actions = [...row.querySelectorAll<HTMLButtonElement>('.record-actions button')];
    expect(actions.map((button) => button.textContent?.trim())).toEqual(['', '', '']);
    expect(actions.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Editar Laptops',
      'Desactivar Laptops',
      'Eliminar Laptops',
    ]);
  });

  it('RESP-001 discards a canceled edit and starts new categories unchecked', async () => {
    const checkbox = () => element.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    action('Editar Laptops').click();
    await fixture.whenStable();
    expect(checkbox().checked).toBe(true);
    checkbox().click();
    textButton('Cancelar').click();
    await fixture.whenStable();
    expect(categories.update).not.toHaveBeenCalled();
    action('Editar Laptops').click();
    await fixture.whenStable();
    expect(checkbox().checked).toBe(true);
    textButton('Cancelar').click();
    await fixture.whenStable();
    textButton('Nueva categoría').click();
    await fixture.whenStable();
    expect(checkbox().checked).toBe(false);
  });

  it('RESP-001 exposes only the granted actions while keeping the decision visible', async () => {
    const allowed = new Set<string>();
    authCan.mockImplementation((_module: string, actionName: string) => allowed.has(actionName));
    for (const permission of ['ver', 'crear', 'editar']) {
      allowed.add('ver');
      allowed.add(permission);
      categories.filteredCategories.set([{ ...category }]);
      await fixture.whenStable();
      expect(element.querySelector('tbody td:nth-child(3)')?.textContent).toBe('Sí');
      expect(element.textContent?.includes('Nueva categoría')).toBe(permission === 'crear');
      expect(!!element.querySelector('button[aria-label="Editar Laptops"]')).toBe(
        permission === 'editar',
      );
      allowed.clear();
    }
  });

  it('uses shared dialogs for create, edit and deletion', async () => {
    textButton('Nueva categoría').click();
    fixture.detectChanges();
    expect(element.querySelector('.dialog__title')?.textContent).toContain('Nueva categoría');
    expect(element.querySelector('#category-name')).toBeTruthy();
    expect(element.querySelector('#category-notes')).toBeTruthy();
    expect(element.querySelector('[aria-describedby="category-responsiva-help"]')).toBeTruthy();
    expect(
      element.querySelector('#category-responsiva-help')?.textContent?.trim().replace(/\s+/gu, ' '),
    ).toBe(
      'Al activarla, cada nueva entrega a una persona genera una responsiva pendiente. Las entregas anteriores no cambian.',
    );
    expect(element.textContent).not.toContain('Tipo');

    textButton('Cancelar').click();
    fixture.detectChanges();
    action('Editar Laptops').click();
    fixture.detectChanges();
    expect(element.querySelector('.dialog__title')?.textContent).toContain('Editar categoría');

    textButton('Cancelar').click();
    fixture.detectChanges();
    action('Eliminar Laptops').click();
    fixture.detectChanges();
    expect(element.querySelector('.dialog__title')?.textContent).toContain('Eliminar categoría');
    textButton('Eliminar categoría').click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(categories.delete).toHaveBeenCalledWith(category);
  });

  it('LAY-021 shows a reference error inside the category deletion dialog', async () => {
    categories.delete.mockImplementationOnce(async () => {
      categories.error.set('La Categoría está referenciada por un Modelo.');
      return false;
    });
    action('Eliminar Laptops').click();
    fixture.detectChanges();
    textButton('Eliminar categoría').click();
    await fixture.whenStable();
    fixture.detectChanges();

    const dialog = element.querySelector<HTMLDialogElement>('dialog[open]')!;
    expect(dialog.querySelector('[role="alert"]')?.textContent).toContain('está referenciada');
    expect(element.querySelector('main > [role="alert"]')).toBeNull();
  });

  it('filters automatically and paginates ten categories', () => {
    categories.filteredCategories.set(
      Array.from({ length: 12 }, (_, index) => ({
        ...category,
        documentId: `category-${index + 1}`,
        nombre: `Categoría ${index + 1}`,
        cantidadActivos: index,
      })),
    );
    fixture.detectChanges();

    expect(element.querySelectorAll('tbody tr')).toHaveLength(10);
    element.querySelector<HTMLButtonElement>('[aria-label="Página siguiente"]')!.click();
    fixture.detectChanges();
    expect(element.querySelectorAll('tbody tr')).toHaveLength(2);

    const search = element.querySelector<HTMLInputElement>('#category-search')!;
    search.value = 'laptop';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(categories.setQuery).toHaveBeenCalledWith('laptop');
    expect(
      element.querySelector<HTMLButtonElement>('[aria-label="Página anterior"]')!.disabled,
    ).toBe(true);
  });

  it('CAT-026 closes an edit dialog and announces an exact action revocation', () => {
    action('Editar Laptops').click();
    fixture.detectChanges();
    expect(element.querySelector('dialog[open]')).toBeTruthy();
    authCan.mockImplementation((_module: string, actionName: string) => actionName !== 'editar');
    const previous = { ...emptyPermissionMap(), categorias: ['ver', 'editar'] as const };
    const next = { ...emptyPermissionMap(), categorias: ['ver'] as const };

    TestBed.inject(SessionScope).reconcileCapabilities('usuario', previous, 'usuario', next);
    fixture.detectChanges();

    expect(element.querySelector('dialog[open]')).toBeNull();
    expect(element.querySelector('[role="status"]')?.textContent).toContain('permisos');
    expect(element.querySelector('tbody tr')).toBeTruthy();
  });
});
