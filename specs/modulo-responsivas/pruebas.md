# Responsivas · Criterios de aceptación propuestos

[Especificación](spec.md) · [Plan](tareas.md)

RESP-001 es obligatorio en la etapa 1. Los demás criterios orientan las siguientes etapas. Usar datos sintéticos con dos áreas A y B, dos personas homónimas con IDs distintos, titular sin áreas, gestor limitado a A, administrador, dos categorías con decisiones opuestas y un activo por categoría. Repetir peticiones directas al servidor además de probar la interfaz.

## Etapa 1. Categorías

- RESP-001: verificar [RN-RESP-001](../modulo-categorias/spec.md#etapa-1-de-responsivas) en el formulario, listado y servidor. Registrar cada caso por separado al implementar. <!-- trace:required -->

| Caso                  | Resultado esperado                                                                                                                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alta con y sin marca  | La casilla inicia desmarcada y tiene ayuda accesible. Guardar en ambos estados y recargar muestra «Sí» o «No» según la elección.                                                                    |
| Edición y cancelación | Cambiar de «No» a «Sí» y viceversa persiste tras recargar. Cancelar y cambiar el estado de la categoría conservan el último valor guardado.                                                         |
| Búsqueda              | Con nombres y notas neutros, escribir «si», «SÍ» o «no» filtra de inmediato por la columna. Limpiar recupera la lista. Nombre y notas siguen siendo buscables.                                      |
| Compatibilidad        | Leer una categoría antigua devuelve falso sin escribir. Crear omitiendo el campo guarda falso. Editar solo notas desde un cliente anterior conserva un verdadero ya guardado.                       |
| Validación            | Enviar `null`, `1` o `"false"` en alta y edición produce un rechazo sin cambios en la categoría ni en la reserva del nombre.                                                                        |
| Permisos              | Probar administrador, solo Ver, Ver con Crear, Ver con Editar y sesión sin Ver. Comprobar cada acción en pantalla y por solicitud directa, incluida la denegación por revocación.                   |
| Aislamiento           | Con un activo ya asignado, cambiar la opción y realizar otra entrega durante la etapa 1. El cambio solo afecta a la categoría y la entrega sigue el flujo vigente sin generar pendientes ni folios. |

Aplicar también RESP-023 al formulario y al listado. Los casos siguientes se validarán según el [orden de desarrollo](tareas.md#orden-de-desarrollo).

## Etapa 3. Categorías y custodia

- RESP-002: activar o desactivar la exigencia y cambiar el modelo tras una entrega. La entrega anterior conserva su decisión y la siguiente utiliza la configuración vigente.
- RESP-003: asignar en ambas categorías con Ver y Asignar de Activos y sin permisos documentales. Solo la categoría marcada genera un pendiente sin folio. Asignar sigue pidiendo únicamente destinatario. Una referencia rota produce un error recuperable sin escritura parcial.
- RESP-004: repetir una solicitud de entrega, simular escrituras simultáneas y fallo al crear el pendiente. Debe haber una sola custodia y obligación coherentes o ninguna. Una segunda entrega tras devolución usa una clave distinta, incluso para el mismo titular.

## Autorización y navegación · RN-RESP-004–006

- RESP-005: dar Ver propias a una persona activa sin áreas ni permisos de Activos. Tras vincular su UID solo puede consultar sus documentos, sin directorio, notas internas, pendientes sin emitir ni acceso a inventario. La entrega previa al primer inicio de sesión conserva su titular.
- RESP-006: alterar usuario, ID, ruta, cursor y referencia del PDF para intentar leer documentos de un homónimo. Denegar sin revelar datos ni totales ajenos. También el administrador ve solo sus documentos en la vista personal.
- RESP-007: comprobar cada acción con y sin Ver generales, cero áreas, área A, áreas A y B, administrador, cuenta inactiva y solicitud anónima. Generar, confirmar y anular son independientes. Ver generales no concede Ver propias ni acceso al catálogo de Usuarios.
- RESP-008: retirar permiso o área con lista, diálogo, vista previa o descarga en curso. Revalidar, descartar resultados tardíos y cerrar solo lo afectado. Un mapa antiguo no borra permisos nuevos. Cambiar de sesión no recupera documentos de la anterior.
- RESP-009: probar combinaciones de ambos permisos de lectura, grupo vacío, configuración solo para admin, enlace directo y regreso a Dashboard por revocación. El menú y las rutas coinciden con el registro tipado.

## Listas y elaboración · RN-RESP-007–012

- RESP-010: buscar dinámicamente por folio, placa, receptor, serie, marca y valores visibles. Combinar área, categoría, fechas y estados. Comprobar paginación, indicadores, cero resultados y aislamiento de totales y cursores entre áreas.
- RESP-011: comprobar la columna y ficha de Activos con y sin lectura general, bien disponible, exento, pendiente, por firmar, confirmado y custodia antigua sin decisión. No hacer una consulta documental por fila. Confirmar o anular actualiza la proyección aun con caché vigente.
- RESP-012: emitir con serie e imagen ausentes, precio desconocido, importe cero y valor distinto del precio de compra. Verificar estado físico, accesorios, observaciones y firmantes. No modificar datos del activo ni inventar importes o fechas.
- RESP-013: revisar una vista previa en carta con acentos, nombres largos, accesorios extensos y salto de página. Contrastar logotipo, lugar, fecha, datos en dos columnas, imagen, texto aprobado y tres firmas con la referencia institucional. Cancelar no consume folio ni conserva PDF.
- RESP-014: cambiar plantilla, imagen, firmantes o versión del activo entre vista previa y emisión. Exigir revisión al detectar discrepancia. Tras emitir, modificar esos datos y verificar que la descarga conserva los mismos bytes y datos originales.

## Folios, archivo y vista personal · RN-RESP-008 y RN-RESP-013–014

- RESP-015: con corte sintético 232, emitir dos custodias concurrentes y reintentar la misma solicitud. Comprobar 233 y 234 una vez cada uno, sin afectar la serie de placas. Bloquear la emisión ordinaria sin corte válido.
- RESP-016: interrumpir la generación después de reservar y después de escribir el archivo privado. El reintento recupera el mismo número y original. Probar acceso anónimo, URL manipulada, lectura directa, objeto no finalizado y tentativa de subir un escaneo. Ninguna concede acceso.
- RESP-017: verificar Vigentes e Histórico con varios bienes de la misma persona, cambio de nombre y reasignación del mismo bien a otro titular. Comprobar que cada persona conserva solo sus emisiones y se distingue el original sin firmas de la confirmación administrativa.

## Confirmación, cierre y corrección · RN-RESP-015–017

- RESP-018: probar casillas desmarcadas, una sola marcada, fecha futura y fecha previa a la entrega. Solo confirmar datos válidos con permiso. Verificar autor, hora del servidor, fecha efectiva, versión y observación interna, sin adjunto, nueva custodia ni duplicación por doble clic.
- RESP-019: devolver antes de emitir, antes de confirmar y después de confirmar. Conservar el último estado y la incidencia que corresponda. La devolución funciona aunque el titular esté inactivo o el operador carezca de permisos documentales.
- RESP-020: trasladar el bien de A a B manteniendo la custodia y comprobar la política territorial acordada. El PDF conserva los datos originales y el titular conserva su acceso. La devolución usa el área actual del activo.
- RESP-021: anular con y sin motivo. Conservar original, confirmaciones y folio. La custodia sigue vigente. Una sustitución autorizada enlaza ambas versiones con nuevo número y exige nueva confirmación. Reimprimir no consume folio.
- RESP-022: competir emisión contra devolución y confirmación contra anulación. Evitar dos documentos vigentes, publicación tardía de un archivo y confirmación de un folio sustituido. Registrar el resultado recuperable y comprobar que una respuesta tardía no vuelve a abrir la entrega.

## Validación transversal · RN-RESP-001–017

- RESP-023: revisar diálogos, teclado, foco, etiquetas, contraste, lector de pantalla y 320 px. Medir primera fila, foto, vista previa y descarga por separado, en frío y repetición con mínimo cero. La lista no debe cargar el generador PDF.
- RESP-024: simular activación con custodias previas, folios repetidos, series ausentes, titular ambiguo y hoja marcada «Asignado». Separar los casos para conciliación sin generar documentos, confirmar firmas ni realizar una migración real.
