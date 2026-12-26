// CAL-014. Only trusted, static checks run in the offline context. Never load a file,
// application, URL, credential or operator-supplied program in this process.
export async function checkRehearsal(browser, options) {
  const expected = {
    mode: 'control',
    project: 'demo-inventario-tup',
    source: 'synthetic',
    output: 'memory',
    mail: 'disabled',
  };
  if (
    !options ||
    Object.getPrototypeOf(options) !== Object.prototype ||
    Reflect.ownKeys(options).length !== Object.keys(expected).length ||
    Object.entries(expected).some(
      ([k, value]) => Object.getOwnPropertyDescriptor(options, k)?.value !== value,
    )
  ) {
    throw new Error('Perfil de comprobación no autorizado.');
  }
  const context = await browser.newContext({
    offline: true,
    serviceWorkers: 'block',
    acceptDownloads: false,
    storageState: { cookies: [], origins: [] },
  });
  try {
    let requests = 0;
    await context.route('**/*', async (route) => {
      requests++;
      await route.abort('blockedbyclient');
    });
    const page = await context.newPage();
    await page.setContent(
      "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; connect-src 'none'; form-action 'none'; base-uri 'none'\">",
    );
    const isolated = await page.evaluate(async () => {
      if (
        navigator.onLine ||
        'process' in globalThis ||
        'require' in globalThis ||
        'firebase' in globalThis ||
        ('opener' in window && window.opener !== null)
      )
        return false;
      // Reserved, non-operational hostname. CSP must stop even a read before routing.
      const blocked = await fetch('https://control.invalid/').then(
        () => false,
        () => true,
      );
      return blocked && document.location.href === 'about:blank';
    });
    const state = await context.storageState();
    if (!isolated || requests || state.cookies.length || state.origins.length) {
      throw new Error('Aislamiento no acreditado.');
    }
    return { isolated, requests };
  } finally {
    await context.close();
  }
}
