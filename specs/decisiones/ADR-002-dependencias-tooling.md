# ADR-002: Dependencias de tooling Firebase

## Estado

Aceptada para el despliegue inicial de autenticación en staging. La [revisión de 3.4](ADR-011-seguridad-dependencias.md) sustituye las versiones de herramientas y el tratamiento de la cadena de Google para el nuevo corte. Se conserva la evidencia original.

## Contexto

La auditoría del 6 de noviembre de 2026, después de corregir overrides incompatibles con Firebase CLI 15.35.0, reporta cuatro vulnerabilidades moderadas transitivas en la cadena `google-gax 5.0.8` → `rimraf 5.0.10` → `glob 10.5.0`/`minimatch 9.0.9`. No existen vulnerabilidades altas ni críticas.

npm no ofrece una corrección compatible dentro de los rangos de `@google-cloud/firestore-api 0.2.0`; eliminar las alertas requiere sustituir versiones mayores no declaradas por Firebase Admin. Los advisories afectan utilidades de recorrido del sistema de archivos y no el contrato HTTP ni la autorización de la callable. Los overrides globales de `glob` y `minimatch` se retiraron porque rompían el empaquetado de Firebase CLI con `TypeError: minimatch is not a function`.

## Decisión

- Conservar Firebase CLI 15.35.0 y sus rangos internos compatibles.
- Mantener el override acotado de `google-auth-library 10.9.1` para retirar dos alertas adicionales sin modificar la API de `google-gax`.
- Mantener en cero altas y críticas.
- Revisar versiones corregidas de `@google-cloud/firestore-api`/`google-gax` antes de ampliar Functions.
- No usar `npm audit fix --force`.

## Revisión previa a Fabricantes — 7 de noviembre de 2026

- `npm audit --omit=dev` continúa en cero altas/críticas y cuatro moderadas transitivas de `google-gax 5.0.8`.
- La auditoría completa reporta 29 moderadas concentradas en Firebase CLI, ESLint y utilidades transitivas; no reporta altas ni críticas.
- `firebase-admin 14.5.0` y `@google-cloud/firestore 9.4.0` son las versiones publicadas vigentes. Firestore todavía declara `@google-cloud/firestore-api ^0.2.0`, que conserva `google-gax 5.0.8`; forzar `firestore-api 0.7.1` cruza una versión mayor `0.x` sin garantía de compatibilidad.
- Se mantiene la decisión de no forzar overrides. CI fallará ante vulnerabilidades altas o críticas y esta ADR se revisará antes de producción o cuando Firebase publique una cadena compatible.

## Corrección de cross-spawn en Windows — 1 de diciembre de 2026

En la base `cb2c3a5`, la auditoría de runtime detectó un crítico en `cross-spawn@7.0.6` y los cuatro moderados de la cadena de `google-gax`. El aviso afecta a la ejecución de archivos batch en Windows. Se actualiza la resolución transitiva del lockfile a `7.1.2`, compatible con los cinco rangos existentes. Esta versión incluye los ajustes de comillas y resolución de rutas de archivos batch posteriores al primer parche. [Aviso GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) · [Cambios entre 7.1.0 y 7.1.2](https://github.com/moxystudio/node-cross-spawn/compare/v7.1.0...v7.1.2).

## Corrección de websocket-driver — 1 de diciembre de 2026

La auditoría de `main` en `3f225a9` detectó un crítico en `websocket-driver@0.7.5`. Firebase lo incorpora a través de `@firebase/database` y `faye-websocket@0.11.4`. Este último admite `websocket-driver >=0.5.1`. Se fija en el lockfile el driver `0.8.0` y su dependencia `websocket-extensions@0.2.0`, mínimo que exige el nuevo driver. [Aviso crítico GHSA-v36f-rjg3-3v46](https://github.com/advisories/GHSA-v36f-rjg3-3v46) · [Auditoría de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/46731370124).

### Parche 0.8.1 — 1 de diciembre de 2026

La auditoría de runtime en `b3bf546` señaló dos avisos altos para `websocket-driver@0.8.0`. Ambos se corrigen en `0.8.1`. El parche admite las mismas versiones de Node y de sus dependencias, incluida `websocket-extensions@0.2.0`. Por eso basta con actualizar la versión, la URL y la integridad del driver en el lockfile. [Auditoría de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/46753432015/attempts/2) · [GHSA-7487-9gcw-9w8w](https://github.com/advisories/GHSA-7487-9gcw-9w8w) · [GHSA-v674-7268-hvqh](https://github.com/advisories/GHSA-v674-7268-hvqh).

## Empaquetado de Categorías — 2 de diciembre de 2026

El workspace declara `esbuild@0.28.2` como dependencia directa de desarrollo. Es la versión ya resuelta para Angular. El build agrupa la entrada de `listCategories` para Node 22 y conserva la resolución nativa del transporte de Firestore y sus protocolos. El lockfile autónomo de runtime sigue suministrando esas dependencias a Cloud Build.
