import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

await build({
  absWorkingDir: fileURLToPath(new URL('../', import.meta.url)),
  entryPoints: ['lib/list-categories.callable.js'],
  outfile: 'lib/list-categories.bundle.mjs',
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  minify: true,
  keepNames: true,
  // Estos paquetes cargan protocolos y módulos relativos a su instalación. Firestore
  // puede tener una versión de google-gax distinta de la que se instala en la raíz.
  external: ['google-gax', '@google-cloud/firestore-api'],
  banner: {
    js: [
      "import { createRequire as runtimeRequire } from 'node:module';",
      "const adminRequire = runtimeRequire(runtimeRequire(import.meta.url).resolve('firebase-admin/firestore'));",
      "const require = runtimeRequire(adminRequire.resolve('@google-cloud/firestore'));",
    ].join('\n'),
  },
});
