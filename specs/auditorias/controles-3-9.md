# 3.9 · Contraste de los 60 controles de fase 2

Corte técnico del 26 de diciembre. Fuente de IDs, nombres y evaluación inicial: matriz 05 del consolidado del 21 de diciembre. Se preserva el alcance de sus doce muestras. Un «Cumple» se restringe al control y a la evidencia de repositorio y laboratorio. No certifica despliegue, adopción ni una base real. El [dictamen](etapa-3-9-regresion-cierre.md) identifica versiones y pruebas. El [seguimiento](seguimiento-hallazgos.md) conserva los riesgos, propietarios y condiciones de salida.

Se contrastan 60/60. Cobertura acreditada = controles con resultado completo, parcial o negativo entre seleccionados. Cumplimiento estricto = completos entre seleccionados. Los parciales no suman fracciones y los pendientes no cuentan como aprobados. La fase 2 tenía 28 completos, 19 parciales, tres negativos y diez pendientes. El cambio local se concentra en elegibilidad, área histórica, concurrencia, estabilidad, metadatos, ARE-033 y fecha desconocida. Es posible comprobar una lectura sin fecha y seguir debiendo su contraste con el origen.

| Área                        | Cumple | Parcial | Pendiente | Cobertura | Cumplimiento |
| --------------------------- | ------ | ------- | --------- | --------- | ------------ |
| Funcionalidad               | 4      | 1       | 0         | 100 %     | 80 %         |
| Arquitectura                | 3      | 2       | 0         | 100 %     | 60 %         |
| Seguridad                   | 3      | 1       | 1         | 80 %      | 60 %         |
| Integridad de datos         | 4      | 0       | 1         | 80 %      | 80 %         |
| Infraestructura             | 3      | 1       | 1         | 80 %      | 60 %         |
| Rendimiento                 | 2      | 2       | 1         | 80 %      | 40 %         |
| Costos                      | 2      | 1       | 2         | 60 %      | 40 %         |
| Experiencia y accesibilidad | 3      | 2       | 0         | 100 %     | 60 %         |
| Pruebas y CI                | 4      | 1       | 0         | 100 %     | 80 %         |
| Documentación               | 3      | 1       | 1         | 80 %      | 60 %         |
| Continuidad                 | 2      | 1       | 2         | 60 %      | 40 %         |
| Migración                   | 2      | 2       | 1         | 80 %      | 40 %         |
| Total                       | 35     | 15      | 10        | 83,33 %   | 58,33 %      |

## Funcionalidad

| ID    | Control                                     | Fase 2              | 3.9                 | Evidencia o límite                                                                     |
| ----- | ------------------------------------------- | ------------------- | ------------------- | -------------------------------------------------------------------------------------- |
| FUN-1 | Alta, edición y archivo territorial         | Cumple              | Cumple              | Alta y archivo bajo área origen y destino en users-emulator y navegador.               |
| FUN-2 | Entrega, devolución y obligación documental | Cumple              | Cumple              | Entrega, devolución e idempotencia documental, suites RESP y ACT.                      |
| FUN-3 | Agenda, cupo, respuesta y cierre            | Cumple              | Cumple              | Reserva, cancelación, reprogramación, respuesta y cierre, MAN.                         |
| FUN-4 | Pérdida de elegibilidad con reserva         | Cumple parcialmente | Cumple              | FUN-001, pérdida de elegibilidad bloqueada y cupo liberado una vez al cancelar.        |
| FUN-5 | Corrección integral tras interrupciones     | Cumple parcialmente | Cumple parcialmente | Compensación de imágenes y reservas, sin ensayo integral de interrupción del conjunto. |

## Arquitectura

| ID    | Control                                        | Fase 2              | 3.9                 | Evidencia o límite                                                                      |
| ----- | ---------------------------------------------- | ------------------- | ------------------- | --------------------------------------------------------------------------------------- |
| ARQ-1 | Componentes Angular y comprobación estricta    | Cumple              | Cumple              | Build estricto de ambas variantes y navegación OnPush.                                  |
| ARQ-2 | Estado reactivo y autorización tardía          | Cumple              | Cumple              | SessionScope, revocación por ruta y respuesta tardía de autorización.                   |
| ARQ-3 | Separación y facilidad de mantenimiento        | Cumple parcialmente | Cumple parcialmente | Mapa de 3.8 y separación del menú. Persiste concentración del backend de mantenimiento. |
| ARQ-4 | Grafo completo de dependencias y código muerto | Cumple parcialmente | Cumple parcialmente | Inventario de paquetes y artefactos. No se certifica ausencia de código muerto.         |
| ARQ-5 | Contratos frontend y backend de permisos       | Cumple              | Cumple              | Contrato tipado y comparador de permisos en traceability:check.                         |

## Seguridad

| ID    | Control                                           | Fase 2                 | 3.9                    | Evidencia o límite                                                                       |
| ----- | ------------------------------------------------- | ---------------------- | ---------------------- | ---------------------------------------------------------------------------------------- |
| SEG-1 | UID, perfil canónico y revocación                 | Cumple                 | Cumple                 | Perfil canónico, UID y permisos releídos tras revocación en sesión.                      |
| SEG-2 | Denegación directa en reglas de los dos servicios | Cumple                 | Cumple                 | Accesos directos denegados en reglas de Firestore y Storage locales.                     |
| SEG-3 | Separación personal y territorial                 | Cumple                 | Cumple                 | Lecturas personales sin áreas y rechazo de documentos ajenos, incluida búsqueda CAL-013. |
| SEG-4 | Gestión de dependencias y exposición              | Cumple parcialmente    | Cumple parcialmente    | Seis auditorías sin altas o críticas. Avisos de herramientas bajo ADR-011.               |
| SEG-5 | Acreditación de permisos efectivos del entorno    | Pendiente de comprobar | Pendiente de comprobar | IAM efectivo, cuentas y credenciales de la futura operación sin constancia actual.       |

## Integridad de datos

| ID    | Control                                            | Fase 2                 | 3.9                    | Evidencia o límite                                                                |
| ----- | -------------------------------------------------- | ---------------------- | ---------------------- | --------------------------------------------------------------------------------- |
| DAT-1 | Unicidad de placa e historial                      | Cumple                 | Cumple                 | Unicidad entre vistas, concurrencia y reserva transaccional de la placa.          |
| DAT-2 | Integridad de catálogos vivos                      | Cumple                 | Cumple                 | Pruebas CRUD con dependencias, claves y prohibición de retirar referencias vivas. |
| DAT-3 | Cobertura de bajas sobre históricos                | Cumple parcialmente    | Cumple                 | DAT-002, inmovilizar el área con historia y conservar acceso de origen.           |
| DAT-4 | Coherencia en reemplazos de imagen concurrentes    | Cumple parcialmente    | Cumple                 | CAL-001, versiones y compensación de variantes, incluida concurrencia de 3.6.     |
| DAT-5 | Capacidad restante frente a la cardinalidad fuente | Pendiente de comprobar | Pendiente de comprobar | Falta calcular seis saldos con equivalencias y margen aceptado, CA-05.            |

## Infraestructura

| ID    | Control                                               | Fase 2                 | 3.9                    | Evidencia o límite                                                                           |
| ----- | ----------------------------------------------------- | ---------------------- | ---------------------- | -------------------------------------------------------------------------------------------- |
| INF-1 | Separación de proyectos en pruebas                    | Cumple                 | Cumple                 | Proyecto demo y comprobaciones de host. Aislamiento de la futura sala de ensayo aparte.      |
| INF-2 | Límites de instancias en rutas de mayor uso           | Cumple                 | Cumple                 | Opciones de instancia en código sin cambio sobre el corte previo.                            |
| INF-3 | Hosting con encabezados y política de caché           | Cumple                 | Cumple                 | Configuración de firebase.json contrastada en repositorio. Vigencia remota fuera de alcance. |
| INF-4 | Equivalencia efectiva de IAM, índices y configuración | Cumple parcialmente    | Cumple parcialmente    | Rules, índices y configuración versionados. Falta contraste efectivo de IAM y servicios.     |
| INF-5 | Alertas y monitoreo activos                           | Pendiente de comprobar | Pendiente de comprobar | Sin acceso autorizado a alertas, monitores ni escalamiento efectivo.                         |

## Rendimiento

| ID    | Control                                                | Fase 2                 | 3.9                    | Evidencia o límite                                                               |
| ----- | ------------------------------------------------------ | ---------------------- | ---------------------- | -------------------------------------------------------------------------------- |
| REN-1 | Página normal acotada y cursor                         | Cumple                 | Cumple                 | Primeras, intermedias y últimas páginas, cursor vinculado al alcance.            |
| REN-2 | Búsqueda general acotada antes de hidratar             | Cumple parcialmente    | Cumple parcialmente    | Se proyecta antes de hidratar. El texto libre aún recorre las áreas autorizadas. |
| REN-3 | Invalidación de caché por identidad y revisión         | Cumple                 | Cumple                 | Caducidad, sesión, revisión, cobertura y versión del documento en caliente.      |
| REN-4 | Objetivos probados en cinco escenarios                 | Pendiente de comprobar | Pendiente de comprobar | Diez combinaciones locales, faltan umbrales aprobados por recorrido y servicio.  |
| REN-5 | Consultas de agenda e históricos limitadas en servidor | Cumple parcialmente    | Cumple parcialmente    | Ventanas en Modelos. Agenda e históricos aún pueden leer antes de recortar.      |

## Costos

| ID    | Control                                               | Fase 2                 | 3.9                    | Evidencia o límite                                                                       |
| ----- | ----------------------------------------------------- | ---------------------- | ---------------------- | ---------------------------------------------------------------------------------------- |
| COS-1 | Control del mínimo de instancias                      | Cumple                 | Cumple                 | Mínimo cero de los recorridos revisados, sin modificación de configuración.              |
| COS-2 | Costo proporcional al tamaño de página                | Cumple parcialmente    | Cumple parcialmente    | Lotes y reutilización de campus, el coste de buscar depende del tamaño de la cobertura.  |
| COS-3 | Costo medido por módulo y volumen                     | Pendiente de comprobar | Pendiente de comprobar | Proyección por escenario sin desglose facturado y medido por módulo.                     |
| COS-4 | Avisos sin repetición ciega                           | Cumple                 | Cumple                 | Avisos simulados y protección de reintentos de cierre y respuesta.                       |
| COS-5 | Retención y costo de originales, imágenes y registros | Pendiente de comprobar | Pendiente de comprobar | Sin inventario operativo de versiones, plazo de retención ni gasto asociado comprobados. |

## Experiencia y accesibilidad

| ID   | Control                                             | Fase 2              | 3.9                 | Evidencia o límite                                                                 |
| ---- | --------------------------------------------------- | ------------------- | ------------------- | ---------------------------------------------------------------------------------- |
| UX-1 | Diálogo con nombre y retorno del foco               | Cumple              | Cumple              | Nombre accesible, foco inicial, ciclo, Escape y retorno, pruebas CAL-012.          |
| UX-2 | Adaptación de recorridos seleccionados a 320 px     | Cumple              | Cumple              | Recorridos de pantalla estrecha, tablas navegables y cierre de menú.               |
| UX-3 | Componentes compartidos de acciones y paginación    | Cumple              | Cumple              | Guardia visual de primitivas, paginador y acciones compartidas.                    |
| UX-4 | Siete anchos en todas las pantallas                 | Cumple parcialmente | Cumple parcialmente | Siete anchos en muestra de 19 estados. Faltan combinaciones de perfiles y errores. |
| UX-5 | Contraste, lector de pantalla y ampliación integral | Cumple parcialmente | Cumple parcialmente | Axe, zoom y teclado. Falta sesión humana con tecnología de asistencia.             |

## Pruebas y CI

| ID    | Control                                                 | Fase 2              | 3.9                 | Evidencia o límite                                                                   |
| ----- | ------------------------------------------------------- | ------------------- | ------------------- | ------------------------------------------------------------------------------------ |
| CAL-1 | Separación de suites y ejecución de los nueve grupos    | Cumple              | Cumple              | Clasificador, contratos, Angular, Functions, integración, navegador y compilaciones. |
| CAL-2 | Pruebas de reglas y autorizaciones negativas            | Cumple              | Cumple              | Reglas negativas y pruebas de cobertura, revocación y acceso personal.               |
| CAL-3 | Estabilidad en primera ejecución de los casos señalados | No cumple           | Cumple              | CAL-001 y CAL-002, diez repeticiones previas por defecto y regresión vigente.        |
| CAL-4 | Compilación y validaciones incluidas en CI              | Cumple              | Cumple              | Workflow leído y resultados de CI asociados al árbol probado.                        |
| CAL-5 | Política de avisos completa                             | Cumple parcialmente | Cumple parcialmente | Sin alertas severas en los tres grafos. Se requiere seguimiento de moderadas y baja. |

## Documentación

| ID    | Control                                           | Fase 2                 | 3.9                    | Evidencia o límite                                                                        |
| ----- | ------------------------------------------------- | ---------------------- | ---------------------- | ----------------------------------------------------------------------------------------- |
| DOC-1 | Trazabilidad de los marcados obligatorios         | Cumple                 | Cumple                 | 258 criterios obligatorios verificados por el comprobador y pruebas de contrato.          |
| DOC-2 | Vigencia de metadatos de entrega                  | Cumple parcialmente    | Cumple                 | Cabecera vigente separada de metadatos y publicaciones históricas.                        |
| DOC-3 | Consistencia de ARE-033 como pendiente o aceptado | No cumple              | Cumple                 | ARE-033 contrastado en 3.8, se conserva la aceptación de su alcance.                      |
| DOC-4 | Evidencia por todos los criterios inventariados   | Cumple parcialmente    | Cumple parcialmente    | 449 inventariados, sin evidencia de ejecución individual de cada criterio no obligatorio. |
| DOC-5 | Adopción institucional versionada                 | Pendiente de comprobar | Pendiente de comprobar | Falta acreditar adopción local y excepciones de Tecplayacar 0.2.0.                        |

## Continuidad

| ID    | Control                                         | Fase 2                 | 3.9                    | Evidencia o límite                                                             |
| ----- | ----------------------------------------------- | ---------------------- | ---------------------- | ------------------------------------------------------------------------------ |
| CON-1 | Recuperación de una emisión reservada           | Cumple                 | Cumple                 | Pruebas de emisión reservada y reanudación sin reutilizar folios.              |
| CON-2 | Respuesta ante fallo de correo                  | Cumple                 | Cumple                 | Simulación de fallo de correo conservando la operación principal.              |
| CON-3 | Restauración acreditada entre servicios         | Pendiente de comprobar | Pendiente de comprobar | CA-12 sin restauración independiente ni balance interservicio.                 |
| CON-4 | Objetivos RPO y RTO aprobados                   | Pendiente de comprobar | Pendiente de comprobar | Sin acta de RPO y RTO por servicio.                                            |
| CON-5 | Respuesta a incidentes y recuperación operativa | Cumple parcialmente    | Cumple parcialmente    | Procedimiento propuesto y reversión de cambios de código. Falta ensayo medido. |

## Migración

| ID    | Control                                                  | Fase 2                 | 3.9                    | Evidencia o límite                                                                           |
| ----- | -------------------------------------------------------- | ---------------------- | ---------------------- | -------------------------------------------------------------------------------------------- |
| MIG-1 | Preservación normativa de archivos, ceros y placa única  | Cumple                 | Cumple                 | Contrato y cobertura de placa normalizada, ceros e Histórico.                                |
| MIG-2 | Correspondencia de áreas y estados                       | Cumple parcialmente    | Cumple parcialmente    | Equivalencias funcionales sin contraste de excepciones por clave de origen.                  |
| MIG-3 | Compatibilidad directa con fecha de custodia desconocida | No cumple              | Cumple                 | Lectura y devolución sintéticas con fecha nula o ausente, sin inferirla de la incorporación. |
| MIG-4 | Identidad externa y resultado único por fila             | Cumple parcialmente    | Cumple parcialmente    | Identidad y resultado único especificados, sin recepción ni conciliación real.               |
| MIG-5 | Ensayo de conciliación y reversibilidad                  | Pendiente de comprobar | Pendiente de comprobar | Ensayo de fase 4 expresamente bloqueado.                                                     |

Los diez pendientes conservan los responsables y entregables del seguimiento. SEG-5, INF-5 y COS-5 dependen de evidencias operativas. DAT-5 necesita datos reconciliados. REN-4 y COS-3 requieren objetivos y medición aceptados. DOC-5 requiere acto de adopción. CON-3 y CON-4 exigen prueba y objetivos respectivamente. MIG-5 solo se puede evaluar en la futura fase 4, nunca se exige haberla ejecutado para empezar esa fase.
