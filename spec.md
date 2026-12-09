# Especificación Funcional (MVP) — HabitaPay

Este documento define los requerimientos funcionales, historias de usuario, criterios de aceptación y reglas de negocio del MVP de **HabitaPay**, en cumplimiento estricto con `project-rules.md`.

---

## 1. Propósito del MVP y Contexto de Negocio

Muchos propietarios que alquilan habitaciones o minidepartamentos aún registran contratos, fechas de vencimiento y pagos mensuales en cuadernos físicos, lo que provoca desorden, olvidos de cobro y falta de visibilidad sobre cuánto se ha recaudado en el mes.

**HabitaPay** digitaliza y centraliza este control para un arrendador individual mediante una aplicación web móvil en español, usando **Soles peruanos (`S/`)**, con datos privados por usuario autenticado y exactamente **5 pantallas** en su MVP.

### Restricciones transversales
- **Idioma:** 100% en español (textos, etiquetas, estados, botones, validaciones y errores).
- **Moneda:** Todo monto se muestra y registra en `S/` (ej. `S/ 450.00`).
- **Pie de página académico obligatorio:** Presente en todas las pantallas:
  `HabitaPay — Programación Móvil EPISeI - UTEA`
- **Privacidad:** Un arrendador solo visualiza y administra sus propias habitaciones, inquilinos y pagos.

---

## 2. Historias de Usuario y Criterios de Aceptación (5 Pantallas)

### Pantalla 1: Inicio de sesión / Registro

**Historia de usuario:**
Como administrador/arrendador, quiero crear una cuenta, iniciar sesión con mi correo electrónico y contraseña o ingresar con Google para acceder de forma segura a mis registros de alquiler desde mi celular.

**Criterios de aceptación:**
- Permite alternar entre los modos **Iniciar sesión** y **Crear cuenta** usando correo electrónico y contraseña, y ofrece acceso directo con **Google** (**Continuar con Google**) para el rol administrador.
- Valida antes de enviar en el formulario de correo/contraseña: formato válido de correo, contraseña mínima de 6 caracteres y campos no vacíos, mostrando mensajes de error claros en español.
- Si el inicio de sesión o registro falla (credenciales incorrectas, correo ya registrado, ventana de Google cerrada/bloqueada, sin conexión), muestra un mensaje amigable en español sin exponer detalles técnicos crudos.
- Al autenticarse exitosamente (por correo/contraseña o con Google), conserva el aislamiento estricto por `uid` en Firestore (`users/{uid}/...`), alimenta el saludo de cabecera `Hola, [Nombre]` con el perfil cuando exista y redirige automáticamente al **Panel principal**.
- Si el usuario ya tiene sesión activa al abrir la app, ingresa directamente al **Panel principal**; si intenta abrir cualquier ruta privada sin sesión, es redirigido a esta pantalla.

---

### Pantalla 2: Panel principal

**Historia de usuario:**
Como arrendador, quiero ver un resumen mensual en `S/` y alertas de vencimiento apenas entro a la aplicación para saber cuánto cobré, cuánto falta por cobrar y a quién debo recordar el pago hoy.

**Criterios de aceptación:**
- En la cabecera superior (vista móvil `390×844px`), muestra el logo de HabitaPay (`#0F766E`) y a su lado el saludo personalizado **`Hola, [Nombre]`** usando el primer nombre del perfil o, si inició sesión con correo y contraseña, el primer nombre extraído antes del `@` con la primera letra en mayúscula; si no es claro, muestra **`Hola`**. El botón **Cerrar sesión** permanece completo y sin recortarse.
- Muestra el mes y año actual en español (ej. `Diciembre 2026`).
- Muestra las métricas del mes actual en `S/`:
  - **Total cobrado:** Suma de los pagos registrados correspondientes al periodo mensual actual.
  - **Total pendiente:** Suma de la renta mensual (`S/`) de todas las habitaciones ocupadas cuyo periodo actual aún no ha sido pagado (incluye estados `Pendiente` y `Vencido`).
- Muestra el conteo de **Habitaciones ocupadas** y **Habitaciones libres**.
- Muestra la sección **Alertas próximas a vencer**: lista de habitaciones ocupadas que aún no pagan el mes actual y cuya fecha de vencimiento está próxima (dentro de los próximos 3 días, incluyendo hoy) o ya está `Vencido`, con acceso directo al detalle de cada habitación.
- Incluye una sección **Resumen / reporte mensual** dentro del panel del administrador con selector de mes (`YYYY-MM`), mostrando en `S/` el **Total cobrado** y el **Total pendiente** del mes seleccionado junto al conteo de pagos y estados, con acciones para **Copiar resumen** y **Exportar reporte** (`.txt`) en español.
- Incluye navegación inferior/principal hacia **Panel principal**, **Habitaciones e inquilinos**, botón rápido **+ Nueva habitación** y opción **Cerrar sesión**.

---

### Pantalla 3: Habitaciones e inquilinos

**Historia de usuario:**
Como arrendador, quiero ver todas mis habitaciones con su estado de pago y poder filtrarlas por `Al día`, `Pendiente` o `Vencido` para identificar rápidamente a quién cobrar.

**Criterios de aceptación:**
- Lista todas las habitaciones registradas del arrendador mostrando: etiqueta de habitación/unidad, nombre del inquilino (o indicador `Libre` si no está ocupada), renta mensual en `S/`, día de vencimiento y etiqueta visual de estado.
- Incluye filtros por estado: **Todas**, **Al día**, **Pendiente**, **Vencido** (y visualización diferenciada para habitaciones **Libres** dentro de *Todas*).
- Cada estado utiliza su color semántico definido en `project-rules.md` (`Al día` verde, `Pendiente` ámbar, `Vencido` rojo).
- Al tocar una habitación de la lista, navega a la pantalla **Detalle de habitación e historial de pagos** (o permite editarla si está libre).
- Incluye un botón visible para abrir la pantalla **Crear / Editar habitación y contrato**.
- Si no hay habitaciones registradas o no hay coincidencias para el filtro seleccionado, muestra un estado vacío claro en español.

---

### Pantalla 4: Crear / Editar habitación y contrato

**Historia de usuario:**
Como arrendador, quiero registrar o actualizar los datos de una habitación y su contrato de alquiler (o marcarla como libre) para mantener organizada mi lista sin usar cuadernos.

**Criterios de aceptación:**
- Permite crear una nueva habitación o editar una existente con los campos:
  - **Etiqueta de habitación / unidad** (obligatorio, ej. `Habitación 101`, `Cuarto 2B`).
  - **Estado de ocupación** (`Ocupada` / `Libre`).
  - Cuando está `Ocupada`, solicita obligatoriamente:
    - **Nombre del inquilino** (obligatorio).
    - **Teléfono** (obligatorio, formato numérico/celular válido).
    - **Renta mensual en `S/`** (obligatorio, número mayor a `0`).
    - **Día de vencimiento mensual** (obligatorio, entero del `1` al `31`).
    - **Fecha de inicio del contrato** (obligatorio, fecha válida).
  - Cuando está `Libre`, permite guardar la habitación sin inquilino asignado (manteniendo la etiqueta y, opcionalmente, una renta referencial).
- Valida todos los campos en español antes de guardar en Firestore.
- Al guardar, persiste el registro bajo el `uid` del usuario autenticado y regresa a **Habitaciones e inquilinos** o **Detalle de habitación**.
- En modo edición, permite actualizar los datos o cambiar una habitación de `Ocupada` a `Libre` (conservando el historial previo de pagos para consulta).

---

### Pantalla 5: Detalle de habitación e historial de pagos

**Historia de usuario:**
Como arrendador, quiero ver la información completa de una habitación y registrar el pago del mes indicando monto, fecha, método (`Efectivo`, `Yape/Plin`) y nota, para que su estado pase a `Al día` y quede guardado en el historial.

**Criterios de aceptación:**
- Muestra la cabecera con etiqueta de habitación, estado actual (`Al día`, `Pendiente`, `Vencido` o `Libre`), nombre del inquilino, teléfono (con opción opcional de acceso directo a llamada/WhatsApp si el navegador lo soporta), renta mensual en `S/`, día de vencimiento y fecha de inicio.
- Incluye botón **Editar habitación / contrato** que lleva a la Pantalla 4 en modo edición.
- Si la habitación está ocupada, presenta la acción **Registrar pago mensual** con los campos:
  - **Periodo** (lista amplia de meses pasados y próximos, incluyendo el mes de inicio del contrato cuando aplique; sugiere automáticamente el mes actual o el siguiente mes sin pago registrado tras cada cobro, evitando mostrar innecesariamente el aviso de pago duplicado sobre un mes recién cobrado, mostrado en español ej. `Diciembre 2026`).
  - **Monto (`S/`)** (precargado con la renta mensual, editable y mayor a `0`).
  - **Fecha de pago** (selector de calendario nativo, por defecto la fecha de hoy).
  - **Método de pago** (selector con opciones: `Efectivo`, `Yape/Plin`, `Transferencia`).
  - **Nota** (opcional, ej. `"Pago puntual"`, `"Incluye agua"`).
- Al confirmar el registro del pago:
  - Guarda el pago en Firestore asociado a la habitación y al `uid` del usuario.
  - Actualiza inmediatamente el estado de la habitación para el mes actual a **`Al día`**.
  - Actualiza el **Historial de pagos** ordenado del más reciente al más antiguo, mostrando fecha, periodo, monto en `S/`, método y nota.
  - Genera automáticamente la vista de **Boucher / comprobante de pago** en español (con inquilino, habitación, periodo, monto en `S/` y fecha), accesible también desde cualquier pago del historial, con botones para **Copiar mensaje** y **Compartir por WhatsApp** (`https://wa.me/...`).
- Permite al administrador **eliminar un pago registrado por error** desde el historial, solicitando confirmación explícita antes de borrar en `users/{uid}/payments/{paymentId}` y recalculando de inmediato el estado de la habitación y los totales cobrados y pendientes en `S/`.

---

## 3. Reglas de Cálculo de Estados y Casos Borde

El estado de pago de una habitación se calcula de forma determinística tomando la **fecha actual del dispositivo** y el **periodo mensual actual (`YYYY-MM`)**:

### 3.1. Fecha de vencimiento efectiva del mes
- Dado un `dueDay` (`1`–`31`), la **fecha de vencimiento efectiva** del mes actual es `min(dueDay, últimoDíaDelMesActual)`.
  - *Ejemplo:* Si `dueDay = 31` y el mes es febrero de 28 días, la fecha de vencimiento efectiva es el `28 de febrero`.

### 3.2. Reglas de estado para habitaciones ocupadas
Sea `pagadoEnMesActual` verdadero si existe al menos un pago registrado para la habitación cuyo `period == YYYY-MM` del mes en curso:

1. **`Al día`:**
   - Existe un pago registrado para el periodo `YYYY-MM` actual (`pagadoEnMesActual == true`), **o**
   - El contrato inicia en una fecha futura respecto al mes en curso (`startDate` pertenece a un mes posterior al actual), **o**
   - El contrato inició dentro del mes actual en un día posterior al vencimiento de ese mismo mes (`startDate` en `YYYY-MM` actual y `día(startDate) > dueDay`), evitando marcar deuda retroactiva injustificada en el primer mes parcial.
2. **`Pendiente`:**
   - No existe pago registrado para `YYYY-MM` actual (`pagadoEnMesActual == false`), no aplica excepción de inicio posterior, y **`hoy <= fechaVencimientoEfectiva`**.
   - **Alerta próxima a vencer (Panel principal):** Toda habitación en estado `Pendiente` cuya diferencia `fechaVencimientoEfectiva - hoy` esté entre **`0` y `3` días** inclusive.
3. **`Vencido`:**
   - No existe pago registrado para `YYYY-MM` actual (`pagadoEnMesActual == false`), no aplica excepción de inicio posterior, y **`hoy > fechaVencimientoEfectiva`**.

### 3.3. Casos borde contemplados
- **Habitaciones libres (`isOccupied == false`):**
  - Se muestran con estado `Libre` (neutro, sin color de alerta).
  - No suman al **Total pendiente** ni aparecen en los filtros `Al día`, `Pendiente` o `Vencido`, ni generan alertas de vencimiento.
  - Se contabilizan en **Habitaciones libres** dentro del Panel principal.
- **Cambio de mes calendario:**
  - Al comenzar un nuevo mes (`YYYY-MM`), no se requiere un proceso nocturno en servidor: al evaluar dinámicamente contra el nuevo `YYYY-MM`, las habitaciones ocupadas sin pago registrado en el nuevo mes pasan automáticamente de `Al día` a `Pendiente` (o `Vencido` si ya superaron el día de vencimiento), manteniendo intacto el historial de meses anteriores.
- **Pago ya registrado en el mes:**
  - Si el usuario ya registró el pago del mes actual, la habitación permanece en `Al día` y su monto ya figura en el **Total cobrado** del mes. Se evita registrar accidentalmente un pago duplicado para el mismo `YYYY-MM` mostrando un aviso claro si el periodo actual ya figura pagado (permitiendo elegir otro periodo pendiente o confirmar explícitamente).
- **Cambio de inquilino / desocupación:**
  - Si una habitación pasa a `Libre` y luego se asigna a un nuevo inquilino, los pagos anteriores permanecen en el historial histórico para trazabilidad del arrendador, mientras el nuevo contrato inicia limpio desde su nueva `startDate`.
