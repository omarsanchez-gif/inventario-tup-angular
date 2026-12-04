# Activos individuales

Borrador para revisión institucional del 4 de diciembre de 2026. El alcance confirmado es la administración del inventario por área y la conservación de los estados de los activos de Snipe-IT. Cada usuario consulta los bienes de una o varias áreas autorizadas. El diseño de la migración y las equivalencias concretas quedan pendientes de validación.

## Qué representa un activo

Cada bien físico tendrá una identidad propia y una referencia a su Modelo. Dos equipos del mismo modelo pueden pertenecer a áreas distintas. El modelo aporta categoría, fabricante e imagen. Se propone registrar la etiqueta patrimonial separada de la serie del fabricante y del ID externo de Snipe-IT. Deben acordarse la unicidad de la etiqueta, el tratamiento de bienes sin etiqueta y la obligatoriedad de la serie.

Para el inventario operativo se propone **una sola área de adscripción vigente por activo**. El Campus se obtiene del Área seleccionada. Por ejemplo, un proyector de Biblioteca marcado «Asignado» sigue siendo visible para los usuarios con acceso a Biblioteca. El estado describe el bien y el área determina quién puede consultarlo. [Modelo de Áreas](../modulo-areas/spec.md)

## Quién ve qué

| Situación del usuario ordinario                                       | Resultado esperado                                                                                                    |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Tiene permiso de consulta de Activos y cobertura en Biblioteca        | Puede consultar los activos de Biblioteca.                                                                            |
| Tiene permiso de consulta y cobertura en Biblioteca y Laboratorio     | Ve los activos de ambas áreas, sin duplicados. Puede filtrar por cualquiera de las dos.                               |
| Tiene permiso de consulta y todavía carece de áreas asignadas         | La lista está vacía y la interfaz explica que necesita una asignación.                                                |
| Tiene áreas asignadas, pero carece del permiso de consulta de Activos | El módulo y sus datos quedan fuera de su acceso. Administrar el catálogo de Áreas por sí solo tampoco concede acceso. |

El servidor comprobará en cada operación el perfil activo, la acción autorizada y las áreas efectivas del usuario. Aplicará ese alcance antes de buscar, contar o paginar, y también al abrir un detalle por ID. Cualquier futura descarga o exportación de activos aplicará el mismo criterio. Una consulta directa fuera de alcance debe dar una respuesta que preserve la confidencialidad de la existencia del bien. Tras retirar un área, la siguiente consulta reflejará el cambio y la interfaz descartará datos anteriores al detectar la revocación.

Se propone empezar con **asignaciones explícitas de usuario a área**. Una misma área podrá corresponder a varios usuarios. Si la institución adopta cobertura por Coordinación, deberá aprobar cómo se combinan herencia y excepciones. En ambos modelos la consulta usa el conjunto efectivo de áreas. La consulta y la edición requieren permisos distintos. Los cambios de estado se autorizan sobre el área vigente del bien en el servidor. [Permisos modulares vigentes](../patrones/permisos-modulares.md) · [Alcance de Usuarios](../modulo-usuarios/spec.md)

## Estados que se conservarán

Snipe-IT permite nombrar las etiquetas de estado y clasificarlas como `deployable`, `undeployable`, `pending` o `archived`. «Asignado» puede ser el nombre de una etiqueta personalizada o la traducción que ve el usuario del estado calculado `Deployed` cuando se asigna un equipo utilizable. Un mismo equipo puede conservar su etiqueta y aparecer como asignado. [Estados de activos en Snipe-IT](https://snipe-it.readme.io/docs/overview#status-labels)

- **Etiqueta del bien.** Conservar la etiqueta original, su tipo y su identificador en la instancia de origen cuando esté disponible. Esto incluye «Utilizable», «No utilizable» y cualquier etiqueta institucional. Dos etiquetas del mismo tipo conservan sus nombres y se pueden distinguir al consultar y filtrar.
- **Indicación de asignación.** Si la fuente confirma el estado calculado, conservarlo junto a la etiqueta y mostrar «Asignado» cuando corresponda. Si «Asignado» es una etiqueta personalizada, conservar su nombre. La evidencia de asignación se valida por separado. Si la extracción omite el dato, registrarlo como desconocido. La asignación se describe en la ficha con información del bien, sin requerir datos personales ni operaciones de préstamo.
- **Uso después de la carga.** Mostrar el estado en el listado y en la ficha. Un usuario autorizado podrá filtrar dentro de sus áreas. Para mantener el inventario al día, se propone permitir la actualización administrativa del estado con registro del valor anterior, el nuevo, la fecha y el autor. La referencia importada se conserva para distinguir el valor de origen del vigente. Los cambios de estado conservan la adscripción y los permisos del bien. [Patrón de autorización](../patrones/permisos-modulares.md)

## Cómo recibir activos sin ubicación

La guía de importación de Snipe-IT admite que tanto `Location` como `Default Location` estén vacíos. La segunda indica dónde se guarda el activo cuando está disponible. El destino de una entrega se registra por separado. Por sí solo, ninguno de estos campos acredita el área de adscripción institucional. Queda por verificar qué campos expone la versión instalada, cuáles se completaron en la institución y si existe un campo personalizado fiable. [Documentación oficial de Snipe-IT](https://snipe-it.readme.io/docs/importing-assets)

| Momento                                    | Regla propuesta para el área                                                                                                                | Quién puede usar el registro                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Recepción del lote                         | Se admite un área vacía, desconocida o ambigua. Se conserva el valor de origen y el motivo.                                                 | Solo el personal autorizado para revisar la migración.                                                        |
| Clasificación, incluso después de la carga | Se asigna el área mediante una equivalencia aprobada o una resolución documentada. Mientras falte información, la fila sigue pendiente.     | El revisor puede corregir y justificar la asignación. El inventario ordinario y sus totales excluyen la fila. |
| Incorporación al inventario                | Se validan de nuevo área y Campus activos, modelo e identidad. El área es obligatoria para toda incorporación, tanto manual como importada. | Desde ese momento rige la cobertura territorial del activo.                                                   |

Así se puede terminar de clasificar después de cargar un archivo. La validación se aplica a cada alta desde el primer día. Un equipo recibido con la etiqueta «No utilizable» y sin área conserva esa etiqueta mientras espera clasificación. Cuando se resuelve el área, pasa al inventario con su estado original. Lo mismo ocurre con la etiqueta «Pendiente» si existe en Snipe-IT. El motivo de revisión se registra aparte.

### Procedimiento propuesto

1. **Perfilar la fuente.** Con una muestra anonimizada y autorizada, verificar ID externo, etiqueta patrimonial, modelo, ubicaciones, jerarquía de Campus y posibles campos personalizados. Obtener el catálogo de etiquetas de estado con sus tipos y comparar ejemplos de bienes asignados y disponibles. Documentar qué campo permite identificar cada caso en la versión instalada. Distinguir columna ausente, valor vacío y valor sin equivalencia.
2. **Aprobar equivalencias.** Vincular cada ubicación de origen admitida con un Área concreta por identificador y verificar su Campus. Si «Laboratorio» existe en dos Campus, el nombre solo es ambiguo. Un Campus sin Área, una entrega a una persona, una contradicción entre campos o una equivalencia hacia un Área inactiva requieren revisión. No se deduce el área del usuario que carga el archivo. [Identidad de Áreas por Campus](../decisiones/ADR-008-integridad-areas-campus.md)
3. **Simular y conciliar el lote.** La herramienta de migración será independiente y leerá Snipe-IT con credenciales de solo lectura en backend. El ensayo producirá un informe por motivo, sin crear activos operativos. Usar el par instancia de origen e ID de activo para reconocer reintentos. Ante un choque de etiquetas con otro ID o con un alta manual, exigir resolución. Conservar cualquier corrección humana en una segunda carga. [Integración prevista](../integraciones.md#snipe-it)
4. **Registrar cada incorporación.** Guardar lote, referencia externa, equivalencia o decisión manual, responsable y fecha. Preservar el valor original si la etiqueta falta, es ambigua o se desconoce su tipo, y clasificar la fila como pendiente hasta resolver la equivalencia. La incorporación, las referencias y los contadores deben quedar consistentes aunque se interrumpa o repita el proceso. Solo las incorporaciones efectivas impactan los totales de Campus y Categoría. Antes de la primera, ampliar las comprobaciones de referencias de los catálogos.
5. **Cerrar con cifras verificables.** Cada fila tendrá un resultado único en el informe de incorporadas, pendientes con motivo o excluidas con justificación. Los errores sin resolver siguen pendientes. El 100 % de las filas debe estar explicado y el 100 % de los bienes operativos debe tener un área válida. Conciliar además cuántos bienes de cada etiqueta y condición de asignación se recibieron y cuántos quedaron en cada resultado. Se recomienda cerrar la migración con cero pendientes. Una apertura parcial requeriría aceptar expresamente el saldo con un responsable y fecha de resolución.

## Consulta y rendimiento

Se conservará el diseño que ya se usa en los catálogos para tabla, filtros, paginación y diálogos. Con un volumen estimado de 3 500 bienes, la primera apertura pedirá únicamente una página de los activos autorizados. Los totales del listado se calcularán con ese mismo alcance. Los contadores institucionales de Campus y Categoría tienen otra audiencia y habrá que decidir quién puede verlos cuando empiecen a contener cifras reales.

La validación propuesta usa datos sintéticos de volumen comparable y mínimo de instancias en cero. Medirá desde abrir Activos hasta ver la primera fila, en arranque en frío confirmado y en repetición, con usuarios de una y varias áreas. Las mediciones de Áreas sirven como referencia de método. La latencia de Activos se establecerá con su propio listado. [Medición de Áreas en staging](../modulo-areas/pruebas.md#publicación-y-mediciones-en-staging)

## Decisiones que requieren validación institucional

1. ¿Qué etiquetas y tipos están configurados en la instalación institucional y cómo aparece «Asignado» en una muestra anonimizada? ¿Qué permisos permitirán actualizar los estados después de la carga?
2. ¿Se empiezan a asignar áreas directamente a cada usuario o se necesita herencia por Coordinación desde la primera versión? ¿Quién autoriza y revoca esas asignaciones?
3. ¿Qué administradores pueden consultar el inventario completo y quién puede revisar pendientes y aprobar equivalencias? Se propone reservar inicialmente la revisión a administradores activos designados y registrar cada resolución.
4. ¿Qué evidencia del legado acredita un área, cuáles son los campos mínimos del bien y se permite abrir con pendientes documentados?

Los escenarios verificables se detallan en las [pruebas propuestas](pruebas.md). Una vez resueltas estas decisiones, el siguiente paso será llevar las reglas aprobadas al modelo de datos, seguridad, contratos, tareas y trazabilidad del proyecto.
