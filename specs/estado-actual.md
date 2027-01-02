# Estado actual del Sistema Institucional de Inventario TUP

## Activos 4.8-C · cierre por aceptación condicionada del 2 de enero de 2027

Tras el [ensayo A y B](migracion/etapa-4-8-activos-local.md) se completó la [incorporación en revisión privada](migracion/etapa-4-8-revision.md). Las 27 unidades se verificaron en staging y la segunda simulación dio cero altas y cero modificaciones. Sistemas conserva el expediente privado. La excepción del lote quedó agotada. Los bienes permanecen fuera de operación, los casos pendientes siguen separados y Snipe-IT continúa como fuente operativa. CA-12 integral sigue abierto. **4.9 permanece bloqueada.**

## Usuarios 4.7 · cierre por aceptación condicionada del 30 de diciembre de 2026

[Usuarios y correspondencias](migracion/etapa-4-7-usuarios-local.md) concluyó en staging. Se verificaron 41 altas y tres regularizaciones personales en una transacción, con 47 perfiles finales y cuatro UID previos conservados. Se comprobaron la búsqueda, la recarga y las referencias personales, sin trasladar bienes. La autorización del lote está agotada. CA-12 integral sigue pendiente. El 2 de enero de 2027 Sistemas autorizó integrar el adaptador, las pruebas y las especificaciones de MOD-070 por desarrollo y después por main. Los expedientes privados y el transporte de ejecución quedan fuera de Git. La integración no repite la carga ni permite despliegues. El ensayo local posterior depende de la validación de ambas ramas.

## Integración de Fotografías 4.6 y de la búsqueda global

Sistemas autorizó integrar [MOD-068](migracion/etapa-4-6-fotografias-local.md) y [MOD-069](modulo-modelos-activos/pruebas.md#mod-069--búsqueda-global) por desarrollo y después por main. El alcance abarca el adaptador en memoria, el coordinador de fotografías, la búsqueda en servidor, las dos interfaces, sus pruebas y especificaciones. Quedan fuera los archivos institucionales, las matrices, el transporte de destino y los expedientes privados.

La revisión previa acreditó los 15 [casos sintéticos de fotografías](../scripts/migracion/pruebas-fotografias.mjs) y cotejó las 20 huellas locales de la búsqueda con las registradas durante su validación. Las ejecuciones de GitHub Actions de cada PR y de cada integración se identifican por SHA en GitHub y en el informe externo de integración. La entrega puntual de staging sigue siendo independiente. La autorización para integrar no habilita otro despliegue, cargas ni el inicio de 4.7.

## MOD-069 · Búsqueda global de modelos · 30 de diciembre de 2026

Ajuste puntual posterior al cierre de 4.6 en [Modelos](https://inventario-stg.web.app/configuraciones/modelos-activos) y en los selectores de [Activos](https://inventario-stg.web.app/activos). El filtro «mouse» muestra tres resultados en la primera página. [Resultados, versiones, alcance y retorno](modulo-modelos-activos/pruebas.md#mod-069--búsqueda-global). Sin carga de datos ni inicio de 4.7. La autorización de despliegue se consumió en esta intervención. CA-12 integral sigue pendiente.

## 4.6 · Fotografías de modelos · Cierre oficial del 30 de diciembre de 2026

[Balance y aceptación condicionada de 4.6](migracion/etapa-4-6-fotografias-local.md) y [MOD-068](modulo-modelos-activos/pruebas.md). Se incorporaron 279 fotos en doce grupos y se comprobaron las 74 páginas de staging. La segunda pasada no generó altas ni escrituras. Se agotó la autorización puntual, incluida la excepción de lectura privada para derivados. Sigue pendiente CA-12 integral. Sin migración de activos, fotografías individuales ni inicio de 4.7.

## Antecedente · Compatibilidad publicada y primera unidad en conciliación

Se desplegaron solo las cuatro Functions de imágenes de Modelos y Hosting en staging tras la ratificación del 30 de diciembre. La verificación visual de la primera fotografía institucional detectó un fallo de lectura de los derivados. La incorporación quedó pausada antes de la segunda unidad, sin eliminar registros. Véase [ejecución de 4.6](migracion/etapa-4-6-fotografias-local.md). Continúan pendientes el cierre y CA-12 integral. 4.7 no se inició.

## Antecedente · Preparación de la incorporación del 30 de diciembre

La [propuesta de fotografías](migracion/etapa-4-6-fotografias-local.md) fue conciliada tras la elección institucional. Pasaron el ensayo aislado de las 279 fotos, la segunda pasada sin cambios y el retorno de la copia protegida. La intervención de compatibilidad fue autorizada por Sistemas y bloqueada por la revisión automática antes de ejecutarse. Continúan pendientes la publicación en staging, las comprobaciones de destino, el consentimiento del conjunto exacto y la incorporación. No hay cierre ni inicio de 4.7. CA-12 integral sigue pendiente.

## Antecedente · Integración de 4.5 y ensayo de 4.6

El [PR 219](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/219) integró Modelos en [desarrollo 9d31887](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/52769879914). El [PR 220](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/220) lo promovió a [main 81eb0ed](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/52772697415). Pasaron ambas integraciones y los dos PR. Árbol idéntico en las dos ramas. El cotejo posterior de solo lectura confirmó que la entrega puntual de 4.5 en staging no acredita toda la funcionalidad de main. Se conserva la observación sobre búsquedas por tramos de Modelos.

[4.6 Fotografías](migracion/etapa-4-6-fotografias-local.md) está en revisión privada tras el ensayo local. La escritura de tres objetos y su recuperación siguen sin acreditarse en el entorno. Sin publicación de 4.6, despliegues ni carga de imágenes. CA-12 integral pendiente. 4.7 no iniciada. Los apartados siguientes describen sus cortes originales.

## Modelos · Totales del listado en staging

El 29 de diciembre de 2026 se publicó y comprobó [MOD-067](modulo-modelos-activos/pruebas.md#mod-067--totales-y-continuidad-del-listado). La navegación muestra el rango, los 736 registros y las 74 páginas con un agregado por inicio de consulta y continuidad por cursor. Al buscar se distinguen las coincidencias por tramo del volumen del catálogo. Se mantiene el cierre de 4.5. Este corte documenta la entrega de 4.5 para integración. No autoriza la fase siguiente.

## 4.5 Modelos · Cierre oficial del 29 de diciembre de 2026

La integración de Áreas pasó por [#217](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/217) y [#218](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/218). Actions aprobó [desarrollo 1a9d5602](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/52549589033) y [main c5189ecd](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/52552215555). Las ramas se sincronizaron con el mismo árbol.

[Modelos](migracion/etapa-4-5-modelos-local.md) cerró por aceptación condicionada de Sistemas. En inventario-stg se verificaron 736 modelos y 736 reservas, incluidos cuatro preexistentes. La compatibilidad puntual reemplazó el límite del listado de 500. Se recorrieron las 74 páginas y las 74 tandas del selector. La ventana finalizó a las 17:13:49 de Cancún y la excepción se agotó. CA-12 integral sigue abierto. Al cierre de datos, la publicación en GitHub estaba pendiente. Snipe-IT sigue operativo. 4.6 no se ha iniciado.

## 4.4 Áreas · Cerrada el 29 de diciembre de 2026

Se integró el mecanismo de 4.3 mediante [#215](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/215) y [#216](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/216). [Desarrollo fb428ef](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/52390957542) y [main aa34adf](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/52393475477) aprobaron la validación integral y coinciden en contenido. Sin repetir la carga ni desplegar.

Se cumplió la [aceptación condicionada de Áreas](migracion/etapa-4-4-areas-local.md). Una sola transacción en staging incorporó 27 áreas y 27 reservas y actualizó dos contadores. Se conservaron dos áreas y se verificaron 29 activas en las tres páginas, 17 en TUP y 12 en FCS. La excepción caducó. CA-12 integral sigue abierto. Snipe-IT conserva la operación exclusiva. La integración posterior de Áreas no repitió la carga ni desplegó.

## 4.3 Fabricantes · Cerrada el 28 de diciembre de 2026

Las integraciones de 4.1 y 4.2 [#213](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/213) y [#214](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/214) completadas y verificadas. Desarrollo `f7f7bca` y main `b7f7e2c` sincronizadas con árbol idéntico. Cuatro ejecuciones integrales de Actions aprobadas. Sin despliegues.

[Fabricantes](migracion/etapa-4-3-fabricantes-local.md) cumplió la aceptación condicionada. Se incorporaron 129 altas con sus reservas y se conservaron dos registros. Se verificaron 131 fabricantes activos en 14 páginas y cero altas adicionales. La excepción propia venció. Las tres grafías diferidas, los dos nombres provisionales y las referencias ambiguas conservan su decisión por ID antes de vincular modelos. CA-12 integral permanece abierto. La incorporación histórica y la integración del mecanismo en Git son independientes. Ninguna habilita otra operación en Firebase. Snipe-IT conserva la operación exclusiva.

## Cierres de migración · 28 de diciembre de 2026

Sistemas [aceptó y cerró 4.1 Campus](migracion/etapa-4-1-campus-local.md) el 28 de diciembre de 2026. Dos registros activos preexistentes, conservados con sus claves y cuatro referencias de origen. Ensayo anterior de doce comprobaciones. Sin altas ni despliegue.

[4.2 Categorías](migracion/etapa-4-2-categorias-local.md) cerrada oficialmente por aceptación condicionada de Sistemas. En `inventario-stg` se conservan dos originales y se incorporaron 115 altas. Las 230 creaciones de documentos corresponden a 115 pares de categoría y reserva. Las 117 categorías y sus 117 reservas se conciliaron con la matriz y las 12 páginas del listado. La excepción del lote A terminó. Siguen pendientes CA-12 integral y la revisión de responsivas antes de la apertura. Snipe-IT conserva la operación exclusiva. La integración del [mecanismo](migracion/mecanismo-categorias.md) y la documentación no autoriza despliegues, nuevas cargas ni operaciones de otro módulo.

## Antecedente · 4.0 · Preparación con bloqueos · 26 de diciembre de 2026

[ADR-013](decisiones/ADR-013-migracion-incremental.md) sustituye la secuencia de incorporación. [Procedimiento](migracion/procedimiento-incremental.md) y [evidencia de CAL-014](auditorias/etapa-4-0-preparacion.md). Se confirmó la base de 3.9 en desarrollo `bd8f6f4` y main `d0dc50a`. Preparación de controles y comprobación de destino en lectura. Staging difiere de main. No se acredita recuperación integral ni se autoriza actualizar el destino con esas carencias. Autorización continua suspendida y permiso puntual detenido. Ningún módulo iniciado. Sin lectura del origen, carga, limpieza, conversión o apertura. Solicitar a Sistemas la evidencia de CA-12 y la decisión sobre márgenes de CA-19. El informe privado identifica las versiones y el resultado de integración de este corte.

## Antecedente · Fase 3 cerrada técnicamente con reservas · 26 de diciembre de 2026

[Dictamen de 3.9](auditorias/etapa-3-9-regresion-cierre.md), [control por área](auditorias/controles-3-9.md) y [seguimiento](auditorias/seguimiento-hallazgos.md). Tras el corte documental de 3.8 en desarrollo `c759169` y main `4a89969`, el [PR #205](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/205) integró el incremento de 3.9 en desarrollo `b3edb130f5e26fe658e7294b7d3bfe4a95cbbc34` y el [PR #206](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/206) en main `1a6f3c6eb9541be01c1d8c29433568f85774da0c`. Mismo árbol `fcd6def1e6da4bfb966bb30140d86c90aeb283ce`. Cuatro validaciones integrales satisfactorias con 534 casos únicos y 258 criterios obligatorios verificados. El trámite posterior de este cierre cambia solo Markdown. Sus SHA y validaciones constan en los PR de cierre y en el informe externo.

De 18 hallazgos permanecen siete cierres técnicos y once abiertos (5 P1, 5 P2 y 1 P3). De 60 controles hay 35 completos, 15 parciales y 10 pendientes en el alcance auditado. Se conserva el cierre administrativo de 3.2. Ninguna validación técnica asume una aceptación de Sistemas.

**Fase 4 bloqueada.** Resolver decisiones previas y acreditar CA-12, capacidad CA-19 y aislamiento sin escritura ni envío real. Requiere permisos separados de extracción y ensayo. No iniciar fase 5. Sin despliegue ni cambios de servicios o datos institucionales. La autorización de 3.9 se limita a esta revisión y su integración en GitHub. Continúa suspendida la autorización de despliegue.

## Antecedente · 3.8 cerrada técnicamente con reservas · 23 de diciembre de 2026

[Expediente de accesibilidad y documentación](auditorias/etapa-3-8-accesibilidad-documentacion.md) y [estado de hallazgos](auditorias/seguimiento-hallazgos.md). Base integrada verificada tras #200, desarrollo `d9d39c6` y main `25fed85`, igual contenido.

Incremento integrado por #201 y #202 en desarrollo `4619d7d5de620cc804dee398ca73afc2368fd785` y main `439a839d40c3435b20387eac954585214ca77125`, mismo árbol y controles de GitHub Actions satisfactorios. Los SHA del trámite documental posterior se consultan en sus PR y en el informe local de Sistemas.

AUD-ARQ-001 y AUD-DOC-001 cerrados técnicamente. AUD-UX-001 y AUD-DOC-002 siguen abiertos. De 18 hallazgos quedan **11 abiertos (5 P1, 5 P2 y 1 P3)** y siete con cierre técnico. Se conservan los diez controles institucionales pendientes. No hay aprobación para 3.9, migrar o desplegar, incluso en staging.

**Lectura de los estados.** Implementado significa código presente. Validado indica las pruebas enumeradas para esa revisión. Integrado requiere el SHA y CI de destino. Desplegado exige evidencia separada del servicio. Aceptado requiere decisión de Sistemas para el alcance probado. La última evidencia de Hosting aquí consignada es la del 18 de diciembre, release `6ea7f68e3ae1fca3` desde `dad6911`. No se reconsultó Firebase. La cabecera de trazabilidad y los párrafos siguientes son cortes históricos, no autorizaciones vigentes.

Siguen las reservas de 3.7 y el cierre administrativo de 3.2. CA-12 requiere restauración independiente antes de fase 4. El módulo de respaldo queda en versión 2.0. No se inicia 3.9 ni se habilitan las fases 4 y 5.

## Archivo de cortes previos

## Etapa 3.7 · Cierre técnico con reservas · 23 de diciembre de 2026

[Resultados, datos y reservas de 3.7](auditorias/etapa-3-7-rendimiento-costos.md). Base `8eb7dca` en desarrollo y `a8852f6` en main tras #195 y #196. Integración del incremento por #197 y #198 en `8962be4` y `dfd37fb`, mismo árbol y cuatro ejecuciones completas de 528/528 al primer intento. Medición de consultas `4623de9` y arranque aislado de autorización y directorio `c613c88`. Sobre 230 pares de consultas sintéticas se observaron 72,5 % menos documentos y 52,0 % menos llamadas de lectura del SDK, con el mismo contenido comprobado de lista. Referencia obligatoria hasta 2 000 modelos y 15 000 activos. Prueba exploratoria hasta 5 000 y 30 000. Primera búsqueda proporcional al alcance, costos condicionados y autorización institucional de objetivos aún pendiente. [Seguimiento](auditorias/seguimiento-hallazgos.md) con 13 hallazgos abiertos, 5 cierres técnicos y 10 controles pendientes. Sin despliegue, migración ni acceso a datos reales. Las etapas 3.8 y 3.9 y fases 4 y 5 siguen bloqueadas.

## Etapa 3.6 · Cierre técnico · 23 de diciembre de 2026

Se cierran técnicamente AUD-CAL-001 y AUD-CAL-002, ambos P2. De 18 hallazgos de origen, cinco tienen cierre técnico y **13 permanecen abiertos (5 P1, 5 P2 y 3 P3)**. Los **diez controles pendientes** conservan su estado. [Expediente con las series y los primeros intentos](auditorias/etapa-3-6-estabilidad-imagenes.md) y [seguimiento](auditorias/seguimiento-hallazgos.md). La revisión funcional 5acaaee acreditó dos series de diez, con 520 comprobaciones únicas. [PR #193](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/193) a desarrollo (9de9964) y [PR #194](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/194) a main (6bb17be) integraron contenido idéntico. Se verificaron las dos ramas antes de la formalización documental. No se publicó en Firebase. No se reabre 3.2 y permanecen bloqueadas 3.7 a 3.9 y las fases 4 y 5.

## Etapa 3.5 · Cierre técnico · 22 de diciembre de 2026

Se cierran técnicamente AUD-FUN-001 y AUD-DAT-002, ambos P2, con las pruebas de integración y navegador de la revisión funcional. En el corte de 3.5 permanecían **15 hallazgos abiertos (5 P1, 7 P2 y 3 P3)** y **diez controles pendientes**. El [expediente de 3.5](auditorias/etapa-3-5-integridad.md) registra [PR #189](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/189) y [PR #190](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/190) y las 501 comprobaciones. Desarrollo `f9c7a2c` y main `4774536` quedaron con contenido idéntico antes de la formalización documental. Sin despliegues. En ese corte quedaron bloqueadas las etapas 3.6 a 3.9 y las fases 4 y 5.

## Etapa 3.4 · Seguridad de dependencias cerrada técnicamente · 22 de diciembre de 2026

[Expediente de AUD-SEG-001](auditorias/etapa-3-4-dependencias.md). Las auditorías de ejecución y el paquete autónomo quedan sin avisos. El árbol completo conserva siete moderadas de herramientas. Cierre técnico de AUD-SEG-001 sobre `6f1b5c0`, con [CI integral](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51126079007) y 488 pruebas aprobadas. La [matriz vigente](auditorias/seguimiento-hallazgos.md) conserva 17 hallazgos y diez controles pendientes. Integración por [PR #187](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/187) y posterior promoción a main condicionadas a CI. Sin despliegues. Las etapas 3.5–3.9 y las fases 4 y 5 siguen bloqueadas.

## Etapa 3.2 cerrada administrativamente · 22 de diciembre de 2026

Por [ADR-010](decisiones/ADR-010-cierre-administrativo-3-2.md) termina el seguimiento paralelo de 3.2. El módulo administrativo pasa a 2.0. Se conservan el diagnóstico y las [reservas de infraestructura y recuperación](auditorias/seguimiento-hallazgos.md). CA-12 permanece pendiente y bloquea la fase 4. La integración documental de 3.3 quedó registrada en [#183](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/183) y [#184](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/184), con [CI integral aprobada](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51108791111) en `51b2b42`.

## Etapa 3.3 cerrada técnicamente · 22 de diciembre de 2026

**Aceptada por la Coordinación de Sistemas dentro del alcance aprobado.** Se cumple la autorización condicionada de cierre al verificar la integración funcional en ambas ramas. El [expediente de 3.3](migracion/etapa-3-3.md) conserva las siete subetapas, las mediciones sintéticas y las restricciones de uso.

| Paso                                                                                       | SHA       | GitHub Actions                                                                                          |
| ------------------------------------------------------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------- |
| [PR #181](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/181) a desarrollo | `a766168` | [Integral aprobada](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51099158349) |
| Integración en desarrollo                                                                  | `732eca2` | [Integral aprobada](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51101188532) |
| [PR #182](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/182) a main       | `732eca2` | [Integral aprobada](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51103481597) |
| Integración en main                                                                        | `2ae82d8` | [Integral aprobada](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51105444118) |

Árbol funcional común `d5bf5c0ccf8bde90dd36e4492db155b94378b431`. La CI integral confirmó 488 pruebas. La prueba de capacidad independiente verificó 2.000 modelos y 15.000 bienes en el mayor escenario. Sistemas mantiene la [decisión de permisos y revisión técnica](seguridad.md). No se alteraron roles ni autorizaciones reales.

Se conserva la evidencia previa de staging, sin publicación de 3.3. No se acredita rendimiento remoto ni recepción, conciliación o migración. AUD-DAT-001, AUD-MIG-002 y AUD-MIG-003 siguen pendientes de evidencia autorizada. En ese corte no se habían iniciado las etapas 3.4–3.9 ni las fases 4 y 5.

## Registro histórico de auditoría y migración · 21 de diciembre de 2026

Fase 1 cerrada. [Fase 2 cerrada oficialmente con reservas](auditorias/cierre-fase-2.md) sobre `98b6f60`. El corte inicial registró [18 hallazgos abiertos y 10 controles pendientes](auditorias/seguimiento-hallazgos.md). El cierre del diagnóstico no supone aceptación de riesgos ni preparación acreditada para producción.

**ETAPA 3.1 — CONTRATO DE MIGRACIÓN, EQUIVALENCIAS Y DECISIONES FUNCIONALES CONSOLIDADAS Y APROBADAS**

Coordinación de Sistemas cerró la [definición documental y funcional](migracion/contrato-migracion.md#10-cierre-oficial-de-la-etapa-31) el 21 de diciembre de 2026. Las [28 decisiones](migracion/decisiones-pendientes.md) incluyen las aprobaciones de cobertura territorial, responsivas personales y continuidad de mantenimientos durante transferencias (026–028). Se conservan las validaciones diferidas. No se acredita implementación ni acceso al origen.

Sistemas reporta 6.000–7.000 bienes incluidos los archivados, 736 modelos y 50 usuarios. En ese corte seguía abierta 3.2 con diagnóstico y recuperación pendiente. Por [ADR-009](decisiones/ADR-009-secuencia-3-3.md) se autoriza desarrollar 3.3 en paralelo, empezando por la [capacidad de Modelos](migracion/limites-catalogos.md). AUD-DAT-001 permanece abierto en P1.

Etapas 3.4 a 3.9 y fases 4 y 5 bloqueadas. `inventario-stg` continúa como staging. Su [futuro uso productivo](migracion/contrato-migracion.md#9-transición-del-proyecto-actual-a-producción) no altera autorizaciones operativas. Solo PR de 3.3 hacia desarrollo para revisión. Sin integración, despliegue, conversión ni migración.

## Integración y calidad · 21 de diciembre de 2026

Se integró [#177](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/177), se actualizó [#176](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/176) y se integró tras su validación. [#178](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/178) promovió desarrollo a main. La CI integral aprobó [desarrollo `db2154f`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50894171430) y [main `a57c4e7`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50895852014). Ambas ramas comparten el árbol `1cbd6513bab47504583e0f72e3791feabf9290bc`. Sin despliegue.

[CAL-010](calidad/pruebas.md#cal-010--modalidades-de-ci) integrado por #179 y #180. Modalidades documental e integral disponibles. CI aprobada en [desarrollo `6b70f7e`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50903750182) y [main `4ead706`](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50905434000).

## Estado de staging al 18 de diciembre de 2026

**Mantenimiento · Correcciones generales, etapa 9 verificada.** En Realizadas y Con hallazgos pendientes, el detalle muestra primero el equipo, los datos del cierre, las observaciones y los hallazgos. Las actividades se pueden desplegar para revisar cada resultado. Hosting de `inventario-stg` sirve `6ea7f68e3ae1fca3` desde `dad6911`. [Verificación de MAN-051](modulo-mantenimiento/pruebas.md#detalle-del-mantenimiento).

**Mantenimiento · Correcciones generales, etapa 8 verificada.** La agenda muestra «Mantenimiento realizado correctamente» en verde después del cierre rápido o detallado. El resultado del correo aparece por separado. [Verificación de MAN-050](modulo-mantenimiento/pruebas.md#aviso-de-mantenimiento-realizado).

**Mantenimiento · Correcciones generales, etapa 7 verificada.** En Ver mantenimientos generales, «Cerrar mantenimiento» resume la cita y ofrece las acciones que corresponden al avance de la visita. [Verificación de MAN-049](modulo-mantenimiento/pruebas.md#confirmación-de-mantenimiento).

**Mantenimiento · Correcciones generales, etapa 6 verificada.** La plantilla y la hoja de campo permiten dos logotipos independientes. La versión 1 sigue vigente con el logotipo institucional. Para utilizar el segundo en visitas nuevas, Administración puede elegirlo en Logotipos, revisar los textos de firma y publicar una nueva versión. [Evidencia de MAN-048](modulo-mantenimiento/pruebas.md#hoja-de-campo-con-dos-logotipos).

**Mantenimiento · Correcciones generales, etapa 5 verificada.** Programar mantenimiento muestra «Invitación enviada» cuando el servicio acepta el correo para el custodio. Distingue visitas confirmadas, envíos y pendientes por placa. [Verificación de MAN-047](modulo-mantenimiento/pruebas.md#notificación-de-invitación-enviada).

**Mantenimiento · Correcciones generales, etapa 4 verificada.** El encabezado de Ver mantenimientos generales y el menú ofrecen «Programar mantenimiento» según el permiso de programación. [Verificación de MAN-046 en escritorio y móvil](modulo-mantenimiento/pruebas.md#acceso-a-programar-mantenimiento).

**Responsivas · Correcciones generales, etapa 3 verificada.** Mis responsivas permite consultar cinco columnas en Vigentes e Histórico. La descarga queda reservada a gestión autorizada. La confirmación de firma y entrega activa un aviso al receptor institucional. [Pruebas, revisiones y resultado del correo](modulo-responsivas/pruebas.md#consulta-personal-y-aviso-de-entrega).

**Responsivas · Correcciones generales, etapa 2 verificada.** Generar PDF exige describir los accesorios entregados o indicar «Sin accesorios». [Pruebas y verificación de la serie oficial](modulo-responsivas/pruebas.md#accesorios-entregados-obligatorios).

**Usuarios · Etapa 1 verificada en `inventario-stg`.** Las altas con rol Usuario reciben Mis responsivas y Mis mantenimientos sin requerir áreas. Las autorizaciones anteriores permanecen intactas. Está activa la revisión `createauthorizeduser-00009-bop` con mínimo cero. [Evidencia del alta y verificación visual](modulo-usuarios/pruebas.md#verificación-del-alta-con-lecturas-personales-en-staging).

Las catorce etapas de Mantenimiento están verificadas en `inventario-stg`. Activos e Histórico ofrecen el historial en la ficha con Ver Activos y Ver generales o por rol administrativo. Cada cierre conserva su área de realización. Mis mantenimientos mantiene el alcance personal, incluso sin áreas. Las visitas sin avances permiten confirmar que todo se realizó sin anomalías. Si ya hay captura, se conserva el registro detallado. `manageMaintenanceSchedule` envía en HTML las invitaciones, reprogramaciones y conclusiones al custodio correspondiente y las respuestas a quien programó la cita vigente. [Resultados de MAN-043 a MAN-045](modulo-mantenimiento/pruebas.md#verificación-del-cierre-sin-anomalías-y-correos-html-en-staging). El mínimo de instancias permanece en cero. [Resultados de MAN-041 y MAN-042](modulo-mantenimiento/pruebas.md#verificación-de-invitaciones-y-respuestas-en-staging). [Resultados de MAN-037 a MAN-040](modulo-mantenimiento/pruebas.md#verificación-de-la-etapa-14-en-staging) · [Plan de catorce etapas](modulo-mantenimiento/tareas.md).

Responsivas mantiene el cierre operativo de las etapas 1 a 9 para nuevas entregas. La migración histórica de Sheets sigue diferida.

## Responsivas · etapa 9

En staging desde `6d7e9e6`. Se verificaron la devolución y la anulación de custodias abiertas y cerradas. La emisión de sustituciones se probó con serie sintética en emuladores. [Resultados y consumo de cero folios oficiales](modulo-responsivas/pruebas.md#verificación-de-la-etapa-9).

## Responsivas · etapa 8

[Mis responsivas](modulo-responsivas/spec.md#etapa-8-mis-responsivas) se publicó desde `56ab3da`. Se [verificaron en staging](modulo-responsivas/pruebas.md#verificación-de-la-etapa-8) la consulta y la descarga de entregas propias vigentes e históricas con una cuenta sin áreas. La [corrección de etapa 3](modulo-responsivas/pruebas.md#consulta-personal-y-aviso-de-entrega) retiró la descarga personal. Se consumieron cero folios oficiales.

## Responsivas · etapa 7

La [confirmación manual de firma y entrega](modulo-responsivas/spec.md#etapa-7-confirmación-manual-de-firma-y-entrega) se verificó en staging desde `e0e86b2`. [Pruebas y publicación](modulo-responsivas/pruebas.md#verificación-de-la-etapa-7).

## Espaciado de la responsiva · etapa 6

[Ajuste del título y las tres firmas](modulo-responsivas/spec.md#espaciado-del-documento-de-responsiva) en PDF y en la muestra del editor. [Verificación en staging](modulo-responsivas/pruebas.md#verificación-del-espaciado-en-staging) desde `0db323c`.

## Ajustes de Ver responsivas · etapa 6

Iconos por estado, precio de compra procedente de Activos y firmantes oficiales de solo lectura. [Criterios de aceptación](modulo-responsivas/pruebas.md#ajustes-de-ver-responsivas-de-la-etapa-6). [Verificación en staging](modulo-responsivas/pruebas.md#verificación-en-staging-de-los-ajustes) desde `5f76337`.

## Responsivas · etapa 6 · 9 de diciembre de 2026

Emisión con la plantilla publicada y descarga del original privado desde Ver responsivas. [Evidencias del cierre](modulo-responsivas/pruebas.md#verificación-de-la-etapa-6) desde `71edd76`.

## Responsivas · etapa 5 de 10 · 8 de diciembre de 2026

[Plantilla, firmantes y serie](modulo-responsivas/spec.md#etapa-5-configuración-de-responsivas) [verificados en staging](modulo-responsivas/pruebas.md#verificación-de-la-etapa-5) desde `66349e5`. Configuración exclusiva de administradores. La numeración real queda pendiente de conciliación.

## Responsivas · etapa 4 de 10 · 8 de diciembre de 2026

**Etapa 4 cerrada.** [Consulta general por área de entrega y estado en Activos](modulo-responsivas/spec.md#etapa-4-ver-responsivas). Se publicaron desde `main` en `1246b46` las funciones `listResponsivas` y `listInventoryAssets` con mínimo cero y Hosting `e144d0fad1d4a5ea` en `inventario-stg`. Se verificó el detalle, la exclusión tras devolución y la retirada de los 15 documentos sintéticos. [Resultados y tiempos](modulo-responsivas/pruebas.md#verificación-de-la-etapa-4).

## Responsivas · etapa 3 de 10 · 8 de diciembre de 2026

**Etapa 3 cerrada.** [Decisión por entrega y pendiente sin folio](modulo-responsivas/spec.md#etapa-3-decisión-al-confirmar-la-entrega). Se publicó únicamente `manageInventoryCustody` desde `main` (`91276e1`) en `inventario-stg`, revisión `00004-xiw` con mínimo cero. Se comprobaron tres entregas y una devolución y se retiraron los datos sintéticos. Sin migración ni vistas nuevas. [Resultados](modulo-responsivas/pruebas.md#etapa-3-categorías-y-custodia).

## Responsivas · etapa 2 de 10 · 8 de diciembre de 2026

**Etapa 2 cerrada.** [Permisos y submenú](modulo-responsivas/spec.md#acceso-y-navegación), sin rutas documentales ni cambios en asignaciones. [Resultados verificados](modulo-responsivas/pruebas.md#etapa-2-usuarios-y-navegación) en `inventario-stg` desde `808368a`, Hosting `59e31d9eb00168e6` y once funciones con mínimo cero.

## Responsivas · etapa 1 de 10 · 8 de diciembre de 2026

**Etapa 1 cerrada.** La [opción «Requiere responsiva» en Categorías](modulo-categorias/spec.md#etapa-1-de-responsivas) se publicó en `inventario-stg` desde `main` en `2c6d20b`. Hosting `86ff2a9716d8d70a` y tres funciones con mínimo cero. Se verificaron alta, edición, búsqueda y recarga y se retiraron los datos sintéticos. El efecto sobre las asignaciones se incorporó en la etapa 3. [Pruebas y publicación](modulo-responsivas/pruebas.md#etapa-1-categorías).

## Autorización inicial de Activos · 7 de diciembre de 2026

En `inventario-stg` se actualizó únicamente `listInventoryAssets` desde main `a158b0a`. La revisión `listinventoryassets-00012-wiz` mantiene el mínimo cero y la autorización canónica por área. Frente a la medición inmediatamente anterior, el POST en frío pasó de 2.641 a 2.089 ms y la fila de 4.797 a 4.076 ms. En cinco recargas con instancia disponible, la mediana hasta la fila aumentó de 1.249 a 1.355 ms. [Comparación, variabilidad y comprobaciones de permisos](modulo-activos/pruebas.md#act-025--autorización-inicial-en-frío).

## Primera foto del inventario activo · 7 de diciembre de 2026

En `inventario-stg` se publicó ACT-024 desde main `f7a783a`, con Hosting `36334e31040ed167` y mínimo cero. Activos obtiene las miniaturas desde la función de consulta, que comprueba de nuevo el permiso Ver y las áreas. Histórico conserva su ruta. En una apertura en frío por versión, la espera entre la fila y la foto bajó de 3.788 a 897 ms. La fila tardó 273 ms más y el total hasta ver la imagen pasó de 9.325 a 6.707 ms. [Mediciones, repeticiones y límites](modulo-activos/pruebas.md#act-024--primera-miniatura-de-activos).

## Apertura directa de Activos · 7 de diciembre de 2026

Hosting de `inventario-stg` publicó la versión `0adf567bcc6a80eb` de main `99b3577`. ACT-023 elimina una autorización duplicada al recargar `/activos`. Con las funciones activas la mediana hasta la fila pasó de 1.600,5 a 1.330 ms. En una recarga con arranque en frío se observaron 5.537 ms hasta la fila y 9.325 ms hasta la imagen. Se mantiene el mínimo cero y cada lectura conserva los controles por área. [Diagnóstico y comparación](modulo-activos/pruebas.md#act-023--apertura-directa-de-activos).

## Consultas de Activos · 7 de diciembre de 2026

En `inventario-stg` se publicó ACT-022 desde main `6a9de34`. La lista activa reutiliza páginas por usuario hasta 30 segundos en la misma instancia, tras verificar permisos, áreas y versiones. El mínimo sigue en cero. En dos series posteriores, la mediana conjunta hasta ver la fila pasó de 387,5 a 291 ms al volver a Todas mis áreas y de 624 a 608,5 ms al buscar. Ambas recargas completas fueron más lentas. [Mediciones, permisos e intentos interrumpidos](modulo-activos/pruebas.md#act-022--caché-de-consultas).

## Miniaturas de Activos · 7 de diciembre de 2026

En `inventario-stg` se verificó el piloto ACT-021 sobre main `30112c6`. La tabla y la ficha reutilizan hasta 32 imágenes en memoria por sesión tras autorizar cada consulta. En cinco regresos a la misma foto, la mediana hasta visualizarla bajó de 742 a 420 ms. Se mantuvo el mínimo de instancias en cero. La primera descarga sigue dependiendo de la red y el servidor. [Método, intento interrumpido y resultados](modulo-activos/pruebas.md#act-021--comparación-de-miniaturas).

## Custodia personal de activos

Se definieron las entregas y devoluciones desde Activos con Asignar independiente de Editar. Los destinatarios proceden del directorio de Usuarios y pueden tener cero áreas asignadas. La tabla de Activos y la ficha permiten entregar y devolver. La columna Asignar abre el diálogo. Destinatario es el único selector y ofrece los usuarios activos sin escribir. La columna Asignado a muestra el responsable vigente y admite la búsqueda general por nombre. [Prueba de las acciones desde la tabla](modulo-activos/pruebas.md#custodia-desde-la-tabla-en-staging). Se verificaron en staging la entrega a una persona sin áreas y la devolución del mismo bien. [Evidencia de publicación y aceptación](modulo-activos/pruebas.md#pruebas-de-custodia-en-staging). [Spec de asignación](modulo-activos/spec.md#asignación-de-activos-a-usuarios)

## Edición completa de Activos e Histórico — 5 de diciembre de 2026

El incremento anterior permitía editar diez campos del activo. La custodia personal sustituyó la edición manual de la asignación. La placa queda de solo lectura. Se verificaron la edición en staging y los rechazos territoriales en emuladores. [Resultados](modulo-activos/pruebas.md#publicación-y-aceptación-en-staging-del-5-de-diciembre-de-2026).

## Edición de estado de Activos — 4 de diciembre de 2026

En Activos e Histórico se puede cambiar la etiqueta desde la tabla o la ficha. El servidor verifica Editar y el área vigente al guardar. Una persona con esa cobertura puede archivar o restaurar el mismo bien y cada cambio queda registrado con autor y fecha. La aceptación de staging comprobó ambos recorridos, con mínimo de instancias en cero. [Pruebas y límites de la verificación](modulo-activos/pruebas.md#edición-del-estado-en-staging).

## Serie de placas y búsqueda de Activos — 4 de diciembre de 2026

Staging filtra por prefijo al escribir y usa el paginador común en Activos e Histórico. El alta excluye los tres nombres de objetos. La numeración automática se ensayó con datos sintéticos y se activará con la última placa real al migrar. [Publicación y pruebas](modulo-activos/pruebas.md#publicación-de-la-serie-y-la-búsqueda-dinámica).

## Alta de Activos en staging — 4 de diciembre de 2026

El administrador puede conceder Crear por área independientemente de Editar. La ficha exige una placa única en todo el inventario, nombre, área, modelo y estado. Se comprobó el alta administrativa con notas vacías y el rechazo de una placa del Histórico. [Resultados y limpieza de los datos de prueba](modulo-activos/pruebas.md#alta-manual-en-staging).

## Activos e Histórico en staging — 4 de diciembre de 2026

La primera entrega incorpora la consulta por área y la administración de coberturas desde Usuarios. Se publicó el árbol de `main` en `a5c1ab9`, con mínimo cero. La sesión administrativa comprobó ambas vistas y el selector de áreas. La migración sigue pendiente. [Pruebas y publicación](modulo-activos/pruebas.md#verificación-en-staging).

## Áreas en staging — 4 de diciembre de 2026

El ajuste llegó a inventario-stg desde main en `cf06cdc`. La revisión `listareas-00003-xib` recibió el 100 % del tráfico con mínimo cero. En dos ciclos por versión, el tiempo medio hasta la primera fila pasó de 4063,5 a 4171,5 ms en frío y de 1030 a 1601 ms al repetir. Se observaron tres filas, arranques de instancias distintas y respuestas de autorización y listado por el mismo origen. [Mediciones y publicación](modulo-areas/pruebas.md#publicación-y-mediciones-en-staging).

## Campus en staging — 3 de diciembre de 2026

El merge `28fd933` se publicó en `inventario-stg`. La revisión `listcampuses-00003-zeh` recibe el 100 % del tráfico con mínimo cero. La versión de Hosting `15be5e2d622b8d82` dirige tanto la autorización como el listado a `/api/listCampuses`. Con cuatro filas y dos ciclos por versión, la primera fila tardó en promedio 4,11 s antes y 4,42 s después en frío. La repetición pasó de 1,00 a 1,56 s. La medición no acreditó una mejora de la espera visible. [Publicación y mediciones](modulo-campus/pruebas.md#publicación-y-mediciones-en-staging).

## Imágenes de Modelos — 21 de diciembre de 2026

La [corrección excepcional de AUD-CAL-001 y MOD-036](modulo-modelos-activos/pruebas.md#aud-cal-001-y-mod-036--21-de-diciembre-de-2026) se integró mediante #177 y #178. La aceptación del hallazgo sigue pendiente. Sin despliegue ni apertura de las etapas 3.2 o 3.6.

## Modelos de activos en staging — 3 de diciembre de 2026

El merge de main df132e7 se publicó en inventario-stg. La revisión listassetmodels-00004-tov sirve la autorización y el listado con mínimo cero, y Hosting 9a7b4dd24091a5a9 sirve el cliente que carga los selectores al abrir Nuevo o Editar. En dos ciclos por versión, el promedio desde el clic hasta la primera fila pasó de 6,24 a 3,22 s en frío y de 1,50 a 0,89 s en la repetición. [Publicación y mediciones](modulo-modelos-activos/pruebas.md#mediciones-con-sesión-iniciada).

## Fabricantes en staging — 3 de diciembre de 2026

La entrega de Fabricantes desde el merge de main `946ab80` usó la versión de Hosting `d3017b5c836c3a80` y la revisión `listmanufacturers-00003-dip` con mínimo cero. El guard y el listado verifican permisos en la misma función. Dos ciclos por versión midieron un promedio en frío de 7,23 s antes y 4,34 s después, y repeticiones de 1,27 y 1,55 s respectivamente. [Publicación y mediciones desde Dashboard](modulo-fabricantes/pruebas.md#medición-con-sesión-iniciada).

## Piloto de Categorías en staging — 2 de diciembre de 2026

El 2 de diciembre, Hosting de `inventario-stg` publicó la versión `568e99d9a7345c09` del commit `dbc393a`. La navegación y el listado de Categorías llegan a `/api/listCategories` desde el mismo origen. La revisión empaquetada `listcategories-00006-hug` de `454c9e9` recibe el 100 % del tráfico con cero instancias mínimas. [Evidencia de ambas publicaciones](modulo-categorias/pruebas.md#paquete-de-arranque-de-categorías).

En la revisión anterior `listcategories-00005-qev`, la primera visita con instancia activa tardó 1475 ms y la repetición 848 ms. Tras la escala a cero se registraron dos controles de 4425 y 3737 ms, con repeticiones de 1219 y 760 ms. [Mediciones del navegador y del servidor](modulo-categorias/pruebas.md#paquete-de-arranque-de-categorías).

Con la ruta de Hosting, las aperturas en frío tardaron 4051 y 3824 ms y las repeticiones 886 y 868 ms. El promedio en frío bajó de 4081 a 3937,5 ms (3,5 % observado). Las cuatro visitas evitaron el preflight. La variación de los controles supera la diferencia entre promedios. [Comparación final](modulo-categorias/pruebas.md#ruta-de-lectura-en-el-mismo-origen).

## Corrección local de dependencias — 1 de diciembre de 2026

La corrección de `cross-spawn` (CAL-006) se integró en `main` en `3f225a9` mediante el [PR #5](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/5). El workflow de ese commit pasó las pruebas y falló en la auditoría de runtime por `websocket-driver@0.7.5`. [Ejecución de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/46731370124).

La corrección del crítico de `websocket-driver` (CAL-007) se integró en `b3bf546` mediante el [PR #6](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/6). El primer intento de CI falló en MOD-036. En el segundo pasaron las pruebas y las compilaciones, y la auditoría de runtime detectó una alta en `websocket-driver@0.8.0`. [Ejecución de main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/46753432015/attempts/2).

La rama `fix/websocket-driver-0.8.1` corrigió esa alta en `32b80ea` (CAL-008). La auditoría de runtime de ese commit pasó con cuatro moderadas y cero altas o críticas. Pasaron las pruebas unitarias y las compilaciones. Las corridas en frío del 1 de diciembre registraron fallos en integración y navegador, varios reproducibles también en `main`. La entrega de Categorías del 2 de diciembre incorporó ese parche y verificó la versión 0.8.1 en el paquete publicado en staging. [Matriz de trazabilidad](matriz-trazabilidad.md).

## Corte documental del 24 de noviembre de 2026

- Fecha del corte: 24 de noviembre de 2026.
- Rama inspeccionada: `main`.
- SHA de `main` validado por CI y desplegado en staging: `33ddd6d86058108401fd1b99f3f8e0ebbdcb70a6`.
- SHA de endurecimiento de Usuarios e imágenes validado localmente: `161aabd271e2d6d79935b85470572a230097ae8b`.
- SHA del cierre de fase validado, publicado y desplegado en Hosting: `7e1e277adc039cadd5f87d2ffab8f1e33701e0fc`.
- SHA funcional de permisos de Áreas validado y desplegado: `36b5a593d1eab0c90dc478f986d9a318501c0a07`; evidencia documental publicada inicialmente en `32edfbef1a88c17ce6610c9ed81dda12e60c1bd4`.
- SHA de endurecimiento anterior: `5df7763ca23d862c7b4629f1088299b077d63b8d`.
- SHA publicado al iniciar la consolidación: `51e71dc599c55e63bed4ddf11ca0b1e91a9ed599`.
- SHA de implementación de permisos, rutas y Campus con validación completa: `2883ff57150bad1ef4fd3867a0d4ccd3190b9724`.
- SHA de la animación del acordeón publicada en Hosting de staging: `6f112780370f9f890efc773e21288efc4f4f9497`.
- SHA de revocación selectiva por módulo y acción validada y publicada en Hosting: `4013c35ae9e8d6eb95bbcefe9321706a876ce5af`.
- `desarrollo` local y remoto: `179e79863e2a6c940c9a24165b219bfb8ce59cc1`.
- La rama de trabajo permanece por delante de `desarrollo` y todavía no está integrada.

Las secciones que siguen conservan el alcance, el despliegue y los pendientes del corte de noviembre. El [estado de staging del 18 de diciembre](#estado-de-staging-al-18-de-diciembre-de-2026) recoge los avances posteriores. Las reglas completas permanecen en las [fuentes de verdad](../AGENTS.md#fuente-de-verdad) y la evidencia fechada en las specs de cada módulo, [integraciones](integraciones.md) y la [matriz](matriz-trazabilidad.md).

## Alcance aprobado e implementado

| Módulo                  | Propósito y comportamiento vigente                                                                               | Acceso y entrada                                                      | Backend y datos                                                      | Criterios                                | Estado real                                                                          |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------ |
| Autenticación y sesión  | Google institucional, autorización previa, permisos sanitizados y generación selectiva por módulo/acción         | `/login`; todo usuario autorizado entra a `/dashboard`                | `bootstrapAuthorization`; `usuarios` es canónica                     | AUT-001–023                              | Cinco módulos implementados, validados, desplegados y aceptados en staging           |
| Layout privado          | Sidebar responsive y Configuraciones filtrado; retirar Ver o `admin` abandona solo la ruta afectada              | Shell privado; Usuarios solo `admin`; catálogos según `ver`           | Registro tipado deriva rutas/listeners; backend es autoridad         | LAY-001–033                              | Contexto administrativo validado localmente; staging conserva el corte anterior      |
| Dashboard inicial       | Bienvenida, identidad y estado de plataforma, sin métricas ficticias                                             | `/dashboard`; `admin` y `usuario` autorizados                         | No crea read model ni KPI operativos                                 | DASH-001–004                             | Implementado y desplegado; indicadores operativos son un incremento futuro           |
| Usuarios                | Administra autorizaciones y asigna después del alta una matriz compacta derivada del registro                    | `/usuarios`; solo `admin`                                             | Siete callables; generación admin aísla estado y operaciones         | USR-001–042                              | Pérdida/restauración del rol validada localmente; staging conserva el corte anterior |
| Categorías              | Nombre, notas, estado y contador preparado de Activos; eliminación bloqueada por Modelos                         | `/configuraciones/categorias`; `admin` o `usuario` con capacidad      | Cinco callables; cada operación revalida su acción canónica          | CAT-001–028                              | Implementado, validado y desplegado; contador permanece en cero hasta Activos        |
| Fabricantes             | Marca productora con Nombre y Notas; no representa comercio o plataforma de compra                               | `/configuraciones/fabricantes`; `admin` o `usuario` con capacidad     | Cinco callables; cada operación revalida su acción canónica          | FAB-001–024                              | Implementado, validado y desplegado; aceptación funcional/móvil pendiente            |
| Modelos de activos      | Catálogo de Nombre, Categoría, Fabricante, Modelo No., Notas e imagen opcional                                   | `/configuraciones/modelos-activos`; `admin` o `usuario` con capacidad | Nueve callables; limpieza reintentable en lotes de 50                | MOD-001–063                              | Cola mayor a 50 validada localmente; staging conserva el protocolo anterior          |
| Campus                  | Raíz física con Código, Nombre, Notas y contadores preparados de Áreas/Activos                                   | `/configuraciones/campus`; `admin` o capacidad explícita              | Cinco callables; `campus` y `campus_claves`                          | CAM-001–039                              | Implementado, validado y desplegado sin crear FCS/TUP; aceptación parcial pendiente  |
| Áreas                   | Catálogo físico por Campus con Nombre, Notas, estado, transferencia y reconciliación                             | `/configuraciones/areas`; `admin` o capacidad explícita               | Seis callables granulares y reconciliación solo admin                | ARE-001–059                              | Aperturas y revocación concurrente validadas; permisos aceptados previamente         |
| Calidad y entorno local | Seed sintético idempotente, Emulator Suite, Playwright, guardia visual y verificador estructural de trazabilidad | Scripts de `package.json` y CI                                        | Proyecto exclusivo `demo-inventario-tup`; no usa credenciales reales | DEV-001–003 y 132 criterios obligatorios | 318 inventariados, 132 obligatorios, 132 trazados y 132 verificados                  |

## Contratos e invariantes relevantes

- Todas las mutaciones administrativas usan callables en `us-central1`, revalidan Authentication, claim y perfil canónico activo y tienen máximo explícito de instancias.
- Firestore aplica denegación por defecto. Angular consume gateways y facades; los componentes no consultan Firebase directamente.
- Los códigos funcionales se traducen en la interfaz. Entre los resultados recuperables se encuentran `reconciliation-required`, variantes `*-in-use`, límites `*-capacity-exceeded` y errores de imagen `asset-model-image-reconciliation-required`.
- Usuarios administra autorizaciones en Firestore. Crear una autorización no crea una cuenta en Firebase Authentication.
- Categorías, Fabricantes, Modelos y Campus usan identificadores estables y reservas transaccionales; renombrar no cambia la identidad.
- Modelos referencia Categoría y Fabricante. Los Activos físicos individuales todavía no existen y, cuando se aprueben, referenciarán `modeloId` en vez de duplicar la imagen.
- `cantidadActivos` de Categoría y Campus permanece preparado para Activos. `cantidadAreas` ya se deriva de `areas`, se mantiene transaccionalmente y puede reconciliar valores inválidos sin relajar las mutaciones ordinarias.
- Una reducción para el mismo UID incrementa únicamente la generación del módulo y la acción afectados. Retirar `ver` limpia ese módulo y abandona su ruta; retirar otra acción cierra solo la operación dependiente.
- La reducción `admin → usuario` incrementa además la generación administrativa: Usuarios limpia datos, mensajes y diálogos, abandona su ruta y una restauración posterior no revive respuestas antiguas.
- Los rechazos `permission-denied` comparten una ronda canónica nueva iniciada después del rechazo; nunca reutilizan una consulta anterior pendiente, no cierran una sesión todavía válida ni reintentan automáticamente la mutación rechazada.

## Protocolo vigente de imágenes

1. `setAssetModelImage` crea antes de Storage una operación con versión UUID, rutas inmutables, arrendamiento y `cargaFinalizada: false`.
2. El escritor normaliza original y miniatura a WebP, registra las generaciones observadas y marca `cargaFinalizada: true` cuando ambas escrituras terminaron, hayan aprobado o fallado.
3. Solo una operación vigente en estado compatible puede publicar metadata en la transacción que revalida Modelo y administrador y agenda la limpieza anterior.
4. La recuperación nunca limpia una versión canónica ni una operación con arrendamiento activo. Antes de borrar toma una barrera: acuse durable previo o ambas generaciones físicas ya observadas.
5. Las generaciones registradas concurrentemente se combinan con las descubiertas; un acuse que aparece después de los borrados no permite cerrar esa misma ronda. MOD-052 verifica esta condición.
6. Si ambos objetos existen sin acuse, sus generaciones en rutas exclusivas demuestran finalización física; se borran con precondición y se libera la operación. MOD-053 verifica esta condición.
7. Si no existe acuse y solo aparece una variante o ninguna, la evidencia es insuficiente: la operación se conserva como `cancelada`, el usuario recibe reconciliación pendiente y un flujo autorizado posterior reintenta. No hay TTL destructivo ni garantía de recuperación automática completa de toda carga abandonada.
8. Cada invocación procesa hasta 50 limpiezas y consulta remanentes; guardar, retirar o eliminar responde reconciliación mientras quede trabajo y solo el último reintento comunica éxito.

La descripción normativa está en [reglas de negocio](reglas-negocio.md), [modelo de datos](modelo-datos.md), [ADR-005](decisiones/ADR-005-procesamiento-imagenes-modelos.md) y la [spec de Modelos](modulo-modelos-activos/spec.md).

## Evidencia y estados de entrega

| Etapa                    | Estado al corte                                 | Evidencia o límite                                                                                                      |
| ------------------------ | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Especificado y aprobado  | Sí para los módulos de la tabla, incluido Áreas | Specs y tareas vigentes                                                                                                 |
| Implementado             | Sí para el alcance vigente                      | Endurecimiento en `161aabd`; garantías y evidencia histórica conservadas                                                |
| Validado localmente      | Sí, sobre `161aabd`                             | 128 Angular, 53 Functions, 45 Emulator Suite, 8 Chromium y 8 de trazabilidad/contrato; controles de calidad aprobados   |
| Publicado en rama        | Sí                                              | `main` contiene el merge validado `33ddd6d86058108401fd1b99f3f8e0ebbdcb70a6`                                            |
| Integrado en `main`      | Sí                                              | Pull request 4 incorporó `desarrollo`; el SHA resultante es el mismo que aprobó CI y se desplegó                        |
| Verificado por CI        | Sí, para el SHA desplegado                      | `Validación continua / validate` aprobó `33ddd6d86058108401fd1b99f3f8e0ebbdcb70a6` en la ejecución `45418542861`        |
| Desplegado en staging    | Sí, alcance acotado                             | Tres Functions de imagen y Hosting; no se modificaron Rules, Storage Rules, índices, datos, secretos, IAM ni producción |
| Aceptado con sesión real | Sí para el incremento de Áreas                  | `PROFESOR` confirmó Ver, Editar, Crear y la pérdida de acceso al retirar permisos; configuración restaurada             |
| Producción               | No configurada ni autorizada                    | Ningún despliegue productivo                                                                                            |

La evidencia histórica de `ef8ae66` permanece vigente para recuperación de imágenes. El incremento de Campus tiene evidencia propia en `2883ff5` y no traslada aceptación manual.

## Revisión Angular posterior al corte

El 10 de noviembre de 2026 se aplicó la skill oficial `angular-developer` al estado `c9490aec92df418c902054b177d16a5b506908ae`. La arquitectura standalone, `OnPush`, Signals de solo lectura, Reactive Forms, rutas, guards, limpieza de recursos y primitivas compartidas resultó conforme; no se detectó un defecto que ameritara cambiar código o Firebase. Aprobaron 55 pruebas Angular, lint completo con guardia visual y build de staging. La revisión y sus límites se detallan en [Angular Skills para Codex](herramientas/angular-skills.md); al ser un cambio documental, no se desplegó Hosting.

## Incremento autorizado: permisos granulares

El 10 de noviembre de 2026 se especificó un incremento que permite asignar después del alta permisos Ver, Crear, Editar, Cambiar estado y Eliminar sobre Categorías, Fabricantes y Modelos. El 11 de noviembre se amplió a Campus, se validó el backend sobre `2883ff57150bad1ef4fd3867a0d4ccd3190b9724` y se desplegó únicamente a staging. Ese mismo día la matriz se compactó en un acordeón y `6f112780370f9f890efc773e21288efc4f4f9497` incorporó su transición accesible. El cierre `4013c35ae9e8d6eb95bbcefe9321706a876ce5af` añadió revocación inmediata y selectiva; `88ea3afaa568bcc46a4aed45951e50049c2703fe` completa la frescura. El 20 de noviembre Áreas se incorporó como quinto módulo funcional, sin conceder alcance territorial y conservando reconciliación solo admin. `admin` conserva acceso total; `usuario` inicia sin permisos y recibe solo acciones explícitas desde la tabla de Usuarios. No incluye Coordinaciones ni alcance sobre Activos. Su decisión está en [ADR-007](decisiones/ADR-007-permisos-granulares-catalogos.md).

## Staging en el corte de noviembre

- Proyecto exclusivo: `inventario-stg`; alias obligatorio `staging`.
- Hosting responde HTTP 200 y sirve `main-HXAPQR7E.js` y `styles-TYZCJRJC.css`; ambos archivos remotos coinciden por tamaño y SHA-256 con el build de staging.
- Las once callables compatibles de Autenticación, Usuarios y Áreas conservan Node.js 22, `us-central1`, estado `ACTIVE` y hash común `6508c9d6fb576d85b8dceb857d79381897465d64`.
- Firestore Rules niega acceso directo a las colecciones administrativas y Storage Rules conserva denegación total.
- El 24 de noviembre `setAssetModelImage`, `removeAssetModelImage` y `deleteAssetModel` quedaron `ACTIVE`, `nodejs22`, `us-central1`, en revisiones `00006-wil`, `00006-fab` y `00006-gom`; las tres respondieron HTTP 401 sin sesión.
- Storage Rules, índices, secretos, datos y producción no se modificaron en ese cierre.
- La comprobación anónima posterior devolvió HTTP 401 en `bootstrapAuthorization`, `listAreas`, `createArea` y `setAuthorizedUserPermissions`. No se desplegaron Rules, Storage Rules, índices, datos, secretos, IAM ni producción.
- El cierre `7e1e277` publicó 15 archivos únicamente mediante `--only hosting --project staging`; índice, bundle principal y estilos respondieron HTTP 200. No se redesplegaron Functions porque su código de producción no cambió.

Una Function `ACTIVE`, HTTP 200 o rechazo anónimo constituyen verificación técnica, no aceptación funcional autenticada.

### Aceptación autenticada de Áreas

El 12 de noviembre de 2026 una sesión real `Omar Sánchez / Administrador` ejercitó `main-HZGOJ7WY.js` en `inventario-stg`. Se comprobaron alta, edición, transferencia aprobada, desactivación, reactivación, rechazo de duplicado y validación de nombre obligatorio. Los Campus sintéticos `QAARE33A-121126` y `QAARE33B-121126` y el Área activa `Área ARE-033 editada 20261112`, asociada al segundo Campus, se conservaron por instrucción expresa del responsable.

El 13 de noviembre se creó y eliminó exclusivamente el Área descartable `QA-DEL-20261112-1620`; su ausencia posterior quedó verificada. Los dos Campus y las Áreas protegidas `Área ARE-033 editada 20261112` y `Área temporal eliminación ARE-033 20261112-1525` permanecieron activos e intactos. Con esa eliminación acotada ARE-033 quedó aceptado manualmente y el manifiesto alcanzó 100 de 100 criterios obligatorios verificados.

### Revisión visual autenticada de cierre

El 12 de noviembre de 2026 la sesión administrativa reprodujo en 320 px un desplazamiento horizontal global: `body { min-width: 320px; }` excedía los `305 px` útiles cuando la barra vertical consumía 15 px. `5e645debf1df4239c6c5f73fc56ca9263ac65ae4` retiró ese mínimo fijo y reforzó LAY-020 contra `documentElement.clientWidth`. Ocho recorridos Chromium, lint, guardia visual, formato, build de staging, trazabilidad y `git diff --check` aprobaron. Se desplegó únicamente Hosting; `main-HZGOJ7WY.js` se conservó y el CSS pasó a `styles-TYZCJRJC.css`. La repetición autenticada observó `scrollWidth = clientWidth = 305` a 320 px y `1440` en escritorio; navegación, tabla, alta de Usuario, diálogo de permisos, acordeón, Escape y retorno de foco permanecieron utilizables.

La cuenta real `PROFESOR` (`tup-d3001@tecplayacar.edu.mx`) inició sin permisos y vio únicamente Dashboard. Con Modelos `Ver + Crear` pudo listar y abrir el alta sin controles de imagen ni acciones de Editar, Cambiar estado o Eliminar. Retirar `Ver` con la ruta abierta la devolvió a Dashboard, ocultó el submenú y mantuvo la sesión; la URL directa también regresó a Dashboard. Con Modelos `Ver + Editar` y Campus `Ver`, retirar solo Editar cerró el diálogo activo, retiró esa acción y conservó Modelos, Campus y la sesión. Al terminar se restauró el mapa vacío y la tabla administrativa volvió a mostrar `Sin permisos`. La autorización de `Eventos` no fue modificada.

La aceptación de imágenes conservó la Categoría `QA Imagen cierre 121126` y el Fabricante `QA Fabricante imágenes 121126`. El modelo descartable `QA-MODELO-IMG-20261112-1620` confirmó carga roja, sustitución azul, retirada y eliminación. Un segundo modelo `QA-EXP-20261113-A` permitió observar una miniatura roja con URL firmada hasta `2026-11-13T16:41:56Z`; sin recarga manual, después de vencer recibió otra válida hasta `2026-11-13T16:46:51Z` y permaneció visible. El responsable eliminó el modelo y la comprobación posterior confirmó su ausencia; los dos catálogos protegidos permanecen. Esta evidencia acepta el ciclo funcional real en escritorio, sin convertirlo en revisión visual móvil integral.

## Limitaciones conocidas y pendientes de entrega

- La rama no está integrada en `desarrollo`. `7e1e277` quedó publicado y la consulta pública de GitHub Actions devolvió cero runs para ese SHA. No se repitió el intento de PR previamente rechazado. La protección clásica de `desarrollo` continúa sin evidencia accesible suficiente para confirmar si `Validación continua / validate` es obligatorio.
- Las revisiones visuales móviles integrales de Categorías, Fabricantes, Modelos y Campus permanecen separadas; el cierre funcional de imagen, permisos y ARE-033 no las sustituye.
- La recuperación de imagen conserva indefinidamente evidencia insuficiente cuando no existe acuse ni ambas variantes; requiere un reintento autorizado y puede seguir pendiente.
- App Check, PITR y bitácora administrativa requieren decisiones separadas.
- Los cuatro avisos moderados transitivos de `google-gax` permanecen aceptados y documentados; no hay vulnerabilidades altas o críticas de runtime en el corte validado.
- Los contadores preparados no se mantienen hasta que existan las entidades canónicas correspondientes.

## Exclusiones en el corte de noviembre

- Coordinaciones, coberturas y alcance territorial de Usuarios.
- Activos individuales, personas, responsables, asignaciones, movimientos y responsivas.
- Indicadores operativos del Dashboard.
- Migración o sincronización con Snipe-IT y datos reales.
- Producción y recursos productivos.

Áreas quedó implementado y desplegado exclusivamente a staging el 12 de noviembre. Rules, siete Functions nuevas, `deleteCampus` y Hosting aprobaron la verificación técnica; el 13 de noviembre ARE-033 quedó aceptado mediante una eliminación descartable acotada, sin alterar los registros protegidos ni producción. El 20 de noviembre se incorporó como quinto módulo funcional y el cierre `7e1e277` aseguró aperturas por capacidad, registro único de frontend y revocación transaccional concurrente. La validación local y el Hosting de este cierre están completos; no se redesplegaron Functions ni se reinterpretó la aceptación manual anterior.

## Discrepancias conciliadas

| Clasificación                | Hallazgo                                                                                                       | Resolución documental                                                                                   |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Documentación desactualizada | Fabricantes afirmaba que aún no existía un consumidor de `fabricanteId`                                        | Se registra que Modelos ya consume Fabricantes y que `deleteManufacturer` ya verifica `modelos_activos` |
| Documentación desactualizada | Arquitectura y specs describían Configuraciones, rutas y controles de seguridad implementados en tiempo futuro | Se cambia a estado presente sin modificar sus reglas                                                    |
| Historia mezclada con estado | La matriz destacaba SHAs intermedios y obligaba a reconstruir el corte actual                                  | Se agrega estado vigente y se mantienen hitos históricos como evidencia fechada                         |
| Evidencia insuficiente       | HTTP 200, Function `ACTIVE` y pruebas locales podían leerse como aceptación total                              | Se separan validación, publicación, integración, CI, despliegue y aceptación autenticada                |
| Decisión resuelta            | Áreas requería unicidad, transferencia, referencias y reconciliación                                           | ADR-008 aprueba unicidad por Campus, transacciones y reconciliación administrativa                      |
| Defecto funcional corregido  | Errores de autorización sustituidos, negativas posteriores, `loading` huérfano y U+FE0F aislado                | `88ea3af` agrega vigencia por intento, revisiones pendientes, propietario de carga e identidad efectiva |
| Límite técnico               | Una carga sin acuse y con cero o una variante no demuestra finalización                                        | Se conserva explícitamente reconciliación pendiente; no se promete cierre automático                    |

Las correcciones funcionales quedaron implementadas y probadas sin ampliar módulos, permisos o datos. Las diferencias restantes son de aceptación, integración o decisión futura y no se legitimaron reescribiendo reglas.

## Enlaces principales

- [Plan de siguientes módulos](plan-siguientes-modulos.md)
- [Matriz de trazabilidad](matriz-trazabilidad.md)
- [Integraciones y despliegues](integraciones.md)
- [Calidad y trazabilidad](calidad/spec.md)
- [Sistema de diseño](design-system/spec.md)
- [Spec vigente de Áreas](modulo-areas/spec.md)
