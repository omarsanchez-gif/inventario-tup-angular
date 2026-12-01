# Pruebas de calidad

Para CAL-006, instalar con `npm ci`, comprobar con `npm ls cross-spawn --all` que los consumidores usan la versión corregida y ejecutar la auditoría de runtime, las pruebas unitarias, las de emuladores y las de Playwright. La [matriz de trazabilidad](../matriz-trazabilidad.md) registra los resultados de la revisión.

- DEV-001: ejecutar dos veces la preparación sintética no duplica datos ni rompe reservas; los registros pueden editarse y eliminarse con lógica canónica, un nombre equivalente se rechaza y un proyecto no demo se bloquea. <!-- trace:required -->
- DEV-002: el verificador rechaza manifiesto vacío, entrada obligatoria ausente o duplicada, regla/criterio/prueba inexistente y evidencia ajena; acepta estados manuales o pendientes sin contarlos como aprobados. <!-- trace:required -->
- DEV-003: seed, renombrado mediante repositorios canónicos y segundo seed conservan documento y reserva vigentes, dejan reutilizar el nombre inicial y rechazan proyectos distintos de `demo-inventario-tup`. <!-- trace:required -->
