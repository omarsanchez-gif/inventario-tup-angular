# Activos individuales

Borrador para revisión institucional del 4 de diciembre de 2026. El requisito de acceso indicado por el responsable es que cada usuario consulte los activos de una o varias áreas asignadas. Este documento propone cómo hacerlo compatible con la migración desde Snipe-IT. La implementación, las reglas de clasificación y el uso de datos institucionales quedan pendientes de aprobación.

## Qué representa un activo

Cada bien físico tendrá una identidad propia y una referencia a su Modelo. Dos equipos del mismo modelo pueden pertenecer a áreas distintas. El modelo aporta categoría, fabricante e imagen. Se propone registrar la etiqueta patrimonial separada de la serie del fabricante y del ID externo de Snipe-IT. Deben acordarse la unicidad de la etiqueta, el tratamiento de bienes sin etiqueta, la obligatoriedad de la serie y los estados y bajas admitidos.

Para el inventario operativo se propone **una sola área de adscripción vigente por activo**. Esa área determina quién lo ve. El Campus se obtiene del Área seleccionada. La ubicación física observada y la persona que tiene el equipo en préstamo son datos distintos. Por ejemplo, si un proyector de Biblioteca se presta temporalmente a Laboratorio, la propuesta mantiene la visibilidad de Biblioteca. Un traslado formal a Laboratorio sí cambia la visibilidad y conserva el historial. La institución debe ratificar este criterio para préstamos y equipos compartidos. [Modelo de Áreas](../modulo-areas/spec.md) · [Plan de módulos y responsivas](../plan-siguientes-modulos.md)

## Quién ve qué

| Situación del usuario ordinario                                       | Resultado esperado                                                                                                    |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Tiene permiso de consulta de Activos y cobertura en Biblioteca        | Puede consultar los activos de Biblioteca.                                                                            |
| Tiene permiso de consulta y cobertura en Biblioteca y Laboratorio     | Ve los activos de ambas áreas, sin duplicados. Puede filtrar por cualquiera de las dos.                               |
| Tiene permiso de consulta y todavía carece de áreas asignadas         | La lista está vacía y la interfaz explica que necesita una asignación.                                                |
| Tiene áreas asignadas, pero carece del permiso de consulta de Activos | El módulo y sus datos quedan fuera de su acceso. Administrar el catálogo de Áreas por sí solo tampoco concede acceso. |

El servidor comprobará en cada operación el perfil activo, la acción autorizada y las áreas efectivas del usuario. Aplicará ese alcance antes de buscar, contar o paginar, y también al abrir un detalle por ID. Cualquier futura descarga o exportación de activos aplicará el mismo criterio. Una consulta directa fuera de alcance debe dar una respuesta que preserve la confidencialidad de la existencia del bien. Tras retirar un área, la siguiente consulta reflejará el cambio y la interfaz descartará datos anteriores al detectar la revocación.

Se propone empezar con **asignaciones explícitas de usuario a área**. Una misma área podrá corresponder a varios usuarios. Si la institución adopta cobertura por Coordinación, deberá aprobar cómo se combinan herencia y excepciones. En ambos modelos la consulta usa el conjunto efectivo de áreas. Una asignación individual no amplía por sí sola el acceso a las demás áreas del Campus. La consulta, la edición y el traslado son acciones distintas. Para un traslado se propone exigir autorización sobre origen y destino o intervención de un administrador habilitado. El servidor resolverá el origen desde el activo y validará el destino al guardar. [Permisos modulares vigentes](../patrones/permisos-modulares.md) · [Alcance de Usuarios](../modulo-usuarios/spec.md)

## Cómo recibir activos sin ubicación

La guía de importación de Snipe-IT admite que tanto `Location` como `Default Location` estén vacíos. La segunda indica dónde se guarda el activo cuando está disponible. El destino de una entrega se registra por separado. Por sí solo, ninguno de estos campos acredita el área de adscripción institucional. Queda por verificar qué campos expone la versión instalada, cuáles se completaron en la institución y si existe un campo personalizado fiable. [Documentación oficial de Snipe-IT](https://snipe-it.readme.io/docs/importing-assets)

| Momento                                    | Regla propuesta para el área                                                                                                                | Quién puede usar el registro                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Recepción del lote                         | Se admite un área vacía, desconocida o ambigua. Se conserva el valor de origen y el motivo.                                                 | Solo el personal autorizado para revisar la migración.                                                        |
| Clasificación, incluso después de la carga | Se asigna el área mediante una equivalencia aprobada o una resolución documentada. Mientras falte información, la fila sigue pendiente.     | El revisor puede corregir y justificar la asignación. El inventario ordinario y sus totales excluyen la fila. |
| Incorporación al inventario                | Se validan de nuevo área y Campus activos, modelo e identidad. El área es obligatoria para toda incorporación, tanto manual como importada. | Desde ese momento rige la cobertura territorial del activo.                                                   |

Así se puede terminar de clasificar después de cargar un archivo. La validación se aplica a cada alta desde el primer día. Un área ficticia «Sin asignar» mezclaría activos con propietario desconocido y podría conceder acceso al usuario equivocado. «Pendiente de clasificación» describe el trabajo de migración y se conserva separado del estado del bien, como «en uso» o «baja».

### Procedimiento propuesto

1. **Perfilar la fuente.** Con una muestra anonimizada y autorizada, verificar ID externo, etiqueta, modelo, ubicaciones disponibles, jerarquía de Campus, tipo de entrega y posibles campos personalizados. Distinguir columna ausente, valor vacío y valor sin equivalencia. Contar cada caso antes de fijar el esfuerzo de revisión.
2. **Aprobar equivalencias.** Vincular cada ubicación de origen admitida con un Área concreta por identificador y verificar su Campus. Si «Laboratorio» existe en dos Campus, el nombre solo es ambiguo. Un Campus sin Área, una entrega a una persona, una contradicción entre campos o una equivalencia hacia un Área inactiva requieren revisión. No se deduce el área del usuario que carga el archivo. [Identidad de Áreas por Campus](../decisiones/ADR-008-integridad-areas-campus.md)
3. **Simular y conciliar el lote.** La herramienta de migración será independiente y leerá Snipe-IT con credenciales de solo lectura en backend. El ensayo producirá un informe por motivo, sin crear activos operativos. Usar el par instancia de origen e ID de activo para reconocer reintentos. Ante un choque de etiquetas con otro ID o con un alta manual, exigir resolución. Conservar cualquier corrección humana en una segunda carga. [Integración prevista](../integraciones.md#snipe-it)
4. **Registrar cada incorporación.** Guardar lote, referencia externa, equivalencia o decisión manual, responsable y fecha. La incorporación, las referencias y los contadores deben quedar consistentes aunque se interrumpa o repita el proceso. Solo las incorporaciones efectivas impactan los totales de Campus y Categoría. Antes de la primera, ampliar las comprobaciones de referencias de los catálogos para preservar la integridad y el historial.
5. **Cerrar con cifras verificables.** Cada fila fuente tendrá un único resultado en el informe: incorporada, pendiente con motivo o excluida con justificación (por ejemplo, un duplicado verificado). Los errores sin resolver siguen pendientes. El 100 % de las filas debe estar explicado y el 100 % de los bienes operativos debe tener un área válida. Se recomienda declarar la migración completa cuando queden cero pendientes. Una apertura operativa parcial requeriría aceptar expresamente el saldo con un responsable y fecha de resolución.

## Consulta y rendimiento

Se conservará el diseño que ya se usa en los catálogos para tabla, filtros, paginación y diálogos. Con un volumen estimado de 3 500 bienes, la primera apertura pedirá únicamente una página de los activos autorizados. Los totales del listado se calcularán con ese mismo alcance. Los contadores institucionales de Campus y Categoría tienen otra audiencia y habrá que decidir quién puede verlos cuando empiecen a contener cifras reales.

La validación propuesta usa datos sintéticos de volumen comparable y mínimo de instancias en cero. Medirá desde abrir Activos hasta ver la primera fila, en arranque en frío confirmado y en repetición, con usuarios de una y varias áreas. Las mediciones de Áreas sirven como referencia de método. La latencia de Activos se establecerá con su propio listado. [Medición de Áreas en staging](../modulo-areas/pruebas.md#publicación-y-mediciones-en-staging)

## Decisiones que requieren validación institucional

1. ¿Qué área conserva visibilidad durante un préstamo y qué acto constituye un traslado definitivo?
2. ¿Se empiezan a asignar áreas directamente a cada usuario o se necesita herencia por Coordinación desde la primera versión? ¿Quién autoriza y revoca esas asignaciones?
3. ¿Qué administradores pueden consultar el inventario completo y quién puede revisar pendientes y aprobar equivalencias? Se propone reservar inicialmente la revisión a administradores activos designados y registrar cada resolución.
4. ¿Qué evidencia del legado acredita un área, cuáles son los campos mínimos del bien y se permite abrir con pendientes documentados?

Los escenarios verificables se detallan en las [pruebas propuestas](pruebas.md). Una vez resueltas estas decisiones, el siguiente paso será llevar las reglas aprobadas al modelo de datos, seguridad, contratos, tareas y trazabilidad del proyecto.
