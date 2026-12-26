import { chromium, expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { checkRehearsal } from '../scripts/check-rehearsal.mjs';

const control = {
  mode: 'control',
  project: 'demo-inventario-tup',
  source: 'synthetic',
  output: 'memory',
  mail: 'disabled',
};

test('CAL-014 comprueba el contexto efímero sin sesión ni salida', async () => {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => /^(SystemRoot|TEMP|TMP|TMPDIR|LANG)$/i.test(key)),
  );
  const browser = await chromium.launch({ env });
  try {
    expect(await checkRehearsal(browser, control)).toEqual({ isolated: true, requests: 0 });
  } finally {
    await browser.close();
  }
});

test('CAL-014 rechaza publicación, destino remoto, credenciales y efectos', async ({ browser }) => {
  const aliases = JSON.parse(readFileSync('.firebaserc', 'utf8')).projects;
  expect(aliases).toEqual({ default: control.project, staging: 'inventario-stg' });
  for (const override of [
    { project: 'staging' },
    { project: aliases.staging },
    { project: undefined },
    { mode: 'deploy' },
    { mode: 'deploy', authorization: 'continuous' },
    { source: 'external' },
    { mail: 'smtp' },
    { output: 'firestore' },
    { credentials: 'fixture' },
    { target: 'hosting' },
  ]) {
    await expect(checkRehearsal(browser, { ...control, ...override })).rejects.toThrow(
      'Perfil de comprobación no autorizado.',
    );
  }
  expect(browser.contexts()).toHaveLength(0);
});
