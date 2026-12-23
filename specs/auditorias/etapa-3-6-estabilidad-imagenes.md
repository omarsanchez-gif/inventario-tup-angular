# Etapa 3.6 · Fotografías e integridad documental

## Base y límites

Desarrollo e3e55b8 y main 4895449, mismo árbol a7b5e5a. Validaciones de partida 51189225634 (documental) y 51189747976 (integral). De 501 casos, uno pasó al reintentar en main. Estándar 0.2.0. Se conserva el corte de [3.5](etapa-3-5-integridad.md), los 18 hallazgos de origen, 15 abiertos y diez controles pendientes. Únicamente demo-inventario-tup y GitHub. Quedan excluidos despliegue, datos reales, migración, respaldos institucionales y etapas posteriores.

## Diagnóstico reproducible · 3.6.1

- AUD-CAL-001. Los PR #177 y #178 corrigieron el lote vacío aparente mientras otro escritor incorporaba limpiezas. Mantener el límite acumulado de 50, MOD-036 con barreras y MOD-063. El par actual solo acredita dos WebP. Faltan nativo, vínculo de propietario, prueba de tres generaciones y recuperación del mismo corte. Un trabajo con una ruta ajena o sin generación no debe poder borrar un objeto vigente.
- AUD-CAL-002. Los registros de [50388943955](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50388943955) y [50394669572](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/50394669572) muestran el mismo nombre RESP-021/018/013/029/033, fila R4-15 y aserción de «Cerrada sin emisión» en 1605/1739 que [51186993164](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51186993164) y [51189747976](https://github.com/omarsanchez-gif/inventario-tup-angular/actions/runs/51189747976) en 1642/1776. Los cuatro primeros intentos agotaron 20 s sin fila y aprobaron al repetir. E1605 nombra el recorrido y R4-15 el registro. El cambio de línea se comprueba con git diff 98b6f60 e3e55b8 -- e2e/inventory.spec.ts. Los logs no revelan el estado de Firestore ni el motivo exacto de cada espera.
- La preparación en e2e/responsivas-fixture.ts fijaba fechaDevolucion y dejaba asignado y custodiaId vigentes. La consulta de cerradas toma la fecha y el expediente vinculado, por lo que esta incoherencia, aunque probada, por sí sola no explica la ausencia de la fila. Aislar la devolución transaccional, la selección, el debounce, la respuesta y la vista. Conservar la entrega antigua con el formato mínimo en la prueba de consulta.
- Inventario agrupaba solo por modelo y absorbía todos los errores de objeto. La interfaz usaba una sola clave común incluso ante alternativas distintas. La generación de documentos consume la miniatura del modelo, contrato independiente.

## Aceptación

Aplican DEC-MIG-014, CA-09 y CA-16 del [contrato](../migracion/contrato-migracion.md), ADR-005 y RN-RESP-016. Exigir diez intentos directos de cada escenario sobre la misma revisión funcional, regresión completa y controles posteriores sin recurrencia. La matriz de resultados se incorpora al obtener evidencia.

**Consulta secundaria.** Viable bajo demanda en la ficha con nueva comprobación de área, clave y acción accesible. Ayudaría a reconocer particularidades, a cambio de una lectura adicional y exposición de detalles del ejemplar. Queda pendiente de aprobación. El cliente no elige fuente ni recibe el original.
