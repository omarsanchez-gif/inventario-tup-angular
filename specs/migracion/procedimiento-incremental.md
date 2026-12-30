# Procedimiento vigente por módulo y lote

[ADR-013](../decisiones/ADR-013-migracion-incremental.md) · [Criterios](criterios-aceptacion.md) · [Corte técnico](../auditorias/etapa-4-0-preparacion.md)

## Secuencia y dependencias

4.0 prepara y contrasta el destino. No concede permisos de extracción, ensayo, carga, saneamiento ni apertura. Sistemas aceptó [4.1 Campus](etapa-4-1-campus-local.md) sin altas y [4.2 Categorías](etapa-4-2-categorias-local.md) con 115 altas el 28 de diciembre de 2026. La excepción del lote A terminó y no cambia las garantías generales ni habilita otra carga con el [mecanismo local](mecanismo-categorias.md). [4.3 Fabricantes](etapa-4-3-fabricantes-local.md) cerró bajo aceptación condicionada el 28 de diciembre con 129 altas y 131 registros verificados. Su excepción independiente terminó. [4.4 Áreas](etapa-4-4-areas-local.md) cerró el 29 de diciembre de 2026 por aceptación condicionada con 29 áreas verificadas y dos contadores conciliados. La excepción se agotó. La integración del [manual y las pruebas de Áreas](etapa-4-4-areas-local.md#manual-del-adaptador) no repite la operación ni habilita escrituras. [4.5 Modelos](etapa-4-5-modelos-local.md) cerró el 29 de diciembre por aceptación condicionada con 732 altas, 736 modelos y 736 reservas. El despliegue y la ventana específicos se agotaron. No se hereda autorización de ejecución. Desde 4.6 los módulos siguen **sin iniciar**. Cada fila exige aceptación expresa de la anterior además de las dependencias que se indican.

| Etapa | Alcance                            | Validación específica futura                                                                    |
| ----- | ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| 4.1   | Campus                             | Decisión de códigos, equivalencias y colisiones con claves protegidas.                          |
| 4.2   | Categorías                         | Normalización aprobada, claves, tratamiento de entradas sin uso y políticas.                    |
| 4.3   | Fabricantes                        | Equivalencias y fabricante desconocido autorizado.                                              |
| 4.4   | Áreas                              | Sede aprobada por área, homónimos, referencias históricas y coberturas.                         |
| 4.5   | Modelos                            | Categoría y fabricante, variantes, paginación y selección completa.                             |
| 4.6   | Fotografías de modelos             | Modelo aceptado, versión privada, integridad y miniaturas.                                      |
| 4.7   | Usuarios y correspondencias        | UID, perfil, permisos y coberturas intactos. Identidad resuelta por Sistemas.                   |
| 4.8   | Activos sin archivar               | Modelo, placa global, estado, adscripción o excepción comprobada. Sin disponibilidad operativa. |
| 4.9   | Histórico                          | Unicidad entre vistas y preservación de vínculos y estado de archivo.                           |
| 4.10  | Fotografías individuales           | Activo verificado, hash y privacidad, prioridad y sustitución segura.                           |
| 4.11  | Entregas, devoluciones y custodias | Encadenamiento, destinatario, historia y saldo vigente sin efectos administrativos.             |
| 4.12  | Conciliación integral              | Referencias, balances, duplicados, fotografías, cambios de origen, seguridad y reversibilidad.  |

## Ciclo obligatorio para cada módulo

1. Sistemas identifica instancia, alcance de solo lectura, custodio, canal protegido, finalidad y vigencia. Autoriza por separado extraer el origen y ensayar. No se reutilizan permisos de otros módulos.
2. Contrastar las condiciones previas de los criterios. Ensayar con una copia autorizada en laboratorio efímero sin acceso operativo, credenciales del destino, red externa, correo, tareas ni salida de archivos personales. Registrar huellas, versión de reglas y código, incidencias y diferencias contra un saldo aprobado. Sin escrituras en destino.
3. Sistemas revisa el informe de diferencias y resuelve las excepciones. **Aprobar el ensayo no autoriza la carga.** Verificar primero la protección integral del destino. Enviar a decisión una solicitud de carga con módulo, proyecto, SHA, huella y cantidades del lote, dependencias aceptadas, excepciones, responsable, vigencia, comprobaciones y plan de retorno. Exigir consentimiento explícito para ese conjunto exacto.
4. Antes de operar volver a cotejar identidad, saldo y revisiones de destino, código y lote. Ante deriva, detener y conciliar. Renovar la autorización si cambia el lote, el alcance o sus condiciones. Incorporar solo lotes autorizados, con punto de control por unidad atómica y bloqueo ante divergencias. Sin llamar a los flujos operativos de alta o entrega.
5. Volver a leer por claves, contrastar relaciones y visibilidad permitida, contadores, serie, archivos y ausencia de avisos, folios, alta de permisos, agenda o tareas. Adjuntar diferencias y resolución. El siguiente módulo permanece detenido hasta aceptación explícita y fehaciente de Sistemas.

## Registro privado y reanudación

Diseño de control externo. No se define colección ni formato de importación. Un registro por intento, anexado sin sobrescribir la evidencia anterior. Contiene ID de lote y módulo, instancia, entidad, corte y versión de origen, versión de código y reglas, huella de contenido, dependencias, revisión anterior del destino, autorizaciones y vencimiento, responsable, estado, última unidad confirmada, marcas de tiempo, saldos de entrada y salida, incidencias, evidencias de verificación, decisión y referencia al retorno protegido.

Conservar en mapa restringido la clave estable (instancia, entidad, ID original), ID destino, equivalencia aprobada si varios orígenes convergen, hash normalizado de origen y revisión de destino antes y después. Diferenciar alta, vínculo a preexistente, variación autorizada, idéntico y excepción. Toda fila tiene un único resultado. Conciliar por separado documentos, relaciones y objetos. El saldo final es el inicial más altas menos bajas autorizadas, considerando las variaciones de estado entre vistas. Nunca contar un vínculo como alta.

Estados previstos: propuesta, ensayo, en revisión, autorizado para carga, en incorporación, detenido, verificado, aceptado o revertido. La transición exige la evidencia correspondiente. Antes de reanudar, comprobar huella y último punto confirmado contra el destino. Misma clave y versión ya conciliadas se reconocen sin repetir efectos. Una edición humana, reserva nueva, hash diferente, escritura parcial o conflicto de vínculos detiene la unidad y sus dependientes. No deducir éxito del último intento ni volver a emitir avisos.

Para volver atrás, congelar el proceso y aislar la parte incompleta. Inventariar escrituras confirmadas y deshacer por dependencias inversas, empezando por movimientos y referencias y terminando por catálogos. Solo bajo autorización de retorno y si coincide la revisión posterior del lote. Preservar preexistentes, ediciones posteriores, permisos, historia y numeración. Ante conflicto detener y conciliar manualmente. No borrar en cascada, reutilizar folios ni reemplazar la base activa con una copia.

## Protección antes de cargar y corte final

Los borradores quedan fuera de las colecciones operativas, sus cachés, índices de aplicación, contadores y objetos accesibles. Antes de cualquier carga demostrar una separación efectiva y el bloqueo de escritura operativa en destino, incluso para llamadas directas, tareas diferidas y reintentos. Si una ruta puede publicar bienes incompletos, mostrar datos personales, activar correo, crear documentos, mover custodias o conceder acceso, detener. Las reglas de cliente no limitan por sí solas al SDK administrativo. El inventario de referencias y el control de visibilidad deben incluir consultas personales, exportaciones y URLs temporales.

Mantener Snipe-IT como única fuente operativa. En cada comparación registrar la marca de corte y la huella por entidad del respaldo autorizado más reciente. Comparar por identidad y contenido con el mapa de cada lote. Separar altas, cambios, bajas o archivos, reasignaciones, devoluciones, cambios o pérdida de fotos y diferencias manuales en destino. Una ausencia no justifica eliminar. Conciliar también las operaciones entre cortes y la cadena de custodias, aunque el estado final coincida. Renovar ensayo y permiso para toda diferencia que cambie el lote.

En fase 5 Sistemas fijará responsables, ventana y criterios de retorno. Suspender movimientos y procesos automáticos de origen y destino, drenar o aislar colas, verificar el cese de escrituras, obtener último respaldo y marca de cierre, comparar todas las diferencias, aplicar solo las aprobadas y verificar saldo e integridad. Sin pérdida de movimientos. Ante conflicto mantener destino cerrado y decidir retorno a la fuente única con registro de la ventana. Solo tras dictamen de reversibilidad, conversión aprobada y autorización independiente de apertura podrá habilitarse la captura en TUP y mantenerse el origen en consulta. Nunca habilitar doble escritura.
