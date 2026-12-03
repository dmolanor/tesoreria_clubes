# Sistema de Diseño — Plataforma de Tesorería Deportiva

Léelo **antes** de escribir markup, estilos o componentes nuevos, siempre. Este documento define reglas concretas para construir una herramienta financiera deportiva **rápida, escaneable y con personalidad propia**, evitando tanto el "AI design slop" (gradientes, glows, glassmorphism) como el minimalismo plano de plantilla (tarjetas con borde para todo, KPIs idénticos, botones píldora estilo Airbnb).

---

## 1. Filosofía y Principios Rectores

1. **Escaneable antes que legible:** Los tesoreros y jugadores no leen párrafos; escanean nombres, estados y montos en segundos. Cero muros de texto narrativo en listas de actividad.
2. **Orientado a tareas, no a métricas pasivas:** Cada pantalla responde a una pregunta operativa (*"¿qué comprobantes apruebo hoy?"*, *"¿a quién le cobro?"*, *"¿cuánto debo?"*).
3. **Elevación tonal sobre bordes duros:** Separa zonas usando contraste sutil de fondo (marco gris frío + lienzo blanco puro), no dibujando cajas con bordes `1px` alrededor de cada bloque.
4. **Énfasis relativo:** Lo normal y "al día" es neutro/gris. El color se reserva exclusivamente para **acciones primarias**, **alertas reales (mora)** y **estados que requieren atención**.
5. **Geometría nítida (cero vibra Airbnb):** Radios contenidos (`6px`–`8px`). Prohibido usar `rounded-full` en botones de acción o `rounded-xl` en tarjetas de datos.

---

## 2. Arquitectura y Layout (Workspace Shell)

Abandonamos el patrón de "barra superior + tabs + tarjetas apiladas". El primitivo de la app es un **Workspace persistente** (inspirado en Gmail, Linear y Unity Cloud):

### Desktop (`≥ 1024px`)
- **Sidebar izquierdo fijo (`240px` de ancho)** sobre fondo marco (`--bg-frame`):
  - **Encabezado del sidebar:** Selector/Identidad del club (Logo + Nombre del club).
  - **Botón de acción principal (opcional arriba o en header del canvas):** Acción más frecuente del rol (ej. `+ Nuevo cobro`).
  - **Navegación Operativa:** `Inicio`, `Comprobantes` (con contador numérico de pendientes), `Eventos de cobro`, `Jugadores`, `Egresos`.
  - **Navegación de Configuración (anclada abajo):** `Tarifas por estado`, `Configuración del club`, perfil del usuario. *Nunca mezclar configuración dentro de la pantalla de Inicio.*
- **Área de trabajo principal (Canvas):** Hoja blanca (`--bg-surface`) con borde izquierdo/superior casi imperceptible (`1px solid --border-subtle`) o radio `10px` en la esquina superior izquierda flotando sobre `--bg-frame`.
- **Contenedor interno:** Ancho máximo `1200px` con padding generoso (`24px`–`32px`). Dentro del canvas blanco, **disuelve las tarjetas anidadas**: separa secciones con espacio vertical (`32px`) y divisores horizontales suaves (`1px solid --border-subtle`).

### Móvil (`< 1024px`)
- El sidebar se transforma en una **barra de navegación inferior fija** (máximo 4–5 ítems clave con ícono + etiqueta corta, altura mínima `56px`).
- Los detalles de jugador, edición rápida y aprobación de comprobantes se abren en **Bottom Sheets** (`vaul`), nunca en modales centrados difíciles de cerrar con el pulgar.
- Área táctil mínima en todo elemento interactivo: **`44px × 44px`**.

### Regla de Acciones Contextuales
- **Prohibido** poner filas de botones sueltos flotando en medio de la pantalla.
- Cada acción vive en el encabezado de la sección que afecta (`+ Agregar jugador` e `Importar Excel` viven en la vista *Jugadores*, no en *Inicio*).
- En listas y tablas, las acciones secundarias (editar, enviar recordatorio, archivar) permanecen ocultas y aparecen en `hover` (desktop) o mediante menú `···` (móvil).

---

## 3. Paleta de Color (Regla 60-30-10 + Marca Blanca)

Dirección visual: **Deportivo Técnico** (nítido, fresco, financiero). Preparado para escalar a múltiples clubes mediante una sola variable de marca (`--club-primary`).

### Superficies y Neutros (60% Base / 30% Estructura)

| Token | Valor | Uso |
|---|---|---|
| `--bg-frame` | `#F4F5F7` | Fondo base del sidebar y marco exterior |
| `--bg-surface` | `#FFFFFF` | Lienzo principal de trabajo y popovers |
| `--bg-subtle` | `#F8FAFC` | Hover de filas, encabezados de tabla, badges neutros |
| `--border-subtle` | `#E5E7EB` | Separadores internos y bordes de inputs |
| `--border-strong` | `#D1D5DB` | Bordes en hover/focus de inputs y controles |
| `--ink-primary` | `#0F172A` | Texto principal, montos, títulos (Slate 900) |
| `--ink-secondary` | `#475569` | Texto secundario, etiquetas de metadatos (Slate 600) |
| `--ink-muted` | `#94A3B8` | Placeholders, fechas antiguas, estados inactivos (Slate 400) |

### Acento y Semántica (10% Atención)

| Token | Valor | Uso |
|---|---|---|
| `--club-primary` | `#059669` *(default Raza)* | Botón primario (CTA), ítem activo del sidebar, anillo de foco, progreso positivo. Intercambiable por club. |
| `--club-primary-hover` | `#047857` | Estado hover del CTA primario |
| `--club-primary-soft` | `#ECFDF5` | Fondo suave para badges positivos ("Al día") o estado activo |
| `--status-warn` | `#D97706` | Mora, pagos parciales, alertas que requieren acción |
| `--status-warn-soft` | `#FFFBEB` | Fondo suave para chips de mora o lesión |
| `--status-danger` | `#DC2626` | Solo errores críticos, rechazos de comprobante o acciones destructivas |

**Reglas estrictas de color:**
- Cero gradientes, cero sombras de color (*glow*), cero *glassmorphism*.
- Sombras solo para elementos flotantes (dropdowns, popovers, toasts): `0 4px 12px rgba(15, 23, 42, 0.08)`.
- Un solo botón sólido (`--club-primary`) visible por vista o sección. Las acciones secundarias usan fondo neutro (`--bg-subtle` o blanco con borde `--border-subtle`), nunca botones fantasma (*ghost*) sin contraste para acciones importantes.

---

## 4. Tipografía y Tratamiento Financiero

Una sola familia para todo: la sans carga también los números, porque sus dígitos ya son tabulares.

- **UI y Texto:** `IBM Plex Sans` (pesos `400`, `500`, `600`, `700`). Prohibido usar `Inter` por defecto o fuentes *serif* decorativas.
- **Datos y Dinero:** la misma `IBM Plex Sans` con `font-variant-numeric: tabular-nums` obligatorio en todo número. Sus dígitos ya son de ancho uniforme y su cero es limpio: no se usa mono (IBM Plex Mono y JetBrains Mono dibujan un punto dentro del cero, y ese punto ensucia los montos).

### Escala Tipográfica

| Nivel | Tamaño | Peso | Tracking / Line-height | Uso |
|---|---|---|---|---|
| **Page Title** | `22px` | `700` | `-0.02em` / `1.2` | Título principal en el header del canvas |
| **KPI Hero** | `28px`–`32px` | `700` | `-0.03em` / `1.1` | Métrica protagonista (ej. recaudo o mora crítica) |
| **Section Title** | `15px` | `600` | `-0.01em` / `1.3` | Encabezados de sección o bloque |
| **Body / Row** | `14px` | `400` / `500` | `0` / `1.45` | Nombres de jugadores, contenido general |
| **Meta / Small** | `12px`–`13px` | `400` / `500` | `0` / `1.4` | Fechas, categorías (`Élite`, `Junior`), subtítulos |
| **Table Header** | `11px` | `600` | `+0.04em` / `1.2` | Encabezados de columna (único lugar permitido en `UPPERCASE`) |

### Regla del Recibo (Alineación Financiera)
- **Texto a la izquierda, números a la derecha:** En toda tabla o lista, los montos (`$11.106.000`), porcentajes (`74%`) y fechas (`30 sep`) van **alineados a la derecha** con `tabular-nums`.
- Estas dos aristas limpias (izquierda y derecha) ordenan la vista sin necesidad de líneas verticales ni cajas.

---

## 5. Jerarquía de Datos y Patrones Clave

### A. Romper la simetría en KPIs (Prohibido 4 cajas iguales)
En `Inicio`, nunca renderizar 4 tarjetas idénticas en fila. Usa jerarquía asimétrica:
- **Bloque Protagonista (izquierda, ~60%):** El estado del mes actual con barra de progreso visual (`$2.7M / $4.1M recaudados · 65%`) o la alerta operativa principal (`$11.106.000 en mora · 37 jugadores` con acción directa `Revisar mora →`).
- **Métricas Secundarias (derecha, ~40%):** Dos indicadores compactos apilados o en mini-grid sin competir con el bloque principal (ej. `Comprobantes por revisar: 5`, `Saldo a favor: $70.000`).

### B. Listas de Actividad y Tablas (Cero párrafos narrativos)
Nunca escribir oraciones como *"Andrés Molina cambió a Julián Moreno de activo a retirado (prorrateo: $120.000 → $60.000)"*. Descompón siempre en columnas escaneables con diferenciación visual:

1. **Ancla visual izquierda:** Avatar circular pequeño (`28px`–`32px`) con iniciales del jugador (`JM`) + Nombre en `500` + Categoría en `--ink-muted`.
2. **Estado en *Chip*:** Badge compacto (`rounded-md`, `px-2 py-0.5`, `text-xs font-medium`) con punto de color o ícono sutil (`Activo → Retirado`).
3. **Impacto financiero a la derecha:** Monto anterior tachado en `--ink-muted` + monto nuevo en `--ink-primary` (`~~$120.000~~ $60.000`).
4. **Metadato secundario:** Fecha corta (`30 sep`) alineada a la derecha. Quién hizo el cambio vive en un tooltip o en el drawer de detalle.

### C. Momento Estrella: Bandeja de Aprobación de Comprobantes
Es el flujo más crítico del tesorero. En desktop usa una **vista dividida (Master-Detail)**:
- Izquierda: Lista compacta de comprobantes pendientes.
- Derecha: Visor nítido de la imagen/PDF del comprobante + resumen del jugador + botones claros `Aprobar (A)` y `Rechazar (R)` con feedback instantáneo.

---

## 6. Stack de Componentes y Librerías Especialistas

No reinventar interacciones complejas a mano ni dejar los estilos por defecto de `shadcn/ui`.

- **Base:** `shadcn/ui` + Tailwind CSS (sobrescribiendo `--radius: 0.5rem` para botones/tarjetas y `0.375rem` para inputs/badges).
- **Iconografía:** `lucide-react` (trazo `1.75px`, tamaño `16px`–`18px`). Cero emojis como íconos de interfaz.
- **Notificaciones (Toasts):** `sonner` — obligatorio para confirmar aprobaciones, rechazos, envíos de cobro o errores específicos.
- **Drawers / Modales móviles:** `vaul` — para inspeccionar detalles de un jugador, editar tarifas o revisar un comprobante desde el celular.
- **Búsqueda rápida:** `cmdk` (`Cmd+K` / botón de búsqueda en el sidebar) — permite al tesorero saltar a cualquier jugador o evento de cobro en 2 segundos.
- **Transición de números:** `@number-flow/react` (opcional/recomendado) — para animar suavemente el cambio de saldo o recaudo al aprobar un comprobante.

---

## 7. Movimiento y Accesibilidad

**Regla de oro:** Algo se mueve *solo* para confirmar una acción del usuario o señalar un cambio de estado real. Cero animaciones decorativas.

- **Micro-interacciones permitidas:** Hover en filas (`duration-150`), apertura de drawers (`vaul`), confirmación de toast (`sonner`), transición de checkboxes/filtros y cambio numérico al aprobar un pago.
- **Accesibilidad obligatoria:**
  - Todo elemento interactivo debe tener `focus-visible:ring-2 focus-visible:ring-[--club-primary] focus-visible:ring-offset-2`.
  - Respetar siempre `@media (prefers-reduced-motion: reduce)`.
  - Todos los inputs llevan `<label>` visible arriba (nunca usar `placeholder` como única etiqueta).

---

## 8. Copy y Microtexto

- **Números concretos sobre adjetivos:** `"37 jugadores en mora · $11.106.000"` en vez de `"Varios jugadores atrasados"`.
- **Estados vacíos accionables:** Nunca decir solo *"No hay datos"*. Decir *"No hay comprobantes pendientes por revisar — estás al día."*
- **Errores claros:** Explicar qué pasó y qué hacer: *"El monto del comprobante ($80.000) no coincide con la mensualidad ($120.000). Puedes aprobarlo como pago parcial."*

---

## 9. Checklist de Auditoría (Antes de dar por terminada una pantalla)

- [ ] **Layout:** ¿Usa el shell `Sidebar + Canvas blanco` (desktop) y `Bottom nav + Vaul drawers` (móvil)?
- [ ] **Superficies:** ¿Se evitaron tarjetas con borde `1px` innecesarias dentro del canvas blanco?
- [ ] **Geometría:** ¿Todos los botones y contenedores usan radios `6px`–`8px` (cero píldoras `rounded-full` en CTAs)?
- [ ] **Jerarquía:** ¿Queda claro en 1 segundo cuál es el dato o acción #1 de la pantalla?
- [ ] **Escaneabilidad:** ¿Se eliminaron párrafos narrativos en listas y se alinearon todos los montos a la derecha con `tabular-nums`?
- [ ] **Contexto:** ¿Están las acciones ubicadas en su sección correspondiente y no flotando sueltas?
- [ ] **Móvil:** ¿Funciona a `390px` sin scroll horizontal y con áreas táctiles `≥ 44px`?
- [ ] **Feedback:** ¿Toda acción de guardado/aprobación dispara un toast de `sonner` con mensaje específico?