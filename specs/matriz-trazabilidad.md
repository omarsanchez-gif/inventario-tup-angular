# Matriz de trazabilidad

MOD-073 · RN-ACT-049 · [Aislamiento y retorno](migracion/etapa-4-8-revision.md), [Activos](modulo-activos/spec.md), [pruebas](modulo-activos/pruebas.md). Adaptador de revisión, control de reservas, marcas en Áreas y consulta. Cierre condicionado tras ratificación, lectura de cada unidad y conciliación del lote en revisión. La repetición no produjo diferencias. CA-12 integral sigue abierto.

MOD-072 · RN-ACT-048 · Validado en local, sin habilitación remota. [Conciliación y ensayo](migracion/etapa-4-8-activos-local.md), [consulta](modulo-activos/spec.md), [tareas](modulo-activos/tareas.md), [pruebas](modulo-activos/pruebas.md) y [contrato](integraciones.md).

MOD-071 · RN-ACT-004 a 006 · [Ensayo 4.8](migracion/etapa-4-8-activos-local.md), [spec](modulo-activos/spec.md), [tareas](modulo-activos/tareas.md) y [pruebas](modulo-activos/pruebas.md).

MOD-070 · RN-AUT-001 a 007, RN-PER-001/004/005, DEC-MIG-010/012/013 y CA-02/06/08/11/14/15 · [Usuarios 4.7](migracion/etapa-4-7-usuarios-local.md), [spec](modulo-usuarios/spec.md), [tareas](modulo-usuarios/tareas.md), [pruebas](modulo-usuarios/pruebas.md), [adaptador local](../scripts/migracion/usuarios.mjs) y [regresión sintética](../scripts/migracion/pruebas-usuarios.mjs). [Constructor de lote](../scripts/migracion/lote-usuarios.mjs) y [pruebas](../scripts/migracion/pruebas-lote-usuarios.mjs). Carga comprobada y cierre condicionado en staging. CA-12 integral pendiente.

MOD-069 · RN-MOD-018 y RN-ACT-003 · [Modelos](modulo-modelos-activos/spec.md), [selección en Activos](modulo-activos/spec.md) y [validación](modulo-modelos-activos/pruebas.md#mod-069--búsqueda-global). Búsqueda global comprobada en staging el 30 de diciembre de 2026. [Motor compartido](../functions/src/model-search.ts), [regresión en emulador](../functions/src/asset-models-firestore.spec.ts) y [pruebas de selección](../src/app/features/inventory/model-selector.spec.ts).

MOD-068 · CA-09 y CA-16 · [Plan de 4.6](migracion/etapa-4-6-fotografias-local.md) y [pruebas de Modelos](modulo-modelos-activos/pruebas.md). Incidencia de acceso privado resuelta tras ratificación. Compatibilidad y doce grupos verificados en staging. Cierre del alcance de modelos, con CA-12 integral y la aplicación a fotos individuales pendientes.

**4.5 · Modelos, cierre oficial por aceptación condicionada.** EQ-05 a EQ-08, DEC-MIG-002/003/018, RN-MOD-018, MOD-057 y CA-12/18/19/23/24 → [balance, compatibilidad y cierre](migracion/etapa-4-5-modelos-local.md), [spec](modulo-modelos-activos/spec.md), [tareas](modulo-modelos-activos/tareas.md), [adaptador local](../scripts/migracion/modelos.mjs), [bloques](../scripts/migracion/bloques-modelos.mjs), [pruebas](modulo-modelos-activos/pruebas.md) y [casos sintéticos](../scripts/migracion/pruebas-modelos.mjs). CA-12 integral pendiente.

**4.4 · Carga puntual de Áreas.** [Mandato posterior al ensayo](migracion/etapa-4-4-areas-local.md) y CA-12/15/18/19/23/24 → [preparación y protecciones](../scripts/migracion/lote-areas.mjs), [transacción](../scripts/migracion/firestore.mjs), [pruebas](../scripts/migracion/pruebas-lote-areas.mjs), [áreas](modulo-areas/spec.md) y [contadores de Campus](modulo-campus/spec.md). El 29 de diciembre se acreditaron carga, integridad, revisión visual y [cierre](migracion/etapa-4-4-areas-local.md). Permiso agotado. CA-12 integral pendiente.

**4.4 · Antecedente de ensayo local.** [Decisiones territoriales y CA-15](migracion/etapa-4-4-areas-local.md) → [spec](modulo-areas/spec.md), [tareas](modulo-areas/tareas.md), [adaptador sin red](../scripts/migracion/areas.mjs), [pruebas](modulo-areas/pruebas.md) y [casos sintéticos](../scripts/migracion/pruebas-areas.mjs). El ensayo inicial fue de solo lectura.

**4.3 · Fabricantes, incorporación puntual.** [EQ-06](migracion/matriz-equivalencias.md), [DEC-MIG-002/003](migracion/decisiones-pendientes.md) y RN-FAB-002 a 005, 009 a 012 → [spec](modulo-fabricantes/spec.md), [tareas](modulo-fabricantes/tareas.md), [simulación](../scripts/migracion/fabricantes.mjs), [pruebas](modulo-fabricantes/pruebas.md) y [expediente de incorporación](migracion/etapa-4-3-fabricantes-local.md). CA-12, CA-18, CA-19, CA-23 y CA-24 → [ejecutor](../scripts/migracion/lote-fabricantes.mjs), [transacción](../scripts/migracion/firestore.mjs) y [regresión](../scripts/migracion/pruebas-lote-fabricantes.mjs). Excepción agotada. CA-12 integral pendiente.

**4.1 · Campus.** [Procedimiento incremental](migracion/procedimiento-incremental.md) → [ensayo, conciliación y aceptación](migracion/etapa-4-1-campus-local.md). Cuatro referencias vinculadas a dos registros preexistentes, sin altas. Excepción vencida.

**4.2 · Categorías.** [EQ-05 y DEC-MIG-002](migracion/matriz-equivalencias.md) → [contrato](modulo-categorias/spec.md), [tareas](modulo-categorias/tareas.md), [CLI local](../scripts/migracion/cli.mjs), [pruebas](modulo-categorias/pruebas.md) y [aceptación y cierre](migracion/etapa-4-2-categorias-local.md). Lote A incorporado con CA-19 aprobado para este saldo, recuperación específica y protecciones de CA-18/23/24 limitadas al lote. CA-12 integral sigue abierto. Sin criterio funcional nuevo ni despliegue.

**4.0 · [CAL-014](calidad/spec.md)** → [ADR-013](decisiones/ADR-013-migracion-incremental.md), [ciclo por lote](migracion/procedimiento-incremental.md), [tareas](calidad/tareas.md), [pruebas](calidad/pruebas.md) y [dictamen](auditorias/etapa-4-0-preparacion.md). CA-12/18/19/23/24, EQ-10 a 12 y accesos ACT-001/022. No se añade permiso ni un servicio de migración.

**3.8 · [CAL-012](calidad/spec.md)** → [tareas](calidad/tareas.md), [pruebas](calidad/pruebas.md) y [expediente](auditorias/etapa-3-8-accesibilidad-documentacion.md). AUD-UX-001 cubre AppDialog, AppIcon, AppPagination, shell y formularios de los módulos indicados. AUD-ARQ-001 traza mantenimiento por operación. AUD-DOC-001 concilia ARE-033, cabecera histórica y [estado vigente](estado-actual.md). AUD-DOC-002 vincula paquetes y avisos a los artefactos. DOC-5 conserva la decisión institucional pendiente. No se altera el conjunto de criterios funcionales.

**3.4 · AUD-SEG-001 cerrado técnicamente en `6f1b5c0`.** [ADR-011](decisiones/ADR-011-seguridad-dependencias.md) → [CAL-011](calidad/spec.md#cal-011--seguridad-de-dependencias-de-34) → [verificación por árbol](calidad/pruebas.md#cal-011--validación-de-34) → [expediente](auditorias/etapa-3-4-dependencias.md). Manifiesto raíz, ambos lockfiles y Java de CI. Se conserva CAL-010.

**3.3 · [Cierre técnico aceptado](estado-actual.md).** [Expediente y contraste de CA](migracion/etapa-3-3.md). RN-MOD-018 → MOD-057 y CA-19 en `asset-models-firestore.spec.ts` y `asset-models.facade.spec.ts`. RN-ACT-012 a 015, RN-RESP-016 y DEC-MIG-025 a 028 → `users-emulator.spec.ts` CA-06 y CA-20 y `e2e/inventory.spec.ts` ACT-019. DEC-MIG-010, 012 y 013 → `custody-history.spec.ts` y `custody-isolation.spec.ts`. Autorización CA-08/15/21 → `custody-destination.spec.ts` y `asset-models-firestore.spec.ts`. La [comprobación de escala](migracion/etapa-3-3.md#validación-complementaria-del-pr-181) vincula CA-08, CA-19, CA-20 y CA-21 con [validate-scale-3-3.mjs](../scripts/validate-scale-3-3.mjs). Los criterios de migración conservan su numeración propia.

**3.2 · Cierre administrativo.** [ADR-010](decisiones/ADR-010-cierre-administrativo-3-2.md) → [seguimiento](auditorias/seguimiento-hallazgos.md) → AUD-CON-001, AUD-INF-001 y AUD-INF-002 abiertos → CA-12 pendiente antes de fase 4. Módulo diferido a 2.0.

**Secuencia posterior a 3.1.** [ADR-009](decisiones/ADR-009-secuencia-3-3.md) → 3.3.1–7 → AUD-DAT-001, AUD-MIG-002 y AUD-MIG-003 → CA-02, 04–08, 10, 14, 15 y 19–21. Validación sintética durante el diagnóstico de 3.2. CA-12 sigue siendo requisito de fase 4.

## Auditoría y etapa 3.1 · seguimiento documental

El [cierre de fase 2](auditorias/cierre-fase-2.md) y su [seguimiento por identificador](auditorias/seguimiento-hallazgos.md) conservan el corte `98b6f60`. AUD-MIG-001 y AUD-DAT-001 se relacionan con el [contrato aprobado en su alcance documental](migracion/contrato-migracion.md), las [equivalencias](migracion/matriz-equivalencias.md), los [límites y DAT-5](migracion/limites-catalogos.md) y las [decisiones DEC-MIG](migracion/decisiones-pendientes.md). Los [criterios CA](migracion/criterios-aceptacion.md) definen las verificaciones futuras. No registran ejecución, cierre de hallazgos, cambios de los criterios funcionales existentes ni despliegue.

**Cierre documental de 3.1 · 21 de diciembre de 2026.** Coordinación de Sistemas consolida 23 decisiones originales y cinco adicionales, 37 equivalencias y 25 criterios. DEC-MIG-026, 027 y 028 quedan aprobadas. EQ-35 y CA-20 precisan cobertura en servidor, devolución y cierre del expediente anterior, continuidad de visita, intervención técnica e invitaciones. La verificación documental no acredita implementación. AUD-DAT-001 sigue en P1 y su corrección se adelantó por ADR-009.

| Alcance                                                      | DEC-MIG                    | Equivalencias y criterios relacionados                                                        |
| ------------------------------------------------------------ | -------------------------- | --------------------------------------------------------------------------------------------- |
| Identidad, catálogos, placas, estados, volumen y excepciones | 001–003, 006–008, 016, 018 | EQ-01 a EQ-09, EQ-14 a EQ-16 y EQ-37 · CA-01 a CA-05, CA-19 y CA-22                           |
| Territorio, custodias, devoluciones e historial              | 004–005, 009–011           | EQ-10 a EQ-13, EQ-17 a EQ-21, EQ-28, EQ-32 a EQ-34 y EQ-36 · CA-06, CA-08, CA-14 y CA-15      |
| Importación sin procesos automáticos                         | 012–013                    | EQ-28 a EQ-30 y EQ-36 · CA-07, CA-10 y CA-14                                                  |
| Precio, información patrimonial y ambas clases de fotos      | 014–015, 017               | EQ-22 a EQ-27 y EQ-31 · CA-09, CA-16 y CA-17                                                  |
| Cifras institucionales y cobertura                           | 020, 026                   | EQ-10, EQ-11 y EQ-34 · CA-08 y CA-21                                                          |
| Operaciones posteriores y transferencias                     | 025–028                    | EQ-17 a EQ-21 y EQ-32 a EQ-36 · CA-06, CA-15 y CA-20                                          |
| Continuidad, saneamiento, proyecto definitivo y apertura     | 007, 015, 019, 021–024     | Todas las entidades · CA-10 a CA-13, CA-18 y CA-23 a CA-25. 023 sigue fuera del primer corte. |

## Evidencia de los incrementos funcionales

El alta con acceso personal y la conservación de los límites de RN-PER-005 y RN-PER-007 se verificaron en [USR-020, USR-037, USR-045 y USR-046](modulo-usuarios/pruebas.md#verificación-del-alta-con-lecturas-personales-en-staging).

RN-MAN-021 incluye la [aceptación manual de MAN-023](modulo-mantenimiento/pruebas.md#recepción-en-gmail) para los dos avisos a la casilla de prueba. RN-MAN-023 a RN-MAN-025 se verificaron en [MAN-024 a MAN-026](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-10-en-staging). RN-MAN-026 a RN-MAN-028 se verificaron en [MAN-027 a MAN-029](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-11-en-staging). RN-MAN-029 a RN-MAN-031 se verificaron en [MAN-030 a MAN-032](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-12-en-staging). RN-MAN-032 a RN-MAN-035 se verificaron en [MAN-033 a MAN-036](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-13-en-staging). RN-MAN-036 a RN-MAN-039 se verificaron en [MAN-037 a MAN-040](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-14-en-staging). RN-MAN-040 y RN-MAN-041 se verificaron en [MAN-041 y MAN-042](modulo-mantenimiento/pruebas.md#verificación-de-invitaciones-y-respuestas-en-staging). RN-MAN-042 y RN-MAN-043 se verificaron en [MAN-043 a MAN-045](modulo-mantenimiento/pruebas.md#verificación-del-cierre-sin-anomalías-y-correos-html-en-staging).

RN-MAN-005 y RN-MAN-006 se verificaron en emuladores, Chromium e inventario-stg. [Programación de visitas](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-3-en-staging).

RN-MAN-003 y RN-MAN-004 se verificaron en emuladores, Chromium y staging. [Permisos y navegación](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-2-en-staging).

RN-MAN-001 y RN-MAN-002 se verificaron con MAN-001 y MAN-002 en emuladores, Chromium e inventario-stg. [Evidencia de Mantenimiento](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-1-en-staging).

El [plan de Responsivas](modulo-responsivas/tareas.md) registra el cierre en staging de las etapas 1 a 9 para nuevas entregas. RESP-024 corresponde a la simulación histórica de Sheets y sigue pendiente en la etapa 10. [Evidencia de la etapa 9](modulo-responsivas/pruebas.md#verificación-de-la-etapa-9).

RN-ACT-014 se comprueba en ACT-019 mediante el recorrido de Chromium que abre la entrega y la devolución desde sus iconos en la columna Asignar. [Pruebas de Activos](modulo-activos/pruebas.md)

## Responsivas · etapa 1 de 10 · 8 de diciembre de 2026

[RN-RESP-001 de Categorías](modulo-categorias/spec.md#etapa-1-de-responsivas) se implementó en el formulario, la tabla y las tres callables. Su validación incluye [RESP-001](modulo-responsivas/pruebas.md#etapa-1-categorías) y la parte aplicable de RESP-023. El [seguimiento por etapa](modulo-responsivas/tareas.md) identifica el trabajo pendiente. La tabla recoge el diseño completo.

| Alcance       | Reglas          | Implementación o propuesta                                                                                                                                                                   | Pruebas           |
| ------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| Mantenimiento | RN-MAN-001–049  | [Elegibilidad, permisos, programación, consulta, actividades, plantilla, PDF, horarios, invitaciones, cierre, hallazgos, aviso, consulta personal e historial](modulo-mantenimiento/spec.md) | MAN-001–MAN-051   |
| Responsivas   | RN-RESP-001–018 | [Etapas 1 a 9 y diseño futuro](modulo-responsivas/spec.md)                                                                                                                                   | RESP-001–RESP-037 |

RN-RESP-011 se comprueba mediante [RESP-025 a RESP-028](modulo-responsivas/pruebas.md#configuración-de-plantilla-y-serie). [Verificación en staging de la configuración administrativa](modulo-responsivas/pruebas.md#verificación-de-la-etapa-5) desde `66349e5`.

RN-RESP-007 y RN-RESP-009 corresponden a [RESP-010 y RESP-011](modulo-responsivas/pruebas.md#listas-y-elaboración--rn-resp-007012). Consulta general por área de entrega y proyección en Activos [verificadas en staging desde `1246b46`](modulo-responsivas/pruebas.md#verificación-de-la-etapa-4).

RN-RESP-002 y RN-RESP-003 se verifican mediante [RESP-002 a RESP-004](modulo-responsivas/pruebas.md#etapa-3-categorías-y-custodia) en la transacción de custodia, emuladores y Chromium. Se cubren decisión, permisos, idempotencia y escrituras simultáneas. [Verificación en staging desde `91276e1`](modulo-responsivas/pruebas.md#etapa-3-categorías-y-custodia).

RN-RESP-004 a 006 se vinculan con [RESP-007 a 009](modulo-responsivas/pruebas.md#etapa-2-usuarios-y-navegación) para Usuarios, contrato de permisos, perfil y sidebar. Los tres criterios se verificaron para la etapa 2 en `808368a` con Hosting `59e31d9eb00168e6`. Las vistas y operaciones documentales se validarán en sus etapas.

RESP-001 se verificó en `inventario-stg` con el commit `2c6d20b`. La [evidencia de la etapa 1](modulo-responsivas/pruebas.md#etapa-1-categorías) incluye los resultados de los emuladores, Chromium, GitHub Actions y la comprobación de la publicación.

## Piloto de apertura de Categorías — 2 de diciembre de 2026

CAT-030 incluye la carga del artefacto empaquetado en un proceso nuevo y su acceso a Auth y Firestore en emuladores. [Comparación con la referencia en frío](modulo-categorias/pruebas.md#paquete-de-arranque-de-categorías).

CAT-029 cubre la selección del origen oficial de staging para los dos POST de Categorías. La rama registra por separado la compilación empaquetada y el recorrido mediante Hosting. [Mediciones y condiciones de red](modulo-categorias/pruebas.md#paquete-de-arranque-de-categorías).

La revisión final eliminó el preflight en los cuatro recorridos autenticados. Los promedios observados en frío fueron 4081 ms antes y 3937,5 ms después. [Resultados y límites de la comparación](modulo-categorias/pruebas.md#ruta-de-lectura-en-el-mismo-origen).

CAT-029 y CAT-030 cubren la autorización canónica en la instancia de `listCategories`, la renovación condicional del token y el arranque aislado con mínimo cero. El commit medido fue `3c30a7bc901549fb95a7e4524468e6df9dd46112`. Chromium observó cero renovaciones con el token vigente en el piloto y una por visita en el control. Las mediciones en frío se solapan. [Mediciones y condiciones del piloto](modulo-categorias/pruebas.md#medición-local-del-2-de-diciembre-de-2026).

En staging se verificaron la publicación de `dbb74bc`, los contratos sin sesión, el mínimo de cero instancias y los artefactos del cliente. La medición autenticada registra por separado el tiempo hasta la primera fila y las duraciones del servidor en la misma revisión. [Evidencia de publicación y rendimiento](modulo-categorias/pruebas.md#prueba-visual-con-sesión-iniciada).

## CAL-008 · Parche de websocket-driver 0.8.1 — 1 de diciembre de 2026

La rama local `fix/websocket-driver-0.8.1` parte de `main` en `b3bf546`. En `32b80ea650acd1edcc2177292db856a52024dde4` solo cambian tres campos de la entrada de `websocket-driver` en el lockfile. [ADR-002](decisiones/ADR-002-dependencias-tooling.md).

- `npm ci` instaló 1247 paquetes y enlazó el workspace de Functions. Se verificó la cadena `faye-websocket@0.11.4 → websocket-driver@0.8.1 → websocket-extensions@0.2.0`. El cliente de Firebase intercambió texto en localhost y cerró la conexión con código 1000.
- `npm audit --omit=dev --audit-level=high` pasó con cero altas, cero críticas y cuatro moderadas. El mismo comando sobre el lockfile de `b3bf546` devolvió código 1 por la alta de `websocket-driver@0.8.0`.
- Pasaron 53 pruebas unitarias de Functions, ocho de trazabilidad, formato, lint y ambas compilaciones locales. La compilación Angular se repitió después de un error de permisos en el directorio de salida. En dos ejecuciones de `npm test` se interrumpió un proceso de Vitest durante el cierre. Con `VITEST_MAX_WORKERS=1` pasaron las 128 pruebas Angular en 22 archivos.

Cada suite en frío arrancó con los puertos libres, levantó y cerró sus propios servicios para `demo-inventario-tup`. Chromium se ejecutó con `--retries=0`. Los tiempos de espera y las aserciones fueron los del repositorio.

| Ejecución local      | Integración | Chromium | Fallos observados                                                                                                             |
| -------------------- | ----------: | -------: | ----------------------------------------------------------------------------------------------------------------------------- |
| Primera              |       44/45 |      6/8 | Tiempo agotado al aplicar permisos de Usuarios. En Chromium fallaron el ciclo de Áreas y la recuperación de imagen MOD-041.   |
| Segunda              |       43/45 |      6/8 | Dos tiempos agotados en Usuarios, de 15 y 20 segundos. En Chromium fallaron los mismos dos recorridos.                        |
| Paralelismo limitado |       42/45 |      7/8 | Los dos casos de Usuarios y MOD-036, por reconciliación durante reemplazos concurrentes. En Chromium falló el ciclo de Áreas. |

La tercera ejecución usó `VITEST_MAX_WORKERS=1`, `NG_BUILD_MAX_WORKERS=2` y `JAVA_TOOL_OPTIONS=-XX:ActiveProcessorCount=2`. La validación en frío de CAL-008 sigue pendiente de una ejecución completa aprobada.

Como control, se extrajo `main` en `b3bf546` en un directorio independiente, se instaló su lockfile con `npm ci` y se verificó el driver `0.8.0`. Con el paralelismo habitual, los puertos libres y Chromium sin reintentos, pasaron 43/45 en integración y 6/8 en Chromium. Se reprodujeron los dos tiempos agotados en Usuarios y los fallos de Áreas y MOD-041 de la segunda ejecución.

## CAL-007 · Corrección local de websocket-driver — 1 de diciembre de 2026

La rama `fix/websocket-driver-0.8.0` parte de `main` en `3f225a9`. El commit verificado `fb45695c4d0814d613c29045f93e8a85632f67b1` cambia dos entradas del lockfile según [ADR-002](decisiones/ADR-002-dependencias-tooling.md).

- `npm ci` instaló 1247 paquetes y enlazó el workspace de Functions. `npm ls websocket-driver websocket-extensions --all` confirmó `faye-websocket@0.11.4 → websocket-driver@0.8.0 → websocket-extensions@0.2.0`. El cliente que usa `@firebase/database` envió y recibió un mensaje de texto por localhost y cerró la conexión con código 1000.
- `npm audit --omit=dev --audit-level=high` pasó con cuatro moderadas, cero altas y cero críticas. La auditoría completa al mismo umbral salió con código 1 por dos altas en `minimatch` y `ws`, además de 22 moderadas. La comparación con el lockfile de `3f225a9` confirmó que el único hallazgo eliminado fue el crítico de `websocket-driver` y que los otros 24 paquetes conservaban la misma severidad.
- Pasaron 128 pruebas Angular, 53 unitarias de Functions y ocho de trazabilidad. El verificador reconoció los 132 criterios obligatorios entre 318 inventariados. Pasaron formato, lint con guardia visual y las compilaciones locales de Functions y Angular para staging.
- Con arranque en frío de `demo-inventario-tup`, `npm run test:emulators` pasó las 45 pruebas de integración. `npm run test:e2e` inició sus servidores y pasó los ocho recorridos Chromium al primer intento.

## CAL-006 · Corrección local de cross-spawn en Windows — 1 de diciembre de 2026

La rama `fix/cross-spawn-windows` parte de `main` en `cb2c3a5`. El commit verificado `008269c916eca5a45d587b7ab619566a89b1f046` actualiza `cross-spawn` de `7.0.6` a `7.1.2` según [ADR-002](decisiones/ADR-002-dependencias-tooling.md). El lockfile solo cambia la versión, la URL y la integridad de ese paquete.

- `npm ci` instaló 1247 paquetes y enlazó el workspace de Functions. `npm ls cross-spawn --all` confirmó una resolución para los cinco consumidores. En Windows, `cross-spawn` ejecutó `eslint.cmd --version` y obtuvo `v10.14.0`.
- Auditoría al umbral `high`: cero altas y críticas tanto en runtime como en el árbol completo. Quedan cuatro moderadas en runtime y 23 al incluir desarrollo.
- Pasaron 128 pruebas Angular, 53 unitarias de Functions y ocho del verificador de trazabilidad. El verificador reconoció 132 de 132 criterios obligatorios entre 318 inventariados. Pasaron formato, lint con guardia visual y las compilaciones locales de Functions y Angular para staging.
- En el arranque en frío de `demo-inventario-tup` pasaron 41 de 45 pruebas de integración. Tres de Usuarios excedieron su tiempo y MOD-036 devolvió un error de reconciliación de imagen durante reemplazos concurrentes. En Chromium pasaron cuatro recorridos al primer intento y dos al reintentar. Fallaron el ciclo de Áreas y MOD-041.
- Se repitieron los nueve archivos de `test:emulators` después de inicializar mediante peticiones OPTIONS las callables de la suite. Pasaron las 45 pruebas. Con Angular y esos emuladores en ejecución, `npm run test:e2e` pasó los ocho recorridos Chromium al primer intento. Se conservaron las aserciones y los tiempos de espera del repositorio.

## Estado vigente — 23 de noviembre de 2026

| Alcance            | Reglas          | Implementación o propuesta                             | Pruebas                            |
| ------------------ | --------------- | ------------------------------------------------------ | ---------------------------------- |
| Autenticación      | RN-AUT-001–009  | Base, permisos y revocación selectiva implementados    | AUT-001–AUT-023                    |
| Dashboard inicial  | RN-DASH-001–003 | `features/dashboard`                                   | DASH-001–004                       |
| Usuarios           | RN-USR-001–013  | Administración, Asignar y lecturas personales al alta  | USR-001–USR-046                    |
| Layout privado     | RN-LAY-001–013  | Navegación y revocación derivadas del registro         | LAY-001–LAY-033                    |
| Categorías         | RN-CAT-001–012  | Autorización granular y piloto de primera apertura     | CAT-001–CAT-030                    |
| Fabricantes        | RN-FAB-001–012  | Base y autorización granular implementadas             | FAB-001–FAB-026                    |
| Modelos de activos | RN-MOD-001–031  | Base, autorización, limpieza y totales por catálogo    | MOD-001–MOD-067                    |
| Permisos           | RN-PER-001–026  | Autorización y revocación funcional implementadas      | Cubiertos por criterios de módulos |
| Campus             | RN-CAM-001–017  | Base y permiso funcional implementados                 | CAM-001–CAM-041                    |
| Activos            | RN-ACT-001–015  | Apertura, consulta por área, custodia y caché          | ACT-001–ACT-025                    |
| Calidad local      | RN-DEV-001–003  | seed, emuladores, Playwright y verificador estructural | DEV-001–DEV-003                    |
| Áreas              | RN-ARE-001–021  | Catálogo, permisos, transacciones y reconciliación     | ARE-001–ARE-061                    |

Áreas incorpora criterios obligatorios estructurales y manuales. La evidencia automatizada se vincula al SHA validado y ARE-033 conserva evidencia manual separada; emuladores, HTTP 200 o una Function `ACTIVE` no sustituyen esa aceptación.

## Endurecimiento de Usuarios e imágenes — 23 de noviembre de 2026

- USR-041 y USR-042 ligan listado, mutaciones y diálogos a la generación de acceso administrativo. La secuencia `admin → usuario → admin` no rehabilita respuestas anteriores.
- LAY-033 abandona `/usuarios` al perder `admin` sin cerrar la sesión válida ni restaurar automáticamente la ruta.
- MOD-063 conserva el lote máximo de 50 limpiezas, comprueba remanentes y exige reintento hasta cerrar objetos y registros técnicos sin afectar la versión canónica.
- Los cuatro criterios quedaron verificados localmente sobre `161aabd271e2d6d79935b85470572a230097ae8b`: 128 pruebas Angular y 45 escenarios con Emulator Suite. La ejecución completa adicional aprobó 53 unitarias de Functions, 8 recorridos Chromium, trazabilidad, lint, guardia visual, formato, ambos builds, auditoría sin altas/críticas y `git diff --check`.

## Publicación técnica de `main` — 24 de noviembre de 2026

- `main` remoto `33ddd6d86058108401fd1b99f3f8e0ebbdcb70a6` aprobó `Validación continua / validate` antes de la publicación.
- Se desplegaron únicamente las tres Functions de imagen afectadas y, después de confirmarlas, Hosting de `inventario-stg`. Las tres quedaron `ACTIVE` en Node.js 22 y rechazaron anónimo con 401; Hosting sirvió los dos bundles compilados con hashes idénticos al build local.
- La comprobación fue técnica. No se reutiliza como aceptación funcional autenticada ni modifica la evidencia manual histórica.

## Incremento de permisos de Áreas — 20 de noviembre de 2026

- La decisión histórica “Áreas solo admin” queda sustituida para sus seis operaciones ordinarias; reconciliación permanece exclusiva de admin.
- El mapa canónico contiene cinco módulos y una pestaña anterior de cuatro módulos falla cerrada sin sobrescribir permisos.
- Se añadieron 25 criterios obligatorios nuevos. Los 25 quedaron verificados localmente sobre `36b5a593d1eab0c90dc478f986d9a318501c0a07`; la aceptación administrativa previa de Áreas no se reutiliza como aceptación granular ni como aceptación real de este incremento.

## Cierre de fase — 20 de noviembre de 2026

- `ARE-001` y `ARE-003` expresan el contrato granular vigente: usuario activo con capacidad explícita para operaciones ordinarias y reconciliación exclusiva de administrador canónico activo. Su evidencia histórica se conserva como histórica; ARE-001 se vinculó a la reejecución del corte actual.
- `ARE-048` usa repositorios reales y una barrera determinista después de la autorización preliminar para crear, editar/transferir, cambiar estado y eliminar. Revocar la acción antes de la transacción no cambia documentos, reservas, contadores ni fechas; una escritura ya confirmada permanece y las siguientes se bloquean.
- `ARE-059`, `USR-040` y `LAY-032` agregan tres criterios obligatorios: aperturas ligadas a su generación de capacidad y cobertura dinámica de cada módulo registrado en el diálogo, navegación y listeners.
- El SHA probado es `7e1e277adc039cadd5f87d2ffab8f1e33701e0fc`: 124 Angular, 53 Functions, 44 Emulator Suite, 8 Chromium y 8 pruebas de trazabilidad/contrato. Lint, guardia visual, formato, ambos builds, auditoría high y `git diff --check` aprobaron.
- Solo cambió código Angular y pruebas de Functions. Se publicó la misma rama sin force push y se desplegó únicamente Hosting; Functions, Rules, datos y producción permanecieron intactos.

## Endurecimiento de cierre — 12 de noviembre de 2026

- AUT-014 y AUT-020 descartan errores y finalizaciones de intentos sustituidos y garantizan que cada negativa quede cubierta por una lectura canónica iniciada después de recibirla, incluso si llega durante bootstrap o claims.
- CAT-028, FAB-024, CAM-039 y MOD-061 vinculan `saving` con la operación y acción exactas.
- MOD-062 aísla cada diálogo de Modelos frente a respuestas tardías de creación e imagen.
- ARE-022, ARE-023, ARE-035, ARE-036, ARE-040 y ARE-042 cubren referencia canónica con contador cero, carreras coordinadas, recuperación sin alta duplicada, propiedad terminal de `loading` e identidad normalizada visible.
- La evidencia funcional acumulada está asociada a `88ea3afaa568bcc46a4aed45951e50049c2703fe`: 112 pruebas Angular, 52 unitarias de Functions, 42 con Emulator Suite y 8 recorridos Chromium. `5e645debf1df4239c6c5f73fc56ca9263ac65ae4` volvió a ejecutar 8 recorridos Chromium con LAY-020 reforzado, además de lint, guardia visual, formato, build, trazabilidad y diff. Tras la aceptación real del 13 de noviembre, el manifiesto conserva 286 criterios inventariados, 100 obligatorios, 100 trazados y 100 verificados.

## Aceptación autenticada de cierre — 12 y 13 de noviembre de 2026

- Una sesión real con perfil `Omar Sánchez / Administrador` ejercitó Áreas en `inventario-stg`, versión `main-HZGOJ7WY.js`.
- Aprobaron alta, edición, transferencia entre dos Campus sintéticos, desactivación, reactivación, rechazo de nombre duplicado y rechazo de nombre obligatorio.
- El 13 de noviembre se creó y eliminó exclusivamente `QA-DEL-20261112-1620`; su ausencia posterior se comprobó. `QAARE33A-121126`, `QAARE33B-121126`, `Área ARE-033 editada 20261112` y `Área temporal eliminación ARE-033 20261112-1525` permanecieron activos e intactos.
- ARE-033 cambia a `accepted-manual`: la eliminación acotada completa el criterio sin reinterpretar como aceptación las pruebas locales o la verificación técnica.
- La revisión visual autenticada aprobó escritorio y 320 px después de publicar `5e645de`.
- La cuenta real `PROFESOR` validó Modelos con `Ver + Crear`, la ausencia de imagen y acciones no concedidas, retirada de `Ver` con ruta abierta y URL directa, retirada aislada de Editar conservando Campus y sesión, y restauración final a `Sin permisos`.
- El ciclo de imagen real confirmó carga, sustitución, retirada, eliminación y renovación automática después de expirar la URL inicial. Los modelos descartables fueron eliminados y la Categoría y el Fabricante protegidos permanecieron.

## Significado de los estados

- **Inventariado:** identificador único encontrado en un documento `pruebas.md`; incluye criterios futuros.
- **Obligatorio:** criterio aprobado que contiene `trace:required` y debe tener entrada estructurada.
- **Trazado:** entrada válida que relaciona criterio, regla, archivo y tipo de verificación.
- **Ejecución verificada:** evidencia automatizada registrada por el manifiesto y comprobada estructuralmente; no equivale por sí sola a CI, staging o aceptación real.
- **Validado localmente:** comandos ejecutados sobre un SHA concreto.
- **Publicado:** commit disponible en la rama remota.
- **Integrado:** commit incorporado a `desarrollo`; no se deduce de haberlo publicado.
- **Desplegado:** servicios concretos actualizados en staging.
- **Aceptado:** comportamiento ejercido con sesión real; HTTP 200, Function `ACTIVE` o rechazo anónimo no lo sustituyen.

El manifiesto [trazabilidad.json](trazabilidad.json) y `npm run traceability:check` rechazan criterios obligatorios ausentes, duplicados, referencias inexistentes y evidencia ajena. Los estados manuales, pendientes y futuros son válidos, pero no se cuentan como aprobados.

## Corte vigente de implementación y entrega

| Estado                    | Situación vigente                                                                                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SHA probado               | `7e1e277adc039cadd5f87d2ffab8f1e33701e0fc`; se conserva la evidencia histórica de cierres anteriores                                                                                 |
| Validación local          | 124 Angular, 53 Functions, 44 Emulator Suite, 8 Chromium y 8 pruebas de trazabilidad/contrato; lint, guardia visual, formato, ambos builds, auditoría high y diff aprobados          |
| Rama publicada            | `codex/modulo-areas` contiene `7e1e277` sin force push; el commit documental posterior no modifica implementación                                                                    |
| Staging                   | Solo Hosting actualizado: 15 archivos, `main-YXTMA5SG.js` y `styles-TYZCJRJC.css` con HTTP 200; Functions, Rules, datos y producción intactos                                        |
| Integración en desarrollo | Pendiente; publicar la rama no equivale a fusionarla                                                                                                                                 |
| PR y CI                   | No existe PR; no se repitió la escritura previamente rechazada y la consulta pública de Actions devolvió cero runs para `7e1e277`. No se atribuye CI sin ejecución real              |
| Protección de rama        | La protección clásica de `desarrollo` responde 403 al conector y la lista accesible de rulesets está vacía; el check obligatorio no pudo verificarse                                 |
| Aceptación autenticada    | Visual escritorio/320 px, ARE-033, ciclo funcional de imagen y permisos/revocación selectiva aprobados; revisiones visuales móviles integrales de cada catálogo permanecen separadas |
| Producción                | No configurada ni autorizada                                                                                                                                                         |

## Evidencia histórica relevante

- Categorías, Fabricantes y Modelos fueron publicados únicamente en staging el 7 de noviembre de 2026; Campus el 9 de noviembre.
- El corte `4013c35ae9e8d6eb95bbcefe9321706a876ce5af` perteneció a `codex/hardening-sesion-imagenes-trazabilidad`: 86 Angular, 47 Functions, 31 Emulator Suite, 7 Chromium y el resumen histórico 270 inventariados/72 obligatorios/72 trazados/72 verificados. Su Hosting sirvió `main-BEAIWWJ4.js`; no es la situación vigente.
- La primera implementación de Áreas se validó en `306826f1b0c9b27429a8109c81748f1d17c267b9` y se desplegó desde `bc54b9699435a9be2e200ed98db177f3d9329d40`. El ajuste `7d7854e89c9fab4ee29ca2451fffb66a7c878798` conservó Campus históricos en el filtro y publicó `main-2LPPUI52.js`.
- El endurecimiento previo `5df7763ca23d862c7b4629f1088299b077d63b8d` aprobó 104 Angular, 52 Functions, 40 Emulator Suite y 8 Chromium; Hosting publicó `main-5BT6D7I5.js`.
- El seguimiento de sesión, eliminaciones modales, trazabilidad, seed e imágenes se implementó inicialmente en `1706695cc3d2a302ac490c3b917417bf4d6dacd2` y se reforzó mediante `58a0ab3f4e7452d349cf5bf93632258f0068aeac` y `ef8ae667cb3d30104edc1cc4ebd4fc2f8d5ddd04`.
- El cierre acumulado actualizó únicamente tres Functions de imagen en revisión `00004`, Firestore Rules con ruleset `8559cc9e-51fc-4bef-b6c2-49c02033abcf` y Hosting con `main-525UVZWO.js` y `styles-CISTRGAV.css`.
- Ese cierre no modificó Storage Rules, índices, datos, secretos ni producción.

El resumen operativo, discrepancias y limitaciones están en [estado-actual.md](estado-actual.md); la evolución propuesta está en [plan-siguientes-modulos.md](plan-siguientes-modulos.md).

FAB-025 y FAB-026 vinculan RN-PER-023 con el guard, la lectura por Hosting y el arranque aislado de Fabricantes. [Pruebas y tiempos](modulo-fabricantes/pruebas.md#rendimiento-de-la-primera-apertura).

CAL-009 registra la corrección de la auditoría de runtime que bloqueó el PR de Fabricantes. [Verificación del transporte](calidad/pruebas.md).

CAL-010 vincula la [selección de modalidad de CI](calidad/spec.md#cal-010--validación-documental-e-integral) con sus [pruebas y límites](calidad/pruebas.md#cal-010--modalidades-de-ci).

RN-MOD-021 y RN-MOD-022 · [AUD-CAL-001 y MOD-036](modulo-modelos-activos/pruebas.md#aud-cal-001-y-mod-036--21-de-diciembre-de-2026). La regresión de sustituciones concurrentes se ejecuta en `test:emulators` junto a MOD-037, MOD-038 y MOD-063. Se conservan SEC-034 y SEC-043 y el límite de ADR-005.

MOD-064 a MOD-066 cubren autorización y listado con mínimo cero, carga de opciones al abrir el formulario y descarte de respuestas tardías. [Pruebas de Modelos](modulo-modelos-activos/pruebas.md#primera-fila-desde-dashboard).

[MOD-067](modulo-modelos-activos/pruebas.md#mod-067--totales-y-continuidad-del-listado) amplía RN-MOD-018 con el total agregado, los rangos del paginador compartido y el recorrido por cursor. Se comprobó en staging. La verificación local está vinculada a `1d36d92`.

CAM-040 y CAM-041 cubren el permiso canónico, la reutilización del token, la ruta de Hosting y el arranque con mínimo cero. [Pruebas de Campus](modulo-campus/pruebas.md#primera-apertura-desde-dashboard).

ARE-060 y ARE-061 cubren autorización canónica, transporte del listado, lecturas de Campus y rendimiento con mínimo cero. [Pruebas de Áreas](modulo-areas/pruebas.md#primera-apertura-desde-dashboard).

## Consulta de inventario por área

[Alcance aprobado](modulo-activos/spec.md) · [Casos de consulta por área](modulo-activos/pruebas.md). Las pruebas de integración en users-emulator.spec.ts cubren la asignación por admin, la unión de áreas, el histórico, el detalle, la búsqueda y la revocación.

ACT-001 y ACT-002 se verificaron en el árbol publicado de `main` en `a5c1ab9`. Las pruebas con bienes sintéticos comprobaron paginación, cobertura, revocación y asignación. La verificación administrativa en staging quedó vinculada a la versión de Hosting y a los índices disponibles. [Resultados de Activos](modulo-activos/pruebas.md#validación-de-la-primera-entrega).

RN-RESP-010 a RN-RESP-014 se verifican en la etapa 6 mediante RESP-012 a RESP-016. [Verificación de la etapa 6](modulo-responsivas/pruebas.md#verificación-de-la-etapa-6) desde `71edd76`.

RN-RESP-007, RN-RESP-010 y RN-RESP-011 incluyen los [ajustes de Acciones, precio de compra y plantilla oficial](modulo-responsivas/pruebas.md#ajustes-de-ver-responsivas-de-la-etapa-6) mediante RESP-029 a RESP-031. [Resultados en staging](modulo-responsivas/pruebas.md#verificación-en-staging-de-los-ajustes) desde `5f76337`.

RN-RESP-008 y RN-RESP-018 se verificaron en staging con las [pruebas de consulta personal y aviso de entrega, RESP-035 a RESP-037](modulo-responsivas/pruebas.md#consulta-personal-y-aviso-de-entrega).

RN-RESP-010 y RN-RESP-012 se verificaron en staging desde `0e35964` para la validación de [accesorios entregados en RESP-033 y RESP-034](modulo-responsivas/pruebas.md#accesorios-entregados-obligatorios).

RN-RESP-012 incluye [RESP-032, espaciado de encabezado y firmas](modulo-responsivas/pruebas.md#espaciado-de-encabezado-y-firmas). [Resultados en staging](modulo-responsivas/pruebas.md#verificación-del-espaciado-en-staging).

RN-RESP-015 se verifica con [RESP-018, confirmación manual de firma y entrega](modulo-responsivas/pruebas.md#verificación-de-la-etapa-7).

La lectura del titular RN-RESP-005 y la consulta RN-RESP-008 se verifican en [RESP-005, RESP-006 y RESP-017](modulo-responsivas/pruebas.md#verificación-de-la-etapa-8).

RN-RESP-016 y RN-RESP-017 vinculan la devolución, la anulación y la sustitución a RESP-019–022. [Verificación de la etapa 9](modulo-responsivas/pruebas.md#verificación-de-la-etapa-9).

RN-MAN-045 se verificó en staging con la [notificación de invitación enviada, MAN-047](modulo-mantenimiento/pruebas.md#notificación-de-invitación-enviada).

RN-MAN-046 se verificó en staging con el [formato de campo con dos logotipos, MAN-048](modulo-mantenimiento/pruebas.md#hoja-de-campo-con-dos-logotipos).

RN-MAN-047 se verificó en staging con las [tres variantes de confirmación de mantenimiento, MAN-049](modulo-mantenimiento/pruebas.md#confirmación-de-mantenimiento).
RN-MAN-048 se verificó en staging tras el cierre rápido y el detallado con el [aviso de mantenimiento realizado, MAN-050](modulo-mantenimiento/pruebas.md#aviso-de-mantenimiento-realizado).
RN-MAN-049 se verificó en staging con el [detalle del mantenimiento, MAN-051](modulo-mantenimiento/pruebas.md#detalle-del-mantenimiento).

RN-MAN-044 se verificó en staging con la [prueba de acceso a Programar mantenimiento, MAN-046](modulo-mantenimiento/pruebas.md#acceso-a-programar-mantenimiento).

RN-MAN-007 y RN-MAN-008 se verificaron en emuladores, navegador y staging. [Resultados](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-4-en-staging).

## Etapa 3.5 · Integridad territorial

Cierre técnico de AUD-FUN-001 y AUD-DAT-002 en [PR #189](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/189) y [PR #190](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/190), con 501 comprobaciones por ejecución integral y controles de acceso separados por ámbito.

[Expediente y resultados](auditorias/etapa-3-5-integridad.md). DEC-MIG-025 a 028 y CA-08, CA-20 y CA-21 se verifican en las [pruebas de Activos](modulo-activos/pruebas.md), [Campus](modulo-campus/pruebas.md), [Categorías](modulo-categorias/pruebas.md) y [Modelos](modulo-modelos-activos/pruebas.md). AUD-DAT-002 vincula [Áreas](modulo-areas/pruebas.md) y [Responsivas](modulo-responsivas/pruebas.md) con la consulta de cierres. AUD-FUN-001 vincula asignaciones y elegibilidad con [Mantenimiento](modulo-mantenimiento/pruebas.md). Revisar también [modelo de datos](modelo-datos.md) y [seguridad](seguridad.md).

## Etapa 3.6 · Integridad de fotografías y estabilidad documental

| Contrato                             | Implementación y comprobación                                                                                                                                          |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DEC-MIG-014, RN-MOD-014 a 017, CA-09 | Servicio de imágenes, photo-integrity y repositorio. MOD-036, 037, 038, 039, 040, 047 a 053 y 063 en Firestore, FakeBucket y Storage Emulator.                         |
| RN-ACT-010, CA-16                    | inventory-query, inventory-search, inventory-photo-resolver, inventory-thumbnails e InventoryFacade. ACT-009, 010, 021, 022 y 024 en unitarias, emuladores y Chromium. |
| RN-RESP-016                          | ResponsivasFacade, responsivas-fixture e inventory.spec.ts. RESP-013, 018, 021, 029 y 033, con lectura del estado persistido y visible.                                |

[Resultados de esta revisión](auditorias/etapa-3-6-estabilidad-imagenes.md). Las evidencias de despliegues de revisiones anteriores no acreditan esta entrega.

## Etapa 3.7 · Rendimiento y costos

| Contrato                         | Implementación y evidencia                                                                                                                                                                                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CA-05 y CA-19                    | Repositorios de catálogos, inventory-create, asset-models-firestore y validate-catalog-bounds-3-7. Fronteras, selección anterior y última referencia, capacidad y concurrencia.                                                                                          |
| CA-08 y CA-21, ACT-022 y ACT-023 | inventory-query, inventory-search, inventory-projection-cache e InventoryFacade. Perfil y sesión, TTL, revisiones, cursor, área, opciones, revocación y peticiones en inventory.spec.ts.                                                                                 |
| CA-09 y CA-16, ACT-021 y ACT-024 | Servicio de imágenes, revisión colectiva, resolvedor, claves y miniaturas. Suites de 3.6, emuladores y diez filas por combinación de tamaño y distribución.                                                                                                              |
| AUD-REN-001 y AUD-COS-001        | validate-scale-3-3, scale-3-7, analyze-scale-3-7 y project-cost-3-7. [Expediente](auditorias/etapa-3-7-rendimiento-costos.md) y [ADR-012](decisiones/ADR-012-proyecciones-inventario.md). Mantener REN-4, COS-3 y COS-5 pendientes.                                      |
| AUT-017 y USR-022                | users.callable, entry.cjs, build-catalog-reads y users-emulator.spec. Tres procesos limpios verifican carga por destino, exclusión de imágenes y documentos, mínimo y máximo. Rechazo anónimo, acceso directo denegado y cambio de permisos sobre autorización canónica. |

## CAL-013 · Auditoría de regresión 3.9

[Contrato transversal](calidad/spec.md), [tareas](calidad/tareas.md), [pruebas](calidad/pruebas.md) y [dictamen](auditorias/etapa-3-9-regresion-cierre.md). Identificador de seguimiento transversal, fuera del inventario obligatorio existente. Se mantiene la exigencia de ejecución de sus 258 criterios.

- [Activos](modulo-activos/spec.md) → [tareas](modulo-activos/tareas.md) y [pruebas](modulo-activos/pruebas.md) → inventory-search e inventory-query → users-emulator CAL-013, alcance de entrega y revocación. ADR-012 sin cambios.
- [Layout](modulo-layout/spec.md) → [tareas](modulo-layout/tareas.md) y [pruebas](modulo-layout/pruebas.md) → AdminShell y ModuleNavigation → admin-shell.spec CAL-013, Playwright y matriz visual de CAL-012.
- [Auditoría](auditorias/seguimiento-hallazgos.md) → [controles](auditorias/controles-3-9.md), [capacidad](migracion/limites-catalogos.md) y [CA](migracion/criterios-aceptacion.md) → validate-scale-3-3, analyze-scale-3-7, validate-catalog-bounds-3-7 y project-cost-3-7 con --3-9.

- [Categorías](modulo-categorias/spec.md) → [tarea](modulo-categorias/tareas.md) y [prueba](modulo-categorias/pruebas.md) → CAT-018 y categories-page.spec. CAL-013 cubre además la [preferencia de movimiento](design-system/spec.md) en e2e/inventory.spec.ts.
