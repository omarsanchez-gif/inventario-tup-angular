# Tareas de calidad

- CAL-001: preparar reservas canónicas idempotentes para los catálogos sintéticos.
- CAL-002: derivar los criterios obligatorios desde las especificaciones y validar el manifiesto contra ese inventario.
- CAL-003: probar casos negativos del verificador sin alterar el manifiesto real.
- CAL-004: registrar evidencia de ejecución solo después de validar el SHA indicado.
- CAL-005: repetir el seed después de renombrar Categoría y Fabricante mediante los repositorios reales sin revertir nombres ni dejar reservas sobrantes.
- CAL-006: corregir el aviso crítico de `cross-spawn` en Windows mediante la resolución transitiva del lockfile y verificar la instalación y las pruebas locales.
- CAL-007: resolver `websocket-driver@0.8.0` y su dependencia mínima de extensiones en el lockfile y comprobar la compatibilidad con el cliente de Firebase.
- CAL-008: actualizar la resolución de `websocket-driver` a `0.8.1` y verificar la auditoría de runtime y las pruebas en frío.

- CAL-009: aplicar la corrección 0.8.2 en ambos lockfiles y comprobar instalación, transporte local, auditoría y CI.

- CAL-010: distinguir cambios documentales permitidos de los que exigen validación integral, comprobar la base y los enlaces, probar las dos rutas y registrar tiempos y límites.

- CAL-011 (validada en `6f1b5c0`): comparar los dos lockfiles de 3.4 y sus cadenas efectivas, elegir resoluciones compatibles sin forzar rangos, validar regresión y empaquetado y vincular la evidencia de AUD-SEG-001.

## CAL-012 · Alcance de 3.8

Inventariar riesgos transversales, corregir primitivas y consumidores, probar con información sintética, conciliar entregas, responsabilidades y avisos sin cambiar permisos, operación ni despliegues.

- [x] Registrar diagnóstico y correcciones de componentes, pruebas, mapa de responsabilidades, continuidad y procedencia en el [expediente](../auditorias/etapa-3-8-accesibilidad-documentacion.md).
- [ ] Acreditar lector real y comprobaciones manuales restantes, derechos y excepciones de distribución y decisión institucional DOC-5.

## CAL-013 · Regresión de fase 3

Contrastar los 60 controles, 18 hallazgos y 25 CA con evidencia. Medir las cinco escalas en ambas distribuciones y repetir las suites sin relajar umbrales. [Evidencia y límites](../auditorias/etapa-3-9-regresion-cierre.md).

## CAL-014 · Preparación aislada de 4.0

Comprobar versiones y efectos, formalizar el cambio incremental, aislar los controles técnicos y comprobar los rechazos de usuario. Conservar fuera de Git el inventario de saneamiento, el manifiesto y las decisiones de reanudación. [Resultado por control](../auditorias/etapa-4-0-preparacion.md).
