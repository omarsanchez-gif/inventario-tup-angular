# FASE 2 — AUDITORÍA INTEGRAL CONCLUIDA CON RESERVAS

**Acta del 21 de diciembre de 2026 · Coordinación de Sistemas · Inventario TUP**

Por autorización expresa de la Coordinación se cierra el diagnóstico de las doce áreas. La fase 1 queda cerrada. Los 18 hallazgos permanecen abiertos, los diez controles pendientes conservan su estado y los resultados parciales siguen siendo parciales. Este acto no acepta riesgos automáticamente, no acredita preparación para producción y no autoriza migración, simulación ni correcciones.

Al cerrar la fase 2 se inició la fase 3 únicamente con la definición documental de [3.1, contrato de migración](../migracion/contrato-migracion.md), entonces pendiente de aprobación. Las correcciones se atenderán progresivamente cuando se autoricen. Las etapas 3.2 a 3.9, la fase 4 y la fase 5 quedan bloqueadas. La migración definitiva carece de autorización.

## Base y comprobación

[Proyecto, revisión auditada](https://github.com/omarsanchez-gif/inventario-tup-angular/tree/98b6f60fc2a7316c24dd58daf65afddeee93cdaa) · `main` en `98b6f60fc2a7316c24dd58daf65afddeee93cdaa`. Al inicio del cierre el SHA y el estado de trabajo coincidían con la revisión complementaria. Solo constaba sin seguimiento el [protocolo maestro](2026-12-19-auditoria-integral-premigracion.md), que se conserva íntegro como antecedente. Este acto posterior modifica exclusivamente el permiso de documentación según el alcance indicado.

Los dos expedientes íntegros se encuentran en carpetas hermanas del repositorio. Las rutas son relativas a su directorio padre. No se copian al proyecto.

- `AUDITORIA-INVENTARIO-TUP-2026-12-19/` · Informe original.
- `AUDITORIA-INVENTARIO-TUP-2026-12-21-CONSOLIDADA/` · Segunda lectura del mismo código. Huella SHA-256 de `Auditoria-TUP-fase-2-consolidada.zip` registrada al formalizar el cierre, `A16F0462020F1086B58D142CBE90669D10070226231F3E666303F7EF1BCC769C`.

Se cotejaron en ambos cortes `04-MATRIZ-HALLAZGOS.csv`, `05-MATRIZ-CUMPLIMIENTO.csv` y `06-EVIDENCIA-PRUEBAS.md`. El informe 03 detalla el alcance, el 07 las condiciones migratorias, el 08 el plan y el 09 la custodia de evidencia. La indicación de cierre todavía pendiente en el expediente del 21 refleja el momento anterior al presente acto. No se modifica ese expediente.

| Indicador                                     | Original del 19 | Consolidado del 21 adoptado al cierre |
| --------------------------------------------- | --------------: | ------------------------------------: |
| Áreas / controles aplicables                  |         12 / 60 |                               12 / 60 |
| Evaluados                                     |              47 |                                    50 |
| Cumple / parcial / incumple                   |     28 / 16 / 3 |                           28 / 19 / 3 |
| Pendientes                                    |              13 |                                    10 |
| Cobertura                                     |          78,3 % |                                83,3 % |
| Cumplimiento acreditado                       |          46,7 % |                                46,7 % |
| Cumplimiento entre evaluados                  |          59,6 % |                                56,0 % |
| Tecplayacar 0.2.0, plenos sobre aplicables    | 12 de 25 (48 %) |                       11 de 25 (44 %) |
| Hallazgos P0 / P1 / P2 / P3                   |   0 / 6 / 8 / 2 |                         0 / 6 / 9 / 3 |
| Hallazgos abiertos                            |              16 |                                    18 |
| Pruebas locales con resultado final favorable |             462 |                        Las mismas 462 |

**Conciliación sin discrepancias con las cifras autorizadas.** ARQ-4, INF-4 y UX-5 pasaron de pendientes a parciales. Se evalúan 28 + 19 + 3 = 50. La cobertura usa 50/60 y el cumplimiento acreditado 28/60. Se conservan los 60 controles, incluido MIG-5. CAL-3, DOC-3 y MIG-3 siguen incumplidos. La selección cubre el diagnóstico y no permite inferir un porcentaje de preparación migratoria.

En el comparador de 26 criterios hay uno no aplicable. TEC-14 pasó a parcial por la tabulación, y TEC-16 y TEC-26 a parcial desde pendientes. Quedan 11 plenos y 14 parciales sobre 25. Se mantiene la referencia comparativa 0.2.0 (`aa81fbd97a833379107087ca81151764bc3c1cf0`). La propuesta 0.3.0 y TEC-N01 se excluyen del cálculo. No se adopta una versión por este acto. Los dos hallazgos añadidos son AUD-INF-002 y AUD-DOC-002. AUD-FUN-001 incrementó su evidencia sin cambiar de ID.

La evidencia del 19 registra 8 casos de contratos y trazabilidad, 234 Angular, 87 unitarios de Functions, 92 con emuladores y 41 de navegador. Las 92 omisiones intencionales del paso unitario se cuentan una vez en emuladores. Los diagnósticos adicionales del 21 y los reintentos históricos de CI no aumentan el total. MOD-036 y E1605 conservan seguimiento. No se repitieron suites, no se consultaron registros reales y no se acreditó un estado nuevo de staging.

## Registro posterior

La [matriz de seguimiento](seguimiento-hallazgos.md) conserva los identificadores, criterios y pruebas que faltan. Coordinación de Sistemas mantiene la responsabilidad institucional. La designación nominal, el calendario y cualquier aceptación acotada de riesgo requieren registro expreso. Para cambiar un estado se exigirá evidencia fechada y atribuible a la revisión correspondiente. El cierre del diagnóstico no cierra las acciones.

El 21 de diciembre de 2026 la Coordinación de Sistemas formalizó el [cierre documental y funcional de 3.1](../migracion/contrato-migracion.md#10-cierre-oficial-de-la-etapa-31). El resultado de fase 2 conserva sus reservas, sin cambios en el diagnóstico, los 18 hallazgos abiertos ni los diez controles pendientes. En ese corte, 3.2 seguía pendiente de autorización. Su [cierre administrativo posterior](../decisiones/ADR-010-cierre-administrativo-3-2.md) conserva estas reservas.
