# 4.5 · Modelos · Cierre oficial del 29 de diciembre de 2026

**Estado final.** Se incorporaron 732 modelos nuevos y sus 732 reservas en staging. El saldo verificado es de 736 parejas. El ajuste posterior del total se documenta en [MOD-067](../modulo-modelos-activos/pruebas.md#mod-067--totales-y-continuidad-del-listado). Se agotó la autorización puntual y CA-12 integral continúa pendiente. Los apartados iniciales conservan la secuencia histórica.

En la primera intervención del 29 de diciembre de 2026 Sistemas autorizó exclusivamente la lectura mínima del corte local, el ensayo aislado y el cotejo de solo lectura de Modelos en staging. La excepción temporal de CA-12 y CA-19 cubre únicamente ese ensayo y cotejo. Expira al entregar esta revisión. Ambos controles siguen abiertos para cualquier carga. Ninguna excepción anterior es reutilizable.

Base de desarrollo `1a9d5602`, integrada en main `c5189ecd`. El laboratorio sin credenciales y el canal de lectura se mantienen separados. Quedan fuera las altas reales, el acceso por la aplicación, las fotografías y la publicación de 4.5.

## Primer ensayo conservado como referencia

- El corte custodiado se verificó antes y después de procesar por flujo la proyección SQL, sin ejecutarla. Se conservaron 883 ID de modelo. Las 147 bajas no tienen bienes vigentes. Hay 736 modelos vigentes, incluidos 20 sin uso. Los 5.070 bienes se componen de 3.440 activos y 1.630 archivados. Las 89 referencias eliminadas están separadas.
- Se reutilizaron las decisiones de Categorías y Fabricantes. Las cinco categorías consolidadas apuntan a un mismo ID de Computadora. Se contrastaron nombres, ID y vigencia con la proyección de destino obtenida por cuatro GET a una misma hora de lectura. Hay 117 categorías, 131 fabricantes y cuatro modelos de prueba con sus cuatro reservas. No se usó el inicio de sesión de la aplicación.
- En 715 filas se pudo calcular una identidad. Son 705 claves distintas. Diez pares retienen 20 filas por 54 bienes. Otras 21 carecen de fabricante resuelto y siete, aun con clave, requieren dictamen. En total hay 48 filas con 741 bienes pendientes. Las 688 propuestas sin conflicto cubren 4.329 bienes y no reutilizan ninguna ficha existente. La proyección suma 692 modelos. La repetición local reconoció las 688 propuestas sin nuevas altas.
- La matriz por ID, las evidencias, las decisiones individuales, la hora de cotejo y la propuesta sin ejecutar se conservan fuera del repositorio. Se prohíbe reutilizar identificadores simulados como reservas reales.

## Comprobaciones reproducibles

Tras compilar Functions, ejecutar `node --test scripts/migracion/pruebas-modelos.mjs`. Pasaron 18 casos sintéticos. El [adaptador](../../scripts/migracion/modelos.mjs) usa la validación canónica con un repositorio inerte y proyecta la repetición en memoria. No tiene cliente remoto, aplicación ni reanudación de carga.

Se reutilizó la ejecución del mismo árbol de Áreas con 119 casos de emuladores, incluido CA-19 en 499, 500, 501, 736, 737 y 1.000, competencia por clave, revisión, revocación y selección por ID. En una instancia local adicional se comprobaron todos los ID y el orden de ambos recorridos a 692, 736, 740 y 1.000. Para 692 fueron 70 páginas, dos filas finales y 192 posteriores a la 500 en ambas rutas. Se probaron filtros normalizados, tramos vacíos, cursores inválidos y de otro alcance, selección externa a página e inactivos. Administración ordena por nombre normalizado e ID. El selector ordena por nombre visible e ID. La evidencia de laboratorio no acredita tiempos, cuotas ni capacidad remota.

## R2 · Saldo previo al dictamen individual

Sistemas aprobó once decisiones y renovó la excepción únicamente para lectura mínima, cotejo con la copia validada y ensayo aislado. La huella del corte coincidió antes y después. Se conservaron el primer expediente y las 688 propuestas iniciales. Se comprobó la relación de cada bien en origen. Los 48 modelos retenidos se analizaron por separado y sus 741 bienes se distribuyeron en 460 correspondencias, 279 excepciones históricas y dos pendientes. La revisión adicional no abrió la aplicación ni consultó Firebase de nuevo.

| Alcance               | Resultado                                                                                                                                                                                                                                                                                                                                           |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 883 modelos           | 736 vigentes y 147 bajas preservadas                                                                                                                                                                                                                                                                                                                |
| 20 sin uso            | 16 propuestos activos ya incluidos, dos alias y dos marcadores sin alta                                                                                                                                                                                                                                                                             |
| 44 altas adicionales  | Nueve fichas por coincidencias documentadas, dos productos distintos con código interno, 18 con fabricante sin acreditar, tres descriptivas de las ocho placas, diez por desglose y dos reclasificaciones                                                                                                                                           |
| Bienes                | 4.789 con vínculo de modelo, 279 excepciones históricas y dos sin resolver. Cobertura 100 % y correspondencia 94,46 %                                                                                                                                                                                                                               |
| Destino de referencia | Cuatro fichas de prueba y cuatro reservas protegidas. Ninguna coincidencia institucional. Con 732 propuestas, saldo proyectado de 736 y margen de 264                                                                                                                                                                                               |
| Ensayo local          | 732 reservas únicas. Repetición sin altas adicionales. Se conservan los dos tipos de identidad. El emulador sintético recorrió 736 ID en cada ruta, 74 páginas, seis filas finales y 236 ID posteriores al 500. Comprobó ocho bloques, búsquedas, selección por ID, cursores, inactivos y duplicados. El recorrido previo hasta 1.000 sigue vigente |

Los marcadores heterogéneos se desglosan exclusivamente por ID de bien. Una ficha de origen puede tener varios destinos o mezclar referencias válidas y excepciones. El porcentaje mide solo la correspondencia de modelo. No acredita aptitud de migración integral. Las decisiones, nombres, placas, mapas, código auxiliar de conciliación y huellas del lote quedan en el expediente privado externo.

## Dictamen final y controles de incorporación del 29 de diciembre

Sistemas autorizó la preparación y la incorporación sujeta a controles. Las once decisiones continúan vigentes. Se conservaron los nueve archivos del expediente R2. La exclusión de un bien de prueba no afecta otras referencias vigentes. La ficha de prueba sin producto acreditado queda trazada. Otro bien mantiene el modelo, la descripción y la nota originales aun cuando la variante discrepa. La equivalencia de otro bien del mismo modelo no se extiende al primero.

| Resultado de la conciliación          | Sin archivar | Archivados | Total |
| ------------------------------------- | -----------: | ---------: | ----: |
| Correspondencia de modelo             |        3.438 |      1.351 | 4.789 |
| Excepción histórica                   |            0 |        279 |   279 |
| Origen conservado sin asignar destino |            1 |          0 |     1 |
| Prueba excluida con trazabilidad      |            1 |          0 |     1 |
| Total                                 |        3.440 |      1.630 | 5.070 |

Quedan 5.069 bienes institucionales contabilizados. Los dictámenes no modifican las 732 parejas propuestas ni su huella. Hay 604 identidades por número y 128 por nombre. Se validaron 116 categorías y 116 fabricantes de referencia. En la consulta de solo lectura del destino coinciden los cuatro modelos y las cuatro reservas, 117 categorías y 131 fabricantes. La proyección continúa en 736 con margen de 264.

### Reserva exclusiva y resultado de controles

- CA-12. La excepción propuesta aplaza exclusivamente la acreditación integral para este lote. La copia cifrada personal del alcance de Firestore se verificó al descifrar. En emulador vacío se restauraron ocho documentos y las proyecciones mínimas de los 248 padres. Se compararon todos los campos respaldados. Mantener pendiente la recuperación integral y renovar la copia si cambia el destino.
- Ensayo de incorporación. Pasaron 23 pruebas locales. El [planificador](../../scripts/migracion/bloques-modelos.mjs) recompone las parejas desde el validador, prepara bloques de hasta cien y admite solo cortes exactos. En emulador se aplicaron ocho bloques atómicos con precondiciones. Se perdió deliberadamente la respuesta del segundo, se reconcilió y se reanudó tras 200 por recibos externos. Se reconocieron las 732 altas sin duplicar. Se rechazaron colisión y retorno con versión incorrecta. La reversión en orden inverso dejó la misma huella inicial y conservó las 256 versiones restauradas. El ensayo no habilita transporte de escritura a staging.
- Recorrido de la proyección real en un segundo emulador. Administración y selector devolvieron cada uno los 736 ID esperados en orden, 74 páginas, 236 posteriores al 500 y seis en la última página. Pasaron búsqueda por nombre, categoría y número, ausencia de resultados, selección del último ID fuera de página, repetición inicial y rechazo de cursores de otro contexto. Se verificó nuevamente la reversión.
- CA-19. La [revisión de staging del 10 de diciembre](../modulo-mantenimiento/pruebas.md) seguía activa en el primer cotejo. La versión histórica de listado, probada localmente con datos sintéticos, admite 500 y rechaza 501 y 736. El Hosting observado es del 18 de diciembre. La paginación y los selectores llegaron al código el 21. No se exceptúa la visibilidad del catálogo. Únicamente se propone diferir la medición a saldo completo a la ventana posterior a verificar compatibilidad.
- CA-18/23/24. Se contrastaron proyecto, identidad, base, reglas, referencias y metadatos de automatizaciones. Siguen exigibles exclusividad, control de automatizaciones externas, autorización del alcance, evidencia de retorno y protección de toda información ajena. Sin saneamiento, transición ni ampliación de permisos. El detalle de fechas, presupuesto, respaldo y huellas está en el expediente privado.

### Detención inicial

La falta de compatibilidad impidió abrir la primera ventana propuesta. Se conservaron el lote, el respaldo y el informe condicionado sin escrituras. Sistemas autorizó posteriormente el despliegue acotado, la renovación de huella, el presupuesto propio y la ventana relativa tras comprobar la versión publicada.

## Intervención puntual de compatibilidad autorizada

Sistemas autoriza el despliegue limitado en inventario-stg para desbloquear el catálogo. Se toma como base la versión de Hosting del 18 de diciembre, se incorporan los cambios de paginación del 21 y las protecciones posteriores de cursores y lecturas acotadas integradas en main. No se propagan funciones nuevas, módulos ajenos, cambios de fotos ni cambios de agenda. Se conserva la configuración del servicio, el alias, la autorización canónica y el mínimo cero. Los dos índices ascendentes de campo simple se comprobaron en destino. No se publican índices.

El alcance de Functions incluye listAssetModels, getInventoryAssetCreateCatalogs y updateInventoryAssetStatus para las tres lecturas. createAssetModel elimina el límite del alta. Esta última, updateAssetModel, setAssetModelStatus y deleteAssetModel invalidan la revisión cuando se modifica el catálogo mediante la aplicación. La publicación de una función no ejecuta la mutación. El plan de retorno privado fija las generaciones anteriores y bloquea el regreso al listado limitado si el saldo excede 500.

El consentimiento condicionado conserva el contenido de R2 y fija 60 minutos desde la comprobación satisfactoria del despliegue, con un máximo de 0,02 USD en operaciones de Firestore. La reserva CA-12 integral sigue abierta. Verificar el conjunto ejecutable renovado, la copia, el saldo, los accesos y las dependencias antes de ejecutar. El conjunto exacto quedó registrado en el expediente privado con las versiones anteriores y el procedimiento de retorno.

## Resultado y aceptación institucional

El 29 de diciembre de 2026, la base de Hosting dad6911 se actualizó solo con el alcance paginado de b56f038 y los ajustes relacionados de la versión estable c5189ecd. El servidor usa el bloqueo de cursores por consulta, perfil, clave y revisión. Hosting d21666ec9b5cf732 se publicó a las 17:06:43 de Cancún. Los 37 archivos servidos y las dos reservas de Firebase se contrastaron por hash. Se conservaron los encabezados, las reescrituras, los índices y la configuración de ejecución. Las otras 43 funciones conservaron sus huellas.

| Función de staging              | Revisión activa                           |
| ------------------------------- | ----------------------------------------- |
| createAssetModel                | createassetmodel-00003-kaj                |
| updateAssetModel                | updateassetmodel-00005-gof                |
| setAssetModelStatus             | setassetmodelstatus-00004-jex             |
| deleteAssetModel                | deleteassetmodel-00009-gug                |
| getInventoryAssetCreateCatalogs | getinventoryassetcreatecatalogs-00003-jij |
| updateInventoryAssetStatus      | updateinventoryassetstatus-00005-vir      |
| listAssetModels                 | listassetmodels-00010-gos                 |

La primera prueba del paginador detectó un doble espacio en el recuento. Se incluyó la plantilla accesible corregida de main con su prueba y se repitieron controles. Pasaron normalización visual, 37 pruebas Angular, seis de servidor y cuatro de emulador que incluyen el umbral 501, selección y crecimiento a 1.000. Las tres rutas de lectura rechazaron solicitudes sin autenticar con 401. En sesión institucional se verificaron las cuatro fichas originales y el filtro por número.

- **Ventana y excepción.** Intervalo autorizado de 17:07:57 a 18:07:57 de Cancún. Finalización anticipada a las 17:13:49. CA-12 integral permanece como reserva. El ensayo de recuperación de alcance incluyó restauración descifrada y reversión sobre la misma huella. Se comprobó CA-19 para el lote. Los controles de aislamiento, protección y retorno de CA-18, CA-23 y CA-24 se mantienen, sin declarar una transición a producción. El presupuesto operativo específico de 0,02 USD no se transfiere.
- **Incorporación.** Ocho transacciones con relectura de referencias y versiones, precondición de ausencia, acuse por pareja y conciliación antes de continuar. Se crearon 732 modelos y 732 reservas con cero resultados inciertos. No se creó un contador de Modelos. La revisión seguía ausente y no había cursor de continuación para las cuatro fichas previas. Se descartó la consulta previa y se volvió a abrir después de cargar.
- **Verificación.** Con 736 modelos y 736 reservas, la repetición reconoció los 732 vínculos sin altas ni conflictos. La lectura final verificó todas las versiones y mantuvo las cuatro parejas y los padres. La tabla y el selector de Activos mostraron 736 combinaciones únicas en 74 páginas de diez y seis en la última. Se verificaron los 236 posteriores al 500, selección y cancelación sin guardar, filtros por nombre, categoría, fabricante y número, recarga y reingreso.
- **Efectos.** Se compararon huellas de 26 colecciones, sin diferencias de negocio o permisos. Se observaron actualizaciones automáticas del último acceso de la sesión de consulta. Los registros de solicitudes no mostraron actividad de emisión, avisos, folios ni mantenimiento. Sin intervención de Storage, migración de bienes, cambios de Snipe-IT, producción o publicación en GitHub.

Coordinación de Sistemas condicionó el cierre a los controles anteriores. Se cumplen para el alcance de 4.5 y se formaliza su cierre oficial. La autorización queda consumida. El informe, métricas, recibos, generador del paquete, respaldo y matriz se preservan fuera de Git. No se inicia 4.6.
