# PRD — Link de solicitudes para unirse al club

**Estado: definido, no implementado.** Pendiente para una fase siguiente. No autoriza código ni migraciones en la fase actual.

## El problema

Registrar jugadores hoy depende de que un administrador digite nombre, correo y categoría de cada persona (*Agregar jugador* o Excel). Eso funciona para altas sueltas, pero no para el momento real en que se registra un club: una reunión con decenas de jugadores, un listado viejo o incompleto, y correos que el admin no tiene o digita mal — justo el dato que después se usa para iniciar sesión.

## Objetivo

Que cualquier jugador se registre en minutos desde su celular, y que el club conserve el control de quién entra y con qué datos oficiales.

## Decisión central

El link **no crea jugadores: crea solicitudes en espera**. La estandarización no desaparece; se mueve al momento de la aprobación.

## Flujo

1. **El admin genera el link** en *Configuración del club*: verlo, copiarlo, regenerarlo (invalida el anterior) y apagarlo. Un link que circula por WhatsApp no se puede recoger, así que siempre debe poder revocarse.
2. **El jugador abre el link** y ve: *"Estás solicitando unirte a {nombre del club}"*, con su logo y color. Deja **nombre completo, correo y celular** — el celular es el dato para reconocer a la persona aunque escriba un apodo o un nombre incompleto.
3. **Queda en espera.** No tiene acceso a nada: sin aprobación no existe como miembro, y el inicio de sesión sigue exigiendo invitación, así que una solicitud sola no abre ninguna puerta.
4. **El admin revisa la cola de solicitudes** (en Configuración del club o en Jugadores, por decidir) y por cada una elige:
   - **Aceptar:** puede corregir el nombre a la forma oficial y asignar o cambiar la categoría antes de aceptar. Al aceptar se crea el miembro con rol `jugador` y sale la invitación por correo que ya existe.
   - **Vincular:** si la persona ya está en el club (por ejemplo creada a mano con otro correo), la solicitud se asocia a ese perfil en vez de crear uno duplicado.
   - **Rechazar:** con motivo opcional visible solo para el admin.
5. **El jugador recibe su invitación**, entra con el enlace mágico y confirma nombre y celular en el primer ingreso, como ya ocurre hoy.

## Reglas contra duplicados y ruido

- **Correo único por club (ya existe en la base):** si el correo de la solicitud ya es de un miembro, la solicitud se marca "ya existe" y ofrece vincular, nunca crea un segundo perfil.
- **Posibles coincidencias por celular o nombre parecido:** se muestran como aviso al admin ("posible duplicado de…"), sin bloquear: la última palabra es del admin.
- **El token del link es revocable y regenerable** en cualquier momento; apagar el link deja de aceptar solicitudes nuevas sin afectar las que ya están en espera.
- **Sin datos sensibles en la solicitud:** solo nombre, correo y celular. Nada de documentos ni contraseñas.
- **La solicitud no caduca sola en v1:** vive hasta que el admin la acepta, la vincula o la rechaza.

## Superficies

- **Configuración del club (admin):** bloque "Invitar jugadores con un link" — link actual, copiar, regenerar, apagar, y contador de solicitudes en espera (con aviso visible si hay pendientes).
- **Cola de solicitudes (admin):** lista escaneable como el resto del sistema: avatar con iniciales, nombre tal como lo escribió la persona, correo, celular, y las acciones Aceptar / Vincular / Rechazar. Aceptar permite editar nombre y categoría en el mismo paso.
- **Página pública del link (`/unirse/{token}`):** marca del club, un formulario corto (nombre, correo, celular, categoría opcional entre las del club o "no sé") y el mensaje final: *"Tu solicitud quedó enviada. Un administrador la revisa y te llegará la invitación a tu correo."*
- **Jugador:** ninguna superficie nueva. Cuando lo aceptan, su experiencia es la invitación normal.

## Datos (conceptual, sin migración todavía)

- **En `clubes`:** token de invitación (o su hash), si el link está activo y cuándo se generó. Un solo link activo por club en v1.
- **Tabla de solicitudes:** club, nombre escrito, correo (normalizado en minúsculas), celular (E.164), categoría solicitada, estado (`en_espera`/`aceptada`/`vinculada`/`rechazada`), miembro resultante cuando aplique, quién la resolvió y cuándo.

## Fuera de alcance

- **Auto-aceptación:** nadie entra sin que un admin lo acepte. Sin excepciones en v1.
- **Varios links simultáneos** (uno por categoría o por equipo): un solo link por club alcanza para la primera versión; se reevalúa con feedback real.
- **Que el jugador entre antes de ser aceptado** (ni a ver su estado): en espera significa fuera, y el mensaje al enviar la solicitud ya lo deja claro.
- **Importar el listado viejo automáticamente desde el link:** el link reemplaza la recolección de datos; los perfiles históricos se vinculan caso a caso desde la cola.
- **Captcha o verificación por SMS en v1:** la aprobación humana es la barrera; si llega spam, el primer refuerzo es regenerar el token.

## Escenarios que hay que cubrir

1. **Nombre incompleto o apodo:** el admin lo corrige a la forma oficial al aceptar; el correo y el celular no se tocan sin que quede registro de quién lo resolvió.
2. **Correo ya registrado en el club:** la solicitud se ofrece como vinculación, no como alta nueva.
3. **La misma persona aplica dos veces:** la segunda solicitud se marca como repetida de la primera en espera.
4. **Link apagado o regenerado:** el link viejo muestra *"Este link ya no está activo, pide el nuevo a la administración"*; el nuevo funciona de inmediato.
5. **Admin se acepta a sí mismo / roles:** la solicitud solo crea rol `jugador`. Dar otros roles sigue siendo manual desde Configuración del club, como hoy.
6. **Multi-club:** cada link pertenece a un solo club; la solicitud nunca cae en otro club aunque la persona ya sea miembro de otro.
7. **Reunión masiva:** 30 personas aplican la misma noche; la cola las muestra en orden de llegada y aceptar una no recarga ni pierde las demás.
8. **Solicitud rechazada por error:** el admin puede revertirla a en espera en v1 solo si aún no creó el miembro; si ya lo creó, se gestiona como jugador normal.

## Medición de éxito

- Tiempo para registrar a un jugador nuevo: de digitarlo un admin a que él mismo lo escriba en su celular.
- Porcentaje de solicitudes aceptadas sin corrección de correo (el dato crítico es el correo, y lo escribe su dueño).
- Cero miembros duplicados por correo tras usar el link.

## Preguntas abiertas (decidir antes de implementar)

1. **¿Dónde vive la cola?** En *Configuración del club* (junto al link que la genera) o en *Jugadores* (junto a las demás altas). Recomendación: Configuración del club, porque el link y su cola son una misma herramienta.
2. **¿La categoría la elige el jugador o el admin?** Recomendación: el jugador puede sugerirla y el admin la confirma o la cambia al aceptar.
3. **¿Se guarda el token en claro o hasheado?** Recomendación: hasheado, como cualquier credencial; el link visible se muestra completo solo al generarlo o regenerarlo.
