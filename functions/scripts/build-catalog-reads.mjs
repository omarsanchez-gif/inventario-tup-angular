import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

// Opt-in local para vincular cada paquete al código que realmente emitió esbuild.
// Fuera de functions/ y del directorio servido por Hosting.
async function bundle(options) {
  if (!process.argv.includes('--report-inputs')) return build(options);
  const { metafile, outputFiles } = await build({ ...options, metafile: true, write: false });
  for (const output of outputFiles) {
    if (!(await readFile(output.path)).equals(output.contents)) {
      throw new Error(
        'El bundle en disco no coincide con la compilación de auditoría: ' + output.path,
      );
    }
  }
  const dir = new URL('../../dist/atribuciones/', import.meta.url);
  await mkdir(dir, { recursive: true });
  const name = Object.keys(options.entryPoints)[0];
  await writeFile(new URL(name + '.json', dir), JSON.stringify(metafile));
}

const common = {
  absWorkingDir: fileURLToPath(new URL('../', import.meta.url)),
  outdir: 'lib',
  outExtension: { '.js': '.mjs' },
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  minify: true,
  keepNames: true,
  banner: {
    js: [
      "import { createRequire as runtimeRequire } from 'node:module';",
      "const adminRequire = runtimeRequire(runtimeRequire(import.meta.url).resolve('firebase-admin/firestore'));",
      "const require = runtimeRequire(adminRequire.resolve('@google-cloud/firestore'));",
    ].join('\n'),
  },
};

await bundle({
  ...common,
  entryPoints: {
    'inventory-status.bundle': 'lib/inventory-status.callable.js',
    'inventory-create.bundle': 'lib/inventory-create.callable.js',
    'list-areas.bundle': 'lib/list-areas.callable.js',
    'list-asset-models.bundle': 'lib/list-asset-models.callable.js',
    'list-campuses.bundle': 'lib/list-campuses.callable.js',
    'list-categories.bundle': 'lib/list-categories.callable.js',
    'list-manufacturers.bundle': 'lib/list-manufacturers.callable.js',
  },
  // Estos paquetes cargan protocolos y módulos relativos a su instalación. Firestore
  // puede tener una versión de google-gax distinta de la que se instala en la raíz.
  external: ['google-gax', '@google-cloud/firestore-api', '@google-cloud/storage'],
});

// ACT-025. Los dos clientes pueden resolver versiones distintas de gax y gRPC.
// Conservamos el __dirname de sus protocolos sin grabar rutas de la máquina de build.
function protocolDirectories() {
  const admin = createRequire(createRequire(import.meta.url).resolve('firebase-admin/firestore'));
  const firestore = createRequire(admin.resolve('@google-cloud/firestore'));
  const api = createRequire(firestore.resolve('@google-cloud/firestore-api'));
  const directories = new Map();
  for (const [client, resolver] of [
    [firestore, 'require'],
    [api, "runtimeRequire(require.resolve('@google-cloud/firestore-api'))"],
  ]) {
    const gax = client.resolve('google-gax');
    const runtimeGax = `${resolver}.resolve('google-gax')`;
    directories.set(dirname(gax), runtimeGax);
    directories.set(
      dirname(createRequire(gax).resolve('@grpc/grpc-js')),
      `runtimeRequire(${runtimeGax}).resolve('@grpc/grpc-js')`,
    );
  }
  return {
    name: 'inventory-protocol-directories',
    setup(builder) {
      builder.onLoad({ filter: /[/\\](grpc|channelz|orca)\.js$/ }, async ({ path }) => {
        const entry = directories.get(dirname(path));
        if (!entry) return;
        const source = await readFile(path, 'utf8');
        return {
          contents: `"use strict"; const __dirname = require('node:path').dirname(${entry});\n${source}`,
        };
      });
    },
  };
}

await bundle({
  ...common,
  entryPoints: {
    'list-inventory.bundle': 'lib/list-inventory.callable.js',
    'users.bundle': 'lib/users.callable.js',
  },
  external: ['@google-cloud/storage', 'sharp'],
  plugins: [protocolDirectories()],
});
