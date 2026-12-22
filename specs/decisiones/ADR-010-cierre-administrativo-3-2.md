# ADR-010 · Cierre administrativo de 3.2

**Aprobada por la Coordinación de Sistemas el 22 de diciembre de 2026.** Por cambio de alcance de la versión 1.0 finaliza el seguimiento paralelo de 3.2. Se conservan el diagnóstico de infraestructura, el plan de recuperación, su evidencia y el [cierre técnico independiente de 3.3](../estado-actual.md). La [excepción de orden](ADR-009-secuencia-3-3.md) agotó su objeto.

El módulo administrativo de respaldos y recuperación se reserva para la versión 2.0. Se buscará un costo adicional de **$0 MXN mensuales**, sujeto a infraestructura disponible, cuotas, retención y volumen. Antes de autorizar el desarrollo, Sistemas deberá revisar esas condiciones y aprobar cualquier desviación. Esta decisión no habilita recursos, servicios ni gastos.

## Condiciones pendientes

El cierre es administrativo. No acredita recuperación técnica ni acepta riesgos. [Siguen abiertos](../auditorias/seguimiento-hallazgos.md) AUD-CON-001, AUD-INF-001 y AUD-INF-002. SEG-5, INF-5, CON-3, CON-4 y la parte aplicable de COS-5 conservan sus requisitos, responsables institucionales y evidencia pendiente.

Antes de autorizar la fase 4, Sistemas debe aprobar RPO y RTO y acreditar [CA-12](../migracion/criterios-aceptacion.md) con un respaldo recuperable, restauración independiente aislada y conciliación entre Firestore, Storage, identidades, permisos, referencias, historial, contadores y folios. Se medirán tiempos y pérdida y se verificará la reversión. Esta prueba exige autorización propia y puede realizarse sin el futuro módulo. Subsisten CA-19, la revisión de 3.9, los controles de transición y las autorizaciones separadas. Sin evidencia, la fase 4 sigue bloqueada.
