# ADR-009 · Excepción temporal de secuencia de la fase 3

Aprobada expresamente por la Coordinación de Sistemas el 21 de diciembre de 2026. El objetivo de entrega es el 11 de enero de 2027. La incompatibilidad de 736 modelos con el máximo de 500 y las custodias heredadas requieren desarrollo mientras sigue abierta la recuperación integral. Esta decisión de orden conserva las 28 decisiones funcionales de 3.1 y las evidencias originales.

## Alcance y salvaguardas

Solo 3.3.1 a 3.3.7 en `feature/etapa-3-3-capacidad-custodias-transferencias` desde desarrollo. Un commit por incremento tras esta decisión. Pruebas sintéticas, servicios simulados y emuladores `demo-inventario-tup`. Publicación de la rama, PR a desarrollo y supervisión de CI. Integración y aceptación posteriores. Se suspenden para esta intervención las autorizaciones continuas de despliegue.

La recuperación incompleta implica riesgo de pérdida irreversible ante escrituras y de efectos externos ante reintentos. No acceder a origen, datos reales ni servicios remotos de infraestructura. Sin importador, ensayo, saneamiento, respaldo real, despliegue o cambio de plataforma. Exigir aislamiento de efectos históricos, control de versiones, contadores, cobertura territorial y validación integral antes de revisión. Ante conflicto institucional, posibilidad de pérdida o incompatibilidad grave, detener la operación afectada y escalar. Revertir cambios de la rama en orden inverso con revisión y sin alterar evidencias.

## Vigencia original

Excepción concluida al entregar el PR #181. Para el estado posterior de 3.2 rige [ADR-010](ADR-010-cierre-administrativo-3-2.md).

La excepción termina al entregar el PR validado para revisión o por revocación de Sistemas. No se extiende a 3.4–3.9 ni a fases 4 y 5. La etapa 3.2 permanece abierta con diagnóstico previo y sin intervención operativa autorizada. Antes de fase 4 siguen siendo indispensables respaldos, recuperación integral acreditada por restauración independiente aislada, CA-12, CA-19, revisión de 3.9 y autorizaciones separadas. El módulo administrativo de respaldos queda para la versión 2.0. La fecha objetivo no dispensa estos controles.
