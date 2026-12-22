# Etapa 3.3 · Capacidad, custodias y transferencias

[ADR-009](../decisiones/ADR-009-secuencia-3-3.md) · Base desarrollo `6b70f7e`. Validación exclusivamente sintética en demo-inventario-tup. El inventario exacto de archivos de cada incremento se obtiene mediante `git show --stat` de su commit numerado. Reversión de la propuesta en orden inverso, sin aplicar cambios sobre instalaciones o registros.

## 3.3.1 · Capacidad de Modelos

CA-05 y CA-19. Presupuesto técnico local previo a medir, pendiente de aprobación operativa en 3.7. Una invocación por paso, 10 filas y un testigo, hasta dos referencias distintas por candidato, una revisión y autorización. Sin agregación de totales. Búsqueda parcial en ventanas de hasta 50 candidatos más testigo bajo demanda para mantener los cinco campos incluso sin índice de texto previo. Máximo una consulta de índice ordenada por paso sobre Modelos. Objetivo p95 local 500 ms y respuesta de 64 KiB por página de la muestra sintética. Medir primera lectura aparte del recorrido repetido. No extrapolar consumos facturados ni arranques de Functions.

Funciones de Modelos y Activos, repositorio, formularios Angular, fachadas y paginador compartido. Reserva de identidad por fabricante en transacción. Cursor ligado a consulta, identidad, contexto y revisión. El modelo de edición se resuelve por ID aparte. Los filtros poco selectivos o sin coincidencias pueden exigir avanzar manualmente varios tramos. No se reconstruye el catálogo en el navegador.

Pruebas dirigidas iniciales de Functions 6/6, Angular 32/32, repositorios en emulador 4/4 tras contabilizar un registro sintético preexistente del mismo archivo. Recorrido con empates e inactivos, exactitud de IDs y retroceso, selección, alta 501 en carrera, edición, reactivación, alta 737 y revocación. Latencias de la función de dominio contra Firestore local con autorización, sin transporte callable. Primer paso de cada corte en proceso compartido. Bytes máximos JSON de la respuesta de dominio.

| Modelos | Páginas | Primera ms | p50 ms | p95 ms | Bytes |
| ------- | ------- | ---------- | ------ | ------ | ----- |
| 499     | 50      | 100.7      | 63.5   | 95.8   | 4175  |
| 500     | 50      | 41.3       | 50.3   | 64.8   | 4175  |
| 501     | 51      | 63.2       | 51.4   | 66.6   | 4175  |
| 736     | 74      | 48.2       | 54.3   | 65.2   | 4175  |
| 736     | 74      | 54.2       | 53.7   | 67.2   | 4175  |
| 737     | 74      | 58.1       | 47.7   | 67.1   | 4175  |
| 1000    | 100     | 55.8       | 58.3   | 68.6   | 4184  |

Sin saldo institucional acreditado ni reserva de crecimiento fijada. 1.000 es una prueba y no un techo. En reversión retirar juntos cliente y API paginada antes de superar 500. Una vez superados, bloquear el retorno a la lectura antigua. Conservar claves, modelos y referencias.

## 3.3.2 · Distinguir el historial incorporado de las custodias TUP

`custody-history.ts`, operación de custodia, ficha y contrato Angular. Identidad por instancia y hecho, salida documentada y vínculo explícito incluso entre lotes. Los destinos históricos conservan referencias separadas de las credenciales. CA-02 y CA-14, tres pruebas de dominio y compilación TypeScript correctas. Sin conexión a origen. La integridad del conjunto real queda pendiente. Revertir proyección y dominio juntos antes de cualquier incorporación.

## 3.3.3 · Conservar fechas desconocidas sin atribución retrospectiva

CA-06. Lectores de ficha, historial, búsqueda, agenda y consulta personal. Los registros ausentes no se excluyen por orden temporal y la vista separa incorporación y fecha efectiva. Los cierres nuevos sin fecha de entrega requieren acreditación explícita. Responsivas sigue exigiendo la fecha comprobable. Dominio 6/6 y TypeScript de Functions correctos. Pendiente cotejo con origen. Revertir lectores solo antes de admitir registros sin fecha.

## 3.3.4 · Separar persona, área física y adscripción

`custody-destination.ts`, custodia, repositorio de Áreas y diálogo de Activos. Selección y revalidación de destino por ID, coberturas y vigencia del Campus físico. Mismo calendario de acceso administrativo. Contrato de permisos 1/1, cobertura 1/1 y TypeScript correctos. CA-15 pendiente de equivalencias de Sistemas. Para revertir, retirar conjuntamente selección y escritura manteniendo la protección de referencias si existieran vínculos físicos.

## 3.3.5 · Transferir y devolver sin interrumpir expedientes ni agenda

CA-08, CA-15 y CA-20. La callable y el diálogo de Activos admiten los ocho recorridos. El comprobante vincula operador, versión, origen, destino y autorización territorial. Comprobar otra vez la visita y sus avances en la transacción. La revisión explícita la realiza un operador con ambos conjuntos de permisos antes de completar el movimiento. Cuando falta ese perfil o el técnico no confirma viabilidad, se conserva el estado previo. Cambiar el titular conserva cupo y plantilla e invalida el enlace anterior. Una respuesta previa se archiva. El envío queda reservado en el evento y solo se intenta tras el commit con destinatario vigente. Revisar manualmente el resultado incierto, sin reenvío automático.

Validación dirigida en emuladores de Auth, Firestore y Functions, sin transporte real de correo. Se distingue el rechazo por falta de cobertura del rechazo por reutilización del ID dentro del área permitida. Evidencia de dos casos compuestos en `users-emulator.spec.ts` sobre recorridos y fechas, contadores, documentos, agenda y carrera entre devolución y transferencia. La revisión territorial completa y la pérdida de elegibilidad corresponden a 3.5. Revertir diálogo, callable y lectores conjuntamente, sin borrar comprobantes, reactivar invitaciones ni reproducir envíos.

## 3.3.6 · Aislar las propuestas históricas de los comandos administrativos

CA-02, CA-07, CA-10 y CA-14. `custody-isolation.ts` se limita a una propuesta en memoria sobre evidencia acreditada de un bien. Conserva procedencia, precisión, relación y protección de usuarios sin alta de cuentas. Valida IDs, estado del vínculo, reservas, cobertura de equivalencias y revisión esperada. No existe callable, proceso de importación ni adaptador de persistencia. Exigir en el futuro confirmación atómica por versión y reserva de hechos, con conciliación previa a cualquier nueva recepción.

Dominio y servicios simulados en `custody-isolation.spec.ts`. Reintento entre lotes, fallo previo, confirmación incierta, conflicto con edición local y activos archivados. Cero llamadas a entrega ordinaria, folios, correo, programación o reserva. Pendiente acreditar en fases futuras el comportamiento del importador y eventuales consumidores diferidos. Para revertir retirar la propuesta interna y su contrato sin reproducir operaciones del sistema.

Validación dirigida de fechas, secuencias y aislamiento, 10/10. Functions compiló sin errores de tipos.
