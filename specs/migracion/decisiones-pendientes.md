# Decisiones de Coordinación de Sistemas · Etapa 3.1

## Adenda de Sistemas · 26 de diciembre de 2026

[ADR-013](../decisiones/ADR-013-migracion-incremental.md). Referencias comunicadas para planificación, pendientes de actualizar al corte final. Se conservan 5.070 bienes, incluidos 1.630 archivados, el historial completo y 3.217 custodias vigentes. Fotografías privadas con prioridad modelo, individual y predeterminada. El expediente privado conserva el contraste con el destino sin identificar personas o bienes. No se consultó el origen.

- DEC-MIG-004/005. Dos campus, Tecplayacar y Facultad de Ciencias de la Salud. Consolidar 7, 11 y 12 de FCS. GABINETE corresponde a Tecplayacar. Conservar equivalencias y normalización autorizadas, General Tecplayacar y General FCS. TUP y FCS permanecen propuestos como códigos. No crear registros.
- DEC-MIG-003/006. Fabricante «No especificado» autorizado. Conciliar la serie antes de asignar nuevas placas a los diez bienes de Criminología. No consumir números ni resolver otras disputas por analogía.
- DEC-MIG-005/009/011. [Excepción territorial](matriz-equivalencias.md) para 57 bienes. Conservar toda custodia acreditada. Un estado de cuenta de origen no concede permisos. Proteger UID, perfiles, accesos y coberturas actuales. Solo Sistemas administra globalmente, emite responsivas y programa mantenimientos. DEC-MIG-012/013 se aplica a cada lote y reintento.
- Las demás cuestiones siguen en su estado anterior. Resolver remanentes de 002, 006, 008, 009, 011, 016 y 018 con evidencia y antes del hito afectado. Mantener 015, 019, 021 y 022 a decisión de Sistemas. 023 sigue fuera del primer corte. Ninguna propuesta de código, margen, interrupción, pérdida, retención o saldo queda aprobada por esta adenda.

La tabla y las fichas originales conservan el estado histórico de 3.1.

**Cierre documental de 3.1 · 21 de diciembre de 2026 · Coordinación de Sistemas**

[Acta de cierre y alcance](contrato-migracion.md#10-cierre-oficial-de-la-etapa-31) · [Criterios de aceptación](criterios-aceptacion.md) · Referencia de análisis `98b6f60`.

## Estado de las 28 decisiones

| Estado                                | Originales | Adicionales | Total | Identificadores DEC-MIG                                                   |
| ------------------------------------- | ---------: | ----------: | ----: | ------------------------------------------------------------------------- |
| Aprobada                              |         10 |           5 |    15 | 003, 004, 005, 007, 010, 012, 013, 014, 017, 020, 024, 025, 026, 027, 028 |
| Sustituida por una nueva decisión     |          1 |           0 |     1 | 001                                                                       |
| Parcialmente resuelta                 |          6 |           0 |     6 | 002, 006, 008, 011, 016, 018                                              |
| Pendiente de validación con el origen |          1 |           0 |     1 | 009                                                                       |
| Pendiente de decisión                 |          5 |           0 |     5 | 015, 019, 021, 022, 023                                                   |

Las 23 originales y las cinco adicionales se cuentan una sola vez. 001 quedó resuelta por sustitución. En 014 se aprobó la prioridad del modelo. En 018 se aclaró el volumen y se mantiene pendiente el margen de crecimiento. Las decisiones diferidas conservan su estado y su plazo. El cierre de la definición no autoriza implementar, intervenir datos, desplegar o iniciar la migración.

## Alcance del cierre y decisiones diferidas

- **Definición funcional cerrada.** La Coordinación aprobó 026, 027 y 028. Quedan fijados la autorización de las transferencias, el tratamiento de las responsivas y la continuidad del mantenimiento. La excepción posterior de orden [ADR-009](../decisiones/ADR-009-secuencia-3-3.md) permitió 3.3 durante el diagnóstico de 3.2. El [ADR-010](../decisiones/ADR-010-cierre-administrativo-3-2.md) registra el cierre administrativo sin aceptar riesgos.

- **Diseño técnico.** La transacción única viene exigida por 025. El control de versión, la clave de reintento, los cursores y la separación de las referencias se justifican en el [contrato](contrato-migracion.md). La consulta secundaria de fotos es una recomendación de interfaz. Ninguno de estos mecanismos está implementado por esta revisión.
- **Antes del ensayo.** Concretar las políticas de catálogo, excepciones e identificación, crecimiento, ventana y recuperación (002, 006, 008, 009, 011, 016, 018, 021, 022). La verificación física del origen necesita autorización independiente. Los controles de 3.2 conservan su exigencia antes de la fase 4 y las pruebas de 3.3 a 3.9 se acreditan por etapa, sin convertirlas en requisitos de cierre documental de 3.1.
- **Antes del corte definitivo.** Aprobar custodia y retención de soportes y saldo admisible (015 y 019). Establecer protección y plazo de cualquier copia antes de obtenerla. La evaluación de sincronización 023 es opcional.

Los casos que necesiten dictamen quedan aislados con evidencia original y sin sustituciones automáticas. Sistemas es la autoridad resolutoria. Las alternativas aún abiertas incluyen su impacto y plazo. Se documentará cada resolución posterior con fecha, alcance, autoridad y fundamento, sin incorporar datos personales al repositorio.

## A. Alcance de la migración

### DEC-MIG-001 · Inventario y movimientos completos

**Sustituida por una nueva decisión.** La Coordinación sustituyó la recomendación de diferir el historial. La decisión vigente exige conservar e incorporar todas las asignaciones y devoluciones, vigentes y anteriores, con el bien correspondiente.

Se admite fraccionar la ejecución si se conservan los vínculos entre lotes, incluidos los de responsables que ya no están activos.

**Aplicación.** El alcance obliga a conciliar los movimientos por bien y titular en Activos e Histórico antes de cerrar la migración. El modo de incorporación queda pendiente de validación y autorización.

## B. Categorías, fabricantes y modelos

### DEC-MIG-002 · ¿Qué entradas sin uso quedarán disponibles al operar?

**Parcialmente resuelta.** Categorías, fabricantes y modelos están incluidos en el alcance total, también los relacionados con archivados. No se infiere permiso para descartar entradas sin uso.

En [4.5 R2](etapa-4-5-modelos-local.md) se incorporaron activos los 16 modelos aptos sin uso del corte. Los cuatro restantes son dos alias y dos marcadores preservados. No se resuelve aquí la habilitación general de otros catálogos.

- **A.** Mantener inactivas las referencias inactivas y someter a revisión las que carecen de evidencia. Evita reactivar conceptos obsoletos, pero exige revisión antes de volver a usarlos.
- **B.** Revalidar y habilitar antes de abrir todas las entradas que aún sean utilizables. Amplía las opciones, requiere más trabajo y podría reactivar duplicados.
- **Recomendación de Codex.** A con habilitación individual autorizada para usos confirmados.
- **Impacto operativo y sobre datos.** Catálogos y Activos. Afecta la disponibilidad de opciones y los saldos de capacidad.
- **Plazo.** Necesaria antes de la simulación. **¿Bloquea la implementación?** No de inicio. Condiciona el ensayo.

### DEC-MIG-003 · Variantes comerciales y modelos ambiguos

**Aprobada.** Sistemas resuelve si las variantes corresponden al mismo modelo. Puede solicitar fichas o consultar a otra área, sin segunda aprobación obligatoria. Conservar claves, fabricante, categoría, número y evidencia de la equivalencia. No fusionar por semejanza. Esta atribución no acredita todavía las correspondencias físicas.

## C. Campus, áreas y ubicaciones

### DEC-MIG-004 · Autoridad territorial

**Aprobada.** Sistemas valida y resuelve las equivalencias entre Campus, áreas y ubicaciones. La consulta al responsable del área es facultativa. Conservar las discrepancias pendientes de clasificación hasta su dictamen. Esta responsabilidad institucional no otorga permisos adicionales a un perfil de la aplicación.

### DEC-MIG-005 · Adscripción y destino

**Aprobada.** Las áreas que creará Sistemas corresponderán a las ubicaciones de Snipe-IT. La adscripción se acredita por la correspondencia validada por Sistemas, identificando el Campus y separando la función de destino. Priorizar el catálogo de Áreas. La coincidencia de nombre o la ubicación predeterminada no bastan. El contraste por ID, sede y vigencia será una comprobación posterior. Un caso no verificable permanece pendiente.

## D. Identificación y placas patrimoniales

### DEC-MIG-006 · ¿Cómo regularizar bienes sin placa o con placa disputada?

**Parcialmente resuelta.** Sistemas resuelve las placas duplicadas y los bienes sin identificación. Original, ceros y serie se preservan. Falta concretar la vía de regularización si no se recupera una placa válida.

Se conservan las placas originales válidas y existe una sola serie. Una fila sin identidad patrimonial confiable no debe publicarse.

- **A.** Exigir regularización institucional en origen antes del corte. Simplifica la conciliación, puede retrasar el corte y exige conservar la evidencia previa.
- **B.** Mantener la fila pendiente hasta una resolución patrimonial separada. Evita cambios apresurados, prolonga la doble consulta y puede dejar un bien fuera de operación.
- **Recomendación de Codex.** A cuando sea posible y B solo como excepción identificada. Nunca generar una placa sustitutiva durante la carga.
- **Impacto operativo y sobre datos.** Activos, Histórico y serie. Protege la siguiente emisión, el inventario físico y el vínculo original.
- **Plazo.** Necesaria antes de la simulación. **¿Bloquea la implementación?** No de inicio. Condiciona el ensayo.

### DEC-MIG-007 · Coincidencia con registros del destino

**Aprobada.** Sistemas resuelve directamente cualquier coincidencia dudosa o protegida. Preservar originales, usuarios, identidades y vínculos hasta el dictamen. No sustituir ni unir automáticamente fichas. El saneamiento de pruebas se planifica por separado, con autorización propia. La regularización de una placa ausente o disputada se mantiene en 006.

## E. Estados y activos archivados

### DEC-MIG-008 · ¿Qué tratamiento dar a las tres etiquetas de objetos excluidas del selector?

**Parcialmente resuelta.** Sistemas resuelve estados inconsistentes. Conservar etiqueta y tipo originales. Falta fijar el valor operativo de cada caso o aprobar una equivalencia acreditada por grupo.

El tipo documentado es utilizable. El uso de un objeto como etiqueta no demuestra el estado físico o administrativo correcto.

- **A.** Validar cada bien afectado y asignar una etiqueta admitida con respaldo. Reduce errores, requiere revisión y puede dejar casos abiertos.
- **B.** Aprobar una equivalencia por etiqueta para todo el conjunto verificado. Es rápida, exige homogeneidad y puede ocultar excepciones.
- **Recomendación de Codex.** A. Conservar etiqueta y tipo de origen y la condición de asignación independiente.
- **Impacto operativo y sobre datos.** Activos e Histórico. Condiciona vista, disponibilidad y conciliación de etiquetas.
- **Plazo.** Necesaria antes de la simulación. **¿Bloquea la implementación?** No de inicio. Condiciona el ensayo.

## F. Usuarios, asignaciones y custodias

### DEC-MIG-009 · Comprobación pendiente de la identidad de colaboradores

**Pendiente de validación con el origen.** Sistemas declara vigentes las asignaciones personales a colaboradores activos y reporta 50 usuarios. El número no demuestra la identidad de los destinatarios. Sistemas resolverá las discrepancias sin conceder acceso por coincidencia.

Comprobar por separado personas vigentes, anteriores y destinos físicos. Validar el padrón y tratar coincidencias ambiguas con evidencia individual. No interpretar el estado vigente como prueba de identidad pasada.

El nombre por sí solo no vincula una persona de origen a un perfil de TUP.

- **A.** Padrón institucional validado que vincule la identidad de origen con el ID de Usuarios. Reduce homónimos, necesita actualización y puede excluir personas sin correspondencia.
- **B.** Acreditación manual por expediente para cada entrega. Cubre excepciones, requiere intervención y admite errores de transcripción.
- **Recomendación de Codex.** A con B documentada para discrepancias. No crear cuentas ni permisos al importar.
- **Impacto operativo y sobre datos.** Usuarios, Activos y vistas personales. Define qué titular puede consultar información y evita asociarla a terceros.
- **Plazo.** Necesaria antes de la simulación. **¿Bloquea la implementación?** No de inicio. Condiciona el ensayo.

### DEC-MIG-010 · Vigencia acreditada sin fecha original

**Aprobada.** Mantener vigente la custodia cuyo responsable esté comprobado y mostrar «Fecha histórica desconocida». No usar la fecha de incorporación como entrega. Distinguir una devolución acreditada sin fecha de una custodia abierta. Seguir exigiendo fecha real para operaciones nuevas. La aprobación funcional no acredita compatibilidad de los lectores, pendiente en 3.3.

### DEC-MIG-011 · Asignaciones físicas y personas sin correspondencia

**Parcialmente resuelta.** Una ubicación acreditada puede recibir un bien. Permanece ocupado hasta devolución, liberación o transferencia válida. Los antiguos responsables se conservan sin cuenta. Sistemas resolverá los titulares no identificados. Falta precisar la regularización de los casos que sigan sin identidad acreditada al corte.

Hasta entonces conservar la relación declarada, sin habilitar entrega, acceso personal ni comunicaciones. Una asignación física válida no se trata como persona sin identificar.

Es necesario separar la conservación del movimiento y la disponibilidad del equipo.

- **A.** Mantener la referencia sin identificar en revisión hasta obtener dictamen de Sistemas. Impide una entrega doble, pero puede demorar la disponibilidad.
- **B.** Solicitar a Sistemas una verificación física antes del corte y acreditar la situación presente sin reconstruir la pasada. Reduce incertidumbre y exige coordinación presencial.
- **Recomendación de Codex.** A hasta que B u otra evidencia acrediten la situación real. No deducir una liberación de la falta de identidad.
- **Impacto operativo y sobre datos.** Activos, Histórico y Usuarios. Afecta totales, posibilidad de reasignación y acceso personal.
- **Plazo.** Antes del ensayo. No impide diseñar el bloqueo preventivo ni operar con destinos ya acreditados.

## G. Responsivas históricas

### DEC-MIG-012 · Efectos documentales de incorporar el inventario

**Aprobada.** Incorporar bienes, asignaciones y movimientos sin crear responsivas nuevas o pendientes, folios, correos, notificaciones, firmas ni movimientos administrativos ficticios. Mantener intactos los expedientes existentes. Las operaciones posteriores conservan sus reglas. Sheets y Autocrat siguen independientes. CA-07 exigirá evidencia también ante reintentos.

## H. Mantenimiento

### DEC-MIG-013 · Efectos de agenda y comunicación

**Aprobada.** La migración no crea mantenimientos, reservas de horario, invitaciones, avisos ni alteraciones de expedientes. Sistemas declara que no hay servicios en Snipe-IT. Las operaciones nuevas se rigen por las reglas de Mantenimiento. El tratamiento de una transferencia operativa durante una visita se delimita aparte en 028.

## I. Imágenes y documentos

### DEC-MIG-014 · Fotografías y documentos

**Aprobada.** Conservar fotografías de ambos tipos y mostrar como principal la del modelo cuando sea válida. Si falta o no es válida, utilizar la del activo y después la imagen predeterminada. Se sustituye la propuesta de priorizar la individual. No hay facturas, garantías ni otros adjuntos que incorporar según Sistemas. Sheets sigue separado.

**Propuesta adicional.** Ofrecer la foto individual en la ficha mediante consulta bajo demanda si la principal es la del modelo. No se presupone aprobación de esa vista ni de cambios al PDF. Véase el [incremento de 3.6](contrato-migracion.md#7-fotografías-de-modelo-y-de-activo).

### DEC-MIG-015 · ¿Quién custodiará originales y evidencias de transición y por cuánto tiempo?

**Pendiente de decisión.** El historial y las dos clases de fotografía están incluidos. Queda por definir la custodia y retención de originales, copias de transición, incidencias y trazas protegidas.

Conservar ambas clases de fotografía y todo el historial establece el alcance. La retención de los soportes de transición y el acceso requieren política propia.

- **A.** Conservar originales bajo custodia institucional con permisos y plazos por clase. Es verificable, requiere espacio y una política de respaldo.
- **B.** Mantener también un acervo restringido de origen por un periodo de transición. Facilita contraste, duplica costes y exige controlar accesos.
- **Recomendación de Codex.** A, con B temporal si es necesaria. Nunca retirar la única copia íntegra ni reemplazar el historial migrado por un enlace.
- **Impacto operativo y sobre datos.** Archivo, Sistemas y áreas responsables. Determina la continuidad de consulta y el periodo de exposición.
- **Plazo.** Necesaria antes de la migración definitiva. **¿Bloquea la implementación?** No de inicio. Condiciona la carga definitiva.

## J. Registros incompletos y excepciones

### DEC-MIG-016 · ¿Qué descripción se acepta si falta el nombre del bien?

**Parcialmente resuelta.** Sistemas resuelve registros incompletos y protege el original. Falta acordar la denominación admisible cuando no se pueda recuperar el nombre del bien.

Las altas nuevas exigen nombre. Reemplazarlo por un texto genérico puede esconder errores.

- **A.** Completarlo con una fuente patrimonial acreditada y revisión individual. Da precisión, requiere tiempo y puede dejar excepciones.
- **B.** Permitir la denominación oficial del modelo tras aprobación expresa y conservar que faltaba en origen. Acelera, pierde diferenciación y puede confundir ejemplares.
- **Recomendación de Codex.** A. Usar B solo como regla aprobada para casos definidos y trazables.
- **Impacto operativo y sobre datos.** Activos e Histórico. Afecta búsqueda, legibilidad y trazabilidad del nombre.
- **Plazo.** Necesaria antes de la simulación. **¿Bloquea la implementación?** No de inicio. Condiciona el ensayo.

### DEC-MIG-017 · Precios en pesos mexicanos

**Aprobada.** Se confirma MXN como moneda de origen. Conservar el importe, dos decimales y la diferencia entre cero y desconocido, sin conversión automática. Garantizar coherencia de Activos y Responsivas.

La plantilla puede presentar otra moneda. La resolución debe preservar el importe y la divisa originales y mantener intactos los PDF emitidos.

**Aplicación.** Exigir igualdad de importes en la ficha, la vista previa y la emisión. Las incompatibilidades requieren revisión antes de publicar el valor. El ajuste funcional queda pendiente de autorización.

## K. Capacidad y crecimiento de catálogos

### DEC-MIG-018 · ¿Qué crecimiento se debe reservar en cada catálogo?

**Parcialmente resuelta.** Sistemas reporta 6.000–7.000 activos incluidos los archivados, 736 modelos y 50 usuarios. El [ensayo de Modelos](etapa-4-5-modelos-local.md) confirmó 736 vigentes en origen. Sistemas adoptó 1.000 como volumen de planificación de Modelos, con margen de 264 sobre la proyección R2. Queda pendiente el margen de los demás catálogos.

El [diagnóstico de 3.1](limites-catalogos.md) registraba un déficit de 236 frente al antiguo límite de 500. La paginación posterior se probó localmente. El control de capacidad de 4.5 se acreditó para su lote. Las cargas posteriores requieren su propia validación. La cifra de personas de origen no determina el saldo tras preservar los perfiles de TUP.

- **A.** Reservar el crecimiento estimado de los próximos doce meses por entidad. Permite operar tras el corte, requiere proyección y puede quedarse corto.
- **B.** Fijar una reserva porcentual institucional por catálogo. Es sencilla, puede sobredimensionar unos y agotar otros.
- **Recomendación de Codex.** A con cifras aprobadas y revisión periódica. Si falta previsión, definir una reserva conservadora explícita antes del ensayo.
- **Impacto operativo y sobre datos.** Usuarios, Campus, Áreas, Categorías, Fabricantes y Modelos. Afecta altas, consultas y posibilidad de crecimiento.
- **Plazo.** Necesaria antes de la simulación. **¿Bloquea la implementación?** No de inicio. Condiciona el ensayo.

## L. Conciliación y aceptación de resultados

### DEC-MIG-019 · ¿Qué saldo pendiente permite la apertura?

**Pendiente de decisión.** El alcance total obliga a conservar todas las filas, movimientos y fotos. Falta la política sobre apertura operativa con excepciones tratadas de forma individual.

El balance puede cuadrar aunque queden bienes sin publicar. Deben seguir visibles en el expediente de clasificación.

- **A.** Cero pendientes para abrir. Maximiza integridad, puede alargar el corte y prolongar la operación anterior.
- **B.** Apertura parcial por excepción documentada con motivo, volumen, responsable, plazo y revisión. Permite continuidad, exige doble seguimiento y puede omitir bienes en reportes.
- **Recomendación de Codex.** A por defecto. B solo con aceptación concreta y sin exponer bienes ambiguos, perder referencias ni comprometer la serie.
- **Impacto operativo y sobre datos.** Inventario, Histórico y reportes. Define qué totales pueden considerarse operativos.
- **Plazo.** Necesaria antes de la migración definitiva. **¿Bloquea la implementación?** No de inicio. Condiciona la carga definitiva.

### DEC-MIG-020 · Acceso a cifras institucionales

**Aprobada.** Solo un perfil canónico activo de Administración puede consultar el total institucional. El resto se limita a sus permisos y áreas vigentes, incluso en Dashboard, Activos, Histórico, reportes, contadores, exportaciones y cualquier agregado o respuesta backend. El servidor debe impedir tanto la entrega directa como la inferencia indirecta. CA-21 requiere validación futura.

## M. Continuidad operativa y transición entre sistemas

### DEC-MIG-021 · ¿Qué ventana y autoridad se usarán para el corte y la reapertura?

**Pendiente de decisión.** Se eligió el proyecto actual como destino (024). La ventana, la autoridad de reversión y la de reapertura no quedan fijadas por la atribución de resolver excepciones. El saneamiento exige permiso propio.

Altas paralelas podrían alterar placas, custodias y saldos después del recuento.

- **A.** Congelar movimientos y altas en ambos extremos, conciliar y abrir por acta. Simplifica control, exige una pausa y podría acumular solicitudes.
- **B.** Permitir cambios hasta un corte final con un registro verificable de diferencias. Reduce la pausa, aumenta el trabajo y puede perder movimientos si faltan marcas.
- **Recomendación de Codex.** A. Designar quién detiene, autoriza reversión y firma la reapertura. B requiere contrato adicional y prueba de completitud.
- **Impacto operativo y sobre datos.** Sistemas e Inventario. Afecta disponibilidad, última emisión y vigencia de movimientos.
- **Plazo.** Necesaria antes de la simulación. **¿Bloquea la implementación?** No de inicio. Condiciona el ensayo.

### DEC-MIG-022 · ¿Qué interrupción y pérdida máxima tolera la institución por servicio?

**Pendiente de decisión.** La recuperación deberá cubrir también referencias históricas, archivos originales, versiones, permisos y los dos conjuntos de fotos. Todavía no hay objetivos aprobados.

No consta una restauración conjunta acreditada. Hace falta una política de continuidad para datos, archivos y accesos.

- **A.** Exigir un punto íntegro de corte sin pérdida de movimientos aceptados y fijar un plazo de recuperación. Prioriza integridad, requiere disciplina y podría prolongar la pausa.
- **B.** Establecer objetivos diferenciados por servicio con reconstrucción controlada de diferencias. Da flexibilidad, complica el cotejo y puede dejar referencias temporalmente incompletas.
- **Recomendación de Codex.** A para identidad, placas y custodias. Definir RTO y RPO medibles y aprobar cualquier diferencia por servicio antes de un ensayo.
- **Impacto operativo y sobre datos.** Continuidad e infraestructura. Determina qué se debe demostrar antes de reabrir. Corresponde a CON-3 y CON-4, sin ejecutar 3.2.
- **Plazo.** Necesaria antes de la simulación. **¿Bloquea la implementación?** No de inicio. Condiciona el ensayo.

### DEC-MIG-023 · ¿Se necesita una evaluación posterior de sincronización recurrente?

**Pendiente de decisión.** Posibilidad opcional fuera del primer corte. No condiciona la decisión de migración ni autoriza sincronización.

El contrato se limita a un corte. Mantener dos sistemas editables a futuro sería otra operación.

- **A.** Retirar la escritura en origen después de la transición aprobada. Reduce divergencias, concentra la operación y depende de la recuperación del destino.
- **B.** Estudiar por separado una integración posterior. Puede atender una necesidad futura, añade mantenimiento y riesgos de conflicto.
- **Recomendación de Codex.** A para este contrato. B solo ante una necesidad adicional justificada.
- **Impacto operativo y sobre datos.** Sistemas y operación. Sin repercusión sobre la autorización actual ni sobre el cierre documental.
- **Plazo.** Opcional o mejora futura. **¿Bloquea la implementación?** No. Fuera del primer corte.

## N. Decisiones adicionales de esta consolidación

### DEC-MIG-024 · Destino definitivo

**Aprobada.** Conservar el identificador `inventario-stg` como futuro proyecto de producción. No se prevé un segundo proyecto por ahora. La conversión y el saneamiento requieren autorizaciones separadas. Es obligatorio retirar previamente la autorización continua de staging. Después, solo despliegues productivos expresamente autorizados y pruebas con emuladores. Ver [transición](contrato-migracion.md#9-transición-del-proyecto-actual-a-producción). La verificación de estas condiciones sigue pendiente conforme a ADR-010 y a las revisiones previas de las fases 4 y 5.

### DEC-MIG-025 · Movimientos entre personas y áreas

**Aprobada.** Admitir las ocho rutas de asignación, devolución, liberación y transferencia del [contrato](contrato-migracion.md#movimientos-operativos-después-de-la-migración). Las transferencias son directas, atómicas, con historial completo y sin disponibilidad intermedia. La adscripción es independiente. Las reglas 026 a 028 completan el alcance de las transferencias.

### DEC-MIG-026 · Permisos y cobertura de transferencias

**Aprobada.** El servidor verificará al confirmar que el operador esté activo y conserve autorización canónica, Ver, Asignar y cobertura de la adscripción y de todas las áreas físicas de origen y destino involucradas. Administración activa mantiene cobertura institucional. El destinatario personal activo puede recibir sin áreas asignadas. No se alteran automáticamente Campus ni adscripción. Rechazar cambios tras revocación, impedir duplicados y asegurar que la transferencia se complete íntegra o no produzca cambios.

### DEC-MIG-027 · Responsivas en entregas y transferencias

**Aprobada.** Solo una nueva entrega a persona cuya categoría requiera responsiva inicia la obligación conforme al flujo vigente. Asignar a un área conserva el movimiento sin crear una responsiva personal ni consumir folio. De persona a área, registrar la devolución y el cierre de la custodia de salida, actualizar la vigencia del expediente sin perder su historial y abrir la asignación física dentro de la misma transferencia. De área a persona, evaluar la categoría. Entre personas, conservar el expediente anterior y evaluar de forma independiente al nuevo receptor. La incorporación histórica conserva las exclusiones de 012 y 013.

### DEC-MIG-028 · Mantenimiento durante las transferencias

**Aprobada.** Conservar la visita, fecha, horario y cupo. Invalidar la invitación anterior aunque se hubiera aceptado, y pedir confirmación al nuevo custodio personal mediante una sola invitación válida. Sin correo personal cuando el destino sea un área. Si hay actividades registradas, preservar avances y exigir intervención técnica antes de completar la transferencia. Evaluar cualquier cambio físico y documentar las situaciones que requieren revisión. Los cierres conservan custodio, área y datos del momento de realización. Los hallazgos siguen vinculados al bien y conservan su seguimiento.

El [contrato de movimientos](contrato-migracion.md#movimientos-operativos-después-de-la-migración) detalla las ocho rutas y sus efectos. CA-20 exige comprobarlas con control de concurrencia, permisos y avisos antes de acreditar su implementación.

## Aplicación posterior de DEC-MIG-026 y 028

Se conserva el acta de las 28 decisiones. En la validación de 3.3, Sistemas ratificó el [alcance institucional de los permisos y la revisión técnica](../seguridad.md).
