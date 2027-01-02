import { emptyActivities } from '../functions/src/maintenance-activities';
import { seedMaintenance, seedMaintenanceOverview } from './maintenance-fixture';
import { seedPdfTemplate } from './responsiva-pdf-fixture';
import { seedPersonal } from './personal-responsivas-fixture';
import { seedPending } from './responsivas-fixture';
import { expect, test, type Page, type Request } from '@playwright/test';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';

process.env.FIREBASE_STORAGE_EMULATOR_HOST = '127.0.0.1:9199';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8085';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
const adminApp =
  getApps().find((candidate) => candidate.name === 'playwright-admin') ??
  initializeApp({ projectId: 'demo-inventario-tup' }, 'playwright-admin');
const firestore = getFirestore(adminApp);
const auth = getAuth(adminApp);
const ownedAreaTokens = new Set<string>();

const emptyPermissions = { categorias: [], fabricantes: [], modelosActivos: [], campus: [] };

async function setSyntheticAccess(
  role: 'admin' | 'usuario',
  permisos: Record<string, string[]> = emptyPermissions,
): Promise<void> {
  await Promise.all([
    auth.setCustomUserClaims('synthetic-admin-e2e', { authorized: true, role }),
    firestore.collection('usuarios').doc('synthetic-admin-e2e').update({
      activo: true,
      rol: role,
      permisos,
    }),
  ]);
}

async function setAdminActive(active: boolean): Promise<void> {
  await firestore.collection('usuarios').doc('synthetic-admin-e2e').update({ activo: active });
}

async function login(page: Page): Promise<void> {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Iniciar sesión con Google' }).click();
  await expect(page).toHaveURL(/\/dashboard$/u);
  await expect(page.getByRole('heading', { name: /Bienvenido/u })).toBeVisible();
}

async function cleanupOwnedAreas(): Promise<void> {
  for (const token of ownedAreaTokens) {
    const snapshot = await firestore.collection('areas').where('notas', '==', token).get();
    for (const document of snapshot.docs) {
      const reservations = await firestore
        .collection('areas_claves')
        .where('areaId', '==', document.id)
        .get();
      await firestore.runTransaction(async (transaction) => {
        const current = await transaction.get(document.ref);
        if (!current.exists) return;
        const campusId = current.data()?.['campusId'];
        if (typeof campusId !== 'string') return;
        const campusReference = firestore.collection('campus').doc(campusId);
        const campus = await transaction.get(campusReference);
        const count = campus.data()?.['cantidadAreas'];
        transaction.delete(document.ref);
        for (const reservation of reservations.docs) transaction.delete(reservation.ref);
        if (campus.exists && Number.isInteger(count) && count > 0) {
          transaction.update(campusReference, { cantidadAreas: count - 1 });
        }
      });
    }
  }
  ownedAreaTokens.clear();
}

test.afterEach(async () => {
  await cleanupOwnedAreas();
  await setSyntheticAccess('admin');
});

for (const [criterion, label, target, seed] of [
  ['CAT-029', 'Categorías', 'listCategories', 'Categoría E2E'],
  ['FAB-025', 'Fabricantes', 'listManufacturers', 'Fabricante E2E'],
  ['MOD-064', 'Modelos de activos', 'listAssetModels', 'Modelo E2E'],
  ['CAM-040', 'Campus', 'listCampuses', 'Campus TUP E2E'],
] as const) {
  test(`${criterion} opens ${label} with a canonical check and a current token`, async ({
    page,
  }) => {
    test.slow();
    await login(page);
    const settings = page.getByRole('button', { name: 'Configuraciones' });
    const catalogLink = page.getByRole('link', { name: label });
    const requests: Request[] = [];
    page.on('request', (request) => {
      if (request.method() === 'POST') requests.push(request);
    });
    for (const visit of ['primera', 'repetida']) {
      if (!(await catalogLink.isVisible())) await settings.click();
      await catalogLink.evaluate((link) =>
        link.addEventListener('click', () => performance.mark('click-catalogo'), { once: true }),
      );
      requests.length = 0;
      await catalogLink.click();
      const firstRow = await page.waitForFunction((name) => {
        const cell = Array.from(document.querySelectorAll('tbody td')).find(
          (element) => element.textContent.trim() === name && element.getClientRects().length,
        );
        if (cell) return performance.measure('clic-a-fila', 'click-catalogo').duration;
        return false;
      }, seed);
      const catalogRequests = requests.filter((item) =>
        new URL(item.url()).pathname.endsWith('/' + target),
      );
      expect(catalogRequests.map((item) => item.postDataJSON().data)).toEqual([
        { operation: 'authorizeNavigation' },
        {},
      ]);
      const [authorization, list] = catalogRequests.map((item) =>
        Math.round(item.timing().responseEnd),
      );
      console.log(
        `${label} (${visit}), clic a primera fila ${Math.round(Number(await firstRow.jsonValue()))} ms, autorización ${authorization} ms, listado ${list} ms`,
      );
      expect(
        requests
          .map((item) => new URL(item.url()).pathname)
          .some((path) => path.endsWith('/bootstrapAuthorization') || path.endsWith('/v1/token')),
      ).toBe(false);
      if (target === 'listAssetModels') {
        expect(
          requests.some((item) => new URL(item.url()).pathname.endsWith('/getAssetModelCatalogs')),
        ).toBe(false);
        await page.getByRole('button', { name: 'Nuevo modelo' }).click();
        const dialog = page.getByRole('dialog');
        await expect(
          dialog
            .getByLabel('Nombre de la categoría')
            .locator('option', { hasText: 'Categoría E2E' }),
        ).toBeAttached();
        expect(
          requests.filter((item) =>
            new URL(item.url()).pathname.endsWith('/getAssetModelCatalogs'),
          ),
        ).toHaveLength(1);
        await dialog.getByRole('button', { name: 'Cancelar' }).click();
      }
      await page.getByRole('link', { name: 'Dashboard' }).click();
      await expect(page.getByRole('heading', { name: /Bienvenido/u })).toBeVisible();
    }
  });
}

test('RESP-001 saves and filters the category decision with keyboard and mobile layout', async ({
  page,
}) => {
  test.slow();
  await login(page);
  await page.getByRole('button', { name: 'Configuraciones' }).click();
  await page.getByRole('link', { name: 'Categorías' }).click();
  const name = 'Tablet QA ' + Date.now();
  const row = page.getByRole('row').filter({ hasText: name });
  const dialog = page.getByRole('dialog');
  const checkbox = dialog.getByRole('checkbox', { name: 'Requiere responsiva' });
  const save = dialog.getByRole('button', { name: 'Guardar categoría' });
  const search = page.getByRole('searchbox');
  await page.getByRole('button', { name: 'Nueva categoría' }).click();
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(checkbox).not.toBeChecked();
  await expect(checkbox).toHaveAccessibleDescription(
    'Al activarla, cada nueva entrega a una persona genera una responsiva pendiente. Las entregas anteriores no cambian.',
  );
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await dialog.getByLabel('Nombre de la categoría').fill(name);
  await dialog.getByLabel('Notas').fill('Prueba móvil');
  await page.keyboard.press('Tab');
  await expect(checkbox).toBeFocused();
  await page.keyboard.press('Space');
  await expect(checkbox).toBeChecked();
  await save.click();
  await expect(row.getByRole('cell', { name: 'Sí', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
  await expect(row).toBeVisible();
  for (const query of ['si', 'SÍ', 'movil', name]) {
    await search.fill(query);
    await expect(row).toBeVisible();
  }
  await search.fill('no');
  await expect(row).toHaveCount(0);
  await search.clear();
  await row.getByRole('button', { name: 'Editar ' + name }).click();
  await expect(checkbox).toBeChecked();
  await checkbox.uncheck();
  await save.click();
  await expect(row.getByRole('cell', { name: 'No', exact: true })).toBeVisible();
  await page.reload();
  await search.fill('no');
  await expect(row).toBeVisible();
  await search.fill('si');
  await expect(row).toHaveCount(0);
  await search.clear();
  await row.getByRole('button', { name: 'Eliminar ' + name }).click();
  await dialog.getByRole('button', { name: 'Eliminar categoría' }).click();
  await expect(row).toHaveCount(0);
});

test('ARE-026 ARE-027 ARE-028 ARE-029 ARE-043 ARE-060 completes the administrative Areas cycle', async ({
  page,
}) => {
  test.slow();
  const token = `owned-area-${Date.now()}-${test.info().workerIndex}`;
  const areaName = `Laboratorio E2E ${Date.now()}-${test.info().workerIndex}`;
  ownedAreaTokens.add(token);
  await login(page);
  await page.goto('/configuraciones/areas');
  await expect(page.getByRole('heading', { name: 'Áreas', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Nueva área' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Campus').selectOption('synthetic-campus');
  await dialog.getByLabel('Nombre').fill(areaName);
  await dialog.getByLabel('Notas').fill(token);
  await dialog.getByRole('button', { name: 'Guardar área' }).click();
  await expect(dialog).toBeHidden();
  const requests: Request[] = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') requests.push(request);
  });
  for (let visit = 0; visit < 2; visit++) {
    await page.getByRole('link', { name: 'Dashboard' }).click();
    await expect(page.getByRole('heading', { name: /Bienvenido/u })).toBeVisible();
    const areasLink = page.getByRole('link', { name: 'Áreas', exact: true });
    if (!(await areasLink.isVisible()))
      await page.getByRole('button', { name: 'Configuraciones' }).click();
    requests.length = 0;
    await areasLink.click();
    await expect(page.getByRole('cell', { name: areaName, exact: true })).toBeVisible();
    const paths = requests.map((request) => new URL(request.url()).pathname);
    expect(
      requests
        .filter((request) => new URL(request.url()).pathname.endsWith('/listAreas'))
        .map((request) => request.postDataJSON().data),
    ).toEqual([{ operation: 'authorizeNavigation' }, {}]);
    expect(
      paths.some((path) => path.endsWith('/bootstrapAuthorization') || path.endsWith('/v1/token')),
    ).toBe(false);
    await expect(
      page.getByLabel('Filtrar por Campus').locator('option[value="synthetic-campus"]'),
    ).toBeAttached();
  }
  await page.getByLabel('Buscar por nombre, Campus o notas').fill(areaName);
  await expect(page.getByText(areaName, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: `Editar ${areaName}` }).click();
  await page.getByRole('dialog').getByLabel('Notas').fill(token);
  await page.getByRole('button', { name: 'Guardar área' }).click();
  await page.getByRole('button', { name: `Desactivar ${areaName}` }).click();
  await expect(page.getByText('Inactivo', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: `Eliminar ${areaName}` }).click();
  const deletion = page.getByRole('dialog');
  await expect(deletion.getByText(/Solo se eliminará si no tiene referencias/u)).toBeVisible();
  await deletion.getByRole('button', { name: 'Eliminar área' }).click();
  await expect(deletion).toBeHidden();
  await expect(page.getByText(areaName, { exact: true })).toHaveCount(0);
});

test('AUT-002 AUT-003 authorizes the synthetic admin and rejects an inactive canonical profile', async ({
  browser,
}) => {
  const authorizedContext = await browser.newContext();
  const authorizedPage = await authorizedContext.newPage();
  await login(authorizedPage);
  await authorizedContext.close();

  await setAdminActive(false);
  const rejectedContext = await browser.newContext();
  const rejectedPage = await rejectedContext.newPage();
  await rejectedPage.goto('/login');
  await rejectedPage.getByRole('button', { name: 'Iniciar sesión con Google' }).click();
  await expect(rejectedPage).toHaveURL(/\/login$/u);
  await expect(rejectedPage.getByRole('alert')).toContainText(/inactivo|autorizado/iu);
  await rejectedContext.close();
});

test('AUT-012 USR-019 LAY-020 propagates sign-out and preserves dialog keyboard behavior', async ({
  context,
  page,
}) => {
  await login(page);
  const secondPage = await context.newPage();
  await secondPage.goto('/usuarios');
  await expect(secondPage.getByRole('heading', { name: 'Usuarios' })).toBeVisible();

  await page.getByRole('link', { name: 'Usuarios' }).click();
  const opener = page.getByRole('button', { name: 'Nuevo usuario' });
  await opener.focus();
  await opener.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(opener).toBeFocused();

  await opener.click();
  const userDialog = page.getByRole('dialog');
  await userDialog.getByLabel('Nombre', { exact: true }).fill('Duplicado E2E');
  await userDialog
    .getByLabel('Correo institucional', { exact: true })
    .fill('admin.e2e@tecplayacar.edu.mx');
  await page.getByRole('button', { name: 'Guardar usuario' }).click();
  await expect(userDialog.locator('.alert[role="alert"]')).toContainText(
    'Ya existe un usuario con ese correo',
  );
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login$/u);
  await expect(secondPage).toHaveURL(/\/login$/u);
});

test('MOD-041 recovers an image failure without creating the model twice', async ({ page }) => {
  let createCalls = 0;
  let failImageOnce = true;
  await page.route(/\/createAssetModel$/u, async (route) => {
    createCalls += 1;
    await route.continue();
  });
  await page.route(/\/setAssetModelImage$/u, async (route) => {
    if (failImageOnce) {
      failImageOnce = false;
      await route.fulfill({ status: 503, body: 'injected image failure' });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: { documentId: 'synthetic', status: 'completed' } }),
    });
  });

  await login(page);
  await page.goto('/configuraciones/modelos-activos');
  await page.getByRole('button', { name: 'Nuevo modelo' }).click();
  await page.getByLabel('Nombre del modelo de activo').fill(`Modelo E2E ${Date.now()}`);
  await page.getByLabel('Nombre de la categoría').selectOption('synthetic-category');
  await page.getByLabel('Fabricante', { exact: true }).selectOption('synthetic-manufacturer');
  await page.getByLabel('Imagen', { exact: true }).setInputFiles({
    name: 'fixture.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2mqsAAAAASUVORK5CYII=',
      'base64',
    ),
  });
  await page.getByRole('button', { name: 'Guardar modelo' }).click();
  await expect(
    page.getByRole('dialog').getByText('El Modelo ya existe', { exact: false }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Guardar modelo' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(createCalls).toBe(1);
});

test('CAL-012 traps both dialog boundaries, explains an invalid field and restores focus', async ({
  page,
}) => {
  await login(page);
  await page.getByRole('button', { name: 'Configuraciones' }).press('Enter');
  await page.getByRole('link', { name: 'Categorías' }).press('Enter');
  const trigger = page.getByRole('button', { name: 'Nueva categoría' });
  await trigger.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Nueva categoría' });
  const close = dialog.getByRole('button', { name: 'Cerrar diálogo' });
  const save = dialog.getByRole('button', { name: 'Guardar categoría' });
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(save).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await save.press('Space');
  const name = dialog.getByLabel('Nombre de la categoría');
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(name).toHaveAccessibleDescription(/Capture un nombre/u);
  await name.fill('Ejemplo local');
  await expect(name).not.toHaveAttribute('aria-invalid', 'true');
  await expect(name).not.toHaveAttribute('aria-describedby', /.+/u);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('CAL-012 skips the navigation and isolates the mobile drawer at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await login(page);
  await page.getByRole('button', { name: 'Saltar al contenido principal' }).press('Enter');
  const main = page.getByRole('main');
  await expect(main).toBeFocused();
  const menu = page.getByRole('button', { name: 'Mostrar menú principal' });
  await menu.press('Space');
  const drawer = page.getByRole('dialog', { name: 'Navegación principal' });
  await expect(drawer).toBeVisible();
  // Role locators can still match inert nodes. Verify the browser rejects focus on the background.
  expect(await main.evaluate((el) => el.closest('[inert]') !== null)).toBe(true);
  await main.evaluate((el) => el.focus());
  await expect(main).not.toBeFocused();
  await expect(drawer.locator(':focus')).toHaveCount(1);
  const close = drawer.getByRole('button', { name: 'Cerrar menú principal' });
  await close.press('Shift+Tab');
  await expect(drawer.locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(main).toBeVisible();
});

test('CAL-013 focuses the first link with reduced motion on Enter and Space', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 640 });
  await login(page);
  const open = page.getByRole('button', { name: 'Mostrar menú principal' });
  for (const key of ['Enter', 'Space']) {
    await open.press(key);
    const drawer = page.getByRole('dialog', { name: 'Navegación principal' });
    await expect(drawer.getByRole('link', { name: 'Dashboard' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(open).toBeFocused();
  }
});

test('LAY-020 keeps mobile navigation and forms usable at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await login(page);
  await page.getByRole('button', { name: 'Mostrar menú principal' }).click();
  await expect(page.locator('#navigation-sidebar')).toBeVisible();
  await page.getByRole('link', { name: 'Usuarios' }).click();
  await expect(page.locator('#navigation-sidebar')).toBeHidden();
  await page.getByRole('button', { name: 'Nuevo usuario' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Guardar usuario' })).toBeVisible();
  const hasGlobalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasGlobalOverflow).toBe(false);
});

test('MAN-046 opens scheduling from an empty general list and removes access when revoked', async ({
  page,
}) => {
  test.slow();
  const fixture = await seedMaintenance(firestore);
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  const name = 'Programar mantenimiento';
  const shortcut = page.getByRole('main').getByRole('link', { name, exact: true });
  try {
    await setSyntheticAccess('usuario', { mantenimientos: ['ver', 'programar'] });
    await profile.update({ areaIds: [fixture.area] });
    await login(page);
    await page.goto('/mantenimiento/generales');
    await expect(page.getByText('No hay visitas programadas.')).toBeVisible();
    await expect(shortcut).toHaveAttribute('href', '/mantenimiento/programar');
    await page.setViewportSize({ width: 320, height: 720 });
    await page.getByLabel('Buscar', { exact: true }).fill('sin resultados');
    await expect(page.getByText('No hay visitas que coincidan con los filtros.')).toBeVisible();
    await expect
      .poll(() =>
        shortcut.evaluate((a) => {
          const box = a.getBoundingClientRect();
          return (
            box.left >= 0 &&
            box.right <= document.documentElement.clientWidth &&
            box.height >= 44 &&
            document.documentElement.scrollWidth <= document.documentElement.clientWidth
          );
        }),
      )
      .toBe(true);
    await shortcut.press('Enter');
    await expect(page).toHaveURL(/\/mantenimiento\/programar$/u);
    await expect(page).toHaveTitle(name + ' | Sistema de Inventario TUP');
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(page.getByLabel('Buscar equipos')).toHaveValue('');
    await expect(
      page.getByRole('checkbox', { name: 'Seleccionar ' + fixture.shared, exact: true }),
    ).not.toBeChecked();
    await page.goBack();
    await expect(shortcut).toBeVisible();
    await profile.update({ 'permisos.mantenimientos': ['ver', 'registrar'] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(shortcut).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Ver mantenimientos generales' })).toBeVisible();
    await page.goto('/mantenimiento/programar');
    await expect(page).toHaveURL(/\/dashboard$/u);
    expect(
      (await firestore.doc('activos/' + fixture.shared).get()).get('mantenimientoProgramadoId'),
    ).toBeUndefined();
  } finally {
    await fixture.cleanup();
  }
});

test('MAN-005 MAN-006 schedules and reschedules a shared computer without inventory access', async ({
  page,
}) => {
  test.slow();
  const fixture = await seedMaintenance(firestore);
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  try {
    await setSyntheticAccess('usuario', { mantenimientos: ['ver', 'programar'] });
    await profile.update({ areaIds: [fixture.area] });
    await login(page);
    await page.getByRole('button', { name: 'Mantenimiento', exact: true }).click();
    await page.getByRole('link', { name: 'Programar mantenimiento', exact: true }).click();
    const search = page.getByLabel('Buscar equipos');
    await search.fill(fixture.shared);
    await expect(page.getByText('Sin custodio registrado')).toBeVisible();
    await page.setViewportSize({ width: 320, height: 720 });
    await page
      .getByRole('checkbox', { name: 'Seleccionar ' + fixture.shared, exact: true })
      .check();
    await page.getByRole('button', { name: 'Programar (1)', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Programar mantenimiento' })).toBeVisible();
    await dialog.getByLabel('Fecha de la visita').fill('2099-03-01');
    await dialog.getByRole('button', { name: 'Confirmar fecha' }).click();
    await expect(page.getByText('Mantenimiento programado', { exact: true })).toBeInViewport();
    await expect(page.getByRole('list', { name: 'Avisos de correo' })).toContainText(
      'Sin custodio',
    );
    await expect(page.getByText('Invitación enviada', { exact: true })).toHaveCount(0);
    await page
      .getByRole('checkbox', { name: 'Seleccionar ' + fixture.shared, exact: true })
      .check();
    await page.getByRole('button', { name: 'Reprogramar (1)' }).click();
    await expect(dialog.getByRole('button', { name: 'Confirmar fecha' })).toBeDisabled();
    await expect(dialog.getByRole('heading', { name: 'Reprogramar mantenimiento' })).toBeVisible();
    await dialog.getByLabel('Fecha de la visita').fill('2099-03-02');
    await dialog.getByRole('button', { name: 'Confirmar fecha' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.reload();
    await search.fill(fixture.shared);
    await expect(page.getByRole('cell', { name: '02/03/2099', exact: true })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await profile.update({ 'permisos.mantenimientos': ['ver'] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page).toHaveURL(/\/dashboard$/u);
    await page.goto('/mantenimiento/programar');
    await expect(page).toHaveURL(/\/dashboard$/u);
  } finally {
    const asset = await firestore.doc('activos/' + fixture.shared).get();
    const id = asset.get('mantenimientoProgramadoId');
    if (id) await firestore.recursiveDelete(firestore.doc('mantenimientos/' + id));
    await fixture.cleanup();
  }
});

function closureStatus(page: Page) {
  return page.getByRole('status').filter({ hasText: 'Mantenimiento realizado correctamente' });
}

async function expectClosureStatus(page: Page, plate: string, date: string) {
  const status = closureStatus(page);
  await expect(status).toBeVisible();
  await expect(status).toHaveAttribute('aria-atomic', 'true');
  const success = status.locator('.alert--success');
  await expect(success.locator('[data-icon="activate"]')).toBeVisible();
  await expect(success).toContainText('Mantenimiento realizado correctamente');
  await expect(success).toContainText(plate);
  await expect(success).toContainText(date);
  await expect(success).toContainText('Realizadas');
  await expect(success).not.toContainText(/correo/iu);
  await expect(status).toContainText('Sin custodio. No se envió correo.');
  await expect(status).toBeInViewport({ ratio: 0.99 });
  expect(await status.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
}

test('MAN-043 MAN-049 MAN-050 MAN-051 confirms a clean visit only after explicit consent and keeps manual entry at 320px', async ({
  page,
}) => {
  test.slow();
  const f = await seedMaintenanceOverview(firestore);
  const visit = firestore.doc('mantenimientos/visita-' + f.shared);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const dialog = page.getByRole('dialog');
  const confirm = button('Confirmar mantenimiento');
  const attestation = dialog.getByRole('checkbox', { name: /Confirmo que realicé/ });
  const open = button('Mantenimiento realizado de ' + f.shared);
  try {
    await setSyntheticAccess('admin', {});
    await login(page);
    await page.goto('/mantenimiento/generales');
    await page.getByLabel('Buscar', { exact: true }).fill(f.shared);
    await open.click();
    await expect(confirm).toBeDisabled();
    await expect(dialog).toHaveAccessibleName('Cerrar mantenimiento');
    await expect(dialog).toContainText(f.shared);
    await expect(dialog).toContainText('Cita del 02/01/2026');
    await expect(dialog).not.toContainText('Actividades pendientes');
    await expect(attestation).toHaveAccessibleName(
      'Confirmo que realicé las 9 actividades sin anomalías.',
    );
    await expect(dialog.getByLabel('Observaciones (opcional)')).toHaveAccessibleDescription(
      /El aviso al custodio incluye estas observaciones, placa, equipo y fecha real/u,
    );
    expect(
      await dialog.evaluate((el) => el.clientWidth <= 680 && el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await expect(button('Registrar actividades')).toBeVisible();
    await expect(button('Registrar actividades')).toHaveAccessibleDescription(
      /anomalías o quedó algo pendiente/u,
    );
    await expect(button('Agregar hallazgo')).toHaveCount(0);
    await expect(dialog.getByRole('listitem')).toHaveCount(0);
    await dialog.getByText('Ver lista de actividades', { exact: false }).press('Enter');
    await expect(dialog.getByRole('listitem')).toHaveCount(9);
    await attestation.check();
    await expect(confirm).toBeEnabled();
    await button('Cancelar').click();
    await expect(open).toBeFocused();
    await expect(closureStatus(page)).toHaveCount(0);
    expect((await visit.get()).get('actividades')).toBeUndefined();
    await page.setViewportSize({ width: 320, height: 720 });
    await open.click();
    await expect(attestation).not.toBeChecked();
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await button('Registrar actividades').click();
    await expect(dialog.getByRole('heading', { name: 'Registrar actividades' })).toBeVisible();
    await button('Cancelar').click();
    await open.click();
    await attestation.check();
    const day = dialog.getByLabel('Fecha de realización');
    await day.fill('2099-01-01');
    await expect(confirm).toBeDisabled();
    await day.fill('2026-01-02');
    await dialog.getByLabel('Observaciones (opcional)').fill('Mantenimiento sin incidencias');
    await confirm.click();
    await expectClosureStatus(page, f.shared, '02/01/2026');
    await page.getByLabel('Visitas', { exact: true }).selectOption('realizadas');
    await expect(closureStatus(page)).toHaveCount(0);
    await button('Ver mantenimiento de ' + f.shared).click();
    await expect(dialog).toContainText('Actividades registradas (9)');
    await expect(dialog).toContainText('Sin hallazgos');
    await expect(dialog).toContainText('Sin custodio registrado');
    await expect(dialog).toContainText('9 realizadas');
    await expect(dialog.getByRole('article')).toHaveCount(0);
    await expect(dialog).toContainText('Mantenimiento sin incidencias');
    await expect(confirm).toHaveCount(0);
    expect((await visit.collection('eventos').get()).size).toBe(1);
  } finally {
    await firestore.recursiveDelete(visit);
    await f.cleanup();
  }
});

test('MAN-029 MAN-032 MAN-049 MAN-050 MAN-051 closes a complete visit at 320px, follows findings and withdraws editing on revocation', async ({
  page,
}) => {
  test.slow();
  const f = await seedMaintenanceOverview(firestore);
  const visit = firestore.doc('mantenimientos/visita-' + f.shared);
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const mode = page.getByLabel('Visitas', { exact: true });
  const dialog = page.getByRole('dialog');
  const close = button('Mantenimiento realizado de ' + f.shared);
  const view = button('Ver mantenimiento de ' + f.shared);
  try {
    await setSyntheticAccess('usuario', { mantenimientos: ['ver', 'registrar'] });
    await profile.update({ areaIds: [f.area] });
    await login(page);
    await page.goto('/mantenimiento/generales');
    await page.setViewportSize({ width: 320, height: 720 });
    await page.getByLabel('Buscar', { exact: true }).fill(f.shared);
    await close.click();
    await expect(button('Confirmar mantenimiento')).toBeDisabled();
    await expect(button('Confirmar cierre')).toHaveCount(0);
    await button('Cancelar').click();
    await visit.update({ versionActividades: 1, actividades: emptyActivities() });
    await close.click();
    await expect(button('Registrar actividades')).toBeVisible();
    await expect(dialog).toContainText('Actividades pendientes: 9 de 9');
    await expect(dialog.getByLabel('Fecha de realización')).toHaveCount(0);
    await expect(button('Confirmar mantenimiento')).toHaveCount(0);
    await button('Cancelar').click();
    await visit.update({
      versionActividades: 1,
      actividades: emptyActivities().map((row) => ({ ...row, estado: 'realizada' })),
    });
    await close.click();
    await expect(button('Confirmar cierre')).toBeEnabled();
    await expect(dialog).toContainText('9 actividades registradas');
    await expect(dialog).toContainText('Hallazgos internos');
    await expect(dialog.getByRole('checkbox')).toHaveCount(0);
    await button('Cancelar').click();
    expect((await visit.get()).get('estado')).toBe('programada');
    await close.click();
    await expect(dialog.getByLabel('Observaciones (opcional)')).toHaveAccessibleDescription(
      /El aviso al custodio incluye estas observaciones.*Los hallazgos y las notas por actividad quedan internos/u,
    );
    await dialog.getByLabel('Fecha de realización').fill('2026-01-03');
    await dialog.getByLabel('Observaciones (opcional)').fill('Revisión de laboratorio');
    await button('Agregar hallazgo').click();
    await expect(button('Confirmar cierre')).toBeDisabled();
    await dialog.getByLabel('Hallazgo 1', { exact: true }).fill('Puerto pendiente de revisión');
    await button('Agregar hallazgo').click();
    await dialog.getByLabel('Hallazgo 2', { exact: true }).fill('Revisar cable');
    await button('Quitar hallazgo 2').click();
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await button('Confirmar cierre').click();
    await expectClosureStatus(page, f.shared, '03/01/2026');
    await expect(closureStatus(page)).not.toContainText(/laboratorio|Puerto pendiente/u);
    await mode.selectOption('pendientes');
    await expect(page.getByRole('table')).toContainText('1 de 1 pendiente');
    await view.click();
    await expect(dialog).toContainText('Revisión de laboratorio');
    await expect(dialog).toContainText('Sin custodio. No se envió correo.');
    await expect(dialog).toContainText('1 pendiente');
    await button('Resolver hallazgo 1').click();
    await expect(dialog.getByLabel('Nota de solución')).toBeFocused();
    await dialog.getByLabel('Nota de solución').fill('Borrador de solución');
    await button('Cancelar').click();
    expect((await visit.collection('eventos').get()).size).toBe(1);
    await button('Resolver hallazgo 1').click();
    await expect(dialog.getByLabel('Nota de solución')).toHaveValue('');
    await expect(button('Confirmar solución')).toBeDisabled();
    await dialog.getByLabel('Nota de solución').fill('Puerto reparado');
    await button('Confirmar solución').click();
    await expect(dialog).toContainText('Puerto reparado');
    await expect(dialog).toContainText('1 resuelto');
    await expect(dialog.getByRole('article')).toContainText('Resuelto');
    await expect(button('Resolver hallazgo 1')).toHaveCount(0);
    expect((await visit.collection('eventos').get()).size).toBe(2);
    await button('Cerrar').click();
    await expect(closureStatus(page)).toHaveCount(0);
    await expect(page.getByText('No hay hallazgos pendientes.')).toBeVisible();
    await mode.selectOption('realizadas');
    await expect(page.getByRole('table')).toContainText('Todos resueltos');
    await view.click();
    await profile.update({ 'permisos.mantenimientos': ['ver'] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(dialog).toHaveCount(0);
    await view.click();
    await expect(dialog).toContainText('Sin custodio. No se envió correo.');
    await expect(dialog).toContainText('Puerto reparado');
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await profile.update({ areaIds: [] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(dialog).toHaveCount(0);
    await expect(view).toHaveCount(0);
  } finally {
    await firestore.recursiveDelete(visit);
    await f.cleanup();
  }
});

test('MAN-051 reads a mixed visit at desktop and mobile widths without changing the record', async ({
  page,
}) => {
  test.slow();
  const f = await seedMaintenanceOverview(firestore);
  const visit = firestore.doc('mantenimientos/visita-' + f.shared);
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  const dialog = page.getByRole('dialog', { name: 'Detalle del mantenimiento' });
  const show = page.getByRole('button', { name: 'Ver mantenimiento de ' + f.shared });
  const toggle = dialog.getByRole('button', { name: /Actividades registradas/ });
  const reason = 'Sin unidad local. ' + 'A'.repeat(900);
  try {
    await setSyntheticAccess('usuario', { mantenimientos: ['ver'] });
    await profile.update({ areaIds: [f.area] });
    await visit.update({
      estado: 'realizada',
      version: 3,
      franja: '08:00-10:00',
      versionActividades: 1,
      actividades: emptyActivities().map((a, i) => ({
        ...a,
        estado: i === 3 ? 'noAplica' : 'realizada',
        observacion: i === 3 ? reason : i === 0 ? 'Limpieza completa' : '',
      })),
      cierre: {
        placa: f.shared,
        equipo: 'Estación de prueba',
        areaId: f.area,
        area: 'Laboratorio original',
        fechaRealizada: '2026-01-03',
        tecnico: 'Técnica de prueba',
        custodio: 'Custodio de prueba',
        observaciones: '',
        pendientes: 1,
        total: 2,
        hallazgos: [
          { descripcion: 'Revisar cable', solucion: null },
          {
            descripcion: 'Puerto dañado',
            solucion: 'Puerto sustituido',
            resueltoPor: 'Técnico de soporte',
            fechaResolucion: '2026-01-04',
          },
        ],
      },
    });
    await firestore
      .doc('activos/' + f.shared)
      .update({ areaId: f.otherArea, mantenimientoProgramadoId: FieldValue.delete() });
    const before = await visit.get();
    await login(page);
    await page.goto('/mantenimiento/generales');
    await page.getByLabel('Visitas', { exact: true }).selectOption('realizadas');
    await show.click();
    await expect(dialog).toContainText('Laboratorio original');
    await expect(dialog).toContainText('Cita del 02/01/2026');
    await expect(dialog).toContainText(/08:00.*10:00/);
    await expect(dialog).toContainText('03/01/2026');
    await expect(dialog).toContainText('Técnica de prueba');
    await expect(dialog).toContainText('Custodio de prueba');
    await expect(dialog).toContainText('Sin observaciones');
    await expect(dialog).toContainText('Sin registro del aviso.');
    await expect(dialog).toContainText('1 pendiente · 1 resuelto');
    const findings = dialog.getByRole('article');
    await expect(findings).toHaveCount(2);
    await expect(findings.first()).toContainText('Pendiente');
    await expect(findings.last()).toContainText('Puerto sustituido');
    await expect(findings.last()).toContainText('Técnico de soporte · 04/01/2026');
    await expect(dialog.getByRole('button', { name: /Resolver hallazgo/ })).toHaveCount(0);
    expect(
      await dialog.evaluate((el) => el.clientWidth <= 680 && el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await expect(toggle).toContainText('8 realizadas · 1 no aplica');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(dialog.getByRole('listitem')).toHaveCount(0);
    await toggle.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const activities = dialog.getByRole('listitem');
    await expect(activities).toHaveCount(9);
    await expect(activities.first()).toContainText('Nota · Limpieza completa');
    await expect(activities.nth(3)).toContainText('Motivo · ' + reason);
    await page.setViewportSize({ width: 320, height: 720 });
    await expect(activities.nth(3)).toBeVisible();
    expect(
      await dialog.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          [...el.querySelectorAll('li,article')].every(
            (item) => item.scrollWidth <= item.clientWidth + 1,
          ),
      ),
    ).toBe(true);
    await toggle.press('Space');
    await expect(activities).toHaveCount(0);
    await dialog.press('Escape');
    await expect(show).toBeFocused();
    expect((await visit.get()).updateTime?.isEqual(before.updateTime!)).toBe(true);
    expect((await visit.collection('eventos').get()).empty).toBe(true);
  } finally {
    await f.cleanup();
  }
});

test('MAN-026 returns from login, requires confirmation and shows the reply without granting general access', async ({
  page,
}) => {
  test.slow();
  const f = await seedMaintenance(firestore);
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  const asset = firestore.doc('activos/' + f.assigned);
  const custody = asset.collection('custodias').doc('man-entrega');
  const visit = firestore.doc('mantenimientos/man10-browser');
  const config = firestore.doc('mantenimiento_configuracion/horarios');
  const key = 'a'.repeat(48),
    next = 'b'.repeat(48),
    prefix = '/mantenimiento/invitacion/';
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const narrow = async () =>
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  try {
    await setSyntheticAccess('usuario', {});
    await profile.update({ areaIds: [] });
    await custody.create({ usuarioId: profile.id, nombre: 'Prueba', fechaEntrega: new Date() });
    await asset.update({ mantenimientoProgramadoId: visit.id });
    await visit.create({
      invitacionId: key,
      respuestaInvitacion: null,
      estado: 'programada',
      activoId: f.assigned,
      areaId: f.area,
      version: 1,
      fechaProgramada: '2099-02-12',
      custodiaId: custody.id,
      usuarioCustodioId: profile.id,
    });
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(prefix + key);
    await expect(page).toHaveURL(new RegExp('/login\\?invitacion=' + key + '$'));
    await button('Iniciar sesión con Google').click();
    await expect(page).toHaveURL(new RegExp(prefix + key + '$'));
    await expect(button('Aceptar visita')).toBeVisible();
    await expect(button('Mantenimiento')).toHaveCount(0);
    await narrow();
    await button('Aceptar visita').click();
    await button('Cancelar').click();
    expect((await visit.collection('eventos').get()).size).toBe(0);
    await button('Aceptar visita').click();
    await button('Confirmar aceptación').click();
    await expect(page.getByText(/Visita aceptada/)).toBeVisible();
    await page.reload();
    await expect(page.getByText(/Visita aceptada/)).toBeVisible();
    await expect(button('Cambiar horario')).toHaveCount(0);
    await visit.update({
      invitacionId: next,
      respuestaInvitacion: null,
      version: 3,
      fechaProgramada: '2099-02-15',
    });
    await page.reload();
    await expect(page.getByRole('alert')).toContainText('Invitación no disponible');
    await expect(page.getByText(f.assigned, { exact: true })).toHaveCount(0);
    await config.create({
      revision: 1,
      franjas: [{ dia: 7, inicio: '09:00', fin: '10:00', cupo: 1 }],
    });
    await page.goto(prefix + next);
    await button('Cambiar horario').click();
    await page.getByLabel('Nueva fecha').fill('2099-03-01');
    await page.getByLabel('Horario disponible (Cancún)').selectOption('09:00-10:00');
    await narrow();
    await button('Confirmar cambio').click();
    await expect(page.getByText(/Cambio de horario confirmado/)).toBeVisible();
    await expect(page.getByText('01/03/2099')).toBeVisible();
    await narrow();
    await custody.update({ fechaDevolucion: new Date() });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page.getByRole('alert')).toContainText('Invitación no disponible');
    await custody.update({ fechaDevolucion: FieldValue.delete() });
    await profile.update({ areaIds: [f.area], permisos: { mantenimientos: ['ver'] } });
    await page.goto('/mantenimiento/generales');
    await expect(page.getByRole('table')).toContainText('Cambio confirmado');
  } finally {
    await firestore.recursiveDelete(visit);
    await Promise.all([
      config.delete(),
      firestore.doc('mantenimiento_cupos/2099-03-01').delete(),
      custody.delete(),
      profile.update({ areaIds: [] }),
    ]);
    await f.cleanup();
  }
});

test('MAN-020 MAN-021 MAN-022 MAN-047 distinguishes simulated mail and unassigned computers across a batch and reschedule', async ({
  page,
}) => {
  test.slow();
  const f = await seedMaintenance(firestore);
  const person = firestore.doc('usuarios/aviso-e2e');
  const delivery = firestore.doc('activos/' + f.assigned + '/custodias/man-entrega');
  const select = (plate: string) =>
    page.getByRole('checkbox', { name: 'Seleccionar ' + plate, exact: true });
  const list = page.getByRole('list', { name: 'Avisos de correo' });
  const confirm = async (action: string, date: string) => {
    await page.getByRole('button', { name: action, exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Fecha de la visita').fill(date);
    await dialog.getByRole('button', { name: 'Confirmar fecha' }).click();
    await expect(dialog).toHaveCount(0);
  };
  try {
    await setSyntheticAccess('usuario', { mantenimientos: ['ver', 'programar'] });
    const operator = firestore.doc('usuarios/synthetic-admin-e2e');
    await operator.update({ areaIds: [f.area] });
    await person.create({
      activo: true,
      areaIds: [],
      correo: 'aviso-e2e@tecplayacar.edu.mx',
      nombre: 'Custodio QA',
    });
    await delivery.create({
      usuarioId: person.id,
      nombre: 'Custodio QA',
      fechaEntrega: new Date(),
    });
    await login(page);
    await page.goto('/mantenimiento/programar');
    await page.setViewportSize({ width: 320, height: 720 });
    await select(f.assigned).check();
    await select(f.shared).check();
    await confirm('Programar (2)', '2099-02-12');
    await expect(page.getByText('Visitas confirmadas: 2 de 2.')).toBeVisible();
    const result = page.getByRole('status').filter({ has: list });
    await expect(result).toContainText('Invitaciones enviadas: 0.');
    await expect(result).toContainText('12/02/2099');
    await expect(result).toBeInViewport();
    await expect(result.locator('.alert--success')).toHaveCount(0);
    await expect(list.getByRole('listitem').filter({ hasText: f.assigned })).toContainText(
      'Correo simulado. No se envió.',
    );
    await expect(list.getByRole('listitem').filter({ hasText: f.shared })).toContainText(
      'Sin custodio. No se envió correo.',
    );
    await expect(list).not.toContainText('@');
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await person.update({ activo: false });
    await select(f.assigned).check();
    await confirm('Reprogramar (1)', '2099-02-13');
    await expect(list.getByRole('listitem')).toHaveCount(1);
    await expect(list).toContainText('Sin destinatario activo');
    await expect(result).toContainText('Mantenimiento reprogramado');
    await expect(result).toContainText('13/02/2099');
    await expect(result).not.toContainText('12/02/2099');
    await expect(result).not.toContainText('Invitación enviada');
    await operator.update({ 'permisos.mantenimientos': ['ver'] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page).toHaveURL(/\/dashboard$/u);
    await expect(list).toHaveCount(0);
  } finally {
    for (const id of [f.shared, f.assigned]) {
      const pointer = (await firestore.doc('activos/' + id).get()).get('mantenimientoProgramadoId');
      if (pointer) await firestore.recursiveDelete(firestore.doc('mantenimientos/' + pointer));
    }
    await Promise.all([person.delete(), delivery.delete()]);
    await f.cleanup();
  }
});

test('MAN-017 MAN-018 MAN-019 edits hours, books by computer and changes interval on the same day', async ({
  page,
}) => {
  test.slow();
  const f = await seedMaintenance(firestore);
  const ids = [f.shared, 'man-otra'];
  const date = '2099-03-01';
  const ledger = firestore.doc('mantenimiento_cupos/' + date);
  const config = firestore.doc('mantenimiento_configuracion/horarios');
  const dialog = page.getByRole('dialog');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const pick = (id: string) =>
    page.getByRole('checkbox', { name: 'Seleccionar ' + id, exact: true });
  const row = (i: number) => dialog.getByRole('group', { name: 'Franja ' + i });
  const fill = async (i: number, start: string, end: string, capacity: string) => {
    await row(i).getByLabel('Inicio').fill(start);
    await row(i).getByLabel('Fin').fill(end);
    await row(i).getByLabel('Cupo').fill(capacity);
  };
  try {
    await setSyntheticAccess('admin');
    await login(page);
    await page.goto('/configuraciones/horarios-mantenimiento');
    await page.setViewportSize({ width: 320, height: 720 });
    await button('Editar horario de Domingo').click();
    await fill(1, '09:00', '10:00', '1');
    await button('Agregar franja').click();
    await fill(2, '09:30', '11:00', '2');
    await button('Guardar horario').click();
    await expect(dialog.getByRole('alert')).toContainText('traslapan');
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await row(2).getByLabel('Inicio').fill('10:00');
    await button('Guardar horario').click();
    await expect(page.getByText(/Horario semanal guardado/u)).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 850 });
    await page.goto('/mantenimiento/programar');
    for (const id of ids) await pick(id).check();
    await button('Programar (2)').click();
    const day = dialog.getByLabel('Fecha de la visita');
    const slot = dialog.getByLabel('Franja horaria (Cancún)');
    await day.fill('2099-03-02');
    await expect(dialog.getByText(/No hay franjas/u)).toBeVisible();
    await expect(button('Confirmar fecha')).toBeDisabled();
    await day.fill(date);
    await expect(slot.locator('option[value="09:00-10:00"]')).toBeDisabled();
    await slot.selectOption('10:00-11:00');
    await button('Confirmar fecha').click();
    await expect(page.getByText('Visitas confirmadas: 2 de 2.')).toBeVisible();
    expect((await ledger.get()).get('ocupados')).toEqual({ '10:00-11:00': 2 });
    await pick(f.shared).check();
    await button('Reprogramar (1)').click();
    await day.fill(date);
    await slot.selectOption('09:00-10:00');
    await button('Confirmar fecha').click();
    await expect(
      page.getByRole('status').filter({ hasText: 'Mantenimiento reprogramado' }),
    ).toContainText('09:00 – 10:00 (Cancún)');
    expect((await ledger.get()).get('ocupados')).toEqual({ '09:00-10:00': 1, '10:00-11:00': 1 });
    await page.goto('/mantenimiento/generales');
    await page.getByLabel('Buscar', { exact: true }).fill('09:00');
    await expect(page.getByRole('row').filter({ hasText: f.shared })).toContainText('09:00');
    await expect(page.getByRole('row').filter({ hasText: ids[1] })).toHaveCount(0);
  } finally {
    for (const id of ids) {
      const pointer = (await firestore.doc('activos/' + id).get()).get('mantenimientoProgramadoId');
      if (pointer) await firestore.recursiveDelete(firestore.doc('mantenimientos/' + pointer));
    }
    await Promise.all([ledger.delete(), config.delete(), f.cleanup()]);
  }
});

test('MAN-009 MAN-010 selects across pages and filters and reports a concurrent change per asset', async ({
  page,
}) => {
  test.slow();
  const fixture = await seedMaintenanceOverview(firestore);
  const newId = 'man-lote-nuevo';
  const asset = firestore.doc('activos/' + newId);
  const booked = ['man-fila-0', fixture.assigned, fixture.shared];
  try {
    await asset.create({
      placa: newId,
      nombre: newId,
      areaId: fixture.area,
      modeloId: fixture.pcModel,
      tipoEstado: 'deployable',
    });
    await setSyntheticAccess('usuario', { mantenimientos: ['ver', 'programar'] });
    await firestore
      .doc('usuarios/synthetic-admin-e2e')
      .update({ areaIds: [fixture.area, fixture.otherArea] });
    await login(page);
    await page.goto('/mantenimiento/programar');
    const pick = (id: string) =>
      page.getByRole('checkbox', { name: 'Seleccionar ' + id, exact: true });
    await pick(booked[0]).check();
    await page.getByRole('button', { name: 'Página siguiente' }).click();
    await pick(fixture.assigned).check();
    const search = page.getByLabel('Buscar equipos');
    await search.fill(fixture.shared);
    await pick(fixture.shared).check();
    await page.getByLabel('Visita', { exact: true }).selectOption('sin');
    await search.fill('');
    await pick(newId).check();
    await expect(page.getByText('4 equipos seleccionados')).toBeVisible();
    await page.getByRole('button', { name: 'Programar (1)', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('listitem')).toHaveCount(1);
    await dialog.getByLabel('Fecha de la visita').fill('2099-03-10');
    await dialog.getByRole('button', { name: 'Confirmar fecha' }).click();
    await expect(
      page.getByRole('status').filter({ hasText: 'Mantenimiento programado' }),
    ).toContainText(newId);
    await page.getByRole('button', { name: 'Reprogramar (3)', exact: true }).click();
    await expect(dialog.getByRole('listitem')).toHaveCount(3);
    await firestore.doc('activos/' + fixture.shared).update({ areaId: fixture.otherArea });
    await dialog.getByLabel('Fecha de la visita').fill('2099-03-11');
    await dialog.getByRole('button', { name: 'Confirmar fecha' }).click();
    await expect(page.getByText('Visitas confirmadas: 2 de 3.')).toBeVisible();
    await expect(page.getByRole('list', { name: 'Equipos pendientes' })).toContainText(
      fixture.shared,
    );
    for (const id of booked) {
      const visit = firestore.doc('mantenimientos/visita-' + id);
      expect((await visit.get()).get('version')).toBe(id === fixture.shared ? 1 : 2);
      expect((await visit.collection('eventos').get()).size).toBe(id === fixture.shared ? 0 : 1);
    }
  } finally {
    const pointer = (await asset.get()).get('mantenimientoProgramadoId');
    if (pointer) await firestore.recursiveDelete(firestore.doc('mantenimientos/' + pointer));
    for (const id of booked)
      await firestore.recursiveDelete(firestore.doc('mantenimientos/visita-' + id));
    await asset.delete();
    await fixture.cleanup();
  }
});

test('MAN-013 MAN-014 MAN-048 edits and reviews the template and uses the visit edition on mobile', async ({
  page,
}) => {
  test.slow();
  const f = await seedMaintenanceOverview(firestore);
  const visit = firestore.doc('mantenimientos/visita-' + f.shared);
  const config = firestore.doc('mantenimiento_configuracion/plantilla');
  const version = firestore.doc('mantenimiento_plantillas/1');
  try {
    await setSyntheticAccess('admin');
    await login(page);
    await page.goto('/configuraciones/mantenimiento');
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    await button('Editar plantilla').click();
    const dialog = page.getByRole('dialog');
    const preview = dialog.getByRole('article');
    await expect(preview.getByRole('row')).toHaveCount(10);
    await expect(dialog.getByLabel(/^(Institución|Unidad responsable|Título)$/u)).toHaveCount(0);
    await expect(dialog.locator('input[type=file]')).toHaveCount(2);
    const logo = (base64: string) => ({
      name: 'prueba.png',
      mimeType: 'image/png',
      buffer: Buffer.from(base64, 'base64'),
    });
    const wide = logo(
      'iVBORw0KGgoAAAANSUhEUgAAAAUAAAABCAIAAACZnPOkAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADUlEQVQImWP4z8CAjAAs4wT8TrSp/QAAAABJRU5ErkJggg==',
    );
    const narrow = logo(
      'iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAD0lEQVQImWNgYPjPwPAfAAUCAf/5sa6FAAAAAElFTkSuQmCC',
    );
    const left = dialog.getByLabel('Logotipo institucional', { exact: true });
    const right = dialog.getByLabel('Logotipo de la unidad', { exact: true });
    const institution = preview.getByAltText('Logotipo institucional');
    const unit = preview.getByAltText('Logotipo de la unidad');
    await right.setInputFiles(wide);
    await expect(unit).toHaveJSProperty('naturalWidth', 5);
    const position = await unit.boundingBox();
    await left.setInputFiles(wide);
    await expect(institution).toHaveJSProperty('naturalWidth', 5);
    await left.setInputFiles(narrow);
    await expect(institution).toHaveJSProperty('naturalWidth', 2);
    await expect(unit).toHaveJSProperty('naturalWidth', 5);
    expect((await institution.boundingBox())!.x).toBeLessThan(position!.x);
    await button('Quitar logotipo institucional').click();
    await expect(institution).toHaveCount(0);
    expect((await unit.boundingBox())!.x).toBeCloseTo(position!.x, 0);
    await left.setInputFiles(narrow);
    await expect(institution).toHaveJSProperty('naturalWidth', 2);
    await expect(preview).toContainText('Fecha realizada');
    await expect(preview).toContainText('Firma del custodio');
    await button('Actividades').click();
    await button('Quitar actividad 1').click();
    await expect(dialog.getByLabel('Actividad 1', { exact: true })).toHaveValue(
      /Revisar los cables/u,
    );
    await button('Bajar actividad 1').click();
    await expect(dialog.getByLabel('Actividad 1', { exact: true })).toHaveValue(/espacio libre/u);
    await button('Agregar actividad').click();
    await button('Guardar borrador').click();
    await expect(dialog.getByRole('alert')).toContainText('actividades distintas');
    await dialog
      .getByLabel('Actividad 9', { exact: true })
      .fill('Verificar el adaptador de ejemplo');
    await button('Subir actividad 9').click();
    await expect(dialog.getByLabel('Actividad 8', { exact: true })).toHaveValue(
      'Verificar el adaptador de ejemplo',
    );
    await button('Quitar actividad 9').click();
    await expect(preview.getByRole('row')).toHaveCount(9);
    await button('Textos y firmas').click();
    await dialog
      .getByLabel('Título en las propiedades del PDF')
      .fill('Mantenimiento del laboratorio');
    await expect(preview).not.toContainText('Mantenimiento del laboratorio');
    await dialog.getByLabel('Firma del técnico').fill('Técnico de prueba');
    await expect(preview).toContainText('Técnico de prueba');
    await button('Guardar borrador').click();
    await expect(button('Continuar borrador')).toBeEnabled();
    expect((await config.get()).get('version')).toBe(0);
    await page.setViewportSize({ width: 320, height: 720 });
    await button('Continuar borrador').click();
    await expect(institution).toHaveJSProperty('naturalWidth', 2);
    await expect(unit).toHaveJSProperty('naturalWidth', 5);
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await button('Publicar plantilla').click();
    await expect(preview.getByRole('row')).toHaveCount(9);
    await expect(preview).toContainText('Verificar el adaptador de ejemplo');
    await button('Volver a editar').click();
    expect((await version.get()).exists).toBe(false);
    await button('Publicar plantilla').click();
    await button('Confirmar publicación').click();
    await expect(button('Usar versión 1 como borrador')).toBeEnabled();
    await button('Usar versión inicial como borrador').click();
    await expect(preview.getByRole('img')).toHaveCount(0);
    await expect(preview.getByRole('row')).toHaveCount(10);
    await button('Cancelar').click();
    await expect(dialog).toHaveCount(0);
    expect((await config.get()).get('version')).toBe(1);
    await visit.update({ plantillaVersion: 1 });
    await page.goto('/mantenimiento/generales');
    await page.getByLabel('Buscar', { exact: true }).fill(f.shared);
    await button('Registrar actividades de ' + f.shared).click();
    const results = dialog.getByRole('combobox');
    await expect(results).toHaveCount(8);
    await expect(dialog).toContainText('Verificar el adaptador de ejemplo');
    await results.last().selectOption('realizada');
    await button('Guardar avances').click();
    await expect(dialog).toHaveCount(0);
    expect((await visit.get()).get('actividades')[7].estado).toBe('realizada');
    await page.goto('/configuraciones/mantenimiento');
    await button('Editar plantilla').click();
    await setSyntheticAccess('usuario', { mantenimientos: ['ver', 'registrar'] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page).toHaveURL(/\/dashboard$/u);
    await expect(dialog).toHaveCount(0);
  } finally {
    await Promise.all([version.delete(), config.delete(), firestore.recursiveDelete(visit)]);
    await f.cleanup();
  }
});

test('MAN-015 MAN-016 generates a printable field sheet with scoped access, download and revocation', async ({
  page,
}) => {
  test.slow();
  const f = await seedMaintenanceOverview(firestore);
  const visit = firestore.doc('mantenimientos/visita-' + f.shared);
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  try {
    await setSyntheticAccess('usuario', { mantenimientos: ['ver', 'registrar'] });
    await profile.update({ areaIds: [f.area] });
    await login(page);
    await page.goto('/mantenimiento/generales');
    await page.getByLabel('Buscar', { exact: true }).fill(f.shared);
    await page.setViewportSize({ width: 320, height: 720 });
    const open = page.getByRole('button', { name: 'Generar PDF de ' + f.shared, exact: true });
    const before = await visit.get();
    await open.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'PDF de mantenimiento' });
    await expect(dialog).toContainText('Plantilla inicial');
    const download = dialog.getByRole('link', { name: 'Descargar PDF' });
    const frame = dialog.locator('iframe');
    await expect(frame).toHaveAttribute('src', /^blob:/u);
    await expect(download).toHaveAttribute('href', (await frame.getAttribute('src'))!);
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    const event = page.waitForEvent('download');
    await download.click();
    const file = await event;
    expect(file.suggestedFilename()).toBe('Mantenimiento-' + f.shared + '-2026-01-02.pdf');
    const parts: Buffer[] = [];
    for await (const chunk of await file.createReadStream()) parts.push(Buffer.from(chunk));
    expect(Buffer.concat(parts).subarray(0, 5).toString()).toBe('%PDF-');
    const print = dialog.getByRole('button', { name: 'Imprimir', exact: true });
    await expect(print).toBeEnabled();
    await print.click();
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Cerrar diálogo' }).click();
    await expect(dialog).toHaveCount(0);
    await open.click();
    await expect(download).toBeVisible();
    await profile.update({ 'permisos.mantenimientos': ['ver'] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(dialog).toHaveCount(0);
    await expect(open).toHaveCount(0);
    expect((await visit.get()).updateTime).toEqual(before.updateTime);
    expect((await visit.collection('eventos').get()).empty).toBe(true);
  } finally {
    await f.cleanup();
  }
});

test('MAN-011 captures partial activities, explains exceptions, corrects progress and respects revocation', async ({
  page,
}) => {
  test.slow();
  const f = await seedMaintenanceOverview(firestore);
  const visit = firestore.doc('mantenimientos/visita-' + f.shared);
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  try {
    await setSyntheticAccess('usuario', { mantenimientos: ['ver', 'registrar'] });
    await profile.update({ areaIds: [f.area] });
    await login(page);
    await page.goto('/mantenimiento/generales');
    await page.getByLabel('Buscar', { exact: true }).fill(f.shared);
    await page.setViewportSize({ width: 320, height: 720 });
    const opener = page.getByRole('button', {
      name: 'Registrar actividades de ' + f.shared,
      exact: true,
    });
    await opener.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog'),
      results = dialog.getByRole('combobox'),
      save = dialog.getByRole('button', { name: 'Guardar avances' });
    await expect(results).toHaveCount(9);
    await expect(results.first()).toHaveValue('pendiente');
    await results.first().selectOption('realizada');
    await results.nth(6).selectOption('noAplica');
    await expect(save).toBeDisabled();
    await dialog.getByLabel('Motivo (obligatorio)').fill('Equipo de laboratorio sin Office.');
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await save.click();
    await expect(page.getByText('Avances guardados para ' + f.shared + '.')).toBeVisible();
    await opener.click();
    await expect(results.first()).toHaveValue('realizada');
    await expect(results.nth(1)).toHaveValue('pendiente');
    await expect(results.nth(6)).toHaveValue('noAplica');
    await expect(dialog.getByLabel('Motivo (obligatorio)')).toHaveValue(
      'Equipo de laboratorio sin Office.',
    );
    await results.nth(1).selectOption('realizada');
    await save.click();
    await expect(dialog).toHaveCount(0);
    expect((await visit.get()).data()).toMatchObject({
      estado: 'programada',
      versionActividades: 2,
      version: 1,
    });
    await opener.click();
    await expect(results).toHaveCount(9);
    await profile.update({ 'permisos.mantenimientos': ['ver'] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(dialog).toHaveCount(0);
    await expect(opener).toHaveCount(0);
  } finally {
    await firestore.recursiveDelete(visit);
    await f.cleanup();
  }
});

test('AUD-FUN-001 regulariza una reserva anterior con motivo y sin captura a 320 px', async ({
  page,
}) => {
  const f = await seedMaintenanceOverview(firestore);
  const visit = firestore.doc('mantenimientos/visita-' + f.archived);
  try {
    await setSyntheticAccess('usuario', { mantenimientos: ['ver', 'programar'] });
    await firestore.doc('usuarios/synthetic-admin-e2e').update({ areaIds: [f.area] });
    await login(page);
    await page.goto('/mantenimiento/generales');
    await page.getByRole('button', { name: 'Visitas por regularizar (2)' }).click();
    await page.setViewportSize({ width: 320, height: 740 });
    await expect(page.getByRole('button', { name: /Registrar actividades de/ })).toHaveCount(0);
    const cancel = page.getByRole('button', { name: 'Cancelar visita de ' + f.archived });
    await cancel.click();
    const dialog = page.getByRole('dialog');
    const confirm = dialog.getByRole('button', { name: 'Confirmar cancelación' });
    await expect(confirm).toBeDisabled();
    await dialog.getByLabel('Motivo de cancelación').fill('Retiro QA');
    await expect(confirm).toBeEnabled();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBe(0);
    await confirm.click();
    await expect(
      page.getByText('Visita cancelada para ' + f.archived + '. Se conservó el historial.'),
    ).toBeVisible();
    await expect(cancel).toHaveCount(0);
    expect((await visit.get()).get('cancelacion.motivo')).toBe('Retiro QA');
  } finally {
    for (const row of (await visit.collection('eventos').get()).docs) await row.ref.delete();
    await f.cleanup();
  }
});

test('MAN-007 MAN-008 lists maintenance by current area, searches, paginates and revokes access', async ({
  page,
}) => {
  test.slow();
  const fixture = await seedMaintenanceOverview(firestore);
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  try {
    await setSyntheticAccess('usuario', { mantenimientos: ['ver'] });
    await profile.update({ areaIds: [fixture.area, fixture.otherArea] });
    await login(page);
    await page.getByRole('button', { name: 'Mantenimiento', exact: true }).click();
    await page.getByRole('link', { name: 'Ver mantenimientos generales' }).click();
    await expect(page.getByRole('heading', { name: 'Ver mantenimientos generales' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Programar mantenimiento', exact: true }),
    ).toHaveCount(0);
    await expect(page.getByRole('cell', { name: 'Técnica de prueba', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Página siguiente' }).click();
    await expect(page.getByText('Página 2 de 2')).toBeVisible();
    const area = page.getByLabel('Filtrar por área'),
      search = page.getByLabel('Buscar', { exact: true });
    await area.selectOption(fixture.otherArea);
    await expect(page.getByRole('table').getByRole('row')).toHaveCount(2);
    await search.fill('Sin custodio');
    await expect(page.getByRole('table')).toContainText('man-otra');
    await search.fill(fixture.assigned);
    await expect(page.getByText('No hay visitas que coincidan con los filtros.')).toBeVisible();
    await page.getByRole('button', { name: 'Limpiar filtros' }).click();
    await page.setViewportSize({ width: 320, height: 720 });
    await search.fill('tecnica');
    await expect(page.getByRole('table')).toContainText(fixture.assigned);
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      )
      .toBe(0);
    await profile.update({ areaIds: [] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(
      page.getByText('No tiene áreas asignadas para consultar mantenimientos generales.'),
    ).toBeVisible();
    await profile.update({ permisos: { misMantenimientos: ['ver'] } });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page).toHaveURL(/\/dashboard$/u);
    await page.goto('/mantenimiento/generales');
    await expect(page).toHaveURL(/\/dashboard$/u);
  } finally {
    await fixture.cleanup();
  }
});

test('MAN-034 MAN-036 presents personal visits only, opens a current invitation without accepting and revokes access at 320px', async ({
  page,
}) => {
  test.slow();
  const f = await seedMaintenanceOverview(firestore);
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  const custody = firestore.doc('activos/' + f.assigned + '/custodias/man-entrega');
  const visit = firestore.doc('mantenimientos/visita-' + f.assigned);
  const done = firestore.doc('mantenimientos/man13-realizada');
  const key = '8'.repeat(48),
    url = '/mantenimiento/mis-mantenimientos';
  const table = page.getByRole('table');
  const mode = page.getByLabel('Visitas', { exact: true });
  const search = page.getByLabel('Buscar', { exact: true });
  const narrow = async () =>
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  try {
    await setSyntheticAccess('usuario', { misMantenimientos: ['ver'] });
    await profile.update({ areaIds: [] });
    await custody.update({
      usuarioId: profile.id,
      fechaEntrega: Timestamp.fromDate(new Date('2025-01-01')),
    });
    await visit.update({
      fechaProgramada: '2099-06-12',
      franja: '09:00-10:00',
      invitacionId: key,
      respuestaInvitacion: null,
      usuarioCustodioId: profile.id,
      custodiaId: custody.id,
    });
    await done.create({
      activoId: f.assigned,
      estado: 'realizada',
      fechaCierre: Timestamp.fromDate(new Date('2026-01-12')),
      cierre: {
        usuarioCustodioId: profile.id,
        custodiaId: custody.id,
        fechaRealizada: '2026-01-11',
        placa: f.assigned,
        equipo: 'Portátil',
        observaciones: 'Revisión completa',
        tecnico: 'Privado',
        hallazgos: [{ descripcion: 'Privado' }],
      },
    });
    await login(page);
    await page.setViewportSize({ width: 320, height: 720 });
    await page.getByRole('button', { name: 'Mostrar menú principal' }).click();
    await page.getByRole('button', { name: 'Mantenimiento', exact: true }).click();
    await page.getByRole('link', { name: 'Mis mantenimientos', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Mis mantenimientos' })).toBeVisible();
    await expect(table).toContainText('09:00 – 10:00');
    await expect(table).not.toContainText(f.shared);
    await expect(page.getByLabel('Filtrar por área')).toHaveCount(0);
    await narrow();
    await page.getByRole('link', { name: /Revisar y responder/ }).click();
    await expect(page.getByRole('button', { name: 'Aceptar visita' })).toBeVisible();
    expect((await visit.get()).get('respuestaInvitacion')).toBeNull();
    expect((await visit.collection('eventos').get()).empty).toBe(true);
    await page.goto(url);
    await mode.selectOption('realizadas');
    await expect(table).toContainText('Revisión completa');
    await expect(table).toContainText('11/01/2026');
    await expect(table).not.toContainText('Privado');
    await expect(table.getByRole('link')).toHaveCount(0);
    await search.fill('Privado');
    await expect(page.getByText('No hay resultados para esta búsqueda.')).toBeVisible();
    await search.fill('revision');
    await expect(table).toContainText('Portátil');
    await narrow();
    await profile.update({ 'permisos.misMantenimientos': [] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page).toHaveURL(/\/dashboard$/u);
    await page.goto(url);
    await expect(page).toHaveURL(/\/dashboard$/u);
  } finally {
    await done.delete();
    await f.cleanup();
  }
});

test('MAN-004 shows each permitted maintenance option at 320px and removes the revoked group', async ({
  page,
}) => {
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  await setSyntheticAccess('usuario', { misMantenimientos: ['ver'] });
  await profile.update({ areaIds: [] });
  await login(page);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.getByRole('button', { name: 'Mostrar menú principal' }).click();
  const toggle = page.getByRole('button', { name: 'Mantenimiento', exact: true });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const group = page.locator('#maintenance-navigation');
  const own = group.getByRole('link', { name: 'Mis mantenimientos', exact: true });
  const general = group.getByRole('link', { name: 'Ver mantenimientos generales' });
  await expect(own).toHaveAttribute('href', '/mantenimiento/mis-mantenimientos');
  await expect(general).toHaveCount(0);
  const refresh = () => page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await profile.update({ 'permisos.mantenimientos': ['ver'] });
  await refresh();
  await expect(general).toBeVisible();
  await expect(own).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  await profile.update({ 'permisos.misMantenimientos': [] });
  await refresh();
  await expect(own).toHaveCount(0);
  await expect(general).toBeVisible();
  await profile.update({ 'permisos.mantenimientos': [] });
  await refresh();
  await expect(toggle).toHaveCount(0);
});

test('RESP-009 RESP-008 shows only permitted options and reacts to revocation at 320px', async ({
  page,
}) => {
  await setSyntheticAccess('usuario', {
    ...emptyPermissions,
    misResponsivas: ['ver'],
    responsivas: ['ver'],
  });
  await login(page);
  await page.setViewportSize({ width: 320, height: 700 });
  const menu = page.getByRole('button', { name: 'Mostrar menú principal' });
  await menu.click();
  const toggle = page.getByRole('button', { name: 'Responsivas', exact: true });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const group = page.locator('#responsivas-navigation');
  await expect(group.getByRole('link', { name: 'Mis responsivas' })).toHaveAttribute(
    'href',
    '/responsivas/mis-responsivas',
  );
  await expect(group.getByRole('link', { name: 'Ver responsivas' })).toHaveAttribute(
    'href',
    '/responsivas/generales',
  );
  await expect(page.getByRole('link', { name: 'Activos' })).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  const ref = firestore.doc('usuarios/synthetic-admin-e2e');
  await ref.update({ 'permisos.responsivas': [] });
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(group.getByRole('link')).toHaveCount(1);
  await expect(group.getByRole('link')).toHaveAccessibleName('Mis responsivas');
  await ref.update({ 'permisos.misResponsivas': [] });
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(toggle).toHaveCount(0);
  await page.goto('/responsivas/generales');
  await expect(page).toHaveURL(/\/dashboard$/u);
});

test('RESP-017 RESP-005 RESP-035 lists personal records without download even with no areas', async ({
  page,
}) => {
  test.slow();
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  await setSyntheticAccess('usuario', { misResponsivas: ['ver'] });
  await profile.update({ areaIds: [] });
  const fixture = await seedPersonal(firestore, adminApp, profile.id, 'r8-other');
  try {
    await login(page);
    await page.goto('/responsivas/mis-responsivas');
    await expect(page.getByRole('heading', { name: 'Mis responsivas' })).toBeVisible();
    const table = page.getByRole('table');
    await expect(table).toContainText(fixture.active.folio);
    await expect(table).not.toContainText(fixture.foreign.folio);
    await page.setViewportSize({ width: 320, height: 740 });
    await expect(table.getByRole('columnheader')).toHaveText([
      'Folio',
      'Activo',
      'Fecha de entrega',
      'Estado del equipo',
      'Estado de la responsiva',
    ]);
    await expect(table.getByRole('cell').nth(1)).toContainText('Equipo al emitir V');
    await expect(table.getByRole('cell').nth(1)).toContainText('QA-V');
    await expect(table).toContainText('Seminuevo');
    await expect(table).toContainText('Por firmar y entregar');
    await expect(table.locator('button, a')).toHaveCount(0);
    await expect(table).not.toContainText('Dato privado QA');
    // El menú lateral cambia el espacio disponible durante la transición a móvil.
    const fitsViewport = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      );
    await expect.poll(fitsViewport).toBe(true);
    await page.getByRole('button', { name: 'Histórico', exact: true }).click();
    await expect(table).toContainText(fixture.closed.folio);
    await expect(table).not.toContainText(fixture.active.folio);
    await expect(table).toContainText('Sin registrar');
    await expect(table).toContainText('Firmada y entregada');
    await expect(table.locator('button, a')).toHaveCount(0);
    await expect(table.getByRole('columnheader')).toHaveCount(5);
    await expect.poll(fitsViewport).toBe(true);
    await profile.update({ 'permisos.misResponsivas': [] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page).toHaveURL(/\/dashboard$/u);
    await page.goto('/responsivas/mis-responsivas');
    await expect(page).toHaveURL(/\/dashboard$/u);
  } finally {
    await fixture.cleanup();
  }
});
test('RESP-021 RESP-018 RESP-013 RESP-029 RESP-033 reviews the official PDF, issues and downloads it from the table', async ({
  page,
}) => {
  test.slow();
  const fixtures = await seedPending(firestore, Timestamp.fromMillis(Date.now() - 86400000), true),
    setup = await seedPdfTemplate(firestore),
    id = fixtures.ids[0]!;
  try {
    await login(page);
    // E1605: exercise a real return through the local callable, then audit both records.
    const asset = firestore.doc('activos/r4-asset-15');
    const custody = asset.collection('custodias').doc((await asset.get()).get('custodiaId'));
    const receipt = firestore.doc('responsivas/' + fixtures.ids[15]);
    await page.goto('/activos');
    const search = page.getByLabel('Buscar', { exact: true });
    await search.fill('R4-15');
    await page.getByRole('button', { name: 'Registrar devolución de R4-15', exact: true }).click();
    const saved = page.waitForResponse(
      (r) =>
        r.url().endsWith('/manageInventoryCustody') &&
        r.request().method() === 'POST' &&
        r.request().postDataJSON().data.operation === 'return',
    );
    await page.getByRole('dialog').getByRole('button', { name: 'Confirmar devolución' }).click();
    const response = await saved;
    expect((await response.json()).result.id).toBe(asset.id);
    await expect(
      page.getByRole('button', { name: 'Asignar activo R4-15', exact: true }),
    ).toBeVisible();
    const [good, returned, record] = await firestore.getAll(asset, custody, receipt);
    expect(good.data()).toMatchObject({ asignado: false, custodiaId: null, versionEstado: 1 });
    expect(returned.data()).toMatchObject({
      vigencia: 'devuelta',
      responsivaId: receipt.id,
      estadoDocumentalAlDevolver: 'pendiente',
      placaDevolucion: 'R4-15',
      fechaDevolucion: expect.any(Timestamp),
    });
    expect(record.data()).toMatchObject({
      activoId: asset.id,
      custodiaId: custody.id,
      estado: 'pendiente',
      emisionVigenteId: null,
    });
    expect((await asset.collection('operaciones_custodia').get()).size).toBe(1);
    expect((await asset.collection('custodias').get()).size).toBe(1);
    expect(
      (await firestore.collection('responsivas').where('activoId', '==', asset.id).get()).size,
    ).toBe(1);
    expect((await receipt.collection('emisiones').get()).empty).toBe(true);
    await page.goto('/responsivas/generales');
    await page.getByLabel('Buscar', { exact: true }).fill('R4-00');
    const row = page.getByRole('row').filter({ hasText: 'R4-00' });
    await page.setViewportSize({ width: 320, height: 740 });
    const generate = row.getByRole('button', { name: 'Generar PDF de R4-00' });
    await generate.scrollIntoViewIfNeeded();
    const target = await generate.boundingBox();
    expect(target?.width).toBeGreaterThanOrEqual(44);
    expect(target?.height).toBeGreaterThanOrEqual(44);
    await expect(generate.locator('svg')).toHaveAttribute('data-icon', 'document-add');
    await expect(generate).toHaveText('');
    await expect(
      row.getByRole('button', { name: 'Ver detalle de R4-00' }).locator('svg'),
    ).toHaveAttribute('data-icon', 'view');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await row.getByRole('button', { name: 'Ver detalle de R4-00' }).focus();
    await page.keyboard.press('Tab');
    await expect(generate).toBeFocused();
    expect(await generate.evaluate((el) => getComputedStyle(el, '::after').content)).toContain(
      'Generar PDF',
    );
    await generate.press('Enter');
    const dialog = page.getByRole('dialog');
    const info = dialog.locator('dl');
    await expect(info).toContainText('Precio de compra');
    await expect(info).toContainText('Sin registrar');
    await expect(info).toContainText('María Otorgante · Coordinación');
    await expect(info).toContainText('José Aprobador · Dirección');
    await expect(info).toContainText('MXN');
    await expect(dialog.getByRole('combobox')).toHaveCount(2);
    await expect(info.locator('input, select, textarea')).toHaveCount(0);
    await dialog.getByLabel('Estado físico').selectOption('Usado');
    const accessories = dialog.getByLabel('Accesorios entregados (obligatorio)');
    const preview = dialog.getByRole('button', { name: 'Vista previa', exact: true });
    await expect(accessories).toHaveValue('');
    await expect(accessories).toHaveAttribute('required', '');
    await expect(accessories).toHaveAccessibleDescription(/Sin accesorios/);
    await expect(preview).toBeDisabled();
    await accessories.fill('  \n  ');
    await accessories.press('Tab');
    await expect(accessories).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.getByRole('alert')).toContainText('Indique los accesorios entregados');
    await expect(preview).toBeDisabled();
    await accessories.fill('Sin accesorios');
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    await expect(preview).toBeEnabled();
    await preview.click();
    await expect(dialog.getByTitle('Vista previa de la responsiva')).toBeVisible();
    const confirm = dialog.getByRole('button', { name: 'Confirmar y emitir PDF' });
    await expect(confirm).toBeVisible();
    expect(
      (await firestore.doc('responsivas_configuracion/serie').get()).get('ultimoReservado'),
    ).toBe(232);
    await accessories.clear();
    await expect(dialog.getByTitle('Vista previa de la responsiva')).toHaveCount(0);
    await expect(confirm).toHaveCount(0);
    await expect(preview).toBeDisabled();
    await accessories.fill('Cargador y ratón');
    await expect(preview).toBeEnabled();
    await preview.click();
    await expect(confirm).toBeVisible();
    await dialog.getByLabel('Observaciones de entrega (opcional)').fill('Revisión física');
    await expect(confirm).toHaveCount(0);
    await preview.click();
    await confirm.click();
    await expect(row).toContainText('QA-233');
    await expect(row).toContainText('Por firmar y entregar');
    const started = page.waitForEvent('download');
    const downloadAction = row.getByRole('button', { name: 'Descargar PDF de R4-00' });
    await expect(downloadAction.locator('svg')).toHaveAttribute('data-icon', 'download');
    await downloadAction.click();
    const download = await started;
    expect(download.suggestedFilename()).toBe('QA-233.pdf');
    const stream = await download.createReadStream(),
      parts: Buffer[] = [];
    for await (const p of stream!) parts.push(Buffer.from(p));
    expect(Buffer.concat(parts).subarray(0, 5).toString()).toBe('%PDF-');
    const manual = row.getByRole('button', { name: 'Confirmar firma y entrega de R4-00' });
    await manual.click();
    const signed = dialog.getByLabel('Se recabaron las firmas correspondientes');
    const received = dialog.getByLabel('Se entregaron el equipo y los accesorios');
    const apply = dialog.getByRole('button', { name: 'Confirmar firma y entrega', exact: true });
    await expect(signed).not.toBeChecked();
    await expect(received).not.toBeChecked();
    await expect(dialog.locator('input[type=file]')).toHaveCount(0);
    await signed.check();
    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await manual.click();
    await expect(signed).not.toBeChecked();
    const dateField = dialog.getByLabel('Fecha efectiva de firma y entrega');
    await dateField.fill((await dateField.getAttribute('min'))!);
    await signed.check();
    await expect(apply).toBeDisabled();
    await received.check();
    await dialog.getByLabel('Observaciones internas (opcional)').fill('Entrega física QA');
    await apply.click();
    await expect(row).toContainText('Firmada y entregada');
    await expect(manual).toHaveCount(0);
    const afterDownload = page.waitForEvent('download');
    await downloadAction.click();
    const twice = await (await afterDownload).createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of twice!) chunks.push(Buffer.from(chunk));
    expect(Buffer.concat(chunks)).toEqual(Buffer.concat(parts));
    await row.getByRole('button', { name: 'Ver detalle de R4-00' }).click();
    await expect(dialog).toContainText('Entrega física QA');
    await expect(dialog.getByRole('heading', { name: 'Historial del expediente' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await page.getByLabel('Estado documental').selectOption('pendiente');
    // A loading table also has zero rows. Require the completed, empty response.
    await expect(
      page.getByRole('heading', { name: 'No se encontraron responsivas' }),
    ).toBeVisible();
    await expect(row).toHaveCount(0);
    await page.getByLabel('Estado documental').selectOption('');
    await row.getByRole('button', { name: 'Anular folio QA-233' }).click();
    const annul = dialog.getByRole('button', { name: 'Confirmar anulación' });
    await expect(annul).toBeDisabled();
    await dialog.getByLabel('Motivo de anulación').fill('Corrección QA');
    await annul.click();
    await expect(row).toContainText('Pendiente de sustitución');
    await row.getByRole('button', { name: 'Ver detalle de R4-00' }).click();
    await expect(dialog).toContainText('Corrección QA');
    await expect(
      dialog.getByRole('button', { name: 'Descargar original anulado QA-233' }),
    ).toBeVisible();
    await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const filter = page.getByLabel('Custodia', { exact: true });
    const filtered = page.waitForResponse((r) => {
      if (!r.url().endsWith('/listResponsivas') || r.request().method() !== 'POST') return false;
      const { vista, search, operation, page: number } = r.request().postDataJSON().data;
      return operation === 'list' && vista === 'cerradas' && search === 'R4-15' && number === 1;
    });
    await filter.selectOption('cerradas');
    await expect(filter).toHaveValue('cerradas');
    await search.fill('R4-15');
    await expect(search).toHaveValue('R4-15');
    const { result } = await (await filtered).json();
    expect(result).toMatchObject({
      total: 1,
      page: 1,
      items: [{ id: receipt.id, placa: 'R4-15', cierre: 'Cerrada sin emisión' }],
    });
    await expect(page.getByRole('row').filter({ hasText: 'R4-15' })).toContainText(
      'Cerrada sin emisión',
    );
    await expect(page.getByRole('row').filter({ hasText: 'R4-15' })).toHaveCount(1);
    await page.getByRole('button', { name: 'Ver detalle de R4-15' }).click();
    await expect(dialog).toContainText('Cerrada sin emisión');
    await expect(dialog.locator('ol li strong')).toHaveText(['Entrega', 'Devolución']);
    await dialog.getByRole('button', { name: 'Cerrar', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    console.info(
      'CAL-002 E1605 R4-15',
      JSON.stringify({
        attempt: test.info().retry,
        run: test.info().repeatEachIndex,
        custody: custody.id,
        record: receipt.id,
        version: good.get('versionEstado'),
        matches: result.total,
        history: 2,
        state: result.items[0].cierre,
      }),
    );
    await page.getByLabel('Custodia', { exact: true }).selectOption('vigentes');
    await firestore.doc('responsivas/' + fixtures.ids[1]).update({ folio: 'QA-RESERVA' });
    await page.getByLabel('Buscar', { exact: true }).fill('R4-01');
    const retry = page.getByRole('button', { name: 'Reintentar emisión de R4-01' });
    await expect(retry.locator('svg')).toHaveAttribute('data-icon', 'retry');
    await retry.click();
    await expect(page.getByRole('button', { name: 'Completar emisión' })).toBeVisible();
  } finally {
    await getStorage(adminApp)
      .bucket('demo-inventario-tup.appspot.com')
      .file('responsivas/' + id + '/inicial/original.pdf')
      .delete({ ignoreNotFound: true });
    await firestore.doc('responsivas/' + id + '/avisos/inicial').delete();
    await firestore.recursiveDelete(firestore.collection('responsivas/' + id + '/eventos'));
    await firestore.doc('responsivas/' + id + '/emisiones/inicial').delete();
    await firestore.doc('responsivas_folios/QA-233').delete();
    await setup.cleanup();
    await fixtures.cleanup();
  }
});
test('RESP-025 RESP-028 RESP-032 configures, reviews and restores a template without issuing a folio', async ({
  page,
}) => {
  test.slow();
  const signers = ['otorgante', 'vistoBueno'];
  const refs = signers.map((key) => firestore.doc('usuarios/r5-' + key));
  const settings = [
    'responsivas_configuracion/plantilla',
    'responsivas_configuracion/serie',
    'responsivas_plantillas/1',
    'responsivas_plantillas/2',
  ];
  const dialog = page.getByRole('dialog');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const tab = async (name: string) => dialog.getByRole('button', { name, exact: true }).click();
  const preview = dialog.getByRole('region', { name: 'Documento de ejemplo' });
  const publish = async (version: number) => {
    await tab('Publicar plantilla');
    await expect(button('Confirmar publicación')).toBeDisabled();
    await dialog.getByRole('checkbox', { name: /Confirmo el prefijo/u }).check();
    await tab('Confirmar publicación');
    await expect(page.getByText('Se publicó la versión ' + version + '.')).toBeVisible();
  };
  try {
    await Promise.all(
      refs.map((r, i) =>
        r.create({
          uid: null,
          rol: 'usuario',
          activo: true,
          nombre: 'Firmante ' + i + ' de nombre compuesto para la muestra institucional',
          correo: 'r5-' + i + '@tecplayacar.edu.mx',
          permisos: {},
          areaIds: [],
        }),
      ),
    );
    await login(page);
    await button('Configuraciones').click();
    await page.getByRole('link', { name: 'Responsivas', exact: true }).click();
    await button('Configurar plantilla').press('Enter');
    await dialog.getByLabel('Razón social').fill('Institución de prueba');
    await dialog.getByLabel('Dirección', { exact: true }).fill('Dirección de ejemplo');
    await dialog.locator('#r-logo').setInputFiles({
      name: 'qa.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        'base64',
      ),
    });
    await expect(preview.getByAltText('Logotipo institucional')).toBeVisible();
    await tab('Textos');
    await dialog.locator('#r-block').selectOption('pie');
    await dialog.locator('#r-text').fill('<script>texto</script> · ');
    await dialog.locator('#r-variable').selectOption('placa');
    await expect(preview).toContainText('<script>texto</script> · DEMO-001');
    await expect(preview.locator('script')).toHaveCount(0);
    await tab('Firmantes');
    for (const key of signers) {
      await dialog.locator('#r-' + key).selectOption('r5-' + key);
      await dialog.locator('#r-cargo-' + key).fill('Cargo ' + key);
    }
    await tab('Diseño');
    await dialog.locator('#r-puntos').fill('12');
    const geometry = () =>
      preview.locator('.paper').evaluate((paper) => {
        const pt = paper.getBoundingClientRect().width / 612;
        const title = paper.querySelector('.document-title')!;
        const signers = [...paper.querySelectorAll('.signature-grid > div')];
        const rect = (el: Element) => el.getBoundingClientRect();
        const gap = (a: Element, b: Element) => Math.round((rect(b).top - rect(a).bottom) / pt);
        const firstSigner = signers[0]!;
        const name = signers[1]!.querySelector('strong')!;
        return {
          beforeTitle: gap(title.previousElementSibling!, title),
          afterTitle: gap(title, title.nextElementSibling!),
          handwriting: gap(firstSigner.parentElement!.previousElementSibling!, firstSigner),
          afterRule: Math.round(parseFloat(getComputedStyle(firstSigner).paddingTop) / pt),
          between: gap(name, name.nextElementSibling!),
          afterPosition: gap(
            name.nextElementSibling!,
            name.nextElementSibling!.nextElementSibling!,
          ),
          nameWeight: getComputedStyle(name).fontWeight,
          roleWeight: getComputedStyle(name.nextElementSibling!).fontWeight,
          rows: new Set(signers.map((el) => Math.round(rect(el).top))).size,
        };
      });
    await expect.poll(geometry).toEqual({
      beforeTitle: 14,
      afterTitle: 8,
      handwriting: 36,
      afterRule: 6,
      between: 5,
      afterPosition: 5,
      nameWeight: '700',
      roleWeight: '400',
      rows: 1,
    });
    await dialog.getByLabel('Distribución de firmas').selectOption('filas');
    await expect.poll(async () => (await geometry()).rows).toBe(3);
    await dialog.getByLabel('Distribución de firmas').selectOption('columnas');
    await dialog.getByRole('checkbox', { name: 'Precio de compra' }).uncheck();
    await expect(preview).not.toContainText('MXN');
    await tab('Folios');
    await dialog.locator('#r-prefix').fill('QA-');
    await dialog.locator('#r-cut').fill('232');
    await expect(preview).toContainText('QA-233');
    await page.setViewportSize({ width: 320, height: 780 });
    await expect.poll(() => dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);
    await tab('Ampliar');
    await tab('Ajustar');
    await tab('Guardar borrador');
    await expect(page.getByText(/Borrador guardado/u)).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.reload();
    await button('Continuar borrador').click();
    await expect(preview).toContainText('Firmante 0');
    await expect(preview.getByAltText('Logotipo institucional')).toBeVisible();
    await publish(1);
    await button('Editar plantilla').click();
    await dialog.getByLabel('Razón social').fill('Segunda versión');
    await tab('Folios');
    await dialog.locator('#r-cut').fill('300');
    await publish(2);
    await button('Recuperar versión 1 como borrador').click();
    await expect(preview).toContainText('QA-301');
    await expect(preview).toContainText('Institución de prueba');
    await expect(preview).not.toContainText('Segunda versión');
    expect((await firestore.collection('responsivas_folios').limit(1).get()).empty).toBe(true);
    await setSyntheticAccess('usuario', { responsivas: ['ver', 'generar'] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page).toHaveURL(/\/dashboard$/u);
    await expect(dialog).toHaveCount(0);
    await page.goto('/configuraciones/responsivas');
    await expect(page).toHaveURL(/\/dashboard$/u);
  } finally {
    await Promise.all(
      [...refs, ...settings.map((path) => firestore.doc(path))].map((ref) => ref.delete()),
    );
  }
});

test('RESP-010 RESP-011 filters current responsivas, preserves the page and revokes the detail', async ({
  page,
}) => {
  test.slow();
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  const { a, b, category, cleanup } = await seedPending(firestore);
  try {
    await setSyntheticAccess('usuario', { responsivas: ['ver'] });
    await profile.update({ areaIds: [a] });
    await login(page);
    await page.getByRole('button', { name: 'Responsivas', exact: true }).click();
    await page.getByRole('link', { name: 'Ver responsivas' }).click();
    await expect(page.getByRole('heading', { name: 'Ver responsivas' })).toBeVisible();
    await expect(page.getByText('11 pendientes de custodias vigentes')).toBeVisible();
    await expect(page.getByText('Restringida')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Activos', exact: true })).toHaveCount(0);
    const search = page.getByRole('searchbox', { name: 'Buscar' });
    await search.fill('nandu ser-10');
    const detail = page.getByRole('button', { name: 'Ver detalle de R4-10' });
    await expect(detail).toBeVisible();
    await page.getByLabel('Área de entrega', { exact: true }).selectOption(a);
    await page.getByLabel('Categoría', { exact: true }).selectOption(category);
    await page.getByLabel('Entrega desde').fill('2026-12-08');
    await expect(page.getByText('No se encontraron responsivas')).toBeVisible();
    await page.getByLabel('Entrega hasta').fill('2026-12-07');
    await expect(page.getByRole('alert')).toBeVisible();
    await page.getByLabel('Entrega desde').fill('2026-12-07');
    await detail.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('SER-10')).toBeVisible();
    await expect(dialog.getByText('Marca Ñandú')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(detail).toBeFocused();
    await expect(search).toHaveValue('nandu ser-10');
    await page.getByRole('button', { name: 'Limpiar filtros' }).click();
    await page.getByRole('button', { name: 'Página siguiente' }).click();
    await expect(page.getByText('Página 2 de 2')).toBeVisible();
    await page.setViewportSize({ width: 320, height: 720 });
    await page.getByRole('button', { name: /Ver detalle de/ }).click();
    await expect(dialog.getByText('Sin emitir')).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.getByText('Página 2 de 2')).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await profile.update({ areaIds: [] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page.getByText('Todavía no tiene áreas asignadas')).toBeVisible();
    await profile.update({ areaIds: [b] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.getByRole('button', { name: 'Ver detalle de R4-11' }).click();
    await expect(dialog.getByText('Restringida')).toBeVisible();
    await profile.update({ 'permisos.responsivas': [] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page).toHaveURL(/\/dashboard$/u);
    await expect(dialog).toHaveCount(0);
    await profile.update({
      areaIds: [a],
      'permisos.responsivas': ['ver'],
      'permisos.activos': ['ver'],
    });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/activos');
    await page.getByRole('searchbox', { name: 'Buscar' }).fill('R4-00');
    const row = page.getByRole('row').filter({ hasText: 'R4-00' });
    await expect(row.getByText('Pendiente', { exact: true })).toBeVisible();
    await row.getByRole('link', { name: 'R4-00' }).click();
    await expect(page).toHaveURL(/\/activos\/ficha\//u);
    const documentState = page.locator('dt:text-is("Responsiva") + dd');
    await expect(documentState).toBeVisible();
    await expect(documentState).toHaveText('Pendiente');
    await profile.update({ 'permisos.responsivas': [] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page.getByText('Responsiva', { exact: true })).toHaveCount(0);
    await expect(documentState).toHaveCount(0);
    await expect(page.getByText('Pendiente', { exact: true })).toHaveCount(0);
  } finally {
    await profile.update({ areaIds: [] });
    await cleanup();
  }
});

test('USR-046 creates a user with just the two personal permissions selected', async ({ page }) => {
  const name = 'Lectura personal E2E';
  const email = 'alta-personal.e2e@tecplayacar.edu.mx';
  const profiles = firestore.collection('usuarios').where('correo', '==', email);
  expect((await profiles.get()).empty).toBe(true);
  try {
    await login(page);
    await page.goto('/usuarios');
    await page.getByRole('button', { name: 'Nuevo usuario' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByLabel('Rol', { exact: true })).toHaveValue('usuario');
    await expect(dialog.getByRole('checkbox')).toHaveCount(1);
    await dialog.getByLabel('Nombre', { exact: true }).fill(name);
    await dialog.getByLabel('Correo institucional', { exact: true }).fill(email);
    await dialog.getByRole('button', { name: 'Guardar usuario' }).click();
    await expect(dialog).toBeHidden();
    await page.getByLabel('Buscar por nombre o correo').fill(email);
    const row = page.getByRole('row').filter({ hasText: email });
    await expect(row.getByText('2 módulos', { exact: true })).toBeVisible();
    await row.getByRole('button', { name: 'Asignar permisos a ' + name }).click();
    for (const [moduleName, label, view] of [
      ['responsivas', 'Ver propias', 'Mis responsivas'],
      ['mantenimientos', 'Ver propios', 'Mis mantenimientos'],
    ] as const) {
      const trigger = dialog.locator('[aria-controls="' + moduleName + '-permissions-panel"]');
      if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
      const personal = dialog.getByLabel(label, { exact: true });
      await expect(personal).toBeVisible();
      await expect(personal).toBeChecked();
      await expect(dialog.getByText(view + ' sin áreas asignadas')).toBeVisible();
      await expect(dialog.locator('#' + moduleName + '-ver')).not.toBeChecked();
    }
    await expect(dialog.locator('input:checked')).toHaveCount(2);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  } finally {
    for (const user of (await profiles.get()).docs) await user.ref.delete();
  }
});

test('RESP-007 USR-022 USR-035 USR-036 ARE-044 assigns registered module permissions through the accessible module accordion', async ({
  page,
}) => {
  const reference = firestore.collection('usuarios').doc('permission-target-e2e');
  await reference.set({
    uid: null,
    nombre: 'Capturista E2E',
    correo: 'capturista.e2e@tecplayacar.edu.mx',
    rol: 'usuario',
    activo: true,
    permisos: { categorias: [], fabricantes: [], modelosActivos: [], campus: [] },
    fechaCreacion: new Date(),
    ultimoAcceso: null,
  });
  try {
    await login(page);
    await page.goto('/usuarios');
    await page.getByLabel('Buscar por nombre o correo').fill('Capturista E2E');
    await page.getByRole('button', { name: 'Asignar permisos a Capturista E2E' }).click();
    const dialog = page.getByRole('dialog');
    const categoriesTrigger = dialog.locator('[aria-controls="categorias-permissions-panel"]');
    const manufacturersTrigger = dialog.locator('[aria-controls="fabricantes-permissions-panel"]');
    const areasTrigger = dialog.locator('[aria-controls="areas-permissions-panel"]');
    const categoriesPanel = dialog.locator('#categorias-permissions-panel');
    const manufacturersPanel = dialog.locator('#fabricantes-permissions-panel');
    await expect(categoriesTrigger).toHaveAttribute('aria-expanded', 'true');
    await expect(areasTrigger).toBeVisible();
    await expect(categoriesPanel).toBeVisible();
    await expect(manufacturersPanel).toBeHidden();
    await manufacturersTrigger.click();
    await expect(categoriesTrigger).toHaveAttribute('aria-expanded', 'false');
    await expect(manufacturersTrigger).toHaveAttribute('aria-expanded', 'true');
    await expect(categoriesPanel).toHaveAttribute('aria-hidden', 'true');
    await expect(categoriesPanel).toHaveAttribute('inert', '');
    await expect(categoriesPanel).toBeHidden();
    await expect(manufacturersPanel).toBeVisible();
    await categoriesTrigger.click();
    await dialog.getByLabel('Editar', { exact: true }).first().check();
    await expect(dialog.getByLabel('Ver', { exact: true }).first()).toBeChecked();
    await dialog.locator('[aria-controls="responsivas-permissions-panel"]').click();
    await dialog.getByLabel('Ver propias', { exact: true }).check();
    await dialog.getByLabel('Generar', { exact: true }).check();
    await expect(dialog.locator('#responsivas-ver')).toBeChecked();
    await dialog.locator('[aria-controls="mantenimientos-permissions-panel"]').click();
    await dialog.getByLabel('Ver propios', { exact: true }).check();
    await dialog.getByLabel('Programar', { exact: true }).check();
    await expect(dialog.locator('#mantenimientos-ver')).toBeChecked();
    await dialog.getByRole('button', { name: 'Guardar permisos' }).click();
    await expect(dialog).toBeHidden();
    expect((await reference.get()).data()?.['permisos']).toEqual({
      categorias: ['ver', 'editar'],
      fabricantes: [],
      modelosActivos: [],
      campus: [],
      areas: [],
      activos: [],
      misResponsivas: ['ver'],
      responsivas: ['ver', 'generar'],
      misMantenimientos: ['ver'],
      mantenimientos: ['ver', 'programar'],
    });
  } finally {
    await reference.delete();
  }
});

test('CAM-038 LAY-028 revokes Ver in the same session without clearing another module', async ({
  page,
}) => {
  await setSyntheticAccess('usuario', {
    ...emptyPermissions,
    categorias: ['ver'],
    campus: ['ver', 'editar'],
  });
  await login(page);
  await page.goto('/configuraciones/campus');
  await expect(page.getByRole('heading', { name: 'Campus' })).toBeVisible();

  await firestore.collection('usuarios').doc('synthetic-admin-e2e').update({
    'permisos.campus': [],
  });
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));

  await expect(page).toHaveURL(/\/dashboard$/u);
  await expect(page.getByRole('link', { name: 'Categorías' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Campus' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
});

test('FAB-022 closes only the dependent dialog when Editar is revoked', async ({ page }) => {
  await setSyntheticAccess('usuario', {
    ...emptyPermissions,
    fabricantes: ['ver', 'editar'],
  });
  await login(page);
  await page.goto('/configuraciones/fabricantes');
  const edit = page.getByRole('button', { name: 'Editar Fabricante E2E' });
  await edit.click();
  await expect(page.getByRole('dialog')).toBeVisible();

  await firestore
    .collection('usuarios')
    .doc('synthetic-admin-e2e')
    .update({
      'permisos.fabricantes': ['ver'],
    });
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));

  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('status')).toContainText('permisos de Fabricantes cambiaron');
  await expect(page).toHaveURL(/\/configuraciones\/fabricantes$/u);
  await expect(page.getByText('Fabricante E2E', { exact: true })).toBeVisible();
  await expect(edit).toHaveCount(0);
});

test('ACT-023 restores direct Activos once and rejects a revoked user before reading', async ({
  page,
}) => {
  test.slow();
  await login(page);
  const calls: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'POST') return;
    const path = new URL(request.url()).pathname;
    if (path.endsWith('/listInventoryAssets')) {
      const data = request.postDataJSON().data;
      calls.push(
        data.operation === 'list' && data.includeAreas === true ? 'list+areas' : data.operation,
      );
    }
    if (path.endsWith('/bootstrapAuthorization') || path.endsWith('/v1/token')) calls.push(path);
  });
  await page.goto('/activos');
  await expect(page.getByRole('heading', { name: 'Inventario activo' })).toBeVisible();
  const results = page
    .getByRole('table', { name: 'Inventario activo' })
    .or(page.getByRole('heading', { name: 'No hay activos registrados' }));
  await expect(results).toBeVisible();
  expect(calls[0]).toBe('authorizeNavigation');
  expect(calls.slice(1)).toEqual(['list+areas']);
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/u);
  calls.length = 0;
  await page.getByRole('link', { name: 'Activos', exact: true }).click();
  await expect(results).toBeVisible();
  expect(calls[0]).toBe('authorizeNavigation');
  expect(calls.slice(1)).toEqual(['list+areas']);
  await setSyntheticAccess('usuario');
  calls.length = 0;
  await page.reload();
  await expect(page).toHaveURL(/\/dashboard$/u);
  expect(calls.filter((call) => !call.endsWith('/v1/token'))).toEqual(['authorizeNavigation']);
  await expect(page.getByRole('link', { name: 'Activos', exact: true })).toHaveCount(0);
  await setAdminActive(false);
  calls.length = 0;
  await page.goto('/activos');
  await expect(page).toHaveURL(/\/login$/u);
  expect(calls).toEqual(['authorizeNavigation']);
});

test('MAN-040 shows authorized history on demand from active and archived assets at 320px', async ({
  page,
}) => {
  test.slow();
  const f = await seedMaintenanceOverview(firestore);
  const profile = firestore.doc('usuarios/synthetic-admin-e2e');
  const visits = Array.from({ length: 12 }, (_, i) =>
    firestore.doc('mantenimientos/e2e-man14-' + i),
  );
  const open = page.getByRole('button', { name: 'Ver historial', exact: true });
  const table = page.getByRole('table', { name: 'Mantenimientos realizados' });
  try {
    const batch = firestore.batch();
    visits.forEach((ref, i) =>
      batch.create(ref, {
        activoId: i === 11 ? f.archived : f.shared,
        estado: 'realizada',
        cierre: {
          areaId: f.area,
          area: 'Laboratorio MAN',
          tecnico: 'Técnico de prueba',
          pendientes: 0,
          total: 1,
          fechaRealizada: '2026-01-' + String(i + 1).padStart(2, '0'),
          observaciones: i === 11 ? 'Activo archivado' : i ? 'Revisión ' + i : '',
          hallazgos: [{ descripcion: 'Solo en generales' }],
        },
      }),
    );
    await batch.commit();
    await setSyntheticAccess('usuario', { activos: ['ver'], mantenimientos: ['ver'] });
    await profile.update({ areaIds: [f.area] });
    await login(page);
    await page.goto('/activos/ficha/' + f.shared);
    await expect(open).toHaveAttribute('aria-expanded', 'false');
    await expect(table).toHaveCount(0);
    await open.press('Enter');
    await expect(page.getByText(/Visita programada.*02\/01\/2026/u)).toBeVisible();
    await expect(table).toContainText('Técnico de prueba');
    await expect(table).toContainText('Todos resueltos');
    await expect(table).not.toContainText('Solo en generales');
    await expect(table.locator('tbody tr').first()).toContainText('11/01/2026');
    await page.setViewportSize({ width: 320, height: 720 });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const root = document.documentElement;
          const region = document.querySelector('#maintenance-history .data-table-region');
          return [
            root.scrollWidth - root.clientWidth,
            region && region.scrollWidth - region.clientWidth,
          ];
        }),
      )
      .toEqual([0, 0]);
    await page.getByRole('button', { name: 'Página siguiente' }).click();
    await expect(table).toContainText('Sin observaciones');
    await page.getByRole('button', { name: 'Ocultar historial' }).click();
    await expect(table).toHaveCount(0);
    await page.goto('/activos/ficha/' + f.projector);
    await open.click();
    await expect(page.getByText('No hay mantenimientos realizados para mostrar.')).toBeVisible();
    await page.goto('/activos/historico/ficha/' + f.archived);
    await open.click();
    await expect(table).toContainText('Activo archivado');
    await expect(page.getByText('Visita programada')).toHaveCount(0);
    await profile.update({ 'permisos.mantenimientos': [] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page.getByRole('heading', { name: 'Historial de mantenimiento' })).toHaveCount(0);
    await expect(page.getByText('No elegible', { exact: true })).toBeVisible();
    await expect(open).toHaveCount(0);
    await expect(table).toHaveCount(0);
  } finally {
    await Promise.all(visits.map((ref) => ref.delete()));
    await f.cleanup();
  }
});

test('MAN-001 MAN-002 filters maintenance computers and displays their eligibility', async ({
  page,
}) => {
  const fixture = await seedMaintenance(firestore);
  try {
    await setSyntheticAccess('usuario', { activos: ['ver'] });
    await firestore.doc('usuarios/synthetic-admin-e2e').update({ areaIds: [fixture.area] });
    await login(page);
    await page.getByRole('link', { name: 'Activos', exact: true }).click();
    const filter = page.getByRole('checkbox', { name: 'Solo equipos para mantenimiento' });
    await filter.check();
    await expect(page.getByRole('link', { name: fixture.shared, exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: fixture.assigned, exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: fixture.projector, exact: true })).toHaveCount(0);
    await page.getByRole('link', { name: fixture.shared, exact: true }).click();
    await expect(page.getByText('Elegible', { exact: true })).toBeVisible();
    const schedule = page.getByRole('link', { name: 'Programar o reprogramar mantenimiento' });
    await expect(schedule).toHaveCount(0);
    await firestore
      .doc('usuarios/synthetic-admin-e2e')
      .update({ 'permisos.mantenimientos': ['ver', 'programar'] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(schedule).toHaveAttribute(
      'href',
      '/mantenimiento/programar?placa=' + fixture.shared,
    );
    await page.getByRole('link', { name: 'Histórico', exact: true }).click();
    await expect(filter).toHaveCount(0);
    await page.getByRole('link', { name: fixture.archived, exact: true }).click();
    await expect(page.getByText('No elegible', { exact: true })).toBeVisible();
  } finally {
    await fixture.cleanup();
  }
});

test('ACT-021 CA-16 shows only the effective photograph in list and detail at desktop and 320 px', async ({
  page,
}) => {
  const fixtures = await seedPending(firestore);
  const { createAssetImagesService } =
    await import('../functions/src/firebase-asset-model-images.service.js');
  const images = createAssetImagesService(
    firestore,
    getStorage(adminApp).bucket('demo-inventario-tup.appspot.com'),
  );
  const uid = 'synthetic-admin-e2e',
    id = 'r4-asset-0';
  const bytes = Buffer.from(
    'UklGRjQAAABXRUJQVlA4ICgAAACQAQCdASoIAAgAAUAmJYgCdLoAA5gA/upl/8OVPp2d38bzea1YgAAA',
    'base64',
  );
  const label = 'Fotografía del activo R4-00';
  try {
    await images.set(uid, id, { contentType: 'image/webp', fileName: 'demo.webp', bytes });
    await login(page);
    await page.goto('/activos');
    await page.getByRole('searchbox', { name: 'Buscar' }).fill('R4-00');
    const photo = page.getByRole('img', { name: label });
    await expect(photo).toBeVisible();
    await expect
      .poll(() => photo.evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBe(8);
    await page.setViewportSize({ width: 320, height: 720 });
    await page.getByRole('link', { name: 'R4-00', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Equipo 0' })).toBeVisible();
    await expect(page.getByText('R4-00', { exact: true })).toBeVisible();
    await expect(photo).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ver foto del activo' })).toHaveCount(0);
    await images.remove(uid, id);
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page.getByRole('img', { name: 'Sin imagen' })).toBeVisible();
    await expect(photo).toHaveCount(0);
  } finally {
    try {
      await images.remove(uid, id);
    } finally {
      await fixtures.cleanup();
    }
  }
});

test('ACT-001 ACT-007 ACT-009 ACT-010 ACT-021 ACT-024 consults both scoped views and removes a revoked archived detail', async ({
  page,
}) => {
  const current = firestore.doc('usuarios/synthetic-admin-e2e');
  const batch = firestore.batch();
  const owned = [];
  const model = firestore.doc('modelos_activos/e2e-inventory-model');
  const object = getStorage(adminApp)
    .bucket('demo-inventario-tup.appspot.com')
    .file('modelos-activos/' + model.id + '/versiones/busca-e2e/thumbnail.webp');
  batch.set(model, {
    imagen: { version: 'busca-e2e', storageLayout: 'versioned-v2' },
    nombre: 'Modelo de inventario E2E',
    categoriaId: 'synthetic-category',
    fabricanteId: 'synthetic-manufacturer',
  });
  owned.push(model);
  for (const key of ['a', 'b', 'c']) {
    const area = firestore.doc('areas/e2e-area-' + key);
    batch.set(area, { nombre: 'Oficina ' + key, campusId: 'synthetic-campus', activo: true });
    owned.push(area);
  }
  for (const [id, areaId, tipoEstado] of [
    ['vista-a', 'e2e-area-a', 'deployable'],
    ['vista-b', 'e2e-area-b', 'archived'],
    ['vista-c', 'e2e-area-c', 'deployable'],
  ]) {
    const ref = firestore.doc('activos/' + id);
    owned.push(ref);
    batch.set(ref, {
      nombre: id,
      nombreClave: id,
      placa: id,
      placaClave: id,
      areaId,
      modeloId: model.id,
      estado: tipoEstado === 'archived' ? 'Archivado' : 'Utilizable',
      tipoEstado,
    });
  }
  for (let n = 1; n <= 10; n++) {
    const key = 'zz-qa-' + String(n).padStart(2, '0'),
      ref = firestore.doc('activos/' + key);
    owned.push(ref);
    batch.set(ref, {
      placa: key,
      placaClave: key,
      nombre: 'Monitor ' + n,
      nombreClave: 'monitor ' + n,
      areaId: 'e2e-area-a',
      modeloId: model.id,
      tipoEstado: 'deployable',
      estado: 'Utilizable',
    });
  }
  await batch.commit();
  try {
    await setSyntheticAccess('usuario');
    let imageDenials = 0;
    let thumbnailPosts = 0;
    const legacyViews: string[] = [];
    page.on('request', (request) => {
      if (
        request.method() === 'POST' &&
        new URL(request.url()).pathname.endsWith('/getInventoryAssetThumbnails')
      ) {
        legacyViews.push(request.postDataJSON().data.view);
      }
    });
    await page.route('**/listInventoryAssets', async (route) => {
      const request = route.request();
      if (request.method() !== 'POST' || request.postDataJSON().data.operation !== 'thumbnails')
        return route.continue();
      thumbnailPosts++;
      if (imageDenials === 0) {
        imageDenials++;
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({
            error: {
              status: 'UNAUTHENTICATED',
              message: 'Sesión de prueba pendiente de revalidación.',
            },
          }),
        });
      } else await route.continue();
    });
    await object.save(
      Buffer.from(
        'UklGRjQAAABXRUJQVlA4ICgAAACQAQCdASoIAAgAAUAmJYgCdLoAA5gA/upl/8OVPp2d38bzea1YgAAA',
        'base64',
      ),
      { contentType: 'image/webp' },
    );
    await current.update({ 'permisos.activos': ['ver'], areaIds: ['e2e-area-a', 'e2e-area-b'] });
    await login(page);
    await page.getByRole('link', { name: 'Activos', exact: true }).click();
    await expect(page.getByRole('link', { name: 'vista-a' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'vista-c' })).toHaveCount(0);
    const firstPhoto = page
      .getByRole('row')
      .filter({ has: page.getByRole('link', { name: 'vista-a', exact: true }) })
      .getByRole('img');
    await expect(firstPhoto).toBeVisible();
    await expect
      .poll(() => firstPhoto.evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBe(8);
    expect(imageDenials).toBe(1);
    expect(thumbnailPosts).toBe(2);
    const search = page.getByRole('searchbox');
    await page.getByRole('button', { name: 'Página siguiente' }).click();
    await expect(page.getByText('Página 2 de 2')).toBeVisible();
    await search.fill('VIS');
    await expect(page.getByRole('link', { name: 'vista-a' })).toBeVisible();
    await expect(page.getByText('Página 1 de 1')).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Campo de búsqueda' })).toHaveCount(0);
    await expect(search).toHaveAccessibleName('Buscar');
    await search.fill('inventario oficina tup-e2e utili');
    await expect(page.getByText('Página 1 de 2')).toBeVisible();
    const filter = page.getByLabel('Filtrar por área');
    await filter.selectOption('e2e-area-b');
    await expect(page.getByRole('heading', { name: 'No se encontraron activos' })).toBeVisible();
    await filter.selectOption('e2e-area-a');
    await search.fill('Monitor 10');
    await expect(page.getByRole('link', { name: 'zz-qa-10' })).toBeVisible();
    const photo = page.getByRole('img', { name: 'Imagen del modelo Modelo de inventario E2E' });
    await expect(photo).toBeVisible();
    await expect
      .poll(() => photo.evaluate((img) => (img as HTMLImageElement).naturalWidth))
      .toBe(8);
    expect(thumbnailPosts).toBe(2);
    expect(legacyViews).toEqual([]);
    await search.fill('ninguno');
    await expect(page.getByRole('heading', { name: 'No se encontraron activos' })).toBeVisible();
    await search.fill('');
    await expect(page.getByText('Página 1 de 2')).toBeVisible();
    await page.getByRole('link', { name: 'Histórico', exact: true }).click();
    await page.getByRole('searchbox').fill('vista-b');
    await page.getByRole('link', { name: 'vista-b' }).click();
    await expect(page.getByRole('heading', { name: 'vista-b' })).toBeVisible();
    await expect(page.getByText('Modelo de inventario E2E', { exact: true })).toBeVisible();
    await expect(page.getByText('TUP-E2E · Oficina b', { exact: true })).toBeVisible();
    await expect(photo).toBeVisible();
    expect(thumbnailPosts).toBe(2);
    expect(legacyViews.length).toBeGreaterThan(0);
    expect(legacyViews.every((view) => view === 'historico')).toBe(true);
    await current.update({ areaIds: ['e2e-area-a'] });
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(page.getByRole('alert')).toContainText('La ficha no está disponible');
    await expect(page.getByRole('heading', { name: 'vista-b' })).toHaveCount(0);
  } finally {
    const cleanup = firestore.batch();
    await object.delete({ ignoreNotFound: true });
    owned.forEach((ref) => cleanup.delete(ref));
    cleanup.update(current, { areaIds: [] });
    await cleanup.commit();
  }
});

test('ACT-003 ACT-005 grants Crear independently and opens the created asset with optional notes empty', async ({
  page,
}) => {
  const current = firestore.doc('usuarios/synthetic-admin-e2e');
  const key = 'qa-alta-' + Date.now();
  const area = firestore.collection('areas').doc(key);
  const sequence = firestore.doc('inventario_configuracion/serie_placas');
  const basePlate = key + '-0099';
  await area.set({ nombre: key, activo: true, campusId: 'synthetic-campus' });
  try {
    await setSyntheticAccess('usuario');
    await current.update({ areaIds: [key], 'permisos.activos': ['ver', 'editar'] });
    await login(page);
    await page.getByRole('link', { name: 'Activos', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Inventario activo' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nuevo activo' })).toHaveCount(0);
    await current.update({ 'permisos.activos': ['ver', 'crear'] });
    await page.reload();
    await page.getByRole('button', { name: 'Nuevo activo' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Placa del activo').fill(key);
    await dialog.getByLabel('Nombre del activo').fill('Alta sintética');
    await dialog.getByLabel('Área', { exact: true }).selectOption({ label: 'TUP-E2E · ' + key });
    const models = dialog.getByLabel('Modelo', { exact: true });
    await models.selectOption({ label: 'Modelo E2E · Fabricante E2E · E2E-LECTURA' });
    await dialog.getByLabel('Estado', { exact: true }).selectOption('Utilizable');
    await dialog.getByRole('button', { name: 'Guardar activo' }).click();
    await expect(page.getByRole('heading', { name: 'Alta sintética' })).toBeVisible();
    await expect(page.getByText(key, { exact: true })).toBeVisible();
    await sequence.create({ lote: key, placaCorte: basePlate, ultimaPlaca: basePlate });
    await page.getByRole('link', { name: 'Inventario activo', exact: true }).click();
    await page.getByRole('button', { name: 'Nuevo activo' }).click();
    await expect(
      dialog.getByText('La placa se asignará automáticamente al guardar.'),
    ).toBeVisible();
    await expect(dialog.getByLabel('Placa del activo')).toHaveCount(0);
    await dialog.getByLabel('Nombre del activo').fill('Alta consecutiva');
    await dialog.getByLabel('Área', { exact: true }).selectOption({ label: 'TUP-E2E · ' + key });
    await models.selectOption({ label: 'Modelo E2E · Fabricante E2E · E2E-LECTURA' });
    await dialog.getByLabel('Estado', { exact: true }).selectOption('Utilizable');
    await dialog.getByRole('button', { name: 'Guardar activo' }).click();
    await expect(page.getByText(key + '-0100', { exact: true })).toBeVisible();
  } finally {
    const assets = await firestore.collection('activos').where('areaId', '==', key).get();
    const locks = await firestore
      .collection('activos_placas')
      .where('placaClave', 'in', [key, key + '-0100'])
      .get();
    const cleanup = firestore.batch();
    for (const doc of [...assets.docs, ...locks.docs]) cleanup.delete(doc.ref);
    if (assets.size) {
      for (const parent of ['campus/synthetic-campus', 'categorias/synthetic-category'])
        cleanup.update(firestore.doc(parent), {
          cantidadActivos: FieldValue.increment(-assets.size),
        });
    }
    cleanup.update(current, { areaIds: [] });
    cleanup.delete(area);
    if ((await sequence.get()).get('lote') === key) cleanup.delete(sequence);
    await cleanup.commit();
  }
});

test('RESP-003 ACT-012 ACT-013 ACT-014 ACT-018 ACT-019 ACT-020 assigns an asset to an active person without areas and returns it', async ({
  page,
}) => {
  test.slow();
  const profile = firestore.doc('usuarios/synthetic-admin-e2e'),
    person = firestore.doc('usuarios/e2e-custodia-persona'),
    area = firestore.doc('areas/e2e-custodia'),
    asset = firestore.doc('activos/e2e-custodia'),
    model = firestore.doc('modelos_activos/e2e-custodia'),
    category = firestore.doc('categorias/e2e-custodia');
  const batch = firestore.batch();
  batch.set(person, {
    uid: null,
    nombre: 'Rosario Custodia QA',
    correo: 'custodia-qa@tecplayacar.edu.mx',
    rol: 'usuario',
    activo: true,
    areaIds: [],
    permisos: {},
  });
  batch.set(area, { activo: true, nombre: 'Área custodia', campusId: 'synthetic-campus' });
  batch.set(category, { nombre: 'Custodia QA', activo: true, requiereResponsiva: true });
  batch.set(model, {
    nombre: 'Equipo QA',
    activo: true,
    categoriaId: category.id,
    fabricanteId: 'synthetic-manufacturer',
  });
  batch.set(asset, {
    modeloId: model.id,
    nombre: 'PC Custodia',
    nombreClave: 'pc custodia',
    placa: 'QA-CUSTODIA',
    placaClave: 'qa-custodia',
    estado: 'Utilizable',
    tipoEstado: 'deployable',
    asignado: false,
    areaId: area.id,
  });
  await batch.commit();
  try {
    await setSyntheticAccess('usuario');
    await profile.update({ areaIds: [area.id], 'permisos.activos': ['ver', 'asignar'] });
    await login(page);
    await page.getByRole('link', { name: 'Activos', exact: true }).click();
    await page.getByRole('link', { name: 'QA-CUSTODIA' }).click();
    await expect(page.getByRole('heading', { name: 'Ficha del activo' })).toBeVisible();
    let expired = true;
    await page.route('**/manageInventoryCustody', async (route) => {
      if (expired && route.request().method() === 'POST') {
        expired = false;
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({
            error: { status: 'UNAUTHENTICATED', message: 'Sesión de prueba' },
          }),
        });
      } else await route.continue();
    });
    const detailAssign = page.getByRole('button', { name: 'Asignar', exact: true });
    await expect(page.getByRole('button', { name: 'Editar activo' })).toHaveCount(0);
    await detailAssign.click();
    let dialog = page.getByRole('dialog', { name: 'Asignar activo' });
    await expect(dialog.getByRole('combobox', { name: 'Destinatario' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    expect((await asset.get()).get('asignado')).toBe(false);
    await page.getByRole('link', { name: 'Inventario activo', exact: true }).click();
    const row = page.getByRole('row').filter({ hasText: 'QA-CUSTODIA' });
    const assignLabel = 'Asignar activo QA-CUSTODIA';
    const assign = row.getByRole('button', { name: assignLabel, exact: true });
    const assignmentHeader = page.getByRole('columnheader', { name: 'Asignar', exact: true });
    const actionsHeader = page.getByRole('columnheader', { name: 'Acciones', exact: true });
    await expect(assignmentHeader).toBeVisible();
    await expect(actionsHeader).toHaveCount(0);
    await expect(row.getByRole('button', { name: /Editar/ })).toHaveCount(0);
    await expect(assign).toHaveAttribute('title', assignLabel);
    await expect(assign).toHaveText('');
    await expect(assign.locator('svg[data-icon="user-plus"] path')).toBeVisible();
    await assign.press('Enter');
    await expect(dialog.getByRole('searchbox')).toHaveCount(0);
    await dialog.getByRole('combobox', { name: 'Destinatario' }).selectOption(person.id);
    expect(expired).toBe(false);
    await profile.update({ 'permisos.activos': ['ver'] });
    await dialog.getByRole('button', { name: 'Confirmar entrega' }).click();
    await expect(page.getByRole('combobox', { name: 'Destinatario' })).toHaveCount(0);
    expect((await asset.collection('custodias').get()).empty).toBe(true);
    await profile.update({ 'permisos.activos': ['ver', 'asignar'] });
    await page.reload();
    await page.getByRole('searchbox', { name: 'Buscar', exact: true }).fill('QA-CUSTODIA');
    await assign.click();
    await expect(dialog.getByRole('searchbox')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Confirmar entrega' })).toBeDisabled();
    const selector = dialog.getByRole('combobox', { name: 'Destinatario' });
    await expect(selector).toHaveValue('');
    await selector.selectOption(person.id);
    await dialog.getByRole('button', { name: 'Confirmar entrega' }).click();
    const holderHeader = page.getByRole('columnheader', { name: 'Asignado a', exact: true });
    await expect(holderHeader).toBeVisible();
    const holderColumn = await holderHeader.evaluate((th: HTMLTableCellElement) => th.cellIndex);
    const holderCell = row.getByRole('cell').nth(holderColumn);
    await expect(holderCell).toHaveText('Rosario Custodia QA');
    const custodyId = (await asset.get()).get('custodiaId');
    const pending = await firestore
      .collection('responsivas')
      .where('activoId', '==', asset.id)
      .get();
    expect(pending.size).toBe(1);
    expect(pending.docs[0].data()).toMatchObject({
      custodiaId: custodyId,
      estado: 'pendiente',
      usuarioId: person.id,
      areaId: area.id,
    });
    expect(pending.docs[0].get('folio')).toBeUndefined();
    await expect(page.getByRole('button', { name: 'Responsivas', exact: true })).toHaveCount(0);
    const backLabel = 'Registrar devolución de QA-CUSTODIA';
    const back = row.getByRole('button', { name: backLabel, exact: true });
    await expect(back).toHaveAttribute('title', backLabel);
    await expect(back).toHaveText('');
    await expect(back.locator('svg[data-icon="return"] path')).toBeVisible();
    await back.press('Space');
    dialog = page.getByRole('dialog', { name: 'Registrar devolución' });
    await expect(dialog.getByText(/Responsable actual: Rosario Custodia QA/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Confirmar devolución' }).click();
    await expect(assign).toBeVisible();
    await expect(holderCell).toHaveText('—');
    await expect(page).toHaveURL(/\/activos$/u);
    await expect(page.getByRole('searchbox', { name: 'Buscar', exact: true })).toHaveValue(
      'QA-CUSTODIA',
    );
    await profile.update({ 'permisos.activos': ['ver', 'editar', 'asignar'] });
    await page.reload();
    await expect(actionsHeader).toBeVisible();
    await expect(assignmentHeader).toBeVisible();
    const assignmentColumn = await assignmentHeader.evaluate(
      (th: HTMLTableCellElement) => th.cellIndex,
    );
    const editColumn = await actionsHeader.evaluate((th: HTMLTableCellElement) => th.cellIndex);
    await expect(
      row
        .getByRole('cell')
        .nth(assignmentColumn)
        .getByRole('button', { name: assignLabel, exact: true }),
    ).toBeVisible();
    await expect(
      row
        .getByRole('cell')
        .nth(editColumn)
        .getByRole('button', { name: /Editar activo/ }),
    ).toBeVisible();
    await assign.click();
    const modal = page.getByRole('dialog');
    await modal.getByRole('checkbox', { name: 'Asignar a un área física' }).check();
    await modal.getByRole('combobox', { name: 'Destinatario' }).selectOption(area.id);
    await modal.getByRole('button', { name: 'Confirmar entrega' }).click();
    await expect(holderCell).toContainText('Área custodia');
    await back.click();
    await modal.getByRole('checkbox', { name: 'Transferir a otro destino' }).check();
    await modal.getByRole('combobox', { name: 'Destinatario' }).selectOption(person.id);
    await modal.getByRole('button', { name: 'Confirmar transferencia' }).click();
    await expect(holderCell).toHaveText('Rosario Custodia QA');
    await back.click();
    await modal.getByRole('button', { name: 'Confirmar devolución' }).click();
    await expect(assign).toBeVisible();
    await row.getByRole('link', { name: 'QA-CUSTODIA' }).click();
    await expect(page.getByText(/Transferencia recibida/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Historial de asignaciones' })).toBeVisible();
    expect((await asset.get()).get('asignado')).toBe(false);
    expect((await person.get()).get('areaIds')).toEqual([]);
  } finally {
    const cleanup = firestore.batch();
    for (const doc of (await asset.collection('custodias').get()).docs) cleanup.delete(doc.ref);
    for (const doc of (
      await firestore.collection('responsivas').where('activoId', '==', asset.id).get()
    ).docs)
      cleanup.delete(doc.ref);
    cleanup.delete(category);
    cleanup.delete(model);
    cleanup.delete(asset);
    cleanup.delete(area);
    cleanup.delete(person);
    cleanup.update(profile, { areaIds: [] });
    await cleanup.commit();
  }
});

test('ACT-008 ACT-011 an area editor can cancel, archive from the table and restore from the detail', async ({
  page,
}) => {
  test.slow();
  const current = firestore.doc('usuarios/synthetic-admin-e2e');
  const area = firestore.doc('areas/e2e-estado');
  const asset = firestore.doc('activos/e2e-estado');
  const destination = firestore.doc('areas/e2e-edicion-destino');
  await destination.set({
    nombre: 'Destino de edición',
    campusId: 'synthetic-campus',
    activo: true,
  });
  const model = (
    await firestore
      .collection('modelos_activos')
      .where('modeloNo', '==', 'E2E-LECTURA')
      .limit(1)
      .get()
  ).docs[0];
  if (!model) throw new Error('Falta el modelo sintético de Chromium');
  const plate = 'QA-ESTADO';
  await area.set({ nombre: 'Área de edición', campusId: 'synthetic-campus', activo: true });
  await asset.set({
    placa: plate,
    placaClave: plate.toLowerCase(),
    nombre: 'Bien de edición',
    nombreClave: 'bien de edición',
    areaId: area.id,
    modeloId: model.id,
    estado: 'Utilizable',
    tipoEstado: 'deployable',
    asignado: true,
  });
  try {
    await setSyntheticAccess('usuario');
    await current.update({ areaIds: [area.id, destination.id], 'permisos.activos': ['ver'] });
    await login(page);
    await page.getByRole('link', { name: 'Activos', exact: true }).click();
    await expect(page.getByRole('link', { name: plate })).toBeVisible();
    await expect(
      page
        .getByRole('row')
        .filter({ hasText: plate })
        .getByRole('cell', { name: 'Por identificar', exact: true }),
    ).toBeVisible();
    const edit = page.getByRole('button', { name: 'Editar activo ' + plate, exact: true });
    await expect(edit).toHaveCount(0);
    await current.update({ 'permisos.activos': ['ver', 'editar'] });
    await page.reload();
    await edit.click();
    const dialog = page.getByRole('dialog', { name: 'Editar activo' });
    const select = dialog.getByLabel('Estado', { exact: true });
    await select.selectOption({ label: 'Archivado' });
    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog).toHaveCount(0);
    expect((await asset.get()).get('estado')).toBe('Utilizable');
    await edit.click();
    await select.selectOption({ label: 'Archivado' });
    await expect(dialog.getByLabel('Placa del activo')).toHaveAttribute('readonly', '');
    await expect(dialog.getByLabel('Placa del activo')).toHaveValue(plate);
    await dialog.getByLabel('Nombre del activo').fill('Equipo trasladado');
    await dialog.getByLabel('Área', { exact: true }).selectOption(destination.id);
    await expect(dialog.getByLabel('Asignación')).toHaveAttribute('readonly', '');
    await dialog.getByLabel('Número de serie').fill('SER-PRUEBA');
    await dialog.getByLabel('Notas').fill('Verificación de la ficha');
    await dialog.getByLabel('Precio de compra').fill('0');
    await dialog.getByLabel('Fecha de compra').fill('2025-12-01');
    await dialog.getByLabel('Última verificación física').fill('2026-12-05');
    await expect(dialog.getByText(/pasará a Histórico/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page).toHaveURL(/\/activos\/historico\/ficha\/e2e-estado$/u);
    await expect(page.getByText('Archivado', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Equipo trasladado' })).toBeVisible();
    await expect(
      page.getByText('Asignado · responsable pendiente de identificar', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('SER-PRUEBA', { exact: true })).toBeVisible();
    await expect(page.getByText(/TUP-E2E · Destino de edición/)).toBeVisible();
    await page.getByRole('button', { name: 'Editar activo', exact: true }).click();
    await select.selectOption({ label: 'Pendiente' });
    await expect(dialog.getByText(/volverá al inventario activo/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page).toHaveURL(/\/activos\/ficha\/e2e-estado$/u);
    await expect(page.getByText('Pendiente', { exact: true })).toBeVisible();
    expect((await asset.collection('cambios_estado').get()).size).toBe(2);
  } finally {
    const batch = firestore.batch();
    for (const log of (await asset.collection('cambios_estado').get()).docs) batch.delete(log.ref);
    batch.delete(asset);
    batch.delete(area);
    batch.delete(destination);
    batch.update(current, { areaIds: [] });
    await batch.commit();
  }
});

test('MOD-072 combina búsqueda y filtros de Activos en escritorio y móvil', async ({
  page,
}, testInfo) => {
  test.slow();
  const f = await seedMaintenance(firestore);
  const brand = firestore.doc('fabricantes/mod072');
  try {
    await brand.create({ nombre: 'Órbita' });
    await firestore
      .doc('modelos_activos/' + f.pcModel)
      .update({ fabricanteId: brand.id, modeloNo: 'M-007' });
    await firestore
      .doc('activos/' + f.shared)
      .update({ numeroSerie: '00052-ÚNICA', estado: 'Utilizable' });
    await setSyntheticAccess('usuario', { activos: ['ver'] });
    await firestore.doc('usuarios/synthetic-admin-e2e').update({ areaIds: [f.area] });
    await login(page);
    await page.goto('/activos');
    const term = page.getByLabel('Buscar', { exact: true });
    const row = page.getByRole('link', { name: f.shared, exact: true });
    await expect(row).toBeVisible();
    await term.fill('00052-unica orbita m-007');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await page.getByRole('button', { name: 'Más filtros' }).press('Enter');
    await expect(page.locator('#asset-fabricante')).toBeEnabled();
    for (const [field, id] of [
      ['campus', 'synthetic-campus'],
      ['area', f.area],
      ['categoria', f.computer],
      ['fabricante', brand.id],
      ['estado', 'Utilizable'],
      ['condicion', 'sinAsignacion'],
    ] as const) {
      await page.locator('#asset-' + field).selectOption(id);
      await expect(row).toBeVisible();
    }
    await expect(page.getByText('7 filtros activos')).toBeVisible();
    await expect(page.locator('#asset-area option')).toHaveCount(2);
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(row).toBeVisible();
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
        .toBeLessThanOrEqual(0);
      await page.screenshot({
        path: testInfo.outputPath('activos-' + width + '.png'),
        fullPage: true,
      });
    }
    await page.locator('#asset-condicion').selectOption('persona');
    await expect(row).toHaveCount(0);
    await expect(page.getByText('Cargando activos…')).toHaveCount(0);
    await page.getByRole('button', { name: 'Limpiar filtros' }).press('Enter');
    await expect(term).toHaveValue('');
    await expect(row).toBeVisible();
    await expect(page.getByRole('link', { name: f.projector, exact: true })).toBeVisible();
  } finally {
    await f.cleanup();
    await brand.delete();
  }
});
