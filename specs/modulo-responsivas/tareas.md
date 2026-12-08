# Responsivas · Plan de implementación

[Especificación](spec.md) · [Pruebas propuestas](pruebas.md)

Solo existe el diseño inicial. Las casillas representan trabajo futuro. Los cortes se ordenan para que nunca se muestre un botón sin protección de servidor ni se pierdan obligaciones al activar la función.

## 1. Preparar Categorías y permisos

- [ ] Incorporar el booleano de Categorías en contrato, validación, persistencia, alta, edición, columna y búsqueda. Probar documentos y clientes anteriores (RESP-001–002).
- [ ] Registrar lectura personal y gestión general en frontend y backend. Actualizar Usuarios, mapa completo, perfiles, validaciones, permisos efectivos, guards y revocación. Ensayar los casos de cero áreas, titular aún sin UID y administrador (RESP-005–008).
- [ ] Preparar navegación y diálogos con el sistema de diseño. Mostrar cada ruta únicamente al disponer de su flujo autorizado completo (RESP-009, RESP-023).

## 2. Crear pendientes desde Activos y consultar por área

- [ ] Acordar el alcance después de un traslado. Incorporar decisión de categoría, vínculo único con la custodia y cierre en las transacciones de entrega y devolución. Verificar reintentos, concurrencia y compatibilidad con clientes anteriores (RESP-003–004, RESP-019–020).
- [ ] Implementar consulta general, detalle, indicadores, filtros, búsqueda, paginación y proyección autorizada en Activos. Revisar índices, lecturas y cachés para evitar datos obsoletos (RESP-010–011).
- [ ] Habilitar la opción de Categorías junto con el registro fiable de pendientes. Separar la revisión de custodias anteriores de las altas nuevas (RESP-024).

## 3. Configurar y emitir

- [ ] Aprobar datos institucionales, clasificación, tratamiento del valor desconocido, moneda, plantilla y firmantes. Versionar la configuración y validar el corte de folios sin alterar placas (RESP-012–014).
- [ ] Implementar vista previa, reserva transaccional, generación privada del PDF, recuperación de fallos y descarga autorizada. Verificar compatibilidad de la biblioteca elegida con Node 22 y licencias antes de incorporarla (RESP-013–016).
- [ ] Publicar Mis responsivas con lectura personal, Vigentes e Histórico. Comprobar que las descargas siempre corresponden al titular autenticado (RESP-005–006, RESP-016–017).

## 4. Confirmación manual y cierre

- [ ] Implementar la confirmación en un diálogo con dos casillas, fecha efectiva, observaciones y registro auditable. Excluir controles de carga y rutas de escritura de escaneos (RESP-018).
- [ ] Completar devolución con incidencias, anulación y sustitución con historial sin sobrescritura. Ensayar conflictos entre emitir, confirmar, anular y devolver (RESP-019–022).

## 5. Validar cada incremento

- [ ] Convertir los criterios del incremento en obligatorios al implementarlos. Vincular archivos de prueba, ejecución, SHA y evidencia real en la matriz y el manifiesto. Mantener separados los criterios futuros.
- [ ] Probar contratos, reglas, transacciones, Storage y permisos con datos sintéticos en `demo-inventario-tup`. Validar visualmente en Chromium, teclado y móvil. Ejecutar formato, lint, trazabilidad, pruebas y compilaciones del alcance.
- [ ] Al autorizarse la publicación, integrar por desarrollo y main con CI. Limitar staging a los servicios afectados con mínimo cero. Verificar accesos propios y por área, PDF impreso, rechazos y tiempos de primera apertura y repetición antes de aceptar el incremento (RESP-023–024).

La carga histórica y Mantenimiento se planifican aparte. La puesta en marcha no convierte automáticamente custodias anteriores en obligaciones documentales.
