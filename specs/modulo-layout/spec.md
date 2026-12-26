# Spec: Layout privado

## Estado

El layout base y el filtrado independiente de Categorías, Fabricantes, Modelos, Campus y Áreas están implementados. Su publicación se limita a staging.

## Objetivo

Proporcionar un shell administrativo consistente, responsive y accesible para todos los módulos privados.

## Alcance

- Topbar persistente con botón de menú, nombre del sistema y avatar del usuario.
- Sidebar institucional con identidad, navegación autorizada, perfil y cierre de sesión.
- Icono compartido y distintivo para cada módulo visible.
- Estado activo comprensible por forma, contraste y texto, no solo por color.
- Dashboard, Usuarios y los grupos principales como `Configuraciones` comparten familia, tamaño y peso tipográfico.
- Contenedor de contenido con ancho y espaciado estandarizados.
- Diálogo compartido para formularios de alta, edición y confirmaciones destructivas.
- Grupo desplegable `Configuraciones` completo para `admin` y filtrado por permisos `ver` para `usuario`, con opciones secundarias de texto para catálogos implementados.

## Comportamiento de escritorio

- Aplica desde `64rem`.
- El sidebar inicia visible con ancho `16rem`.
- El botón de menú lo oculta totalmente; el workspace ocupa todo el ancho.
- Una segunda activación restaura el sidebar completo.
- No existe modo de sidebar compacto ni una franja residual.

## Comportamiento móvil

- Aplica por debajo de `64rem` y funciona desde `320 px`.
- El documento no impone un ancho mínimo fijo: el ancho desplazable global coincide con el ancho útil del viewport incluso cuando una barra vertical consume espacio; las tablas conservan su desplazamiento horizontal dentro del contenedor propio.
- El sidebar inicia cerrado y no desplaza el contenido.
- El botón de menú abre un drawer fijo con backdrop.
- El drawer se cierra al activar nuevamente el botón, seleccionar una ruta, pulsar el backdrop o presionar Escape.
- Expandir o contraer `Configuraciones` no cierra el drawer; seleccionar una de sus rutas sí lo cierra.
- `Configuraciones` puede contraerse manualmente aunque una de sus rutas esté activa; la ruta conserva el estado activo del botón padre y el grupo vuelve a abrirse al navegar nuevamente a una ruta secundaria.
- El cambio de breakpoint restablece el estado apropiado: abierto en escritorio y cerrado en móvil.

## Accesibilidad

- El botón declara `aria-controls`, `aria-expanded` y un nombre que describe la acción siguiente.
- El drawer móvil tiene navegación etiquetada y el backdrop no sustituye el cierre por teclado.
- Todos los objetivos interactivos miden al menos `44 × 44 px`.
- Los iconos decorativos quedan fuera del árbol accesible; el texto del enlace conserva el nombre del módulo.
- El foco visible y movimiento reducido provienen del sistema de diseño.
- Los diálogos exponen título, modalidad, cierre por Escape y retorno de foco mediante el comportamiento nativo.
- `Configuraciones` usa un botón con `aria-expanded`, `aria-controls` y nombre accesible; sus enlaces secundarios conservan foco visible y jerarquía comprensible.
- Cada enlace secundario ocupa todo el ancho disponible del grupo; la sangría se aplica al contenido y no reduce su superficie interactiva ni su fondo activo.

## Autorización

El layout solo presenta rutas ya autorizadas. `Usuarios` se mantiene exclusivo de `admin`; un `usuario` ve cada catálogo únicamente con el `ver` correspondiente, incluido `areas.ver`. `Configuraciones` aparece completo para `admin`; para `usuario` aparece cuando existe al menos un permiso `ver` y contiene solo los módulos concedidos. Un grupo vacío no se renderiza. Etiqueta, ruta, enlace y listener de revocación se derivan del registro tipado de módulos, sin una segunda enumeración en el shell. Guards y Functions conservan la autorización efectiva y el grupo no muestra enlaces de módulos todavía no implementados.

Una revalidación de permisos actualiza menú y acciones solo si pertenece al UID y generación vigentes. Ocultar un enlace no sustituye la denegación backend.

El acceso exclusivo a Usuarios utiliza además la generación administrativa. Si el rol cambia de `admin` a `usuario` con `/usuarios` abierta, el shell navega a Dashboard sin ejecutar logout y conserva los permisos granulares del perfil vigente. Restaurar `admin` no revive la ruta ni una interacción anterior.

## Fuera de alcance

Personalización de tema, modo oscuro, ordenamiento de módulos y persistencia del estado del menú entre sesiones.

## Incorporación de Áreas

- `Configuraciones` incluye Áreas cuando `auth.can('areas', 'ver')`; un usuario con solo esa capacidad ve el grupo y únicamente ese submenú.
- `/configuraciones/areas` usa el guard de capacidad, no `adminGuard`.
- Retirar `areas.ver` oculta enlace y grupo si queda vacío y redirige una ruta de Áreas abierta a `/dashboard` sin cerrar sesión ni alterar otros módulos.
- Las acciones internas se muestran por capacidad; reconciliación permanece visible solo para `admin`.

## Navegación de Responsivas · etapa 2

La etapa 5 habilita Configuraciones → Responsivas exclusivamente para admin. La pérdida del rol cierra la vista y vuelve a Dashboard. En la etapa 4 se habilita Ver responsivas con guard de lectura general. Mis responsivas continúa deshabilitada con «Próximamente». El [grupo Responsivas](../modulo-responsivas/spec.md#acceso-y-navegación) reutiliza la expansión accesible del sidebar. «Mis responsivas» (`/responsivas/mis-responsivas`) y «Ver responsivas» (`/responsivas/generales`) se autorizan de forma independiente. «Configuraciones → Responsivas» (`/configuraciones/responsivas`) exige administrador. La pérdida de una lectura oculta únicamente su enlace, limpia el estado asociado y abandona su ruta a Dashboard. No se presenta un grupo vacío. Las rutas se incorporarán al registro tipado al implementar el módulo.

## Mantenimiento de equipos · Etapa 2

El grupo Mantenimiento contiene únicamente las opciones autorizadas. Durante la etapa 2 sus botones deshabilitados indican Próximamente. El grupo desaparece al revocar su último permiso. [Contrato de Mantenimiento](../modulo-mantenimiento/spec.md#etapa-2-permisos-y-navegación).

## Mantenimiento · Programación de visitas

Mantenimiento muestra «Programar mantenimiento» con el mismo permiso que el [acceso desde Ver mantenimientos generales](../modulo-mantenimiento/spec.md#correcciones-generales--etapa-4). La ruta /mantenimiento/programar vuelve al Dashboard al retirar el permiso. [Especificación](../modulo-mantenimiento/spec.md#etapa-3-programar-y-reprogramar-visitas).

## CAL-012 · Accesibilidad transversal

Ofrecer salto al contenido y restringir la interacción al menú móvil mientras esté abierto, con cierre accesible y retorno al control. [Criterios y límites](../calidad/spec.md).

## CAL-013 · Regresión de fase 3

Reducir el peso de estilos del shell conservando la presentación, navegación, permisos, foco y puntos de corte sin cambiar presupuestos. [Evidencia y límites](../auditorias/etapa-3-9-regresion-cierre.md).
