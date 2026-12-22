# 3.4 · Seguridad de dependencias

Corte del 22 de diciembre de 2026 sobre desarrollo `219564c` y main `ce4d1ef`, árbol común `6c6659e` tras [#185](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/185) y [#186](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/186). [ADR-011](../decisiones/ADR-011-seguridad-dependencias.md) · [CAL-011](../calidad/pruebas.md#cal-011--validación-de-34) · [Seguimiento](seguimiento-hallazgos.md). Esta revisión cubre AUD-SEG-001, sin intervenir infraestructura ni evaluar servicios reales.

## 3.4.1 · Recuento reproducible

Node 22.23.5 y npm 11.13.0 en Windows. Cada celda indica **moderadas / altas / críticas**. Bajas e informativas en cero. Los recuentos representan paquetes afectados, incluidas cadenas de dependencia. No sumar entornos ni restar la columna de ejecución para deducir vulnerabilidades exclusivas de desarrollo. Por ejemplo, npm agrega en `minimatch` una alta de desarrollo y moderadas de otras versiones.

| Árbol                  | Antes completo | Antes ejecución | Después completo | Después ejecución |
| ---------------------- | -------------- | --------------- | ---------------- | ----------------- |
| Raíz con workspace     | 28 / 4 / 2     | 6 / 0 / 0       | 7 / 0 / 0        | 0 / 0 / 0         |
| Functions en workspace | 5 / 1 / 0      | 6 / 0 / 0       | 0 / 0 / 0        | 0 / 0 / 0         |
| Functions autónomo     | 5 / 1 / 0      | 6 / 0 / 0       | 0 / 0 / 0        | 0 / 0 / 0         |

El aislamiento adicional de la raíz con `--workspaces=false` arroja siete moderadas completas y cero en ejecución tras el cambio. Las siete quedan exclusivamente en la CLI. El paquete autónomo es el de distribución. Un resultado de la raíz no acredita su lockfile.

La [instalación de Actions anterior](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51108791111) con Node 22.24.0 registró 26 / 4 / 2. La comprobación explícita en el workflow filtra desarrollo y aplica el umbral alto. Con los archivos originales y npm 11.13.0, seleccionar Linux x64 glibc localmente dio 28 / 4 / 2, incluso en copia con instalación sin scripts. Al consultar el registro con caché nueva se reprodujo 26 / 4 / 2. Con metadatos reutilizados se volvió a observar 28 / 4 / 2. La comparación JSON de ambos informes sobre las mismas 1.410 dependencias conserva los mismos 40 GHSA. Solo varía la propagación de Google GAX a `@google-cloud/sql` y `@google-cloud/cloud-sql-connector`. Es compatible con diferencias de metadatos de npm. El resumen remoto no identifica individualmente sus paquetes. Se toma el recuento mayor y se cubren ambas rutas.

## 3.4.2 · Paquetes que heredan avisos

Cada fila remite a la dependencia inmediata y, siguiendo la cadena, al GHSA de la sección siguiente. La compilación, el lint y la CLI son desarrollo. La cadena GAX 5 → rimraf 5 → glob 10 → minimatch 9 también estaba en ejecución por Firestore. Las dos críticas provienen del mismo aviso en Vite.

| Paquete                              | Relación   | Versión afectada | Severidad agregada | Vía                                                                                                                         | Resolución posterior |
| ------------------------------------ | ---------- | ---------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| @angular-eslint/schematics           | Transitiva | 22.1.0           | Moderada           | semver                                                                                                                      | 22.9.0               |
| @angular/build                       | Directa    | 22.2.6           | Crítica            | semver, vite                                                                                                                | 22.3.2               |
| @angular/cli                         | Directa    | 22.2.6           | Moderada           | semver                                                                                                                      | 22.3.2               |
| @eslint/config-array                 | Transitiva | 0.23.5           | Moderada           | minimatch                                                                                                                   | 0.23.7               |
| @google-cloud/cloud-sql-connector    | Transitiva | 1.12.1           | Moderada           | @google-cloud/sql                                                                                                           | 1.13.2               |
| @google-cloud/pubsub                 | Transitiva | 5.3.1            | Moderada           | @opentelemetry/core, google-gax                                                                                             | 6.5.2                |
| @google-cloud/sql                    | Transitiva | 0.25.0           | Moderada           | google-gax                                                                                                                  | 0.35.1               |
| @typescript-eslint/eslint-plugin     | Transitiva | 8.62.1           | Moderada           | @typescript-eslint/type-utils, @typescript-eslint/utils                                                                     | 8.77.0               |
| @typescript-eslint/parser            | Transitiva | 8.62.1           | Moderada           | @typescript-eslint/typescript-estree                                                                                        | 8.77.0               |
| @typescript-eslint/type-utils        | Transitiva | 8.62.1           | Moderada           | @typescript-eslint/typescript-estree, @typescript-eslint/utils                                                              | 8.77.0               |
| @typescript-eslint/typescript-estree | Transitiva | 8.62.1, 8.72.1   | Moderada           | minimatch                                                                                                                   | 8.77.0               |
| @typescript-eslint/utils             | Transitiva | 8.62.1, 8.72.1   | Moderada           | @typescript-eslint/typescript-estree                                                                                        | 8.77.0               |
| angular-eslint                       | Directa    | 22.1.0           | Moderada           | @angular-eslint/schematics                                                                                                  | 22.9.0               |
| archiver                             | Transitiva | 7.0.1            | Moderada           | archiver-utils, zip-stream                                                                                                  | 7.0.1                |
| archiver-utils                       | Transitiva | 5.0.2            | Moderada           | glob                                                                                                                        | 5.0.2                |
| eslint                               | Directa    | 10.14.0          | Moderada           | minimatch                                                                                                                   | 10.17.0              |
| exegesis                             | Transitiva | 4.3.0            | Moderada           | glob                                                                                                                        | 4.3.0                |
| firebase-tools                       | Directa    | 15.35.0          | Moderada           | @google-cloud/pubsub, archiver, exegesis, gaxios, glob                                                                      | 16.0.1               |
| gaxios                               | Transitiva | 6.7.1            | Moderada           | uuid                                                                                                                        | 7.3.1, 8.3.2, 8.4.0  |
| google-gax                           | Transitiva | 5.0.8            | Moderada           | rimraf                                                                                                                      | 6.18.1               |
| rimraf                               | Transitiva | 5.0.10           | Moderada           | glob                                                                                                                        | 6.1.4                |
| typescript-eslint                    | Directa    | 8.62.1           | Moderada           | @typescript-eslint/eslint-plugin, @typescript-eslint/parser, @typescript-eslint/typescript-estree, @typescript-eslint/utils | 8.77.0               |
| zip-stream                           | Transitiva | 6.0.1            | Moderada           | archiver-utils                                                                                                              | 6.0.1                |

## Avisos únicos

Las 40 filas corresponden a paquetes transitivos. La columna «Corrección» identifica una versión fuera del intervalo del aviso en esa línea, no una recomendación de forzarla. La sección de exposición se aplica por paquete a cada fila. Los identificadores enlazan con los avisos de GitHub extraídos de npm. Las filas parciales solo persisten en desarrollo.

| Aviso                                                                    | Paquete y versiones afectadas   | Severidad | Efecto                                | Corrección | Resultado      |
| ------------------------------------------------------------------------ | ------------------------------- | --------- | ------------------------------------- | ---------- | -------------- |
| [GHSA-8988-4f7v-96qf](https://github.com/advisories/GHSA-8988-4f7v-96qf) | @opentelemetry/core 1.30.1      | Moderada  | Memoria en cabeceras                  | 2.8.0      | Sin alerta     |
| [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4) | css-what 8.0.0                  | Moderada  | Delimitadores CSS                     | 8.1.0      | Sin alerta     |
| [GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942) | css-what 8.0.0                  | Moderada  | Anidamiento del parser                | 8.1.0      | Sin alerta     |
| [GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff) | css-what 8.0.0                  | Moderada  | Anidamiento al serializar             | 8.1.0      | Sin alerta     |
| [GHSA-7cfw-w2rf-f3jc](https://github.com/advisories/GHSA-7cfw-w2rf-f3jc) | fast-xml-parser 5.12.0          | Moderada  | Coste de validar atributos XML        | 5.12.1     | Sin alerta     |
| [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | glob 10.5.0                     | Moderada  | Cancelación de búsqueda               | 13.0.7     | Parcial en CLI |
| [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | glob 14.0.3                     | Moderada  | Expansión en exclusiones              | 14.0.6     | Sin alerta     |
| [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) | glob 14.0.3                     | Moderada  | Exclusión en rutas con llaves         | 14.0.6     | Sin alerta     |
| [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) | minimatch 9.0.9, 10.2.6         | Moderada  | Amplificación de patrones             | 11.0.1     | Parcial en CLI |
| [GHSA-cf2h-pxjq-68xw](https://github.com/advisories/GHSA-cf2h-pxjq-68xw) | minimatch 11.0.4                | Alta      | Compilación cuadrática                | 11.0.7     | Sin alerta     |
| [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | minimatch 10.2.6, 9.0.9, 11.0.4 | Moderada  | Escape de literales                   | 11.0.8     | Parcial en CLI |
| [GHSA-hqmv-qgp3-jx75](https://github.com/advisories/GHSA-hqmv-qgp3-jx75) | minimatch 11.0.4                | Moderada  | Retención en caché                    | 11.0.8     | Sin alerta     |
| [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84) | parse5 8.1.0                    | Alta      | Procesamiento Unicode                 | 8.1.1      | Sin alerta     |
| [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) | semver 7.8.5                    | Moderada  | Análisis de rangos                    | 7.8.6      | Sin alerta     |
| [GHSA-25mm-r35j-6hgm](https://github.com/advisories/GHSA-25mm-r35j-6hgm) | tar 7.5.22                      | Alta      | Extracción síncrona bloqueada         | 8.0.0      | Sin alerta     |
| [GHSA-mhqm-9wj8-w7r4](https://github.com/advisories/GHSA-mhqm-9wj8-w7r4) | tar 7.5.22                      | Alta      | Contención de enlaces anidados        | 8.0.0      | Sin alerta     |
| [GHSA-jmj2-9c5q-vw73](https://github.com/advisories/GHSA-jmj2-9c5q-vw73) | tar 7.5.22                      | Alta      | Normalización del sufijo de ruta      | 8.0.0      | Sin alerta     |
| [GHSA-hqgx-p3r3-2cfg](https://github.com/advisories/GHSA-hqgx-p3r3-2cfg) | tar 7.5.22                      | Alta      | Separadores en enlaces                | 8.0.0      | Sin alerta     |
| [GHSA-gvrf-jx37-rjv5](https://github.com/advisories/GHSA-gvrf-jx37-rjv5) | tar 7.5.22                      | Alta      | Validación de ruta relativa           | 8.0.0      | Sin alerta     |
| [GHSA-6wwr-g865-f46r](https://github.com/advisories/GHSA-6wwr-g865-f46r) | tar 7.5.22                      | Alta      | Destino de enlace anidado             | 8.0.0      | Sin alerta     |
| [GHSA-4pf9-5fpx-xmr6](https://github.com/advisories/GHSA-4pf9-5fpx-xmr6) | tar 7.5.22                      | Alta      | Cadena de enlaces en archivo          | 8.0.0      | Sin alerta     |
| [GHSA-3wwj-8j6r-q339](https://github.com/advisories/GHSA-3wwj-8j6r-q339) | tar 7.5.22                      | Alta      | Resolución de enlaces encadenados     | 8.0.0      | Sin alerta     |
| [GHSA-98v3-7xjr-fg83](https://github.com/advisories/GHSA-98v3-7xjr-fg83) | tar 7.5.22                      | Alta      | Bloqueo asíncrono                     | 8.0.0      | Sin alerta     |
| [GHSA-wpwg-r92p-fjjh](https://github.com/advisories/GHSA-wpwg-r92p-fjjh) | tar 7.5.22                      | Alta      | Truncamiento de nombres               | 8.0.0      | Sin alerta     |
| [GHSA-rgjp-p5j7-w36x](https://github.com/advisories/GHSA-rgjp-p5j7-w36x) | tar 7.5.22                      | Alta      | Delimitación de campos PAX            | 8.0.0      | Sin alerta     |
| [GHSA-qv2w-fc3h-pm27](https://github.com/advisories/GHSA-qv2w-fc3h-pm27) | tar 7.5.22                      | Alta      | Precedencia de tamaños                | 8.0.0      | Sin alerta     |
| [GHSA-p96f-8xj2-g85p](https://github.com/advisories/GHSA-p96f-8xj2-g85p) | tar 7.5.22                      | Moderada  | Reaplicación de tamaño PAX            | 8.0.0      | Sin alerta     |
| [GHSA-mpg7-vg3p-wc3m](https://github.com/advisories/GHSA-mpg7-vg3p-wc3m) | tar 7.5.22                      | Alta      | Saltos de línea en atributos          | 8.0.0      | Sin alerta     |
| [GHSA-ffhw-4r4q-5cwv](https://github.com/advisories/GHSA-ffhw-4r4q-5cwv) | tar 7.5.22                      | Alta      | Atributos globales PAX                | 8.0.0      | Sin alerta     |
| [GHSA-7c32-79xj-j3jp](https://github.com/advisories/GHSA-7c32-79xj-j3jp) | tar 7.5.22                      | Alta      | Consumo en reserva de rutas           | 8.0.2      | Sin alerta     |
| [GHSA-72fp-85cc-g945](https://github.com/advisories/GHSA-72fp-85cc-g945) | tar 7.5.22                      | Alta      | Cabecera zstd                         | 8.0.0      | Sin alerta     |
| [GHSA-ph3c-p786-j4rp](https://github.com/advisories/GHSA-ph3c-p786-j4rp) | tar 7.5.22                      | Alta      | Tamaño PAX no finito                  | 7.5.24     | Sin alerta     |
| [GHSA-xm6h-2993-3ch9](https://github.com/advisories/GHSA-xm6h-2993-3ch9) | tar 7.5.22                      | Alta      | Profundidad de ruta de enlace         | 8.0.0      | Sin alerta     |
| [GHSA-9hmx-4f52-v64x](https://github.com/advisories/GHSA-9hmx-4f52-v64x) | tar 7.5.22                      | Alta      | Memoria durante descompresión         | 8.0.0      | Sin alerta     |
| [GHSA-5qxq-cgm8-6j7r](https://github.com/advisories/GHSA-5qxq-cgm8-6j7r) | tar 7.5.22                      | Alta      | Reserva de directorios profunda       | 8.0.0      | Sin alerta     |
| [GHSA-343g-5v7x-x325](https://github.com/advisories/GHSA-343g-5v7x-x325) | tar 7.5.22                      | Alta      | Límites de rutas de enlace            | 8.0.0      | Sin alerta     |
| [GHSA-9239-v992-p74f](https://github.com/advisories/GHSA-9239-v992-p74f) | tar 7.5.22                      | Alta      | Memoria sin límite                    | 8.0.0      | Sin alerta     |
| [GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq) | uuid 9.0.1                      | Moderada  | Límites de búfer                      | 11.1.1     | Sin alerta     |
| [GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) | vite 8.3.5, 8.3.6               | Crítica   | Exposición del servidor de desarrollo | 8.3.7      | Sin alerta     |
| [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) | ws 8.22.1                       | Alta      | Memoria en respuesta automática       | 8.23.0     | Sin alerta     |

## Exposición y compatibilidad

| Paquete             | Entorno y uso                                               | Riesgo de actualización y verificación                                                                                            |
| ------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| @opentelemetry/core | CLI · telemetría de Pub/Sub                                 | Propagación de cabeceras. Nueva cadena de CLI. Verificar emuladores.                                                              |
| css-what            | Compilación · selectores de estilos                         | CSS del proyecto. Parche compatible en la serie 8. Comprobar estilos y build.                                                     |
| fast-xml-parser     | Ejecución · SDK de Storage                                  | XML de respuestas del servicio. Parche de la serie 5. Probar imágenes y Storage.                                                  |
| glob                | Herramientas y antigua ejecución · recorrido de directorios | Patrones del tooling. Actualizar 14 y retirar GAX 5. Riesgo de romper consumidores 10.                                            |
| minimatch           | Herramientas y antigua ejecución · patrones                 | Riesgo de alterar la selección de archivos. Conservar APIs distintas y validar lint, CLI y empaquetado.                           |
| parse5              | Pruebas y build · jsdom y reescritura HTML                  | Plantillas locales. Parche compatible, verificar DOM y compilación.                                                               |
| semver              | Ejecución y herramientas · rangos de versión                | Versiones de paquetes y SDK. Actualizar consumidores que fijaban la versión exacta.                                               |
| tar                 | CLI y compilación nativa · archivos de paquetes             | Afecta instalación y herramientas, sin ruta de extracción de archivos de usuarios identificada. Cambiar ambos consumidores y JDK. |
| uuid                | CLI · gaxios 6                                              | Generación de identificadores de herramientas. Retirar la ruta al actualizar la CLI, sin sustituir APIs por la fuerza.            |
| vite                | Desarrollo y pruebas · servidor local                       | Impacto si se expone el servidor. El navegador de prueba usa loopback. Validar constructor y Vitest.                              |
| ws                  | CLI · WebSocket                                             | Comunicación de herramientas. Actualizar en la serie 8 y comprobar arranque local. Distinto de websocket-driver.                  |

## 3.4.3 y 3.4.4 · Resoluciones y reservas

- Las dos rutas de Vite convergen en 8.3.8. `parse5` 8.1.1, `ws` 8.23.4, `tar` 8.1.12 y `minimatch` 11.0.21 eliminan las altas. Las series antiguas de parse5 5 y 6 y minimatch 3 y 5 no entran en los intervalos de estos avisos.
- En las rutas compatibles se resuelven `css-what` 8.1.0, `fast-xml-parser` 5.12.1, `semver` 7.8.6, `glob` 14.0.9 y OpenTelemetry Core 2.12.2. Sale `uuid` 9.0.1. Firestore 9.4.0 → 9.4.1 y su API 0.2.0 → 0.7.1 permiten usar GAX 6.18.1. No se cambian Angular de ejecución ni su compilador 22.2.4, Firebase cliente 12.19.0, Admin 14.5.0, Functions 7.4.0, Sharp 0.35.5, PDFKit 0.21.0, Nodemailer 10.6.7, Playwright 1.65.0 o Vitest 5.1.0.
- **Residual de desarrollo.** Tres GHSA moderados en `glob` 10.5.0 y `minimatch` 9.0.9 se propagan a archiver-utils, zip-stream, archiver, exegesis y firebase-tools. Archiver-utils 5.0.2 y exegesis 4.3.0 exigen glob ^10.0.0 y ^10.3.10. Esa serie exige minimatch ^9.0.4. No hay parche compatible en esas series. La propuesta automática de regresar a CLI 13.11.2 revierte la cadena aprobada. Un override global rompe rangos y ya produjo fallos de empaquetado en [ADR-002](../decisiones/ADR-002-dependencias-tooling.md).
- Limitar la CLI a repositorios, patrones y archivos de confianza. Revisar al aparecer versiones compatibles de los dos consumidores, ante cambio de severidad o exposición y antes de 3.9 o de una publicación. Repetir auditorías, empaquetado y emuladores. Las advertencias de obsolescencia de json-ptr, node-domexception y dts-resolver se distinguen de avisos de seguridad. No se asume ausencia de riesgo por un recuento de cero.

## 3.4.5 · Compatibilidad del árbol instalado

La primera propuesta de resolución en copia aislada encontró un conflicto de pares entre compiladores. Se mantuvo Angular 22.2.4 y se descartó una resolución incompleta de dependencias opcionales de Firestore y Storage. La comprobación de la distribución exige la misma versión e integridad para cada paquete de Functions en el lockfile raíz.

La [primera CI del PR #187](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51123395239) aprobó las 488 pruebas sobre `e2d72b3`. Una comprobación adicional local, `npm ls --all`, devolvió ELSPROBLEMS. El par opcional de DevKit 22.3.2 encontraba chokidar 5 aunque requiere 6. Se deduplicó DevKit, ubicando 6.0.0 para DevKit y build, 5.0.0 para compiler-cli y Sass y 4.0.3 para Firebase CLI. Se conservan versiones e integridades. Se repitieron con éxito `npm ci`, `npm ls --all` y las auditorías en el árbol corregido. El ajuste solo afecta la ubicación de herramientas de Angular. No varía el paquete autónomo ni la cadena de escala.

## 3.4.6 · Regresión e integridad

La [CI integral de 6f1b5c0](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51126079007) verificó el árbol corregido en 435 s. Los 420 s de la [primera ejecución](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51123395239) corresponden a la propuesta previa. Se conservan las 488 pruebas originales y la guardia de runtime. El único cambio en el workflow es Temurin 21 → 25. El JDK local 25.0.5.1+2 quedó aislado, sin cambiar la configuración global.

- **Instalación.** `npm ci` en copia limpia y en la raíz. `npm ci --omit=dev` en paquete autónomo aislado con el manifiesto de Functions intacto. Árboles instalados válidos con `npm ls --all` y `npm ls --omit=dev --all`, respectivamente. Los 259 nodos de la distribución tienen correspondencia por nombre, versión e integridad en la raíz. La entrada general y los 50 destinos de Functions cargaron con las dependencias de distribución y configuración local de demostración.
- **Integridad SHA-256 antes y después de instalar.** Raíz `369096F80F80F8704F3BB16DE87403C0DEF686E3D108454EE0E5422B518F3F5F`. Functions `303FF3421892A577E11103643F47A6EB716669D071D2B82294F15F393131C2E0`. Las auditorías completas y de ejecución terminan con código 0 al umbral alto en el corte corregido. La tabla inicial registra el residual completo.
- **Controles.** Formato, lint de Angular y Functions, guardia visual, ocho pruebas de clasificación y enlaces, verificación de Markdown, ocho pruebas de trazabilidad y permisos, 258 de 258 criterios obligatorios, compilaciones de Functions y Angular con configuración staging y `git diff --check`. Ninguna publicación en Firebase.
- **Regresión.** 235 pruebas Angular, 99 unitarias de Functions, 97 de integración y 41 Chromium. La suite unitaria aparta las 97 de integración, que se ejecutan en Emulator Suite. Se verifican autorización canónica, área y permisos, catálogos, Activos, imágenes concurrentes, asignaciones, historial y transferencias, responsivas y mantenimiento. No se modificaron pruebas ni límites.
- **Incidencia local.** Primer `npm run test:emulators` en Windows con 96/97. La primera prueba de autorización del administrador agotó 15 s, como en 3.3. Aprobó el caso aislado en frío y luego las 97 juntas en frío (312,91 s de Vitest), sin precarga ni extensión de tiempo. Se conserva como señal de variabilidad local.
- **Playwright.** 41/41 en frío en 7,3 min, sin reintento. `inventory.spec.ts` concentró 5,6 min y generó advertencia de suite lenta. No se ampliaron límites ni se alteró el orden.

### Repetición de escala de 3.3

[Procedimiento y referencia](../migracion/etapa-3-3.md#validación-complementaria-del-pr-181). Se usaron Firestore Emulator 1.23.0, Java 25 y datos sintéticos en `demo-inventario-tup`. Cada fila incluye el total de bienes con sus archivados. Duraciones sin el arranque del emulador.

| Caso                      | Modelos | Activos + Histórico | Páginas de Modelos / Activos / Histórico | p95 de Modelos en ms | p95 de Activos en ms | Duración en s |
| ------------------------- | ------: | ------------------- | ---------------------------------------- | -------------------: | -------------------: | ------------: |
| A con otras tareas        |   1.500 | 9.000 + 1.000       | 150 / 360 / 40                           |                134,3 |              1.247,7 |         436,6 |
| B con otras tareas        |   2.000 | 13.500 + 1.500      | 200 / 540 / 60                           |                133,3 |              3.278,3 |       1.025,3 |
| B aislado, lockfile final |   2.000 | 13.500 + 1.500      | 200 / 540 / 60                           |                108,8 |              1.295,8 |         674,6 |

A y B coincidieron en saldos, paginación, selección de modelos fuera de la primera página, custodia con tres vínculos, repetición de operaciones, búsqueda, revocación y aislamiento de áreas. Modelos quedó dentro de los 500 ms de p95 y 64 KiB por página. En B se verificaron 9.000 disponibles, 4.500 asignados y 1.500 archivados. El recorrido completo con tareas concurrentes tardó más que los 318,2 y 696,2 s de 3.3. En B aislado desapareció la demora respecto de esa referencia. Una repetición local no prueba una mejora de rendimiento en infraestructura remota. Sigue pendiente evaluar en 3.7 las relecturas de áreas por encima de 8.000 filas.

## 3.4.7 · Dictamen técnico

Cierre técnico de 3.4 y AUD-SEG-001 sobre [6f1b5c0](https://github.com/omarsanchez-gif/inventario-tup-angular/commit/6f1b5c0cadf424701a2258ef624ef9f494a57050) del [PR #187](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/187). Acreditados CAL-011, las cuatro combinaciones de auditoría principales, la regresión y la CI integral. Quedan documentadas siete moderadas exclusivas de desarrollo. La revisión se reabre si aparece una alta o crítica, cambia la exposición o falla la validación de integración. El dictamen se limita a esta revisión técnica. La promoción de ramas requiere validar también cada integración en Actions. Sin despliegue ni aceptación global de riesgos.
