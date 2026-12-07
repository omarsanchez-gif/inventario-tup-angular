import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

await build({
  absWorkingDir: fileURLToPath(new URL('../', import.meta.url)),
  entryPoints: {
    'inventory-status.bundle': 'lib/inventory-status.callable.js',
    'inventory-create.bundle': 'lib/inventory-create.callable.js',
    'list-inventory.bundle': 'lib/list-inventory.callable.js',
    'list-areas.bundle': 'lib/list-areas.callable.js',
    'list-asset-models.bundle': 'lib/list-asset-models.callable.js',
    'list-campuses.bundle': 'lib/list-campuses.callable.js',
    'list-categories.bundle': 'lib/list-categories.callable.js',
    'list-manufacturers.bundle': 'lib/list-manufacturers.callable.js',
  },
  outdir: 'lib',
  outExtension: { '.js': '.mjs' },
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  minify: true,
  keepNames: true,
  // Estos paquetes cargan protocolos y módulos relativos a su instalación. Firestore
  // puede tener una versión de google-gax distinta de la que se instala en la raíz.
  // Storage se resuelve solo al descargar una miniatura autorizada.
  external: ['google-gax', '@google-cloud/firestore-api', '@google-cloud/storage'],
  banner: {
    js: [
      "import { createRequire as runtimeRequire } from 'node:module';",
      "const adminRequire = runtimeRequire(runtimeRequire(import.meta.url).resolve('firebase-admin/firestore'));",
      "const require = runtimeRequire(adminRequire.resolve('@google-cloud/firestore'));",
    ].join('\n'),
  },
});
