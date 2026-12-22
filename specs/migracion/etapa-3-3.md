# Etapa 3.3 · Capacidad, custodias y transferencias

[ADR-009](../decisiones/ADR-009-secuencia-3-3.md) · Base desarrollo `6b70f7e`. Validación exclusivamente sintética en demo-inventario-tup. El inventario exacto de archivos de cada incremento se obtiene mediante `git show --stat` de su commit numerado. Reversión de la propuesta en orden inverso, sin aplicar cambios sobre instalaciones o registros.

## 3.3.1 · Capacidad de Modelos

CA-05 y CA-19. Presupuesto técnico local previo a medir, pendiente de aprobación operativa en 3.7. Una invocación por paso, 10 filas y un testigo, hasta dos referencias distintas por candidato, lectura de revisión al inicio y al final en Administración, más autorización. Sin agregación de totales. Búsqueda parcial en ventanas de hasta 50 candidatos más testigo bajo demanda para mantener los cinco campos incluso sin índice de texto previo. Máximo una consulta de índice ordenada por paso sobre Modelos. Objetivo p95 local 500 ms y respuesta de 64 KiB por página de la muestra sintética. Medir primera lectura aparte del recorrido repetido. No extrapolar consumos facturados ni arranques de Functions.

Funciones de Modelos y Activos, repositorio, formularios Angular, fachadas y paginador compartido. Reserva de identidad por fabricante en transacción. Cursor ligado a consulta, identidad, contexto y revisión. El modelo de edición se resuelve por ID aparte. Los filtros poco selectivos o sin coincidencias pueden exigir avanzar manualmente varios tramos. No se reconstruye el catálogo en el navegador.

Pruebas dirigidas iniciales de Functions 6/6, Angular 32/32, repositorios en emulador 4/4 tras contabilizar un registro sintético preexistente del mismo archivo. Recorrido con empates e inactivos, exactitud de IDs y retroceso, selección, alta 501 en carrera, edición, reactivación, alta 737 y revocación. Latencias de la función de dominio contra Firestore local con autorización, sin transporte callable. Primer paso de cada corte en proceso compartido. Bytes máximos JSON de la respuesta de dominio.

| Modelos | Páginas | Primera ms | p50 ms | p95 ms | Bytes |
| ------- | ------- | ---------- | ------ | ------ | ----- |
| 499     | 50      | 100.7      | 63.5   | 95.8   | 4175  |
| 500     | 50      | 41.3       | 50.3   | 64.8   | 4175  |
| 501     | 51      | 63.2       | 51.4   | 66.6   | 4175  |
| 736     | 74      | 48.2       | 54.3   | 65.2   | 4175  |
| 736     | 74      | 54.2       | 53.7   | 67.2   | 4175  |
| 737     | 74      | 58.1       | 47.7   | 67.1   | 4175  |
| 1000    | 100     | 55.8       | 58.3   | 68.6   | 4184  |

El selector de Activos lee la revisión dentro de la transacción y puede recuperar por ID el modelo seleccionado. La administración usa la clave normalizada e ID. El selector ordena por nombre e ID para incluir modelos anteriores sin clave normalizada. La compatibilidad de estos últimos con la administración se debe acreditar antes de migrar. Sin saldo institucional acreditado ni reserva de crecimiento fijada. 1.000 es una prueba y no un techo. En reversión retirar juntos cliente y API paginada antes de superar 500. Una vez superados, bloquear el retorno a la lectura antigua. Conservar claves, modelos y referencias.

## 3.3.2 · Distinguir el historial incorporado de las custodias TUP

`custody-history.ts`, operación de custodia, ficha y contrato Angular. Identidad por instancia y hecho, salida documentada y vínculo explícito incluso entre lotes. Los destinos históricos conservan referencias separadas de las credenciales. CA-02 y CA-14, tres pruebas de dominio y compilación TypeScript correctas. Sin conexión a origen. La integridad del conjunto real queda pendiente. Revertir proyección y dominio juntos antes de cualquier incorporación.

## 3.3.3 · Conservar fechas desconocidas sin atribución retrospectiva

CA-06. Lectores de ficha, historial, búsqueda, agenda y consulta personal. Los registros ausentes no se excluyen por orden temporal y la vista separa incorporación y fecha efectiva. Los cierres nuevos sin fecha de entrega requieren acreditación explícita. Responsivas sigue exigiendo la fecha comprobable. Dominio 6/6 y TypeScript de Functions correctos. Pendiente cotejo con origen. Revertir lectores solo antes de admitir registros sin fecha.

## 3.3.4 · Separar persona, área física y adscripción

`custody-destination.ts`, custodia, repositorio de Áreas y diálogo de Activos. Selección y revalidación de destino por ID, coberturas y vigencia del Campus físico. Mismo calendario de acceso administrativo. Contrato de permisos 1/1, cobertura 1/1 y TypeScript correctos. CA-15 pendiente de equivalencias de Sistemas. Para revertir, retirar conjuntamente selección y escritura manteniendo la protección de referencias si existieran vínculos físicos.

## 3.3.5 · Transferir y devolver sin interrumpir expedientes ni agenda

CA-08, CA-15 y CA-20. La callable y el diálogo de Activos admiten los ocho recorridos. La clave del comprobante combina ID del activo e ID de solicitud, como las entregas anteriores. Para ese bien, el comprobante vincula operador, versión, origen, destino y autorización territorial. Comprobar otra vez la visita y sus avances en la transacción. La revisión explícita la realiza un operador con ambos conjuntos de permisos antes de completar el movimiento. Cuando falta ese perfil o el técnico no confirma viabilidad, se conserva el estado previo. Cambiar el titular conserva cupo y plantilla e invalida el enlace anterior. Una respuesta previa se archiva. El envío queda reservado en el evento y solo se intenta tras el commit con destinatario vigente. Revisar manualmente el resultado incierto, sin reenvío automático.

Validación dirigida en emuladores de Auth, Firestore y Functions, sin transporte real de correo. Se distingue el rechazo por falta de cobertura del rechazo por reutilización del ID dentro del área permitida. Evidencia de dos casos compuestos en `users-emulator.spec.ts` sobre recorridos y fechas, contadores, documentos, agenda y carrera entre devolución y transferencia. La revisión territorial completa y la pérdida de elegibilidad corresponden a 3.5. Revertir diálogo, callable y lectores conjuntamente, sin borrar comprobantes, reactivar invitaciones ni reproducir envíos.

## 3.3.6 · Aislar las propuestas históricas de los comandos administrativos

CA-02, CA-07, CA-10 y CA-14. `custody-isolation.ts` se limita a una propuesta en memoria sobre evidencia acreditada de un bien. Conserva procedencia, precisión, relación y protección de usuarios sin alta de cuentas. Valida IDs, estado del vínculo, reservas, cobertura de equivalencias y revisión esperada. No existe callable, proceso de importación ni adaptador de persistencia. Exigir en el futuro confirmación atómica por versión y reserva de hechos, con conciliación previa a cualquier nueva recepción.

Dominio y servicios simulados en `custody-isolation.spec.ts`. Reintento entre lotes, fallo previo, confirmación incierta, conflicto con edición local y activos archivados. Cero llamadas a entrega ordinaria, folios, correo, programación o reserva. Pendiente acreditar en fases futuras el comportamiento del importador y eventuales consumidores diferidos. Para revertir retirar la propuesta interna y su contrato sin reproducir operaciones del sistema.

Validación dirigida de fechas, secuencias y aislamiento, 10/10. Functions compiló sin errores de tipos.

## Matriz de aceptación para revisión

| Criterio            | Evidencia incluida en la rama                                                                                                                               | Pendiente de acreditación                                                                              |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| CA-02, CA-10, CA-14 | Clave externa estable, vínculos acreditados, reintento, fallo parcial, conflicto de versión y movimientos en Histórico                                      | Correspondencias reales, saldos, recuperación y conciliación de todas las filas por instancia          |
| CA-04, CA-15        | Vista activa y archivada, destinos tipados independientes del área y Campus, usuario sin áreas y homónimos                                                  | Etiquetas, moneda, jerarquía, equivalencias y excepciones reales                                       |
| CA-05, CA-19        | Ventanas de Modelos, cursor acotado al contexto y revisión compartida con cambios de categoría y fabricante, reserva, selector por ID y pruebas de frontera | Margen DEC-MIG-018, seis saldos, referencias sin clave normalizada y presupuesto de índices y lecturas |
| CA-06               | Historial con fecha cierta, ausente o nula y devolución posterior. La proyección conserva la incorporación independiente                                    | Evidencia de intervalos de origen, sin atribución retroactiva de servicios                             |
| CA-07               | Propuesta pura, sin puertos de escritura ni consumidores operativos y sin acceso desde cliente                                                              | Ensayo de la futura integración bajo autorización independiente                                        |
| CA-08, CA-21        | Perfil vigente, acceso territorial, denegaciones y totales de Activos e Histórico con datos sintéticos                                                      | Control transversal en 3.5, incluidos totales de Campus y Categoría y baja de áreas con historia       |
| CA-20               | Ocho recorridos, versión compartida, cierre documental de salida, condiciones de invitación y revisión técnica                                              | Validación institucional, comunicaciones externas y recuperación ante pérdida de confirmación          |

3.5 conserva la conciliación transversal de áreas, contadores y citas al perder elegibilidad. 3.6 conserva las imágenes individuales. 3.7 debe medir la búsqueda parcial sobre grandes distribuciones, la lectura del historial por bien, los demás selectores y el costo real. Ninguna de estas etapas se inicia. No se infiere viabilidad de la migración por el resultado de las pruebas.

## 3.3.7 · Regresión y entrega para revisión

Cambios en las pruebas de frontera de Firestore, contrato de llamada inicial de Modelos, paginación compartida, repositorios de Categorías y Fabricantes, revisión y lector de agenda, dominio de custodia y especificaciones relacionadas. El cursor se vincula también al par exacto de posición. La administración comprueba la revisión al finalizar. Los cambios de nombre y vigencia de catálogos relacionados invalidan la navegación anterior. La agenda aceptada previa conserva el programador de su último evento de programación. Las fechas incompatibles en las dos partes de una transferencia bloquean la propuesta histórica.

| Comprobación                        | Base | Nuevas | Resultado local |
| ----------------------------------- | ---: | -----: | --------------: |
| Clasificador CAL-010                |    8 |      0 |               8 |
| Trazabilidad y contrato de permisos |    8 |      0 |               8 |
| Angular                             |  234 |      1 |             235 |
| Functions, dominio y unidades       |   87 |     12 |              99 |
| Integración                         |   93 |      4 |              97 |
| Playwright Chromium                 |   41 |      0 |              41 |
| Total                               |  471 |     17 |             488 |

Las nueve suites de emuladores se ejecutan aparte de las unitarias. Se amplió ACT-019 con área física, transferencia a una persona sin cobertura administrativa, devolución e historial. Las repeticiones no se cuentan dos veces. Pruebas realizadas exclusivamente con datos de demostración, Auth, Firestore, Functions y Storage locales. Correo simulado.

Entorno local Windows, Node 22, Java 21. Compilaciones `functions:build` y `build:staging` solo locales, formato, lint de los dos espacios y primitivas visuales, enlaces con base desarrollo, contratos y trazabilidad. Se verificaron 258 criterios obligatorios de los 448 inventariados. Auditoría de ejecución `npm audit --omit=dev --audit-level=high` con salida 0 y seis avisos moderados. Se conservan sin cambios dependencias y workflows.

Incidencias y repetición. Angular detectó el espaciado de «Página N de M» fuera de Modelos y un proceso de Vitest terminó antes del resumen. Tras la corrección pasaron 235/235. La primera integración local fue inválida por haber fijado dos procesos en Vitest sobre un emulador compartido. También se corrigió la colisión de solicitudes de bienes distintos. La ejecución en serie de las nueve suites pasó 96/97. En la primera autorización se superaron 15 s al iniciar dos procesos de Functions. Con ambos iniciados y la denegación anónima comprobada, el mismo caso pasó en 3,03 s con su límite original. Se mantienen por separado los resultados en frío y con procesos iniciados.

En Playwright el arranque de servidores superó los 120 s locales. Se amplió solo esa espera a 480 s en una configuración temporal fuera del repositorio. Se conservaron las aserciones, los tiempos de prueba y el reintento de CI. Se corrigió MOD-064 manteniendo la llamada inicial vacía y MOD-041 pasó al reintentar. La repetición completa pasó los 41 casos en 10,4 minutos sin reintentos. MOD-064 con la muestra pequeña de Chromium local. Primera fila en 7.060 ms (autorización 6.796 ms y listado 136 ms) y repetición en 237 ms (104 y 109 ms). Es un recorrido de navegador con emuladores y procesos locales. No representa el corte de 736, staging ni una garantía de latencia de producción.

CA-19. Mediciones del 22 de diciembre con verificación final de revisión. Mismos parámetros y límites locales de 3.3.1. Se repitió la suite completa de cinco pruebas de repositorio de Modelos. Los costos remotos y los arranques en frío de infraestructura real quedan sin medir.

| Modelos | Páginas | Primera ms | p50 ms | p95 ms | Bytes |
| ------- | ------- | ---------- | ------ | ------ | ----- |
| 499     | 50      | 158.5      | 78.7   | 109.8  | 4175  |
| 500     | 50      | 77.8       | 71.7   | 81.2   | 4175  |
| 501     | 51      | 78.0       | 63.5   | 80.7   | 4175  |
| 736     | 74      | 56.9       | 75.9   | 90.2   | 4175  |
| 736     | 74      | 53.8       | 63.5   | 79.8   | 4175  |
| 737     | 74      | 55.9       | 63.4   | 79.8   | 4175  |
| 1000    | 100     | 54.8       | 67.3   | 80.2   | 4184  |

CA-08 y CA-21. Con 7.000 activos sintéticos en dos áreas se comprobaron primera y última página de la cobertura inicial y el recuento de Histórico. Añadir el segundo conjunto de datos fuera de cobertura mantuvo 3.150 activos visibles. Se acreditaron 350 archivados en la misma cobertura, 6.300 y 700 al conceder ambas áreas, cero al revocarlas y denegación tras desactivar la cuenta. Las seis comprobaciones finales de ese escenario, incluidas las actualizaciones del perfil, tardaron conjuntamente 1.021 ms. Prueba de límites y aislamiento, sin recorrido masivo de todas las fichas ni medición de carga concurrente institucional.

Reversión previa a integrar mediante descarte de la propuesta completa conservando el registro de decisión. Si se integra en el futuro, revisar dependencias y revertir en orden inverso, preservar referencias, comprobantes e historial y bloquear cualquier cliente incompatible con el volumen o los destinos nuevos. No retroceder a una lectura que omita registros. No se ejecutó una reversión.

## Validación complementaria del PR #181

Autorización de Sistemas sobre `ef98953` posterior a la entrega prevista por ADR-009. Incluye pruebas locales adicionales, documentación, integración condicionada y cierre técnico tras verificar ambas ramas. La [decisión institucional](../seguridad.md) conserva el control granular. Seguimiento de 3.5 sin adelantarla. Si un área física cambia de campus durante la revisión, comprobar la vigencia del punto de atención al confirmar y evaluar vincular la revisión al campus observado. En 3.3 se valida el destino vigente en servidor. No se acredita que coincida con la vista previa.

Protocolo sintético de CA-08, CA-19, CA-20 y CA-21. Dos ejecuciones independientes de `scripts/validate-scale-3-3.mjs` contra Firestore local vacío en demo-inventario-tup. A con 1.500 modelos y 10.000 activos distribuidos. B con 2.000 modelos y 15.000 activos concentrados. Comparar IDs y orden con una lista esperada independiente, medir páginas completas, totales, contadores y búsqueda sin acortar el recorrido, incluida la caché de 8.000 filas. Probar selección, alta, edición, custodia, historia y revocación con perfiles ficticios. Mantener el presupuesto local de Modelos. Para Activos registrar latencia y memoria sin convertirlas en un compromiso de producción. Detener la integración ante fallos de integridad, acceso o funcionalidad.

### Método reproducible y alcance

Desde la raíz del proyecto con Node 22, Java 25 para Firebase CLI 16 (Java 21 para reproducir el corte original con CLI 15) y las dependencias del lockfile, compilar localmente con `npm run functions:build`. Ejecutar por separado en una máquina de pruebas con el emulador de Firestore libre y sin datos. Cada invocación se niega a escribir fuera del proyecto de demostración, en un host distinto del local o en una base con colecciones.

```powershell
node node_modules/firebase-tools/lib/bin/firebase.js emulators:exec --only firestore --project demo-inventario-tup "node scripts/validate-scale-3-3.mjs A"
node node_modules/firebase-tools/lib/bin/firebase.js emulators:exec --only firestore --project demo-inventario-tup "node scripts/validate-scale-3-3.mjs B"
```

Se ejercitan las funciones compiladas y los manejadores callable en el proceso local, con perfiles canónicos ficticios en Firestore y contexto de sesión sintético. Las pruebas de transporte y autenticación se mantienen en las suites habituales. Se construyen directamente registros de prueba del sistema y se reserva el último para una creación ordinaria. No se usa adaptador de origen ni se lleva a cabo una simulación de importación.

### Resultado de la ampliación del 22 de diciembre de 2026

Ambas ejecuciones terminaron con código 0. Los archivados están incluidos en el total. Las cinco cifras de distribución incluyen las dos vistas. La memoria es el máximo residente del proceso Node de validación, incluidas sus estructuras de prueba. No suma Java ni mide necesidades de Functions. Los segundos incluyen preparación y comprobaciones, sin el arranque del emulador.

| Caso | Modelos | Bienes | Disponibles | Asignados | Archivados | Distribución por área            | Pico MiB | Segundos |
| ---- | ------: | -----: | ----------: | --------: | ---------: | -------------------------------- | -------: | -------: |
| A    |    1500 |  10000 |        6000 |      3000 |       1000 | 2000 / 2000 / 2000 / 2000 / 2000 |    169,2 |    318,2 |
| B    |    2000 |  15000 |        9000 |      4500 |       1500 | 12000 / 750 / 750 / 750 / 750    |    252,6 |    696,2 |

Se comparó la secuencia completa de IDs con el orden esperado, incluidos homónimos de Modelos, tamaño de página, cursor final y total de cada vista de inventario. Diez modelos por página y 25 bienes por página. Cero duplicados u omisiones. Las respuestas corresponden al dominio local. Primera, mediana y p95 por página en milisegundos. Los segundos son el tiempo del recorrido. Bytes máximos de la respuesta JSON.

| Vista     | Caso | Registros | Páginas | Primera | Mediana |    p95 | Segundos | Bytes |
| --------- | ---- | --------: | ------: | ------: | ------: | -----: | -------: | ----: |
| Modelos   | A    |      1500 |     150 |   435,2 |    90,9 |  121,9 |     13,7 |  3886 |
| Modelos   | B    |      2000 |     200 |   661,3 |    95,2 |  136,9 |     20,3 |  3886 |
| Activos   | A    |      9000 |     360 |   775,7 |   727,6 |  882,7 |      262 |  6898 |
| Activos   | B    |     13500 |     540 |  1235,1 |  1110,4 | 1318,9 |    598,3 |  6899 |
| Histórico | A    |      1000 |      40 |   390,9 |   464,6 |  633,5 |     18,8 |  6373 |
| Histórico | B    |      1500 |      60 |  1116,1 |   821,1 | 1191,1 |     50,4 |  6373 |

El p95 de Modelos y el tamaño de página quedaron dentro de 500 ms y 64 KiB. No se acreditan latencias, costos ni capacidad de infraestructura remota. La consulta sin filtro de Activos recalcula agregados por estado y cobertura en cada página. Revisar ese trabajo en 3.7.

### Búsqueda, caché y cobertura

Se contaron las filas proyectadas de Activos que el SDK entregó a la búsqueda, con y sin acento para evitar reutilizar la página final. Se anotaron por separado los documentos de Modelos devueltos por lecturas agrupadas en la repetición, incluidas referencias que pueden repetirse al presentar las filas. No son lecturas facturadas ni operaciones de índice. Global 1 y global 2 usan la misma consulta administrativa. Entre ambas se consultan Histórico y el perfil limitado. Todos los tiempos en ms.

| Caso | Filas 1 | Área 1 | Filas 2 | Área 2 | Referencias 2 | Global 1 | Global 2 |
| ---- | ------: | -----: | ------: | -----: | ------------: | -------: | -------: |
| A    |    1800 |  786,9 |       0 |  150,2 |          1352 |   1317,6 |   1092,1 |
| B    |   10800 | 1188,4 |   10800 |  804,1 |          1811 |   1280,4 |   1113,5 |

La caché de búsqueda retiene hasta 8.000 filas acumuladas, 128 segmentos y 60 s por instancia. La de página es independiente. En A se reutilizaron las 1.800 filas del área al repetir. En B la concentración de 10.800 activos en una sola área rebasó el límite de un segmento y la segunda búsqueda volvió a proyectarlos todos. Las dos búsquedas obtuvieron los mismos resultados esperados. Los totales globales y por área coincidieron también al alternar identidades y al buscar registros archivados y custodios. Una placa ajena produjo cero resultados y la ficha fue rechazada. Retirar cobertura devolvió cero. Desactivar al operador denegó el acceso.

### Selectores, contadores y movimientos

Se buscó el último modelo en el alta. La edición recuperó ese ID fuera de la primera página y seleccionó el penúltimo. Se cambió de área, campus y categoría, repitiendo el comando de edición. Se verificaron los contadores antes del alta, después del alta, después del cambio y tras devolver. La duración de selección incluye escrituras y verificaciones. La última columna incluye pruebas negativas y consulta del historial.

| Caso | Pasos alta | Pasos edición | Selección y cambios en s | Contadores Campus | Contadores Categoría | Custodia en ms |
| ---- | ---------: | ------------: | -----------------------: | ----------------- | -------------------- | -------------: |
| A    |         30 |            30 |                      9,5 | 6000 / 4000       | 5001 / 4999          |         1327,2 |
| B    |         40 |            40 |                       12 | 13500 / 1500      | 7501 / 7499          |         1193,1 |

Cuatro operaciones por caso y tres vínculos históricos. Entrega a persona activa sin áreas, transferencia a área física, transferencia a persona y devolución. Se rechazaron operaciones sin cobertura de la adscripción, el destino y la salida. Los reintentos no duplicaron hechos ni modificaron los saldos.

El máximo probado es 2.000 modelos y 15.000 bienes sintéticos. No fija un máximo de diseño ni la reserva institucional. Persisten los límites de Categorías, Fabricantes, Usuarios y Áreas de 500 y de Campus de 100. Los formularios de Modelos también consultan padres con centinela en 501. En 3.7 evaluar búsquedas por tramos de 50, relecturas y agregados. En 3.5 revisar totales transversales y el campus observado durante una transferencia. Ninguna de estas actuaciones se ejecuta en esta validación.

### Dependencias y reservas

`npm audit --omit=dev --audit-level=high` terminó con código 0, seis avisos moderados y ninguno alto ni crítico. `npm audit --audit-level=high` sobre el árbol completo terminó con código 1, 34 avisos, 28 moderados, cuatro altos y dos críticos. Los dos críticos corresponden a Vite y @angular/build. Los cuatro altos corresponden a minimatch, parse5, tar y ws en el árbol completo. No extrapolar esa severidad al árbol de ejecución. Correcciones reservadas para 3.4. Se mantienen AUD-DAT-001, AUD-MIG-002 y AUD-MIG-003 abiertos a la espera de acreditación de origen.
