# Activos individuales

MOD-073 · [4.8-C](../migracion/etapa-4-8-revision.md). Proteger las placas retenidas durante el alta sin transferir los bienes a las operaciones comunes. Verificar las revisiones de las áreas y las etiquetas relacionadas antes de reutilizar resultados. Tras el cierre condicionado, la consulta habitual mantiene sus saldos operativos. Solo Sistemas puede revisar la matriz privada cotejada.

MOD-072 · Búsqueda parcial y automática a 300 ms, tolerante a mayúsculas y acentos, con ceros preservados. Combinar campus, área, categoría, fabricante, estado y condición de asignación antes de paginar en diez. Mantener responsable, imagen y etiqueta documental cuando estén autorizados. Limpiar y cambiar filtros devuelve a página uno. Catálogos de opciones acotados al alcance, sin descargar fichas completas. Invalidar al cambiar sesión, cobertura, datos o permisos. [Conciliación](../migracion/etapa-4-8-activos-local.md).

MOD-071 · [Simulación local de activos sin archivar](../migracion/etapa-4-8-activos-local.md). Aislar la preparación de cualquier vista u operación de inventario. Resolver adscripción y validar todas las referencias antes de considerar cada propuesta.

MOD-069 · Buscar modelo automáticamente por nombre, fabricante o número en todo el catálogo elegible al crear o editar. Devolver `modelMatches` al filtrar, con el total de opciones elegibles que coinciden. Conservar aparte la selección aunque quede fuera del filtro, indicar si no hay coincidencias y ofrecer más solo si las hay. La preparación de edición usa una transacción de solo lectura. No buscar por notas privadas ni ofrecer opciones inactivas. Conservar permisos, área, versión de edición y validación al guardar. El listado de bienes conserva su búsqueda por áreas anterior a la paginación.

**3.3 · Transferencias.** Se admite la revisión técnica por el mismo operador autorizado de Sistemas, con la [comprobación conjunta de permisos](../seguridad.md#decisión-institucional-de-33--22-de-diciembre-de-2026). El destino físico no concede acceso administrativo.

**3.3.6 · Evidencia histórica.** La reconciliación recibe únicamente hechos acreditados del mismo bien. Debe distinguir recepción y operación, detectar discrepancias de identidad, duplicados entre lotes e intervención local y devolver una propuesta sin efectos operativos. No exponer al cliente una vía de incorporación histórica ni un selector para omitir la autorización.

**3.3.3 · Fecha histórica desconocida.** Mantener separada la incorporación técnica. Ordenar las entregas fechadas primero, las desconocidas por ID. Un estado de salida acreditado basta para distinguir un cierre sin fecha. La devolución posterior lleva hora de servidor. El acceso personal a un cierre sin intervalo exige constancia explícita del titular en el propio cierre posterior a la incorporación.

**3.3.1 · Selección de Modelo.** Buscar por nombre, fabricante y número con espera de 300 ms y continuación de servidor. Conservar selección por ID. Una referencia inactiva se identifica sin habilitarse para una nueva selección. Revalidar referencias y cobertura al guardar.

## Etapa 4 de Responsivas

[RESP-011](../modulo-responsivas/spec.md#etapa-4-ver-responsivas) incorpora el estado de la custodia vigente en tabla y ficha, con verificación por área de entrega y permiso general independiente.

Consulta por área aprobada el 4 de diciembre de 2026. El alcance confirmado incluye la administración del inventario por área, la conservación de los estados de Snipe-IT y la consulta separada de los archivados como histórico. Cada usuario consulta los bienes de una o varias áreas autorizadas. El diseño de la migración y las equivalencias concretas quedan pendientes de validación.

## Qué representa un activo

Cada bien físico tendrá una identidad propia y una referencia a su Modelo. Dos equipos del mismo modelo pueden pertenecer a áreas distintas. La placa del activo es su etiqueta patrimonial. El identificador interno y la referencia de origen de Snipe-IT se gestionan por separado.

### Campos de la ficha

La ficha contiene diez campos tanto en Inventario activo como en Histórico. Durante la migración se conserva qué datos faltan en el origen y se aplican las reglas de incorporación por área.

| Campo                               | Uso en el inventario                                                                                                                                                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Placa del activo                    | Identificador patrimonial visible del ejemplar. Conservar como texto, incluidos sus ceros iniciales. Obligatoria en altas nuevas y única en toda la institución, incluido el histórico. Un conflicto de importación requiere revisión. |
| Número de serie                     | Opcional. Registrar la serie indicada por el fabricante cuando se conozca.                                                                                                                                                             |
| Modelo                              | Referencia al catálogo de Modelos. Desde el Modelo se consultan categoría, fabricante e imagen.                                                                                                                                        |
| Estado                              | Etiqueta del bien conforme al catálogo de estados. La condición de asignación se conserva por separado.                                                                                                                                |
| Notas                               | Observaciones sobre ese ejemplar. Captura opcional.                                                                                                                                                                                    |
| Área                                | Área de adscripción que determina el acceso. Es obligatoria para publicar el bien en cualquiera de las dos vistas. Durante la recepción de la migración puede quedar pendiente. El Área determina el Campus.                           |
| Nombre del activo                   | Obligatorio en altas nuevas. Descripción por la que se reconoce el ejemplar, por ejemplo «Proyector de sala de juntas». Puede repetirse entre bienes.                                                                                  |
| Precio de compra                    | Importe de adquisición. Cuando se desconozca, se deja vacío. Un cero expresamente documentado se conserva como cero. Falta confirmar la moneda de los importes de origen.                                                              |
| Fecha de compra                     | Opcional. Fecha de adquisición del bien cuando se conozca.                                                                                                                                                                             |
| Fecha de última verificación física | Opcional. Fecha de la comprobación más reciente en la que se confirmó físicamente la presencia del bien en su área. Queda vacía hasta que conste esa comprobación.                                                                     |

El alta manual y la importación admiten que el número de serie, las dos fechas y el precio queden vacíos. Cada campo se captura de forma independiente. En la migración, la fecha de compra puede recuperarse del campo correspondiente de Snipe-IT. La carga y las ediciones ordinarias conservan la fecha de verificación física que conste, incluso cuando esté vacía. [Campos de adquisición en Snipe-IT](https://snipe-it.readme.io/docs/importing-assets)

Para el inventario operativo se propone **una sola área de adscripción vigente por activo**. El Campus se obtiene del Área seleccionada. Por ejemplo, un proyector de Biblioteca marcado «Asignado» sigue siendo visible para los usuarios con acceso a Biblioteca. El estado describe el bien y el área determina quién puede consultarlo. [Modelo de Áreas](../modulo-areas/spec.md)

## Quién ve qué

| Situación del usuario ordinario                                       | Resultado esperado                                                                                                    |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Tiene permiso de consulta de Activos y cobertura en Biblioteca        | Puede consultar los activos de Biblioteca.                                                                            |
| Tiene permiso de consulta y cobertura en Biblioteca y Laboratorio     | Ve los activos de ambas áreas, sin duplicados. Puede filtrar por cualquiera de las dos.                               |
| Tiene permiso de consulta y todavía carece de áreas asignadas         | La lista está vacía y la interfaz explica que necesita una asignación.                                                |
| Tiene áreas asignadas, pero carece del permiso de consulta de Activos | El módulo y sus datos quedan fuera de su acceso. Administrar el catálogo de Áreas por sí solo tampoco concede acceso. |

El servidor comprobará en cada operación el perfil activo, la acción autorizada y las áreas efectivas del usuario. Aplicará ese alcance antes de buscar, contar o paginar, y también al abrir un detalle por ID. Cualquier futura descarga o exportación de activos aplicará el mismo criterio. Una consulta directa fuera de alcance debe dar una respuesta que preserve la confidencialidad de la existencia del bien. Tras retirar un área, la siguiente consulta reflejará el cambio y la interfaz descartará datos anteriores al detectar la revocación.

El administrador activo consulta todo el inventario y asigna o retira las áreas explícitamente desde Usuarios. Un perfil anterior sin áreas empieza con cobertura vacía. Una misma área podrá corresponder a varios usuarios. Si la institución adopta cobertura por Coordinación, deberá aprobar cómo se combinan herencia y excepciones. En ambos modelos la consulta usa el conjunto efectivo de áreas. La consulta y la edición requieren permisos distintos. Los cambios de estado se autorizan sobre el área vigente del bien en el servidor. [Permisos modulares vigentes](../patrones/permisos-modulares.md) · [Alcance de Usuarios](../modulo-usuarios/spec.md)

## Estados que se conservarán

La consulta de solo lectura del 4 de diciembre de 2026 verificó las ocho filas del catálogo institucional. El nombre de la etiqueta y su tipo son campos distintos. [Catálogo de Snipe-IT institucional](https://inventario.tecplayacar.edu.mx/statuslabels) · [Significado de los tipos en Snipe-IT](https://snipe-it.readme.io/docs/overview#status-labels)

| Etiqueta en Snipe-IT  | Tipo mostrado | Activos en el catálogo |
| --------------------- | ------------- | ---------------------: |
| Utilizable            | Utilizable    |                  3 401 |
| Archivado             | Archivado     |                  1 630 |
| No asignable          | No utilizable |                     30 |
| Pendiente             | Pendientes    |                      5 |
| Batidor de globo      | Utilizable    |                      1 |
| SARTENES INDUCCIÓN    | Utilizable    |                      1 |
| Termo con congelantes | Utilizable    |                      1 |
| Utilizable Asignados- | Utilizable    |                      1 |

El catálogo sumó 5 070 activos. La vista «Todos los Activos» mostró 3 440 filas, cifra que coincide con la suma de las siete etiquetas distintas de «Archivado». Se acordó conservar los otros 1 630 bienes como histórico. Estas cifras corresponden a la consulta del 4 de diciembre de 2026. La conciliación de la carga tomará como referencia los registros de su fecha de corte.

**«Asignados» funciona como condición de visualización.** En 19 de las 20 fichas seleccionadas, el listado mostraba «Utilizable Asignados» y un destino en «Asignado a». En la restante mostraba «Utilizable» y la celda de destino estaba vacía. En la primera página también aparecía «Asignados» junto a «Batidor de globo» y «SARTENES INDUCCIÓN» cuando había destino. Ninguna de las ocho etiquetas se llamaba exactamente «Asignado» o «Asignados». Sí existía la etiqueta literal «Utilizable Asignados-», con guion final. [Método de selección](#muestra-de-ubicaciones)

- **Etiqueta del bien.** Conservar el identificador de la etiqueta de origen cuando esté disponible, su nombre literal y su tipo. «No asignable» es el nombre de la etiqueta cuyo tipo es «No utilizable». Las cuatro etiquetas de tipo «Utilizable» con un activo cada una conservan su identidad de origen. RN-ACT-006 especifica cuáles requieren equivalencia antes de publicar. Cualquier consolidación posterior requiere una equivalencia aprobada.
- **Indicación de asignación.** Conservar la condición por separado usando un dato de asignación explícito de la fuente. La migración distinguirá asignado, sin asignar y desconocido cuando el dato se omita. Buscar la palabra «Asignados» dentro del nombre produciría un falso positivo con «Utilizable Asignados-». La condición describe el bien y la cobertura de consulta sigue dependiendo del área.
- **Uso después de la carga.** Mostrar el estado en el listado y en la ficha. Un usuario autorizado podrá filtrar dentro de sus áreas. Para mantener el inventario al día, el administrador y los usuarios con Editar en el área pueden actualizar el estado con registro del valor anterior, el nuevo, la fecha y el autor. La referencia importada se conserva para distinguir el valor de origen del vigente. Los cambios de estado conservan la adscripción y los permisos del bien. [Patrón de autorización](../patrones/permisos-modulares.md)

## Consulta del inventario activo y del histórico

Al abrir Activos se mostrará **Inventario activo** con los bienes cuyo estado vigente sea de un tipo distinto de `archived`. Esto incluye los bienes «Pendiente» y «No asignable» ya clasificados. La opción **Histórico** permitirá consultar los bienes de tipo `archived` con su misma identidad, etiqueta original y área de adscripción acreditada. Cada bien incorporado pertenece a una sola vista. Las búsquedas, la paginación y los totales se calculan dentro de la vista seleccionada.

Las dos vistas requieren el permiso de consulta de Activos. El servidor comprobará las áreas **actualmente autorizadas** al usuario y el área de adscripción del bien, también al abrir una ficha por enlace directo. Quien tenga dos áreas verá el histórico de ambas. Quien pierda una dejará de ver sus archivados, incluidos los totales asociados, y quien carezca de áreas verá cero resultados en las dos vistas.

Todo registro archivado forma parte del alcance de conservación. Si llega con área vacía, ambigua o sin equivalencia validada, se conserva con su estado y queda pendiente de clasificación, accesible solo para los revisores de migración. Al acreditar el área, se incorpora directamente al Histórico, una sola vez. El informe concilia estos pendientes entre los registros archivados de origen. Los contadores institucionales de Campus y Categoría incluyen cada bien incorporado, también el archivado, conforme a sus propias reglas. [Conteo de Campus](../modulo-campus/spec.md) · [Conteo de Categorías](../modulo-categorias/spec.md)

## Cómo recibir activos sin ubicación

La guía de Snipe-IT admite que tanto `Location` como `Default Location` estén vacíos. La ubicación predeterminada indica dónde se guarda el activo cuando está disponible. La equivalencia entre una ubicación del sistema y un Área institucional requiere validación. [Documentación de importación de Snipe-IT](https://snipe-it.readme.io/docs/importing-assets)

### Muestra de ubicaciones

El 4 de diciembre de 2026 se consultaron en modo de lectura el listado y 20 fichas distintas. Se eligieron diez posiciones equidistantes en la primera página (filas 1, 21, …, 181) y diez en la última (3 401, 3 405, …, 3 437), según el orden que mostró la interfaz. La selección cubre los extremos del listado de 3 440 filas y sirve para comprobar cómo se muestran los campos. La cobertura del inventario completo y de los archivados requiere su propia medición.

| Dato observado                                                     | Resultado en las 20 fichas |
| ------------------------------------------------------------------ | -------------------------: |
| Ubicación actual visible con valor, tanto en listado como en ficha |                         20 |
| Ubicación predeterminada visible con valor en la ficha             |                         17 |
| Campo de ubicación predeterminada omitido en la ficha              |                          3 |
| Ambas ubicaciones presentes con el mismo texto                     |                         11 |
| Ambas ubicaciones presentes con textos distintos                   |                          6 |

La comparación se hizo sobre el texto mostrado. Una ficha que omite el campo deja desconocida su representación en la API o el archivo de migración. Para resolver el Área se comprobarán los identificadores y el Campus contra equivalencias aprobadas. Cuando las fuentes apunten a áreas diferentes o falte evidencia de adscripción, el bien quedará pendiente de clasificación. La presencia de un destino en «Asignado a» tampoco acredita un Área.

| Momento                                    | Regla propuesta para el área                                                                                                                | Quién puede usar el registro                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Recepción del lote                         | Se admite un área vacía, desconocida o ambigua. Se conserva el valor de origen y el motivo.                                                 | Solo el personal autorizado para revisar la migración.                                                        |
| Clasificación, incluso después de la carga | Se asigna el área mediante una equivalencia aprobada o una resolución documentada. Mientras falte información, la fila sigue pendiente.     | El revisor puede corregir y justificar la asignación. El inventario ordinario y sus totales excluyen la fila. |
| Incorporación al inventario                | Se validan de nuevo área y Campus activos, modelo e identidad. El área es obligatoria para toda incorporación, tanto manual como importada. | Desde ese momento rige la cobertura territorial del activo.                                                   |

Así se puede terminar de clasificar después de cargar un archivo. La validación se aplica a cada alta desde el primer día. Un bien recibido con la etiqueta «No asignable» o «Pendiente» conserva esa etiqueta mientras espera clasificación y al incorporarse. El motivo de revisión de la migración se registra aparte.

### Procedimiento propuesto

1. **Perfilar la fuente de extracción.** Contrastar el catálogo y la muestra visual con los campos del archivo o API que finalmente se utilice. Verificar identificadores de estado y ubicación, asignación, jerarquía de Campus y posibles campos de adscripción. Distinguir campo omitido, valor vacío y valor sin equivalencia. Medir su frecuencia en la población elegida para la carga.
2. **Aprobar equivalencias.** Vincular cada ubicación de origen admitida con un Área concreta por identificador y verificar su Campus. Si «Laboratorio» existe en dos Campus, el nombre solo es ambiguo. Un Campus sin Área, una entrega a una persona, una contradicción entre campos o una equivalencia hacia un Área inactiva requieren revisión. No se deduce el área del usuario que carga el archivo. [Identidad de Áreas por Campus](../decisiones/ADR-008-integridad-areas-campus.md)
3. **Simular y conciliar el lote.** La herramienta de migración será independiente y leerá Snipe-IT con credenciales de solo lectura en backend. El ensayo producirá un informe por motivo, sin crear activos operativos. Usar el par instancia de origen e ID de activo para reconocer reintentos. Ante un choque de etiquetas con otro ID o con un alta manual, exigir resolución. Conservar cualquier corrección humana en una segunda carga. [Integración prevista](../integraciones.md#snipe-it)
4. **Registrar cada incorporación.** Guardar lote, referencia externa, equivalencia o decisión manual, responsable y fecha. Preservar el valor original si la etiqueta falta, es ambigua o se desconoce su tipo, y clasificar la fila como pendiente hasta resolver la equivalencia. La incorporación, las referencias y los contadores deben quedar consistentes aunque se interrumpa o repita el proceso. Solo las incorporaciones efectivas impactan los totales de Campus y Categoría. Antes de la primera, ampliar las comprobaciones de referencias de los catálogos.
5. **Cerrar con cifras verificables.** Conciliar por separado las filas de origen de tipo archivado y las de los demás tipos. Cada fila tendrá un resultado único en su grupo: incorporada a su vista, pendiente con motivo o excluida con justificación documentada, por ejemplo una fila duplicada vinculada al bien conservado. El estado archivado por sí mismo obliga a conservar el bien. Cada bien incorporado tendrá un área válida. El informe desglosará además las etiquetas y la condición de asignación. Se recomienda cerrar la migración con cero pendientes. Una apertura parcial requeriría aceptar expresamente el saldo con un responsable y fecha de resolución.

## Consulta y rendimiento

Se conservará el diseño que ya se usa en los catálogos para tabla, filtros, paginación y diálogos. Con un volumen estimado de 3 500 bienes, la primera apertura pedirá únicamente una página de los activos autorizados. Los totales del listado se calcularán con ese mismo alcance. Los contadores institucionales de Campus y Categoría tienen otra audiencia y habrá que decidir quién puede verlos cuando empiecen a contener cifras reales.

La validación propuesta usa datos sintéticos de volumen comparable y mínimo de instancias en cero. Medirá desde abrir Activos hasta ver la primera fila, en arranque en frío confirmado y en repetición, con usuarios de una y varias áreas. Las mediciones de Áreas sirven como referencia de método. La latencia de Activos se establecerá con su propio listado. [Medición de Áreas en staging](../modulo-areas/pruebas.md#publicación-y-mediciones-en-staging)

## Decisiones que requieren validación institucional

2. ¿Quién puede revisar pendientes y aprobar equivalencias? Se propone reservar inicialmente la revisión a administradores activos designados y registrar cada resolución.
3. ¿Qué evidencia del legado acredita un área y se permite abrir con pendientes documentados?
4. ¿Qué moneda corresponde a los precios de origen?

Los escenarios verificables se detallan en las [pruebas propuestas](pruebas.md). Estas decisiones afectan las entregas de escritura y migración. La consulta por área ya cuenta con aprobación.

## Primera entrega de consulta

RN-ACT-001. El servidor aplica la vista, el permiso de consulta y las áreas vigentes a cada respuesta.

RN-ACT-002. La asignación de permisos y coberturas territoriales se administra desde Usuarios.

Las rutas `/activos` y `/activos/historico` admiten una ficha por identificador dentro de la vista. El backend valida el perfil por UID y aplica la vista y la cobertura antes de buscar por el contenido visible de la tabla, contar y paginar. Un usuario puede seleccionar una de sus áreas o consultar la unión. El permiso `activos.ver` habilita lectura. `activos.editar` es una capacidad distinta que requiere ver y queda reservada para una entrega de escritura. Este incremento implementa únicamente consultas de bienes y la administración de cobertura.

La primera entrega se publicó el 4 de diciembre de 2026 en `inventario-stg`. Un administrador puede abrir **Usuarios → Asignar permisos → Activos**, marcar «Ver», seleccionar las áreas correspondientes y guardar. «Editar» se concede por separado para una futura entrega. [Pruebas y publicación](pruebas.md#verificación-en-staging).

## Alta manual de Activos

RN-ACT-003. Desde Inventario activo, «Nuevo activo» abre la ficha de alta. Un administrador activo puede elegir cualquier área activa de un Campus activo. Un usuario necesita `activos.ver`, `activos.crear` y el área de destino asignada al guardar. «Editar» conserva su significado separado. Los perfiles existentes empiezan con los permisos ya concedidos. El selector devuelve únicamente áreas elegibles y modelos activos con categoría y fabricante activos. Las etiquetas corresponden al catálogo institucional documentado. El servidor determina el tipo de estado y la vista de destino. Un alta manual empieza sin asignación.

RN-ACT-004. Placa, nombre, área, modelo y etiqueta de estado son obligatorios. Las notas, la serie, el precio y las dos fechas son opcionales. La placa se almacena como texto y conserva ceros iniciales. La comparación institucional ignora mayúsculas, minúsculas y espacios exteriores, con normalización Unicode NFKC. Un conflicto se comunica sin revelar el bien, su área ni su vista. La reserva, el bien y los contadores de Campus y Categoría se escriben juntos. Un duplicado o una validación fallida conserva los contadores. Un modelo que cambia de categoría traslada el conteo de sus bienes en la misma operación.

## Continuidad de placas y consulta

RN-ACT-005. Los bienes importados conservan la placa patrimonial de Snipe-IT. La primera alta posterior al corte recibe el siguiente número de la única serie institucional. Se conserva el prefijo y el ancho numérico mínimo, incluidos ceros iniciales. Un corte definitivo reconcilia la última placa emitida con la extracción completa de ambas vistas y los pendientes. La referencia es la placa patrimonial, independiente del ID interno, el orden de la tabla y el número de filas. Dos altas concurrentes obtienen números diferentes. Repetir el mismo corte conserva el avance. Hasta el corte sigue vigente la captura manual.

RN-ACT-006. El alta excluye las etiquetas de objetos «Batidor de globo», «SARTENES INDUCCIÓN» y «Termo con congelantes». Las tres requieren equivalencia al importar y se conserva el texto de origen para auditoría. La consulta de registros previamente almacenados conserva su trazabilidad. El resto del catálogo aprobado y la condición de asignación se rigen por las reglas existentes.

RN-ACT-007. En Activos e Histórico, escribir o borrar texto actualiza la búsqueda general después de una pausa breve. Cambiar texto o área vuelve a la primera página. El servidor aplica la cobertura antes de contar y paginar. Las listas usan la barra de búsqueda, tabla, estado vacío y paginador compartidos, con diez filas por página.

### Edición de estado en Activos e Histórico

RN-ACT-008. Quien tenga Ver, Editar y cobertura del área vigente puede cambiar la etiqueta de estado desde la tabla o la ficha de cualquiera de las dos vistas. El administrador activo tiene cobertura institucional. Archivado mueve el bien a Histórico. Cualquiera de las otras cuatro etiquetas institucionales lo devuelve al inventario activo. La persona que edita ve la placa, la etiqueta actual y el destino antes de guardar.

El servidor comprueba el perfil, el área real del bien y la etiqueta en cada operación. Guarda atómicamente la etiqueta y su tipo, la versión y un registro con valor anterior, nuevo, fecha y autor. Cancelar o repetir una solicitud confirmada conserva los datos. Si otra persona cambió el estado desde que se abrió el diálogo, se debe volver a revisar el valor actual. Al modificar únicamente el estado se conservan placa, área, asignación, datos de origen y contadores institucionales.

## Búsqueda general e imagen del modelo

RN-ACT-009. Activos e Histórico muestran un único campo «Buscar» y conservan «Filtrar por área». Cada palabra puede coincidir en cualquier parte de la placa, el nombre, el modelo, la etiqueta de estado, el área o el código de campus. Se ignoran mayúsculas y acentos. Se combinan las palabras y el filtro de área dentro de la vista y la cobertura actual. Las coincidencias se cuentan antes de paginar por placa e identificador. Borrar el texto recupera la consulta paginada habitual.

RN-ACT-010. La tabla y la ficha muestran la miniatura privada del modelo asociado. El permiso Ver del bien en su área es suficiente. La consulta de imágenes vuelve a comprobar la vista y el área del bien. La tabla aparece antes de las fotos y conserva una indicación accesible si el modelo carece de imagen o falla su lectura. El módulo consume las imágenes existentes del catálogo.

### ACT-025 · Autorización inicial en frío

La función de consulta de Activos debe poder iniciar la autorización desde cero instancias sin cargar el transporte de Firestore archivo por archivo. El paquete de Node 22 agrupa el cliente generado, sus protocolos JSON y el código de transporte. Se conservan las rutas de los protocolos auxiliares de cada dependencia y la carga diferida de Storage. El mínimo sigue en cero, sin calentamiento programado ni recursos adicionales.

La petición de navegación sigue obteniendo el perfil canónico en cada acceso. Se mantienen la comprobación de identidad, el registro transaccional del acceso, la sincronización de claims y la revocación. Las consultas y miniaturas vuelven a validar el permiso Ver y las áreas vigentes. No se guardan decisiones de autorización. El contrato, la interfaz, Histórico y los demás módulos conservan su comportamiento.

### ACT-024 · Primera miniatura del inventario activo

La tabla y la ficha activas muestran los datos sin esperar la imagen. Para las miniaturas que falten en ACT-021 se envía un lote independiente al mismo servicio que ya autorizó y consultó Activos. Esto evita depender del arranque de un segundo servicio. La plataforma puede asignar otra instancia. Ambas funciones conservan el mínimo de cero y no se realizarán llamadas para mantenerlas activas.

Cada lote vuelve a autorizar al usuario y comprueba permiso Ver, áreas, estado, modelo y versión. Solo se devuelven imágenes de activos vigentes dentro de su cobertura. No se incorporan bytes de imagen a las páginas de ACT-022. Histórico y los clientes anteriores conservan su contrato. Si falla una imagen, la consulta y las demás miniaturas siguen disponibles.

### ACT-023 · Apertura directa del inventario activo

Al abrir o recargar directamente `/activos` con sesión restaurada, una sola autorización canónica en `listInventoryAssets` cubre el inicio y el guard de esa navegación. Se espera el perfil y la validación del token antes de permitir la vista. Solo tras verificar `activos.ver` se solicitan las áreas y la lista, con sus controles independientes en servidor. Una navegación posterior vuelve a autorizar. No se guardan decisiones de acceso entre visitas.

Se conservan el inicio habitual en las demás rutas, el acceso desde Dashboard, Histórico, fichas, cambios de sesión, foco y revalidación tras una negativa. Se mantiene el mínimo de cero instancias. El objetivo es eliminar la autorización duplicada y medir el tiempo hasta la primera petición a Activos y la fila visible por separado.

### ACT-022 · Caché de consultas del inventario activo

En cada petición de lista se consulta el perfil canónico y se determinan las áreas vigentes antes de buscar en caché. El servidor puede reutilizar durante 30 segundos una página, su total y su cursor para el mismo usuario, perfil, alcance, filtro, campo, texto, tamaño y posición. Se incluyen búsquedas y páginas vacías con cobertura válida. No se guardan permisos, fichas ni páginas de Histórico en esta caché. El navegador espera la respuesta autorizada y mantiene la caché de imágenes de ACT-021.

Un alta, edición, traslado, cambio de estado, entrega o devolución invalida la página mediante la revisión transaccional del área. Los traslados afectan al origen y al destino. Se comprueban además las versiones de los bienes de la página, modelos, campus y custodias consultadas. Un cambio obliga a recalcular. Ante error de autorización o de lectura se descarta la respuesta, sin presentar datos antiguos. Las instancias pueden perder la memoria o atender llamadas distintas. No se garantiza un acierto ni una reducción del arranque en frío.

### Piloto de caché de imágenes (ACT-021)

En Inventario activo, la tabla y la ficha pueden reutilizar la misma miniatura únicamente tras una consulta autorizada y vigente del bien. El navegador guarda en memoria hasta 32 miniaturas por sesión y descarta primero la menos utilizada recientemente. Cada cambio de modelo, versión o generación del objeto exige la clave correspondiente. Se solicitan en un solo lote únicamente los faltantes. Una respuesta de otra versión se descarta. Ante un error de decodificación se retira la entrada para permitir el reintento.

La recarga completa vacía la caché. La sesión, el rol, las áreas y el permiso Ver delimitan su uso. Se excluyen Histórico, los demás módulos, la persistencia local y el almacenamiento de filas o permisos. Se conserva el mínimo de cero instancias.

## Edición de la ficha completa

RN-ACT-011. Editar abre la ficha desde la tabla o el detalle de ambas vistas. Muestra la placa de solo lectura y permite modificar nombre, modelo, estado, área, serie, notas, precio de compra, fecha de compra y última verificación física. La asignación se muestra en modo de lectura. Entregar y devolver se rigen por RN-ACT-012–015. Los demás campos siguen las validaciones del alta. El campus procede del área. Fabricante, categoría e imagen proceden del modelo. El editor puede reasignar un bien entre dos áreas de su cobertura. El administrador puede elegir cualquier destino vigente.

Al guardar se comprueban en una transacción el permiso Editar, ambas áreas, las referencias, la versión y los contadores de las categorías y campus afectados. El movimiento invalida la búsqueda en ambas áreas. Se conserva la reserva de placa. Cada cambio confirmado registra autor, fecha, versión, campos modificados, áreas y estado anterior y posterior. Una edición simultánea exige recargar la ficha. Archivo y restauración siguen la regla RN-ACT-008.

## Asignación de activos a usuarios

**Estado del incremento.** La ficha incorpora entrega, devolución e historial. El permiso Asignar se concede en Usuarios. La edición general conserva la condición de custodia.

**RN-ACT-012. Quién puede operar.** El administrador activo tiene cobertura institucional. Un operador activo necesita `activos.ver`, `activos.asignar` y cobertura del área **actual del bien** para buscar destinatarios, entregar o registrar la devolución. Asignar es independiente de Crear y Editar. Si se retira el permiso o el área mientras el diálogo está abierto, el servidor rechaza la confirmación y la pantalla descarta las opciones anteriores.

**RN-ACT-013. Quién puede recibir.** Cualquier registro activo del módulo Usuarios es elegible, incluido un usuario con cero áreas, sin permisos de inventario o que aún no ha iniciado sesión. La referencia será el ID estable de su registro en Usuarios. Una persona puede tener varios bienes. La entrega conserva la placa, el área y el estado del bien, así como el rol, los permisos y las áreas del destinatario.

**RN-ACT-014. Entrega, devolución e historial.** Desde la tabla de Activos y desde la ficha, el operador con Asignar en el área puede abrir el mismo diálogo de entrega o devolución. La columna «Asignar» ofrece «Asignar» para bienes disponibles y «Registrar devolución» para custodias vigentes. La columna usa un botón de icono por fila. La persona con un signo más indica entrega y la flecha de retorno indica devolución. El nombre accesible y la ayuda al pasar el puntero identifican la acción y la placa, o el nombre del activo si falta la placa. «Acciones» contiene Editar cuando el operador cuenta con ese permiso. El diálogo de entrega ofrece un desplegable «Destinatario» sin selección inicial. El operador puede cambiar el tipo a Área física para elegir una referencia activa con Campus vigente dentro de su cobertura. Ofrece todos los usuarios activos por nombre y correo, incluidos quienes carecen de áreas. La tabla de Activos muestra «Asignado a» a quien tiene Ver sobre el bien. Muestra el nombre registrado en la entrega vigente, «Por identificar» para una asignación sin responsable conocido y un guion cuando no hay asignación identificada. La búsqueda general incluye esa columna. Tras una devolución se retira el nombre de la fila. La devolución identifica al responsable antes de confirmar. La tabla conserva filtros y página tras guardar. El operador confirma el destinatario antes de guardar. Para una nueva entrega, el bien debe estar disponible, sin custodia abierta y con etiqueta de tipo `deployable`. Un solo destino, personal o físico, puede estar vigente. El área de adscripción y su Campus siguen independientes del destino y de la ubicación verificada. El área receptora conserva la referencia y no recibe permisos, avisos ni responsivas. La ficha mostrará el responsable actual, la fecha de entrega y el historial a quien tenga Ver sobre el bien.

«Registrar devolución» identifica al responsable y al activo antes de confirmar. Cierra la entrega abierta, registra quién la recibió de vuelta y en qué fecha, y deja el bien sin asignar. 3.3.5 · Transferir sustituye en una transacción la custodia personal o física por otra distinta. Comprobar en servidor Ver y Asignar, adscripción y todos los destinos físicos de salida y entrada. Conservar la devolución de salida en el movimiento, expediente anterior y versiones. Verificar agenda y revisión técnica al confirmar según DEC-MIG-025 a 028. Una misma solicitud autorizada conserva el resultado y una entrada distinta con el mismo ID se rechaza. Cancelar conserva la ficha. La devolución sigue disponible si el equipo deja de ser utilizable o si el destinatario queda inactivo. El archivo de un bien con custodia abierta requiere registrar antes la devolución. Si se traslada de área con Editar conforme a RN-ACT-011, conserva al responsable y las siguientes operaciones usan el área de destino. [Persistencia e historial](../modelo-datos.md#custodia-personal-de-activos)

**RN-ACT-015. Compatibilidad de las fichas.** Una entrega confirmada muestra «Asignado» y una devolución confirmada muestra «Sin asignar». Al activar el incremento, el indicador será de lectura en Editar. El servidor seguirá aceptando una edición de otros campos de un cliente anterior si conserva la condición y la versión vigentes. Un cambio de custodia desde el formulario general se rechaza sin guardar cambios parciales. El archivo también comprobará la custodia cuando se use la operación anterior de cambio de estado.

| Datos anteriores disponibles                                    | Presentación y tratamiento                                                                                        |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Marcado como asignado, sin referencia verificable a una persona | «Asignado · responsable pendiente de identificar». Se conserva el dato y la entrega nueva espera la conciliación. |
| Condición desconocida                                           | «Asignación desconocida». Para abrir una nueva custodia, antes se confirma la disponibilidad.                     |
| Sin asignar                                                     | Puede entregarse si cumple el permiso, la cobertura y el tipo de estado.                                          |
| Archivado                                                       | Se conserva en Histórico. Podrá consultarse la custodia documentada en su área.                                   |

**3.3.2 · Historial.** Distinguir operaciones TUP e incorporadas en ambas vistas. Mantener el destino vigente aparte de la cronología, enlazar entradas y salidas por hechos acreditados, conservar responsables anteriores sin cuenta, sin mezclar datos de acceso o documentos. Un archivado no admite custodia abierta. Las discrepancias impiden publicar la relación.

## Integración con Responsivas · etapa 3

[RN-RESP-001 a RN-RESP-003](../modulo-responsivas/spec.md#entrega-y-obligación-documental) amplían la entrega existente con la decisión de categoría y la creación transaccional del pendiente. La entrega personal usa el selector Destinatario. El operador no necesita permiso de emisión para entregar. La devolución conserva sus permisos actuales y cierra la custodia. El cierre documental está previsto para la etapa 9. Se prevé el [indicador en tabla y ficha](../modulo-responsivas/spec.md#pantallas) sujeto a lectura documental, con invalidación en cada transición. La situación física, la asignación y el estado documental siguen separados.

## Mantenimiento preventivo

La tabla de inventario activo incorpora el filtro de equipos elegibles y la ficha muestra el resultado de la comprobación del servidor. [Reglas y casos del módulo](../modulo-mantenimiento/spec.md).

## Historial de mantenimiento

Las fichas activa e histórica ofrecen la consulta de [RN-MAN-036 a RN-MAN-039](../modulo-mantenimiento/spec.md#etapa-14-historial-en-activos). La elegibilidad para programar una visita es independiente de la conservación de los cierres.

## Etapa 3.5 · CA-08, CA-20 y CA-21

Cada página se vincula al perfil, áreas, orden, consulta y posición. La autorización se comprueba de nuevo en cada operación. La opción física lleva una revisión del área y campus mostrados. Si cambia el destino, se exige volver a consultar y confirmar. La adscripción permanece independiente. No se archiva ni se pierde elegibilidad con una visita programada.

## DEC-MIG-014 · Prioridad en Activos e Histórico

RN-ACT-010 se amplía en tabla y ficha. Seleccionar miniatura válida del modelo, individual del ejemplar y marcador institucional en ese orden. Preservar los originales por titular. Sin selector secundario. Revocar al cambiar ámbito. No memorizar alternativas por daño ni denegaciones. Un fallo transitorio permite volver a consultar. La foto individual se incorpora por servicio privado, sin nuevas acciones ni permisos de interfaz.

## Etapa 3.7 · Rendimiento y costos

La apertura sin filtro de área permite recibir las opciones en la misma consulta. Se comparten solo proyecciones verificadas de bienes y referencias de modelos según ADR-012. Cada búsqueda conserva sus términos, total, orden por placa e ID y posición. Histórico permanece independiente.

[Expediente de 3.7](../auditorias/etapa-3-7-rendimiento-costos.md).

## CAL-012 · Accesibilidad transversal

Describir errores por campo y fechas desconocidas. En Activos, Histórico e historial de mantenimiento, conservar la tabla desplazable por teclado y comunicar la falta de operación sin depender del guion. [Criterios y límites](../calidad/spec.md).

## CAL-013 · Regresión de fase 3

Buscar también por fragmentos de cualquier estado documental visible, combinados con placa u otros campos. Conservar la cobertura de entrega, el total autorizado, el orden, la fotografía y el cursor. [Evidencia y límites](../auditorias/etapa-3-9-regresion-cierre.md).
