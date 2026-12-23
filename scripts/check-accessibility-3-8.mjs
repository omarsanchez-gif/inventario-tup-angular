// CAL-012. Ejecutar solo con los emuladores y el servidor local ya preparados.
import { chromium } from '@playwright/test';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import assert from 'node:assert/strict';

const [axe, out, cut] = process.argv.slice(2);
assert.ok(
  axe && out && ['base', 'final'].includes(cut),
  'Indique axe.min.js, carpeta de evidencia y base/final',
);
assert.equal(
  JSON.parse(await readFile(join(dirname(axe), 'package.json'), 'utf8')).version,
  '4.14.1',
);
const origin = 'http://127.0.0.1:4200';
const paths = [
  'login',
  'dashboard',
  'configuraciones/categorias',
  'usuarios',
  'configuraciones/campus',
  'configuraciones/areas',
  'configuraciones/fabricantes',
  'configuraciones/modelos-activos',
  'activos',
  'activos/historico',
  'responsivas/generales',
  'responsivas/mis-responsivas',
  'mantenimiento/generales',
  'mantenimiento/programar',
  'mantenimiento/mis-mantenimientos',
  'configuraciones/horarios-mantenimiento',
  'configuraciones/mantenimiento',
  'configuraciones/responsivas',
];
const browser = await chromium.launch();
const page = await browser.newPage({
  baseURL: origin,
  reducedMotion: 'reduce',
  serviceWorkers: 'block',
});
await page.route('**/*', (route) =>
  ['localhost', '127.0.0.1'].includes(new URL(route.request().url()).hostname)
    ? route.continue()
    : route.abort(),
);
await mkdir(out, { recursive: true });
const results = [];
const examine = async (path) => {
  const ax = await page.locator('body').ariaSnapshot();
  assert.match(ax, path === 'dialog' ? /dialog "Nueva categoría"/ : /heading .*level=1/);
  for (const [width, height, scale] of [
    [320, 640, 1],
    [375, 667, 1],
    [768, 1024, 1],
    [1024, 768, 1],
    [1366, 768, 1],
    [1440, 900, 1],
    [1920, 1080, 1],
    [1280, 800, 2],
    [320, 256, 1],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate((scale) => {
      document.documentElement.style.fontSize = scale === 2 ? '200%' : '';
      window.scrollTo(0, 0);
    }, scale);
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    );
    const state = await page.evaluate(async () => {
      const visible = (e) =>
        !!e.getClientRects().length &&
        !e.closest('[inert]') &&
        getComputedStyle(e).visibility !== 'hidden';
      const dialog = document.querySelector('dialog[open]');
      const controls = [
        ...(dialog ?? document).querySelectorAll('button,a[href],input,textarea,select'),
      ].filter(visible);
      const clipped = controls
        .filter((e) => {
          const b = e.getBoundingClientRect();
          return !e.closest('table') && (b.x < -1 || b.right > innerWidth + 1);
        })
        .map((e) => e.id || String(e.className) || e.tagName);
      const { violations, incomplete } = await window.axe.run({
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
        resultTypes: ['violations', 'incomplete'],
      });
      const box = dialog?.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        dialogClipped: !!box && (box.top < -1 || box.bottom > innerHeight + 1),
        clipped,
        controls: controls.length,
        violations: violations.map((v) => [v.id, v.nodes.map((n) => n.target.join(' '))]),
        pending: incomplete.map((v) => v.id),
        review: incomplete.flatMap((v) => v.nodes.map((n) => [v.id, n.target.join(' ')])),
      };
    });
    const row = { path, width, height, scale, ...state };
    results.push(row);
    if (
      ([
        'dialog',
        'dashboard',
        'configuraciones/categorias',
        'mantenimiento/generales',
        'login',
      ].includes(path) &&
        [320, 1366].includes(width)) ||
      (scale === 2 && path === 'dialog')
    )
      await page.screenshot({
        path: join(out, path.replaceAll('/', '-') + '-' + width + '-' + height + '.png'),
        animations: 'disabled',
      });
  }
  console.log(path, results.length);
  await writeFile(join(out, 'matrix.json'), JSON.stringify(results, null, 2));
};
try {
  for (const path of paths) {
    await page.setViewportSize({ width: 1366, height: 768 });
    if (path === 'dashboard')
      await page.getByRole('button', { name: 'Iniciar sesión con Google' }).click();
    else await page.goto('/' + path);
    await page.waitForURL('**/' + path);
    await page.locator('main h1').waitFor();
    await page.waitForLoadState('networkidle');
    await page
      .getByText(/^(Cargando|Consultando|Buscando) /)
      .first()
      .waitFor({ state: 'hidden' });
    assert.equal(new URL(page.url()).pathname, '/' + path);
    await page.addScriptTag({ path: axe });
    await examine(path);
    if (path === 'configuraciones/categorias') {
      await page.setViewportSize({ width: 1366, height: 768 });
      const trigger = page.getByRole('button', { name: 'Nueva categoría' });
      await trigger.click();
      await page.getByRole('dialog').waitFor();
      const cycle = [];
      for (const key of ['Shift+Tab', 'Tab', 'Tab', 'Tab', 'Tab', 'Tab', 'Tab', 'Tab']) {
        await page.keyboard.press(key);
        cycle.push(
          await page.evaluate(() =>
            document.activeElement?.closest('dialog') ? document.activeElement.tagName : 'outside',
          ),
        );
      }
      console.log('focus', cycle.join('/'));
      if (cut === 'final') assert.ok(!cycle.includes('outside'));
      await examine('dialog');
      if (cut === 'final') {
        const save = page.getByRole('button', { name: 'Guardar categoría' });
        await save.focus();
        await page.keyboard.press('Tab');
        await page.keyboard.press('Shift+Tab');
        assert.ok(
          await save.evaluate((el) => {
            const r = el.getBoundingClientRect();
            return (
              document.activeElement === el &&
              el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
            );
          }),
          'El último control debe resultar accesible a 320 × 256',
        );
      }
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'hidden' });
      if (cut === 'final') assert.ok(await trigger.evaluate((el) => document.activeElement === el));
    }
  }
  assert.equal(results.length, (paths.length + 1) * 9);
  const issues = results.filter(
    (r) => r.overflow || r.dialogClipped || r.clipped.length || r.violations.length,
  );
  console.log('matrix', results.length, 'issues', issues.length, 'chromium', browser.version());
  if (cut === 'final') assert.equal(issues.length, 0);
} finally {
  await browser.close();
}
