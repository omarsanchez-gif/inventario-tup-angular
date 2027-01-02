# 4.8-C · Incorporación privada en revisión

## MOD-073 · Límites

Sistemas ratificó la incorporación privada de 3.352 registros en 27 unidades (125 como máximo) con huella, saldo, código y ventana exclusiva. De los 3.440 bienes sin archivar, retener aparte 29 decisiones, dos correcciones y 56 excepciones territoriales. Conservar una exclusión y dejar fuera los 1.630 archivados. El expediente local conserva las correspondencias de asignación. Ninguna entrega, fotografía individual, aviso, folio, mantenimiento, autorización o movimiento deriva de esta operación. Snipe-IT sigue como fuente operativa. CA-12 integral permanece pendiente.

## Cierre condicionado del 2 de enero de 2027

La versión técnica se integró por los [PR 225](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/225) y [226](https://github.com/omarsanchez-gif/inventario-tup-angular/pull/226), con validación sobre [desarrollo](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/53330961887) y [main](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/53333483243). La comprobación de [componentes](../integraciones.md) y marcas de las 29 áreas precedió al lote.

Se verificó cada unidad tras su confirmación. La lectura completa acreditó una reserva única por ficha, relaciones válidas, saldos de revisión por campus y categoría, preservación de los valores desconocidos y ceros, y conservación de los registros anteriores. El control quedó verificado con cero altas y cero cambios en la repetición. No se detectaron efectos en los procesos administrativos controlados.

La [validación de Activos](../modulo-activos/pruebas.md) distingue el recorrido automático de la matriz privada de la inspección de la aplicación ordinaria. La copia cifrada, las autorizaciones, las huellas de datos, las lecturas, los importes y los comprobantes de las unidades quedan fuera de Git. El retorno específico se comprobó en emulador. La excepción terminó con el lote. Quedan pendientes los casos apartados y la recuperación integral. Este cierre mantiene bloqueada la etapa 4.9.

## Contrato y aislamiento

En la base predeterminada de staging, reservar el documento privado `revision_inventario/activos` con huella del plan, siguiente unidad y estado (cargando o verificado). Sus subcolecciones exclusivas son `fichas`, `reservas`, `saldosCampus` y `saldosCategorias`. La ficha conserva la proyección de A y B, ID determinista, referencia y huella de origen, referencias de catálogo y territorio, fechas y precio anulables, clase de asignación y operativo falso. No materializar una custodia. Reserva por SHA-256 de la placa normalizada. Contadores de revisión con saldo inicial operativo y acumulado. Conservar sin cambios los contadores operativos y la serie. No sumar ambos saldos dos veces.

La separación física evita consultas ordinarias incluso durante una interrupción. Reglas de denegación por defecto. Sin ruta Angular, URL de imagen individual, consulta de colección común ni alta en los índices operativos. La revisión privada se obtiene por lectura independiente del destino y matriz fuera de Git para Sistemas. La ficha, la búsqueda, las miniaturas y los procesos operativos solo leen el inventario operativo. El alta normal lee en la misma transacción el control y la reserva privada, se detiene durante la carga y protege las placas después del cotejo. El estado verificado no publica las fichas. La transición a operación requiere otro mandato.

## Procedimiento

1. Verificar cortes, huellas, índices, referencias, exclusividad y ausencia de automatizaciones. Respaldar el alcance cifrado y restaurar independientemente en emulador. Rechazar cualquier divergencia. Preservar el expediente y las aprobaciones fuera de Git.
2. Validar las marcas de área. Completar solo ausencias mediante máscara y precondición de revisión. No reemplazar una marca previa ni intervenir ante tipo anómalo. Para retorno autorizado, comprobar revisión posterior y quitar únicamente el campo incorporado. Las altas de áreas lo inicializan en la creación.
3. Tras compatibilidad y ratificación exacta, iniciar solo si el espacio está vacío. Comprobar por transacción el precedente, referencias y reservas. Crear sin sobrescribir, avanzar saldos y posición atómicamente. Una respuesta ambigua requiere cotejo íntegro antes de reanudar. Registrar cada intento en privado. Detenerse ante conflicto, pérdida de exclusividad, presupuesto o vencimiento.
4. Leer independientemente cada unidad y el saldo global, contrastar huellas, segunda simulación, referencias, totales, ámbito y ausencia de efectos. Solo entonces marcar verificado. Inspeccionar por separado el catálogo operativo y la matriz generada desde la lectura de revisión.
5. Para retorno bajo nueva autorización, congelar accesos, contrastar versiones y huellas, deshacer en orden inverso únicamente documentos creados y restaurar saldos de revisión, retirar control al final. Detener ante cambio ajeno. No ejecutar borrado general.

## Compatibilidad

Mantener la consulta global, seis filtros, diez filas y 30 segundos. Volver a autorizar perfil y cobertura en cada lectura. Invalidar por cambios de área y ficha, también en traslado, estado, asignación, devolución y fotografía. Releer etiquetas de categoría y fabricante aun cuando otro servicio no publique revisión colectiva. No compartir resultados entre identidades. Probar con una sola instancia de Vitest por suite de integración, sin solapar limpiezas del mismo emulador. El cierre requiere evidencias de CI, versión desplegada, lectura de retorno y reservas pendientes.
