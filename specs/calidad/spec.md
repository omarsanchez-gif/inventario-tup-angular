# Calidad y trazabilidad

Aplican RN-DEV-001 y RN-DEV-002. El entorno sintético debe representar las invariantes canónicas sin borrar datos locales ajenos. La trazabilidad obligatoria se declara en los documentos de pruebas mediante `<!-- trace:required -->`; el manifiesto registra su método y estado, mientras la evidencia de ejecución identifica comando, resultado y SHA verificado por separado.

La comprobación estructural no equivale a una ejecución aprobada. Los estados manuales, pendientes y futuros son válidos cuando describen la realidad y nunca se cuentan como verificados.

El seed preserva una Categoría o Fabricante sintéticos que hayan sido renombrados mediante los repositorios canónicos. Valida que `nombre` y `nombreNormalizado` coincidan, repara únicamente una reserva faltante libre y elimina una reserva inicial sobrante solo si pertenece al mismo documento; una inconsistencia o propiedad ajena produce error visible.

El control de dependencias instala el lockfile con `npm ci` y comprueba el umbral de altas y críticas con `npm audit --omit=dev --audit-level=high`, conforme a [ADR-002](../decisiones/ADR-002-dependencias-tooling.md).

La validación de la actualización del transporte WebSocket de Firebase incluye el envío y la recepción de mensajes entre cliente y servidor locales con la versión de `faye-websocket` que utiliza `@firebase/database`.

En CAL-008, cada suite en frío inicia los servidores locales que necesita con sus puertos libres y los cierra al terminar.

## Revisión técnica Angular

Las revisiones asistidas por `angular-developer` deben contrastar primero la versión y los patrones reales del repositorio. Una recomendación de la skill solo produce cambios cuando corrige un defecto, reduce un riesgo demostrado o implementa un criterio aprobado; no habilita migraciones opcionales ni refactorizaciones cosméticas.

La revisión del 10 de noviembre de 2026 comprobó componentes, Signals, efectos, Reactive Forms, DI, rutas, guards, estilos y pruebas sin encontrar una desviación funcional que justificara modificar la aplicación. La evidencia aprobó 55 pruebas Angular, lint con guardia visual y build de staging. Este control documenta conformidad del árbol revisado; no sustituye CI, pruebas con emuladores, aceptación manual ni evidencia de un cambio futuro.

Para publicar Fabricantes, el workspace y el paquete autónomo de Cloud Build resuelven websocket-driver 0.8.2. La auditoría vigente del PR #9 identificó GHSA-j7r2-xppq-m353 en 0.8.1. La actualización conserva las dependencias y los rangos declarados por sus consumidores.

## CAL-010 · Validación documental e integral

Se mantiene `Validación continua / validate` para PR y push en desarrollo y main. El control siempre se ejecuta. Se conservan la caché npm, la cancelación por referencia, el límite de 20 minutos y el umbral de auditoría. Las comprobaciones rápidas preceden a las de aplicación.

| Evento                 | Solo documentación permitida y base validada | Otros cambios o incertidumbre |
| ---------------------- | -------------------------------------------- | ----------------------------- |
| PR a desarrollo o main | Documental                                   | Integral                      |
| Push a desarrollo      | Documental                                   | Integral                      |
| Push a main            | Integral                                     | Integral                      |

- Ambas modalidades verifican formato, clasificación, enlaces internos de Markdown, trazabilidad, contratos de permisos y auditoría de runtime. Para la documental, `npm ci` instala solo Prettier y Vitest con sus dependencias en una carpeta temporal, desde una copia del lockfile y sin scripts de instalación. Se enlaza ese `node_modules` al checkout limpio. La auditoría siempre opera en la raíz del proyecto con el manifiesto y lockfile completos. La integral conserva `npm ci` completo, lint con guardia visual, Angular, Functions, Java, emuladores, Chromium, Playwright y las dos compilaciones.
- [check-doc-links.mjs](../../scripts/check-doc-links.mjs) comprueba enlaces e imágenes Markdown en README, AGENTS y specs, incluidas referencias, rutas y anclas de encabezado. Si cambia el origen o destino de un enlace roto, falla el control. Si ambos siguen intactos, muestra una advertencia con archivo y línea. Sin base para comparar, bloquea cualquier error. Se excluyen destinos externos, HTML arbitrario y fragmentos de archivos ajenos al conjunto Markdown.
- La lista explícita en [ci-mode.mjs](../../scripts/ci-mode.mjs) cubre README, seguimiento, matrices, informes, registros, decisiones y especificaciones Markdown conocidas. Solo se admiten archivos regulares sin permiso de ejecución. Código, configuración, scripts, dependencias, workflows, rutas sensibles o desconocidas y cambios mixtos requieren validación integral.
- Para push se compara el estado anterior con el nuevo. Para PR se comprueban los padres del [commit de prueba](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request) y se reúnen las diferencias desde el ancestro común a la punta y desde la base al resultado combinado. Git entrega rutas delimitadas por NUL. Un renombramiento cuenta como baja y alta. Se revisan todos los archivos, aunque el evento no enumere todos los commits.
- La base debe tener una [ejecución de CI](https://docs.github.com/en/rest/actions/workflow-runs#list-workflow-runs-for-a-workflow) de push aprobada para su SHA, rama y workflow. Se añade únicamente lectura de Actions para esa consulta. Si faltan permisos, historial, referencias o evidencia, si la comparación falla o queda vacía, se exige la modalidad integral. El registro muestra los archivos, la decisión y su motivo. El resumen distingue los pasos ejecutados y omitidos.
- Para recuperar una validación, consultar el primer paso fallido, corregir su causa y validar el cambio. Si se sospecha una clasificación errónea, revisar las referencias y los archivos registrados y revertir la optimización mediante PR con validación integral. La ausencia de evidencia no requiere excepciones manuales. No se despliega ni se habilitan acciones de escritura.

## CAL-011 · Seguridad de dependencias de 3.4

Para AUD-SEG-001 revisar el workspace raíz y la distribución autónoma de Functions con los mismos Node 22 y npm 11.13.0. Auditar cada árbol completo y con `--omit=dev`. Separar avisos únicos de paquetes que heredan su severidad. Exigir cero altas y críticas en ambos modos, documentar exposición y tratamiento de cada residual y verificar que `npm ci` conserva las resoluciones. La comprobación puntual completa de 3.4 complementa el umbral de ejecución de CI.

Conservar los contratos y límites funcionales, las 488 pruebas y los tiempos de espera. Repetir la escala de 3.3 si cambia la cadena de Firestore. Solo datos sintéticos, emuladores de `demo-inventario-tup` y compilación local. Si persiste una alta o crítica, mantener el PR sin integrar. La aprobación de CI por sí sola no cierra el hallazgo.

## CAL-012 · Accesibilidad y documentación

Conservar las 528 pruebas y los contratos de permisos, caché y datos. Verificar foco de diálogo y menú, salto, errores asociados, contraste, paginación y vistas de 320, 375, 768, 1024, 1366, 1440 y 1920 px, ampliación de texto al 200 % y reflujo equivalente a 400 %. Separar evidencia de navegador, lector humano, procedencia y aceptación. [Expediente](../auditorias/etapa-3-8-accesibilidad-documentacion.md).

## CAL-013 · Regresión de fase 3

Conservar los 531 casos y 258 criterios obligatorios, seguridad, controles CI y bloqueos de migración. Separar prueba local, integración y aceptación. [Evidencia y límites](../auditorias/etapa-3-9-regresion-cierre.md).

## CAL-014 · Preparación aislada de 4.0

[ADR-013](../decisiones/ADR-013-migracion-incremental.md). Solo se permite comprobar metadatos sintéticos en memoria. Rechazar parámetros no previstos, rutas de publicación y cualquier destino operativo. El proceso de prueba no recibe credenciales, datos institucionales ni capacidad de correo o red. No almacenar borradores en colecciones operativas. Verificar con un usuario ordinario que un registro sin adscripción no aparece en lista ni ficha y que el cliente no puede activar excepciones de migración. Sin nuevo contrato desplegable.
