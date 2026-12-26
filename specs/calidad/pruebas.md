# Pruebas de calidad

Para CAL-007 y CAL-008, instalar con `npm ci`, verificar las dos versiones con `npm ls websocket-driver websocket-extensions --all` y probar un intercambio de mensajes con `faye-websocket` en localhost. Ejecutar la auditoría de runtime y las suites de Angular, Functions, emuladores, Chromium y trazabilidad. Para CAL-008, comprobar el arranque en frío antes de cada suite de integración y de navegador.

Para CAL-006, instalar con `npm ci`, comprobar con `npm ls cross-spawn --all` que los consumidores usan la versión corregida y ejecutar la auditoría de runtime, las pruebas unitarias, las de emuladores y las de Playwright. La [matriz de trazabilidad](../matriz-trazabilidad.md) registra los resultados de la revisión.

- DEV-001: ejecutar dos veces la preparación sintética no duplica datos ni rompe reservas; los registros pueden editarse y eliminarse con lógica canónica, un nombre equivalente se rechaza y un proyecto no demo se bloquea. <!-- trace:required -->
- DEV-002: el verificador rechaza manifiesto vacío, entrada obligatoria ausente o duplicada, regla/criterio/prueba inexistente y evidencia ajena; acepta estados manuales o pendientes sin contarlos como aprobados. <!-- trace:required -->
- DEV-003: seed, renombrado mediante repositorios canónicos y segundo seed conservan documento y reserva vigentes, dejan reutilizar el nombre inicial y rechazan proyectos distintos de `demo-inventario-tup`. <!-- trace:required -->

- CAL-009: comprobar con npm ci el workspace, cotejar ambas resoluciones e integridades, verificar el intercambio local con faye-websocket y auditar por separado ambos lockfiles.

La [primera ejecución del PR #9](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47156151067) falló en la auditoría por GHSA-j7r2-xppq-m353. Con 0.8.2 se verificaron versión, URL e integridad en ambos lockfiles, la instalación reproducible y el intercambio de texto por WebSocket local con cierre 1000. El workspace y el paquete autónomo de Cloud Build registraron cinco moderadas, cero altas y cero críticas en runtime. El [workflow de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/47160482916) aprobó con el mismo árbol.

El 5 de diciembre de 2026 la auditoría de runtime de desarrollo bloqueó el PR #42 con websocket-driver 0.8.2. El parche 0.8.3 actualiza versión, URL e integridad en los dos lockfiles. La validación de este incremento compara los dos árboles y conserva el umbral de altas y críticas.

La auditoría de runtime con 0.8.3 devolvió cinco avisos moderados, cero altos y cero críticos tanto en el workspace como en el paquete autónomo de Functions.

## CAL-010 · Modalidades de CI

- CAL-010: contrastar PR y push con Git local, comparar ambas rutas de renombramientos y bajas, rechazar bases sin validar y cambios mixtos o sensibles, comprobar enlaces y simular el push a main sin publicar en esa rama. Ver [contrato de CI](spec.md#cal-010--validación-documental-e-integral).

### Evidencia del 21 de diciembre de 2026

La comparación de los dos YAML confirmó los 16 pasos anteriores, disparadores, nombre de job, caché, cancelación y tiempo límite. Se agregan clasificación, pruebas de la política, enlaces y resumen. El cambio de workflow exige CI integral en su propio PR.

- `node --test scripts/ci-mode.test.mjs` cubre PR a ambas ramas, push a desarrollo y push simulado a main, base sin evidencia, error de API, evento incompleto, diff truncado, combinación del PR, archivo funcional, cambio mixto, workflow, bajas, renombres y rutas sensibles. Un lote de 301 documentos seguido de código activa la modalidad integral. Incluye enlaces relativos, referencias, anclas y destinos eliminados.
- Se reprodujo el push de `f88ceec` a `db2154f` en una copia local limpia de desarrollo, con los scripts nuevos y la [respuesta de CI de la base](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50892199338) obtenida previamente. Se clasificaron 11 archivos como documentales. Pasaron formato, ocho pruebas de política y enlaces, trazabilidad, ocho pruebas de trazabilidad y permisos y auditoría de runtime (seis moderadas, sin altas ni críticas). La primera copia de Windows convirtió los finales a CRLF y falló formato. Se repitió con los LF del repositorio.
- La comprobación de 508 enlaces en esa copia advirtió del ancla heredada en `specs/modulo-responsivas/spec.md`, línea 33. Los dos extremos permanecieron intactos. Su corrección queda fuera de CAL-010.
- Referencia real de [GitHub Actions](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50875078183) de 430 s. Integración con emuladores, instalación de Chromium y Playwright sumaron 322 s. [Desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50894171430) y [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50895852014) tardaron 495 y 531 s en sus validaciones integrales previas a CAL-010.
- En Windows, la instalación temporal de 37 paquetes tomó 6,67 s. Los controles documentales tomaron 75,38 s en el ensayo inicial y 67,16 s con la prueba del lote grande. La suma con la instalación medida por separado es de aproximadamente 82 y 74 s. No incluye arranque del runner, checkout ni configuración de Node y npm. El objetivo de 60–120 s en Actions supondría ahorrar 310–370 s (72–86 %) frente a la referencia. La medición remota documental requiere un futuro cambio elegible.

## CAL-011 · Validación de 3.4

- CAL-011: [resultado técnico verificado en 6f1b5c0](../auditorias/etapa-3-4-dependencias.md#346--regresión-e-integridad).

Comparar `npm audit --json --audit-level=high` completo y con `--omit=dev` en raíz, con `--workspace functions` y con `--prefix functions --workspaces=false`. Comparar versiones e integridades de la distribución, instalar con `npm ci`, contrastar hashes y ejecutar los controles de CAL-010 y la suite integral. Verificar carga del paquete compilado y, si cambia Firestore, repetir los dos escenarios de [capacidad](../migracion/etapa-3-3.md). Registrar intentos, riesgos y resultado por árbol en el [expediente de 3.4](../auditorias/etapa-3-4-dependencias.md).

## CAL-011 · Control adicional de 3.5

En la base apareció una alta de desarrollo en `domutils` 4.0.2. Se fijó 4.1.0 en el lockfile raíz, compatible con los dos consumidores de Angular. Se repitieron instalación, árbol y auditorías. Ver [evidencia de 3.5](../auditorias/etapa-3-5-integridad.md).

## CAL-012 · Comprobaciones

Medir las mismas rutas y anchos antes y después. Contrastar DOM, árbol accesible, teclado, estilos calculados y capturas. Comprobar los entregables generados y cada ruta de CI. No deducir conformidad WCAG de los resultados automáticos.

La [bitácora de CAL-012](../auditorias/etapa-3-8-accesibilidad-documentacion.md) separa los casos únicos de las mediciones adicionales. Las pruebas de entrada son `app-pagination.spec.ts` y los dos escenarios CAL-012 de `e2e/inventory.spec.ts`. Verificar los avisos con `node scripts/inventario-atribuciones.mjs --check` después de las compilaciones documentadas.

## CAL-013 · Regresión de fase 3

Conciliar firmas por operación, tiempos, lecturas, memoria y proyección de gasto. Comprobar instalación, validaciones estáticas, reglas, permisos, navegador, emuladores, distribuciones, atribuciones y enlaces. [Evidencia y límites](../auditorias/etapa-3-9-regresion-cierre.md).

## CAL-014 · Preparación aislada de 4.0

En `npm run test:e2e`, [aislamiento](../../e2e/rehearsal-isolation.spec.ts) comprueba el [contexto efímero](../../scripts/check-rehearsal.mjs), aliases, credenciales, publicación, red y destino. En `npm run test:emulators`, [ACT-001 y ACT-022](../../functions/src/users-emulator.spec.ts) verifican ambas vistas, detalle, lectura directa y parámetros prohibidos sobre la muestra previa sin adscripción. Conservar las pruebas de 3.9. No usar datos de origen ni credenciales reales.
