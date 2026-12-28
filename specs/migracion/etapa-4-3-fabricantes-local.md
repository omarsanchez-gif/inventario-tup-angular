# 4.3 · Fabricantes

## Cierre aceptado el 28 de diciembre de 2026

Sistemas aceptó la incorporación puntual en staging. Este resumen conserva la evidencia histórica. La integración en Git no vuelve a ejecutar la carga. El expediente de conciliación, las identidades, las aprobaciones, las copias, las revisiones de destino y la comprobación visual quedan bajo custodia de Sistemas fuera del repositorio.

| Concepto     | Resultado histórico                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Origen       | 145 identidades, 144 vigentes y una baja conservada solo en el histórico                                                               |
| Conciliación | 141 identidades vinculadas a 117 fabricantes y tres grafías diferidas. Se consideraron también las marcas sin uso                      |
| Ampliación   | 12 marcas adicionales acreditadas por 47 bienes                                                                                        |
| Transacción  | 129 altas y 129 reservas, 258 documentos creados                                                                                       |
| Saldo        | Se conservaron dos registros de prueba y sus reservas. Se verificaron 131 fabricantes activos y 131 reservas. Quedan 369 plazas de 500 |
| Verificación | Dos lecturas independientes, 14 páginas y ocho búsquedas. Las dos repeticiones simuladas dieron cero altas                             |

Se observaron además 11 actualizaciones correlacionadas con el último acceso al verificar en la aplicación y cero eliminaciones. Las métricas, versiones y registros de servicio respaldan la comparación. La cuota impidió consultar el detalle de cada operación. La integración posterior evita abrir la aplicación y no realiza operaciones en Firebase real.

**Reservas.** La excepción exclusiva de 4.3 venció. Se verificaron copia específica cifrada, restauración y retorno en aislamiento. CA-12 integral sigue abierto. Las condiciones de aislamiento, costo y reversión de este lote no se extienden a incorporaciones posteriores. Continúa la operación exclusiva en origen.

**Pendientes de 4.5.** Sobre los 2.823 bienes sin fabricante se distinguen 67 con identidad del catálogo inicial, 47 con las adicionales, 114 con indicios ambiguos y 2.595 sin evidencia suficiente. Conservar por separado ausencia, genérico y declaración de no tener marca. Revisar por identidad las tres grafías diferidas, las dos denominaciones provisionales y los diez pares de claves de modelos que afectan a 54 bienes. Estos pares no se suman al recuento de bienes. No se modificaron relaciones de modelos ni activos.

## Manual de operación del mecanismo

1. Revisar el [procedimiento incremental](procedimiento-incremental.md) y la [especificación](../modulo-fabricantes/spec.md). Compilar los validadores con `npm run functions:build`. La [proyección](../../scripts/migracion/fabricantes.mjs) distingue uso y vigencia. No convertir la selección inicial por uso en el lote final.
2. Preparar fuera del repositorio el dictamen por identidad, la propuesta base y la instantánea previa de ambos conjuntos. El [preparador](../../scripts/migracion/lote-fabricantes.mjs) comprueba correspondencia de huellas, baja excluida, reservas, evidencia adicional, capacidad y revisión. `prepare` solo genera el manifiesto privado. Los límites corresponden al lote documentado. El código integrado deriva la baja del dictamen y exige coincidencia entre el adaptador y el manifiesto. La revisión histórica queda invalidada para otra ejecución.
3. Para simular en un entorno sin credenciales ni red se usa `node scripts/migracion/cli.mjs --module fabricantes --dir <directorio-privado> --manifest <manifiesto-privado> --fingerprint <huella>`. Si se omite el modo, se simula en memoria. El registro local no acredita el destino. Ni la instalación, ni la compilación ni CI invocan el ejecutor.
4. Las operaciones remotas exigen otro mandato. `verify` comprueba el saldo. `apply` y `resume` exigen coincidencia de destino, módulo, operador, revisiones y confirmación, controles documentales, acta, sello y ventana abierta. Se releen ambas colecciones en la transacción y cada escritura exige inexistencia. Una respuesta incierta obliga a conciliar antes de reanudar. Un saldo parcial, una reserva distinta o una edición bloquean la intervención. El lote completo ya conciliado produce cero altas.
5. `return-plan` requiere el recibo de verificación y versiones coincidentes. Solo identifica los pares del lote. Cualquier retorno efectivo requiere revisión de dependencias y autorización independiente. Las [pruebas](../modulo-fabricantes/pruebas.md) solo escriben en el emulador local del proyecto de demostración.
