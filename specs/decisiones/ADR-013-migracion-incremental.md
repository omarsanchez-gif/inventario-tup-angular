# ADR-013 · Incorporación incremental y preparación 4.0

**Vigente desde el mandato de Sistemas del 26 de diciembre de 2026.** El [cierre de 3.9](../auditorias/etapa-3-9-regresion-cierre.md) y [ADR-010](ADR-010-cierre-administrativo-3-2.md) conservan sus reservas. La excepción permite preparar 4.0 sin levantar los requisitos para ensayar. El módulo de respaldos sigue diferido a 2.0.

## Cambio de procedimiento

Se sustituye la secuencia de ensayo conjunto y carga en el corte del [contrato anterior](../migracion/contrato-migracion.md). A partir de 4.1 cada módulo repite el [ciclo de autorización por lote](../migracion/procedimiento-incremental.md). Las garantías de recuperación, acceso, datos protegidos, suspensión de automatizaciones y reversión pasan a ser exigibles antes de la primera incorporación. La fase 5 retiene el corte final, las diferencias, el dictamen de reversibilidad, la conversión y la apertura. Snipe-IT conserva la captura exclusiva hasta el cambio autorizado.

En 4.0 solo caben diagnóstico, documentación, aislamiento, comprobaciones, integración y preparación condicionada del destino. Sin lectura de origen, ensayo de módulo, importador, saneamiento ni registros institucionales. El permiso excepcional de publicación técnica se consume en una sola intervención y vence al detenerla, incluso sin desplegar. No se hereda por rama o por aprobación de CI. Continúa suspendida la autorización general. [Resultado y límites](../auditorias/etapa-4-0-preparacion.md).
