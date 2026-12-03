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
