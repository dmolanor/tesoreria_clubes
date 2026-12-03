# PRD — Documentos de jugadores (checklist y revisión)

**Estado: definido, no implementado.** Este documento deja por escrito la funcionalidad para una fase siguiente (ver `05-implementation-plan.md`). No autoriza código, migraciones ni cambios de navegación en la fase actual.

## El problema

Antes de un torneo, el club pide documentos a cada jugador: cédula, certificado de EPS, certificados o formularios según la competencia. Hoy el proceso es manual:

- Se comparte un link de Sheets o una carpeta de Drive con una subcarpeta por jugador, y cada quien sube ahí sus archivos.
- Una persona entra carpeta por carpeta a verificar que el documento esté, se lea bien y esté vigente.
- Algunas vigencias son estrictas: el certificado de EPS debe ser del **mismo mes de la competencia**, no del mes anterior. Lo mismo aplica, con otras reglas, a documentos anuales como la póliza o la actualización de datos.

El dolor no es almacenar archivos — Drive ya lo resuelve sin costo para el club — sino **saber a quién le falta qué, qué está vencido y qué ya fue verificado**, sin revisar ~48 carpetas a mano.

## Objetivo

Que en cualquier momento antes de un torneo, el administrador responda en segundos:

1. ¿Qué jugadores están completos y quiénes no?
2. ¿Qué documento le falta o le venció a cada uno?
3. ¿Qué quedó rechazado y por qué, para que el jugador lo corrija?

## Decisiones ya tomadas

| Decisión | Elección | Por qué |
|---|---|---|
| Dónde viven los archivos | **Drive, como hoy** | La plataforma guarda checklist, enlace y estado de revisión. No se gasta Storage de Supabase en PDFs e imágenes. |
| Quién lo gestiona | **Solo el administrador** | Es gestión de inscripción, no de plata. El tesorero no lo ve ni lo revisa. |
| Cuándo aparece | **Por torneo + piso anual** | Requisitos por torneo según la competencia, más documentos anuales del club (póliza, actualización de datos). Sin torneo activo ni documentos vencidos, la función no ocupa espacio en la UI. |
| Navegación | **Sin sección nueva en el sidebar** | Vive dentro del detalle del torneo, de la ficha del jugador y del inicio del jugador solo cuando tiene pendientes. |

## Usuarios

| Rol | Qué necesita |
|---|---|
| Administrador | Definir qué documentos se piden, ver el avance por torneo o por año, revisar (aprobar/rechazar) sin abrir carpeta por carpeta |
| Jugador | Saber exactamente qué le falta, abrir su carpeta de Drive en un toque, avisar que ya subió el documento |
| Tesorero | Nada. Explícitamente fuera de esta funcionalidad |

## Alcance

### Dos pisos de requisitos

**Piso anual (por club y año):** documentos que se piden una vez al año a todos los jugadores, por ejemplo:

- Póliza (vigencia hasta una fecha registrada al aprobarla).
- Actualización de datos (vigencia anual).
- Cédula (sin vencimiento).

**Piso por torneo:** al crear o editar un evento de tipo torneo, el administrador elige los documentos que esa competencia exige. Cada documento lleva su regla de vigencia:

| Regla | Significado | Ejemplo |
|---|---|---|
| `sin_vencimiento` | Basta que exista y se lea bien | Cédula |
| `mismo_mes_competencia` | La fecha del documento debe caer en el mismo mes y año que la competencia | Certificado de EPS |
| `fecha_explicita` | Vale hasta la fecha que el revisor registra al aprobarlo | Póliza anual |
| `reciente_meses` | La fecha del documento debe estar dentro de los últimos N meses | Certificados médicos, si un torneo los pide |

La regla `mismo_mes_competencia` necesita la **fecha de la competencia** del torneo, que no es necesariamente la fecha límite de pago del evento de cobro (ver "Preguntas abiertas").

### Estados por documento y jugador

Cada par (jugador, documento) tiene un solo estado visible, calculado así:

| Estado | Quién lo pone | Significado |
|---|---|---|
| `falta` | Sistema (inicial) | No hay nada reportado |
| `por_revisar` | El jugador, con "Ya lo subí" | El jugador dice que el archivo ya está en su carpeta |
| `aprobado` | El administrador | Lo abrió en Drive, está bien y vigente; queda registrada la fecha del documento |
| `rechazado` | El administrador, con motivo obligatorio | Hay archivo pero no sirve (ilegible, vencido, de otra persona); el jugador ve el motivo |
| `vencido` | Sistema (derivado al leer) | Estaba aprobado, pero su vigencia ya no cubre la fecha que importa (mes del torneo o fecha explícita) |

`vencido` nunca se guarda como valor final: se deriva comparando la fecha aprobada contra hoy o contra la competencia. Así, una EPS aprobada en agosto pasa sola a `vencido` cuando el torneo es en septiembre, sin tareas programadas.

### Superficies (sin inflar la app)

- **Jugador — Inicio:** bloque visible solo si tiene documentos en `falta`, `rechazado` o `vencido`. Cada fila: nombre del documento, estado como chip, y las dos acciones posibles según el estado (abrir mi carpeta de Drive, "Ya lo subí", o ver el motivo de rechazo). Si está completo, el bloque no aparece.
- **Administrador — Detalle del torneo:** sección "Documentos" con avance (`completos/total`) y la lista de jugadores con su chip por documento. Es la pantalla de trabajo antes de la competencia.
- **Administrador — Ficha del jugador:** el checklist completo de esa persona (piso anual + torneos activos), con la acción de revisar.
- **Revisar** significa: abrir el archivo en Drive (enlace externo), y aprobar registrando la fecha del documento, o rechazar con motivo. La revisión no mueve ni copia archivos.

### Datos que se guardarían (conceptual, sin migración todavía)

- **Requisitos:** club, alcance (`anual` con año, o `evento_id` de torneo), tipo de documento (nombre visible), regla de vigencia y sus parámetros (N meses, si aplica).
- **Estado por jugador:** requisito, jugador, estado, fecha del documento (la que trae el certificado), `valido_hasta` derivado o registrado, quién revisó y cuándo, motivo de rechazo.
- **Carpeta de Drive por jugador:** un enlace guardado una vez en la ficha del jugador (`carpeta_drive_url`), reutilizado por todos sus documentos. No se guardan enlaces por archivo en v1 de esta funcionalidad; el archivo se localiza dentro de su carpeta.

Todo es texto y fechas: el costo de almacenamiento en base de datos es despreciable, que era la restricción de partida.

## Flujo principal

1. El administrador define los documentos del año y, al crear el torneo, los de esa competencia.
2. El jugador ve en su inicio qué le falta, sube el archivo a su carpeta de Drive de siempre y marca "Ya lo subí".
3. El administrador revisa la cola `por_revisar` desde el torneo: abre en Drive, aprueba con fecha o rechaza con motivo.
4. El jugador rechazado ve el motivo, corrige el archivo en la misma carpeta y vuelve a marcar "Ya lo subí".
5. Llegado el torneo, quien no esté `aprobado` en todo se lee en la misma lista, sin abrir carpetas.

## Fuera de alcance

- **Subir archivos a la plataforma** (Storage de Supabase): descartado por costo y duplicidad con Drive. Se reevalúa solo si Drive deja de funcionar para el club.
- **OCR o lectura automática de documentos:** la fecha del certificado la registra el revisor al aprobar. Automatizarla es una mejora posterior, nunca un requisito para aprobar.
- **Sincronización con Google Sheets:** el Sheets actual se reemplaza por el estado dentro de la plataforma; no se escribe de vuelta a Sheets.
- **Notificaciones automáticas en v1 de esta funcionalidad:** primero el checklist y la revisión. Los recordatorios (jugadores con documentos pendientes o vencidos) reutilizarían el mecanismo de recordatorios existente en una sub-fase posterior.
- **Rol tesorero:** sin acceso de lectura ni de revisión a documentos.
- **Firmas, formularios diligenciables o plantillas descargables:** si un torneo exige un formato, su enlace vive en la descripción del requisito, no como generador de documentos.

## Escenarios que hay que cubrir (criterios de aceptación)

1. **EPS del mes equivocado:** aprobada en agosto, el torneo es en septiembre → se muestra `vencido` sin que nadie lo toque, y el jugador vuelve a ver el bloque en su inicio.
2. **Rechazo con motivo:** el jugador ve el motivo exacto y puede re-reportar el mismo documento tras corregirlo; el estado vuelve a `por_revisar` y el motivo anterior queda en el historial mínimo (última revisión).
3. **Jugador completo:** no ve ningún bloque de documentos en su inicio y cuenta en el avance del torneo como completo.
4. **Jugador sin carpeta configurada:** la acción principal pasa a ser "Pide tu carpeta a la administración" (estado visible para el admin), en vez de un enlace roto.
5. **Torneo cancelado:** sus requisitos dejan de contar para el jugador y para el avance; el piso anual no se afecta.
6. **Jugador lesionado o retirado:** sigue en la lista del torneo si tiene documentos pedidos, salvo que el administrador lo excluya; su estado de miembro no aprueba ni borra documentos automáticamente.
7. **Cambio de fecha del torneo:** al mover la competencia a otro mes, los `aprobado` con regla `mismo_mes_competencia` se reevalúan solos (pueden pasar a `vencido`).
8. **Multi-club y roles:** una persona con varios clubes ve solo los documentos del club activo; un administrador de un club no revisa documentos de otro. Una persona que además es administradora revisa desde su vista de administrador, no desde la de jugador.
9. **Piso anual al cambiar el año:** los requisitos anuales del año anterior no se arrastran como aprobados; el administrador define (o copia) los del año nuevo.
10. **Privacidad:** los enlaces de Drive los abre quien ya tiene permiso en Drive. La plataforma no vuelve públicos documentos de identidad; solo muestra estado y fechas a administrador y al propio jugador.

## Medición de éxito

- Porcentaje de jugadores `aprobado` en todo, una semana antes del torneo (meta operativa: que la lista de incompletos quepa en una pantalla).
- Tiempo del administrador para responder "¿quién está incompleto?" — de revisar carpetas a leer una lista.
- Cero archivos de documentos almacenados en Supabase por esta funcionalidad.

## Orden sugerido dentro de la fase siguiente

1. **Checklist y revisión:** requisitos (anual + torneo), carpeta por jugador, estados, superficies de jugador/admin. Esto ya reemplaza el Sheets.
2. **Recordatorios:** aviso a jugadores con documentos en `falta`/`rechazado`/`vencido`, reutilizando las reglas de recordatorio existentes.
3. **Solo si duele:** enlace directo por archivo (no solo carpeta) o lectura asistida de fechas.

## Preguntas abiertas (decidir antes de implementar)

1. **Fecha de la competencia:** ¿se agrega una fecha propia al evento de torneo (distinta de la fecha límite de pago), o la regla `mismo_mes_competencia` usa la fecha límite del evento? Recomendación: fecha propia del evento; la de pago suele ser anterior y daría falsos vencidos.
2. **Quiénes cuentan por torneo:** ¿todos los activos del alcance del cobro, o solo los convocados/inscritos? Si hay convocados, hace falta marcar la lista por torneo además del alcance del cobro.
3. **Documentos anuales al crear un club o al empezar el año:** ¿la lista anual se define una sola vez y se copia cada año, o se redefine desde cero? Recomendación: copiar la del año anterior y permitir ajustes.
4. **Historial de revisiones:** ¿basta con la última revisión por documento o se necesita el registro completo de rechazos? Recomendación: última revisión visible; el detalle histórico, si hace falta, va a bitácora como los demás cambios.
