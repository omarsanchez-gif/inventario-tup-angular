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
