# Etapa 3.6 · Fotografías e integridad documental

## Base y límites

Desarrollo e3e55b8 y main 4895449, mismo árbol a7b5e5a. Validaciones de partida 51189225634 (documental) y 51189747976 (integral). De 501 casos, uno pasó al reintentar en main. Estándar 0.2.0. Se conserva el corte de [3.5](etapa-3-5-integridad.md), los 18 hallazgos de origen, 15 abiertos y diez controles pendientes. Únicamente demo-inventario-tup y GitHub. Quedan excluidos despliegue, datos reales, migración, respaldos institucionales y etapas posteriores.

## Diagnóstico reproducible · 3.6.1

- AUD-CAL-001. Los PR #177 y #178 corrigieron el lote vacío aparente mientras otro escritor incorporaba limpiezas. Mantener el límite acumulado de 50, MOD-036 con barreras y MOD-063. El par actual solo acredita dos WebP. Faltan nativo, vínculo de propietario, prueba de tres generaciones y recuperación del mismo corte. Un trabajo con una ruta ajena o sin generación no debe poder borrar un objeto vigente.
- AUD-CAL-002. Los registros de [50388943955](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50388943955) y [50394669572](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50394669572) muestran el mismo nombre RESP-021/018/013/029/033, fila R4-15 y aserción de «Cerrada sin emisión» en 1605/1739 que [51186993164](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51186993164) y [51189747976](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51189747976) en 1642/1776. Los cuatro primeros intentos agotaron 20 s sin fila y aprobaron al repetir. E1605 nombra el recorrido y R4-15 el registro. El cambio de línea se comprueba con git diff 98b6f60 e3e55b8 -- e2e/inventory.spec.ts. Los logs no revelan el estado de Firestore ni el motivo exacto de cada espera.
- La preparación en e2e/responsivas-fixture.ts fijaba fechaDevolucion y dejaba asignado y custodiaId vigentes. La consulta de cerradas toma la fecha y el expediente vinculado, por lo que esta incoherencia, aunque probada, por sí sola no explica la ausencia de la fila. Aislar la devolución transaccional, la selección, el debounce, la respuesta y la vista. Conservar la entrega antigua con el formato mínimo en la prueba de consulta.
- Inventario agrupaba solo por modelo y absorbía todos los errores de objeto. La interfaz usaba una sola clave común incluso ante alternativas distintas. La generación de documentos consume la miniatura del modelo, contrato independiente.

## Aceptación

Aplican DEC-MIG-014, CA-09 y CA-16 del [contrato](../migracion/contrato-migracion.md), ADR-005 y RN-RESP-016. Exigir diez intentos directos de cada escenario sobre la misma revisión funcional, regresión completa y controles posteriores sin recurrencia. La matriz de resultados se incorpora al obtener evidencia.

**Consulta secundaria.** Viable bajo demanda en la ficha con nueva comprobación de área, clave y acción accesible. Ayudaría a reconocer particularidades, a cambio de una lectura adicional y exposición de detalles del ejemplar. Queda pendiente de aprobación. El cliente no elige fuente ni recibe el original.

## Cambios y comprobaciones por subetapa

| Etapa y criterio                 | Punto de partida y resultado exigido                                                                                   | Corrección y evidencia en la candidata                                                                                                                                                                                                                                                                                                                                                                                 | Límite de la prueba                                                                                                                                                                |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3.6.1 · diagnóstico              | Los éxitos con reintento ocultaban los primeros fallos. Distinguir defecto, datos y señal de UI.                       | La comparación de las cuatro ejecuciones, el fixture y las pruebas deterministas de foco y orden de respuesta identifica un mismo recorrido afectado. Se mantuvieron las barreras previas de MOD-036.                                                                                                                                                                                                                  | No se conserva una instantánea transaccional de las cuatro incidencias históricas.                                                                                                 |
| 3.6.2 · DEC-MIG-014 y CA-16      | El lote común no distinguía las fotos de cada bien. Mantener modelo, individual y predeterminada en ese orden.         | [Resolución](../../functions/src/inventory-photo-resolver.ts), [lote](../../functions/src/inventory-thumbnails.ts) e [interfaz](../../src/app/features/inventory/inventory.facade.ts). Una miniatura común para diez bienes, sin descargar nativos. Solo ante ausencia o daño se intenta la propia. Pruebas unitarias del resolutor, ACT-009/010/021/024 y Chromium en lista de escritorio y ficha a 320 px.           | No se crea un selector público de fuentes. Los PDF siguen su fuente anterior.                                                                                                      |
| 3.6.3 · CA-09                    | original.webp ya está procesado. Acreditar el nativo y separar variantes.                                              | [Servicio](../../functions/src/firebase-asset-model-images.service.ts) y [manifiesto](../../functions/src/photo-integrity.ts) verifican propietario, versión, origen, tipo real, dimensiones, tamaños, generaciones y huellas. MOD-049 lee la terna en Storage Emulator. Los derivados se generan de nuevo y no copian los metadatos de captura.                                                                       | Un histórico sin nativo sigue sin nativo. No se puede inferir su huella desde el WebP.                                                                                             |
| 3.6.4 · AUD-CAL-001              | Una limpieza intervenida por otros escritores debe converger y proteger lo vigente.                                    | [Pruebas con barreras](../../functions/src/asset-model-images-emulator.spec.ts). Dos sustituciones simultáneas, tres durante limpieza, confirmación inversa, dos dueños, repetición tras pérdida de respuesta y conflicto por cambio de bytes. MOD-063 conserva el tope de 50 sin anunciar fin con cola pendiente.                                                                                                     | El orden se fuerza en FakeBucket. [Storage Emulator](../../functions/src/asset-model-storage-emulator.spec.ts) comprueba la integración del adaptador sin atribuirle las barreras. |
| 3.6.5 · recuperación             | Distinguir una carga interrumpida, una referencia dañada y una versión confirmada.                                     | Servicios internos de conciliación y reparación. MOD-039/040/047 a 053 y CAL-001 recuperan desde una misma copia sintética, identifican sobrantes y no publican material incompleto.                                                                                                                                                                                                                                   | No prueba recuperación institucional, políticas de retención externas ni disponibilidad del servicio remoto.                                                                       |
| 3.6.6 · AUD-CAL-002              | La devolución preparada era incoherente y se podía confundir carga con ausencia. Comprobar operación, dato y pantalla. | [Fachada](../../src/app/features/responsivas/responsivas.facade.ts), [unitarias](../../src/app/features/responsivas/responsivas.facade.spec.ts), [datos de prueba](../../e2e/responsivas-fixture.ts) y [recorrido](../../e2e/inventory.spec.ts). Un registro cerrado, sin emisión, paginado desde 1 con historial entrega y devolución. La prueba conserva el ciclo de PDF, confirmación y anulación de otra custodia. | El escenario comprueba la devolución de una custodia pendiente, no una migración histórica.                                                                                        |
| 3.6.7 · regresión y trazabilidad | Conservar 501 pruebas y distinguir los 18 hallazgos históricos de los 15 abiertos al entrar.                           | [Matriz](../matriz-trazabilidad.md), [seguimiento](seguimiento-hallazgos.md) y resultados de esta revisión. Se conserva la matriz inicial y se retira la afirmación residual de 17 vigentes.                                                                                                                                                                                                                           | El cierre técnico no acredita controles institucionales ni autoriza desplegar.                                                                                                     |

### Qué se pudo demostrar

- La fachada permitía que el retorno de foco durante los 300 ms de escritura anulara la búsqueda y relanzara la página previa. Limpiar mezclaba los campos iniciales con filtros opcionales antiguos. Se reproduce con reloj controlado y respuestas fuera de orden. Ahora se conserva la consulta en curso, se reemplazan los filtros al limpiar y se descartan respuestas de otra solicitud o sesión. No se atribuye retrospectivamente cada espera histórica a una causa única.
- Al devolver R4-15 desde Activos se verifica la respuesta del callable, el activo liberado, la custodia devuelta, el enlace bidireccional, una sola operación, una sola custodia y un solo expediente pendiente sin emisiones. Tras el ciclo de R4-00 se exige el resultado vacío efectivo del filtro y se espera la consulta exacta de cerradas, página 1 y placa R4-15. Se contrasta el identificador, el total, la fila única, el detalle y los dos eventos ordenados. No se sustituye la comprobación visual por una lectura administrativa.
- Se agrupan activos, áreas y modelos por lote de hasta diez, con dos lecturas transaccionales de autorización y referencias alrededor de Storage. La segunda descarta cambios de rol, cobertura, vista, versión o área antes de devolver bytes. La caché local de 32 entradas se limita a la sesión y la clave de la foto efectiva. El daño no queda fijado en caché. Una ausencia legítima puede terminar en el marcador institucional. Referencia inválida, objeto ausente y corrupción generan aviso técnico seudonimizado aunque haya alternativa. Ante denegación se corta la entrega y ante indisponibilidad temporal queda estado neutro para la próxima consulta.
- Cada toma individual adicional tiene un origen privado inmutable. El almacenamiento de fuentes y la reparación son operaciones internas con comprobación de permisos. La fuente secundaria inválida de hasta 2 MiB queda aislada. El material mayor debe conservarse separado en origen para revisión. La publicación comprueba formato y geometría antes de decodificar, y bytes y generación antes de confirmar. El nuevo corte usa rutas únicas por titular y versión y tiene tres objetos, contando el nativo. El recibo de operación impide repetir una carga ya confirmada con la misma clave o reutilizarla para otros bytes.
- Antes de completar la carga, al procesar contenido inválido, al escribir cualquiera de las variantes o al perder conectividad, la versión anterior permanece vigente. Una miniatura perdida incluso después de quedar lista invalida la confirmación. Antes de publicar se vuelven a comprobar permisos y referencias. Tras confirmar, una respuesta perdida se resuelve por el recibo. Al reiniciar se distinguen las reservas vivas de las expiradas y las escrituras tardías. Una ruta ajena o un conflicto de generación conserva el trabajo para conciliación. La comparación referencia → objetos y objetos → referencia informa sobrantes sin borrado por inferencia. Solo se regenera con nativo comprobado y versión esperada. No se purgan las fuentes preservadas.

## Primeros intentos y reservas

- Con los scripts previos, Playwright agotó el arranque de servidor de 120 s en esta máquina antes de ejecutar casos. Se separó el inicio de ambos servidores sin modificar el límite. En la muestra previa del guion original, dos recorridos fueron directos y otro se detuvo antes de R4-15 al comprobar precio de compra. No se reprodujo localmente de forma literal el antiguo fallo de la fila.
- En desarrollo, la primera prueba ampliada de devolución y PDF agotó los 90 s del caso al navegar a Responsivas. La siguiente prueba diagnóstica, con los procesos activos, sí completó el recorrido. La prueba nueva de ficha esperaba la placa como título. Se corrigió para exigir el nombre como título y la placa como dato, conservando las dos comprobaciones.
- Serie C1 sobre `cd72f5c`. Diez procesos de imágenes satisfactorios, pero el primer recorrido documental terminó a los 90 s antes de anular R4-00 y antes de R4-15. La traza muestra arranques locales de autorización, inventario, custodia, listado y PDF de 12,05, 12,27, 11,06, 11,08 y 11,75 s, más llamadas concurrentes a inventario por encima de 11 s. Los otros nueve pasaron directamente. La serie **no acredita estabilidad**. No sustituir el fallo por un éxito posterior.
- Corrección para C2. El estado de carga también desmonta la tabla. Se exige que termine la consulta y aparezca «No se encontraron responsivas» antes de retirar el filtro y anular. La preparación local separa la disponibilidad de los cinco manejadores del tiempo de navegador comprobando la denegación anónima en cada uno. No precarga documentos ni contesta por el servicio. El navegador vuelve a iniciar sesión y repite el proceso real en cada contexto. Se repitieron ambas series desde cero. No se modificaron el workflow, la configuración de Playwright, los límites, las aserciones de negocio ni los reintentos.

## Entorno y reproducción

Windows, Node 22.23.5, npm 11.13.0, Java 25, CLI local de Firebase 16 y Chromium de Playwright. Proyecto `demo-inventario-tup`, Auth 9099, Firestore 8085, Storage 9199 y Functions locales, servidor Angular en 127.0.0.1:4200. Sin CI local, un trabajador de navegador y sin ejecutar otras pruebas contra el mismo conjunto de emuladores. Preparar las dependencias del lockfile y Chromium. Levantar los dos servidores en consolas independientes con `npm run firebase:emulators:e2e` y `npm start -- --host 127.0.0.1`. Esperar su disponibilidad y ejecutar desde la raíz en otra consola.

```powershell
$env:GCLOUD_PROJECT = "demo-inventario-tup"
$env:FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085"
$env:FIREBASE_STORAGE_EMULATOR_HOST = "127.0.0.1:9199"
$env:FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099"
$env:FIREBASE_EMULATOR_HUB = "127.0.0.1:4400"
$env:FIREBASE_CONFIG = '{"projectId":"demo-inventario-tup","storageBucket":"demo-inventario-tup.appspot.com"}'
$cases = 'functions/src/asset-model-images-emulator.spec.ts','functions/src/asset-model-storage-emulator.spec.ts'
$log = Join-Path $env:TEMP ("tup36-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $log
git rev-parse HEAD
foreach ($n in 1..10) {
  node node_modules/vitest/vitest.mjs run --no-file-parallelism @cases --retry=0 --reporter=verbose *> "$log/img$n.log"
  if ($LASTEXITCODE) { throw "Fallo en imágenes $n. Conservar la serie." }
}
# Diagnóstico de disponibilidad en frío, fuera de la medición de navegador.
$ready=@'
const assert=require('node:assert/strict');
(async()=>{
for(const name of ['bootstrapAuthorization','listInventoryAssets','manageInventoryCustody','listResponsivas','manageResponsivaPdf']) {
 const start=Date.now();
 const res=await fetch('http://127.0.0.1:5001/demo-inventario-tup/us-central1/'+name,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({data:{}})});
 console.log(name,res.status,Date.now()-start);
 assert.ok([401,403].includes(res.status));
}
})().catch(e=>{console.error(e.message);process.exitCode=1});
'@; $ready | node -; if($LASTEXITCODE){exit $LASTEXITCODE}
npm.cmd run test:e2e -- --grep "RESP-021" --retries=0 --repeat-each=10 --reporter=list --output="$log/out" *> "$log/doc.log"
if ($LASTEXITCODE) { throw "Fallo documental. Conservar la serie." }
```

La creación de un contexto nuevo y la preparación y retirada de las referencias de cada prueba son parte del recorrido. Los identificadores sintéticos fijos pueden reutilizarse. No sumar las repeticiones, las variantes de compilación ni las validaciones de GitHub al total de pruebas únicas.

## Evidencia de estabilidad · 5acaaee4dc1fc1cf581ac6810f80dad029b2b489

Cada fila reúne una corrida de 25 pruebas de imágenes y un recorrido conjunto e independiente de E1605 y R4-15. Todos al primer intento, cero reintentos. Se muestran prefijos de identificadores y las generaciones en orden nativo, WebP y miniatura. Los segundos de imágenes incluyen el proceso. El navegador informa el tiempo de prueba.

| N.º | Imágenes s | Modelo doble / triple en FakeBucket | Versión y generaciones en Storage Emulator               | Custodia / expediente | Chromium |
| --- | ---------: | ----------------------------------- | -------------------------------------------------------- | --------------------- | -------: |
| 1   |      30.83 | f8379a4a / 8fc0d4e9                 | 370a9344 · 1798039558726 / 1798039558712 / 1798039558732 | c2b08fda / 95558bec   |    12.3s |
| 2   |      27.57 | f5585b51 / 97d4814e                 | b388710e · 1798039586248 / 1798039586255 / 1798039586241 | f21bd1b7 / 4483bd7f   |    12.0s |
| 3   |      30.37 | c9c368bf / 8e99dcec                 | ca7d8156 · 1798039616614 / 1798039616606 / 1798039616620 | 8390b32f / d157c340   |    12.5s |
| 4   |      27.95 | 4ff187c3 / 9b8488d2                 | 7714fbed · 1798039644590 / 1798039644585 / 1798039644596 | cbe53fa7 / 7e11b83f   |    12.0s |
| 5   |      27.52 | 8fe8f868 / 1265b689                 | 6d438b27 · 1798039672080 / 1798039672066 / 1798039672072 | 0cd1a16e / b3112dec   |    11.7s |
| 6   |      30.26 | 16f0beff / f3a05b20                 | 80a50c93 · 1798039702372 / 1798039702359 / 1798039702367 | d00f25c6 / 824b9dd8   |    11.9s |
| 7   |      30.58 | 647d921e / f1f74ad5                 | 1027fb64 · 1798039732945 / 1798039732949 / 1798039732937 | 1e24cc93 / 434ac1b3   |    11.5s |
| 8   |      27.68 | f2859f0f / e039eced                 | dc098c08 · 1798039760522 / 1798039760507 / 1798039760514 | c0686537 / 2fc2d109   |    12.3s |
| 9   |      30.97 | 3b10468c / cee216b8                 | cf35c91d · 1798039791522 / 1798039791527 / 1798039791516 | 367741f0 / b38a66c6   |    12.1s |
| 10  |      27.02 | c9edc070 / d337ca31                 | a97c536b · 1798039818555 / 1798039818562 / 1798039818567 | d6623220 / ce733a9f   |    12.2s |

En la referencia sintética model-with-image se verificaron tres objetos por versión vigente, con generaciones 3/1/2 o 6/4/5 en la doble y 12/10/11 en la triple. De doce objetos y tres trabajos tras solapar tres sustituciones se vuelve a una terna íntegra, sin operaciones ni limpiezas pendientes al converger. Se contrastaron huellas, bytes reprocesados, recuperación del corte anterior y dos titulares independientes. Las generaciones largas son de storage-model, con el adaptador de Storage Emulator. Para cada custodia el activo liberado quedó en versión 1, sin custodia vigente, una coincidencia «Cerrada sin emisión» y dos eventos en orden. Los identificadores no son folios reales.

## Regresión local

La revisión funcional `5acaaee4dc1fc1cf581ac6810f80dad029b2b489` conserva 501 comprobaciones y añade 19. No se cuentan aparte las ejecuciones de estabilidad ni la repetición de las mismas pruebas en CI.

| Grupo               | Base | Candidata | Reproducción                                                                                                                                                                                    |
| ------------------- | ---: | --------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Angular             |  236 |       238 | `npm test`                                                                                                                                                                                      |
| Functions unitarias |  101 |       109 | `npm run test:functions`. Los 114 casos de emulador están condicionados y se comprueban en la fila siguiente.                                                                                   |
| Integración         |  106 |       114 | `npm run test:emulators`. Localmente se ejecutó la misma orden interior de Vitest con los nueve archivos, sin paralelismo por archivo ni reintentos, contra los cuatro emuladores ya iniciados. |
| Chromium            |   42 |        43 | `npm run test:e2e -- --retries=0`, 4,0 min. Incluye MOD-041, CA-16 y la devolución ampliada.                                                                                                    |
| Controles           |   16 |        16 | `node --test scripts/ci-mode.test.mjs` y `npm run traceability:check`, que incluye `test:traceability`.                                                                                         |
| Total               |  501 |       520 | Sin fallos en la regresión definitiva.                                                                                                                                                          |

- Aprobados el formato, los enlaces internos y las matrices de trazabilidad y permisos. `npm run lint` incluye Angular, Functions y primitivas visuales. `npm run functions:build`, `npm run build` y `npm run build:staging` generan artefactos locales. Persiste el aviso previo de presupuesto de admin-shell.scss en el build normal, 5,25 kB frente a 4 kB.
- Reglas sin cambios. Ocho peticiones directas recibieron 403, con y sin sesión de Auth Emulator, en las rutas de nativo individual, WebP de modelo, fuente privada y documento de activo. Es una comprobación de denegación en rutas sintéticas. No acredita las reglas desplegadas.
- Se repitió `npm audit` completo y con `--omit=dev` para raíz, workspace Functions y su paquete autónomo. Solo la raíz completa informa siete moderadas y una baja. Cero críticas, altas o de ejecución. Sin cambios de paquetes, lockfiles ni infraestructura.
- Se mantuvo el [protocolo A/B](../migracion/etapa-3-3.md#validación-complementaria-del-pr-181) de la regresión de 3.5 con Firestore vacío por escenario. A recorrió 10.000 activos y 1.500 modelos, B recorrió 15.000 activos y 2.000 modelos. Tras controlar la cobertura hubo 1.800 y 10.800 activos visibles, respectivamente. Cero ajenos y cero tras la revocación en ambos casos. Ninguno se suma como prueba unitaria. No se proyectan tiempos, costos ni rendimiento en la nube.

Durante la comprobación del manifiesto, el validador rechazó vincular la prueba del adaptador de Storage con MOD-036. Se registró con su código MOD-049 y se mantuvo MOD-036 en la prueba con barreras. El manifiesto conserva las evidencias históricas de despliegue y añade la verificación local diferenciada.
