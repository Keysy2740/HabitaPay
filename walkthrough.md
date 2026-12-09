# Walkthrough y Evidencias del MVP — HabitaPay

Documento de cierre del flujo **Spec-Driven Development (SDD)** para **HabitaPay** (*Programación Móvil EPISeI - UTEA*):

`project-rules.md` → `spec.md` → `plan.md` → `tasks.md` → `walkthrough.md`

---

## 1. Resumen de Implementación

Se implementó el MVP completo de **HabitaPay** como aplicación web móvil (*mobile-first*, contenedor de `390px`), 100% en español, con montos en **Soles peruanos (`S/`)** y pie de página académico obligatorio (`HabitaPay — Programación Móvil EPISeI - UTEA`) en todas las vistas.

### Pantallas implementadas (diseñadas en Google Stitch e integradas en `src/screens/`)
1. **Inicio de sesión / Registro** (`src/screens/AuthScreen.js`, ruta `#/login`): acceso y creación de cuenta con correo y contraseña mediante Firebase Auth, validaciones y mensajes de error en español.
2. **Panel principal** (`src/screens/DashboardScreen.js`, ruta `#/dashboard`): resumen del mes actual en `S/` (`Total cobrado`, `Total pendiente`), conteo de habitaciones ocupadas y libres, y sección clicable de **Alertas próximas a vencer** (0–3 días y vencidas).
3. **Habitaciones e inquilinos** (`src/screens/RoomsListScreen.js`, ruta `#/rooms`): listado con filtros por estado (`Todas`, `Al día`, `Pendiente`, `Vencido`), soporte para habitaciones `Libre` y badges semánticos.
4. **Crear / Editar habitación y contrato** (`src/screens/RoomFormScreen.js`, rutas `#/room-form` y `#/room-form/:id`): registro y actualización de etiqueta de unidad, ocupación (`Ocupada` / `Libre`), inquilino, teléfono, renta mensual en `S/`, día de vencimiento (`1–31`) y fecha de inicio.
5. **Detalle de habitación e historial de pagos** (`src/screens/RoomDetailScreen.js`, ruta `#/room-detail/:id`): vista del contrato, registro de pago mensual (`Efectivo`, `Yape/Plin`, `Transferencia`, monto en `S/`, fecha, periodo y nota), aviso ante pago ya registrado en el periodo e historial cronológico.

---

## 2. Verificación Técnica y Pruebas Automatizadas

### 2.1. Pruebas unitarias de dominio y servicios (`npm test`)
Ejecutado con `node --test tests/*.test.mjs` (**9/9 pruebas aprobadas**):
- **`tests/domain.test.mjs` (6/6 aprobadas):**
  - Formateo en Soles (`S/ 450.00`, `S/ 1,850.50`), claves de periodo `"YYYY-MM"` y fechas en español (`Diciembre 2026`, `dd/mm/aaaa`).
  - Ajuste de vencimiento en meses cortos (día `31` en febrero normal -> `28` y bisiesto -> `29`, abril -> `30`).
  - Estados `Al día`, `Pendiente` (ventana de alerta `0–3` días) y `Vencido` después de la fecha efectiva.
  - Cambio de mes calendario sin alterar el historial previo.
  - Excepción de contrato iniciado dentro del mes actual después del día de vencimiento o en un mes futuro.
  - Exclusión de habitaciones `Libre` en montos pendientes y ordenamiento de alertas en el resumen mensual.
- **`tests/services.test.mjs` (3/3 aprobadas):**
  - Traducción de códigos de error de Firebase Auth y Firestore al español.
  - Validación y normalización de payloads de habitación (`Ocupada` y `Libre`) y de pago mensual.

### 2.2. Compilación de producción (`npm run build`)
- `vite build` completado sin errores (`36` módulos transformados en `dist/`).

---

## 3. Verificación Funcional End-to-End (Vista Móvil `390×844px`)

Validado manualmente en navegador local a resolución móvil `390×844px`:
- Registro e inicio de sesión con redirección automática al Panel principal y cierre de sesión funcional.
- Creación de habitaciones (ocupadas y libres) y edición de contratos.
- Filtrado correcto por `Todas`, `Al día`, `Pendiente` y `Vencido`.
- Registro de pago mensual en `S/` (`Efectivo`, `Yape/Plin`, `Transferencia`), comprobación del aviso cuando el periodo ya tiene un pago registrado, transición inmediata a `Al día` y actualización de `Total cobrado` / `Total pendiente` en el Panel principal.

---

## 4. Seguridad y Aislamiento por `uid` en Firebase

- **Modelo de datos aislado:** Todas las operaciones en Cloud Firestore viven bajo `users/{uid}/rooms/{roomId}` y `users/{uid}/payments/{paymentId}` (`src/services/roomsService.js`, `src/services/paymentsService.js`).
- **Reglas publicadas (`firestore.rules`):** Denegación por defecto en toda la base de datos y acceso de lectura/escritura limitado estrictamente a `request.auth != null && request.auth.uid == userId`, con validación de tipos y montos mínimos en escrituras.
- **Prueba cruzada entre dos cuentas:** Verificado con una segunda cuenta autenticada distinta (`Usuario B`), confirmando que no visualiza ni accede a las habitaciones ni pagos creados por la primera cuenta (`Usuario A`).

---

## 5. Despliegue en Firebase Hosting (`*.web.app`)

- **Comandos ejecutados:**
  - `npm run build`
  - `firebase deploy --only hosting,firestore:rules`
- **Proyecto Firebase configurado (`.firebaserc`):** `habitapay-126b4`
- **URL pública en Firebase Hosting:** `https://habitapay-126b4.web.app` *(reemplazar si se desplegó en un subdominio personalizado distinto)*.

---

## 6. Evidencias Visuales (Entrega EPISeI - UTEA)

Capturas obtenidas en vista móvil (`390×844px`) ubicadas en `assets/screenshots/`:

1. **Inicio de sesión en vista móvil `390×844px`:**
   ![Login en vista móvil 390x844px](assets/screenshots/01-login-390x844.png)
   - Archivo: `assets/screenshots/01-login-390x844.png`

2. **Panel principal en Soles (`S/`) con ocupación y alertas:**
   ![Panel principal en Soles con ocupación y alertas](assets/screenshots/02-dashboard-soles.png)
   - Archivo: `assets/screenshots/02-dashboard-soles.png`

3. **Registro de pago mensual y aviso de pago duplicado en el mismo periodo:**
   ![Registro de pago mensual y aviso de pago duplicado](assets/screenshots/03-pago-aviso-duplicado.png)
   - Archivo: `assets/screenshots/03-pago-aviso-duplicado.png`

4. **Verificación de aislamiento por `uid` entre dos cuentas distintas:**
   ![Verificación de aislamiento por uid entre dos cuentas distintas](assets/screenshots/04-aislamiento-uid.png)
   - Archivo: `assets/screenshots/04-aislamiento-uid.png`

---

## 7. Iteración 1 — Saludo Personalizado en Cabecera Móvil (`390×844px`)

Siguiendo el flujo SDD (`spec.md` → `plan.md` → `tasks.md` → implementación → `walkthrough.md`):

### Cambios realizados
- **`src/domain/formatters.js`:** Se añadieron `extractFirstName(user)` y `formatUserGreeting(user)`:
  - Si el perfil cuenta con `displayName`, extrae el primer nombre capitalizado (`Hola, [Nombre]`).
  - Si ingresó con correo y contraseña (sin `displayName`), extrae el primer segmento antes del `@` (separando por `.`, `_`, `-`, `+`) con la primera letra en mayúscula (ej. `carlos.mendoza@habitapay.pe` → `Hola, Carlos`).
  - Si el nombre no es claro (prefijos numéricos, iniciales de una letra, combinaciones alfanuméricas ambiguas, prefijos genéricos como `admin`/`test`/`usuario` o usuario sin datos), muestra `Hola`.
- **`src/screens/DashboardScreen.js`:** En la cabecera superior del Panel principal (`390px` máx.), se mantiene el logo de HabitaPay en `#0F766E` (`bg-primary`) y a su lado se muestra el saludo generado por `formatUserGreeting(getCurrentUser())` junto al periodo actual en español, aplicando `min-w-0 flex-1` + `truncate` en el texto y `shrink-0 whitespace-nowrap` en `#logout-btn` (`Cerrar sesión`) para que el botón no se corte ni se comprima en `390×844px`.
- Se mantienen intactos la paleta `#0F766E`, textos 100% en español, montos en Soles (`S/`) y el pie de página `HabitaPay — Programación Móvil EPISeI - UTEA`.

### Verificación de Iteración 1
- **`npm test` (`node --test tests/*.test.mjs`):** **10/10 pruebas aprobadas** (`tests/domain.test.mjs` 7/7 incluyendo `formatUserGreeting`, `tests/services.test.mjs` 3/3).
- **`npm run build` (`vite build`):** Compilación exitosa (`36` módulos transformados en `dist/`).

---

## 8. Iteración 2 — Inicio de Sesión con Google (Rol Administrador)

Siguiendo el flujo SDD (`project-rules.md` → `spec.md` → `plan.md` → `tasks.md` → código/pruebas → `walkthrough.md`):

### Cambios realizados
- **Documentación SDD sincronizada:** Se alinearon `project-rules.md`, `spec.md`, `plan.md` y `tasks.md` (Fase 8) incorporando el acceso con Google para el rol administrador junto al acceso por correo electrónico y contraseña.
- **`src/services/authService.js`:** Se incorporó `loginWithGoogle()` con `GoogleAuthProvider` (`prompt: 'select_account'`) y `signInWithPopup`, sincronizando `users/{uid}` (`email`, `displayName`, `role: 'admin'`, `authProvider: 'google'`, `lastLoginAt`) con `{ merge: true }` y manteniendo el aislamiento estricto por `uid` en `users/{uid}/rooms` y `users/{uid}/payments`.
- **`src/services/serviceHelpers.js`:** Se añadieron traducciones al español para los errores de acceso con Google (`auth/popup-closed-by-user`, `auth/cancelled-popup-request`, `auth/popup-blocked`, `auth/account-exists-with-different-credential`, `auth/operation-not-allowed`, `auth/unauthorized-domain`).
- **`src/screens/AuthScreen.js`:** Se agregó el botón **Continuar con Google** (`#google-login-btn`) y el indicador `Acceso de administrador con cuenta Google`, conservando las pestañas **Iniciar sesión** / **Crear cuenta**, la paleta `#0F766E`, el idioma español, la referencia a Soles (`S/`), el pie `HabitaPay — Programación Móvil EPISeI - UTEA` y la vista móvil `390×844px`.
- **`src/domain/formatters.js` y `src/screens/DashboardScreen.js`:** `formatUserGreeting(getCurrentUser())` prioriza el primer nombre de `user.displayName` (y `providerData[].displayName`) para mostrar `Hola, [Nombre]` cuando el administrador inicia sesión con Google, con respaldo al prefijo de correo o `Hola`.

### Verificación de Iteración 2
- **`npm test` (`node --test tests/*.test.mjs`):** **10/10 pruebas aprobadas** (`tests/domain.test.mjs` 7/7 validando prioridad de `displayName` y `providerData` sobre el correo; `tests/services.test.mjs` 3/3 validando todos los códigos de error de Google Auth).
- **`npm run build` (`vite build`):** Compilación exitosa (`36` módulos transformados en `dist/`).
- **Vista móvil (`390×844px`) en servidor local (`npm run dev` -> `http://localhost:5173/`):** Verificada sin errores de consola ni desbordamiento horizontal (`scrollWidth <= 390px`), con botón **Continuar con Google**, formulario de correo/contraseña, color `#0F766E`, indicador `S/` y pie académico visibles.

> **Nota para pruebas con Google Auth:** Asegúrate de tener habilitado el proveedor **Google** en *Firebase Console → Authentication → Sign-in method* (con `localhost` en los dominios autorizados).

---

## 9. Iteración 3 — Boucher WhatsApp, Eliminación de Pago y Reporte Mensual

Siguiendo el flujo SDD (`spec.md` → `plan.md` → `tasks.md` → código/pruebas → `walkthrough.md`):

### Cambios realizados
- **Documentación SDD (`spec.md`, `plan.md`, `tasks.md`):** Se especificaron y desglosaron en Fase 9 el comprobante/boucher para WhatsApp, la eliminación de pagos con confirmación explícita y la sección de resumen/reporte mensual en el Panel principal.
- **Capa de dominio y utilidades (`src/domain/formatters.js`, `src/domain/statusCalculator.js`, `src/components/dom.js`):**
  - `buildPaymentReceiptText()`, `normalizeWhatsAppPhone()` y `buildWhatsAppShareUrl()` generan el boucher limpio en español (inquilino, habitación, periodo, monto en `S/`, fecha, método y nota opcional) y el enlace `https://wa.me/...`.
  - `getReferenceDateForPeriod()`, `calculatePeriodReport()` y `buildMonthlyReportText()` calculan el total cobrado, total pendiente en `S/` y desglose de cualquier mes seleccionado para consulta, copiado o descarga.
  - `copyTextToClipboard()` y `downloadTextFile()` centralizan portapapeles y exportación `.txt` sin duplicación.
- **Eliminación segura por `uid` (`src/services/paymentsService.js`, `src/services/serviceHelpers.js`):** Se añadió `normalizePaymentId()` y `deletePayment(paymentId)` operando exclusivamente sobre `users/{uid}/payments/{paymentId}` mediante `requireUid()`.
- **Detalle de habitación (`src/screens/RoomDetailScreen.js`):**
  - Muestra la tarjeta de **Comprobante de pago** automáticamente tras registrar un pago y al pulsar **Boucher** en cualquier registro del historial, con botones **Copiar mensaje** y **WhatsApp** (`https://wa.me/...`).
  - Añade el botón **Eliminar** en cada pago del historial con confirmación explícita en pantalla (`Cancelar` / `Sí, eliminar`) antes de borrar y recalcular al instante el estado y los totales en `S/`.
- **Panel principal (`src/screens/DashboardScreen.js`):** Se incorporó la sección **Resumen / reporte mensual** con selector de mes, totales en `S/` (`Total cobrado` y `Total pendiente`) y botones **Copiar resumen** y **Exportar .txt**, manteniendo el diseño `390×844px`, `#0F766E`, idioma español y el pie `HabitaPay — Programación Móvil EPISeI - UTEA`.

### Verificación de Iteración 3
- **`npm test` (`node --test tests/*.test.mjs`):** **13/13 pruebas aprobadas** (`tests/domain.test.mjs` 9/9 y `tests/services.test.mjs` 4/4).
- **`npm run build` (`vite build`):** Compilación exitosa (`36` módulos transformados en `dist/`).

---

## 10. Iteración 4 — Rango Amplio de Periodos y Avance Automático al Siguiente Mes Sin Pago

Siguiendo el flujo SDD (`spec.md` → `plan.md` → `tasks.md` → código/pruebas → `walkthrough.md`):

### Cambios realizados
- **Documentación SDD (`spec.md`, `plan.md`, `tasks.md`):** Se actualizó la especificación de Pantalla 5 y se agregó la Fase 10 para documentar la ampliación del selector **Periodo** y el avance automático al siguiente mes sin pago registrado.
- **`src/domain/formatters.js`:**
  - `buildPeriodOptions()` ahora genera un rango amplio de **25 meses base (`-12` a `+12`)**, además del mes de `room.startDate` (y meses intermedios hasta la fecha actual cuando el contrato inició antes de 12 meses, hasta 60 meses) y cualquier periodo existente en pagos previos.
  - `suggestNextUnpaidPeriod()` selecciona el mes actual si no está pagado o avanza automáticamente al siguiente mes sin pago registrado (a partir de `lastRegisteredPeriod` o del mes actual).
- **`src/screens/RoomDetailScreen.js`:**
  - Pasa `room.startDate` a `buildPeriodOptions()` y preselecciona `suggestNextUnpaidPeriod()` en `#input-period`.
  - Al registrar un pago, guarda `lastRegisteredPeriod` para avanzar de inmediato al siguiente mes libre y evitar que reaparezca innecesariamente el aviso `"Ya existe un pago registrado..."` sobre el mes recién cobrado (si se selecciona manualmente un mes ya pagado, la advertencia sigue apareciendo correctamente). Al eliminar un pago, restablece `lastRegisteredPeriod = null`.
  - Se mantiene intacto el selector nativo de calendario (`<input type="date">`) en **Fecha de pago**, así como la vista `390×844px`, `#0F766E`, el idioma español, `S/` y el pie `HabitaPay — Programación Móvil EPISeI - UTEA`.

### Verificación de Iteración 4
- **`npm test` (`node --test tests/*.test.mjs`):** **14/14 pruebas aprobadas** (`tests/domain.test.mjs` 10/10 incluyendo `buildPeriodOptions` con `startDate` y `suggestNextUnpaidPeriod`; `tests/services.test.mjs` 4/4).
- **`npm run build` (`vite build`):** Compilación exitosa (`36` módulos transformados en `dist/`).

---

## 11. Cierre Final de Entrega — EPISeI - UTEA

- **Pruebas unitarias (`npm test`):** **14/14 aprobadas** sin errores ni omisiones.
- **Compilación de producción (`npm run build`):** `vite build` completado sin errores (`dist/` generado con `36` módulos transformados).
- **Despliegue en Firebase Hosting (`habitapay-126b4`):**
  - Comando ejecutado: `firebase deploy --only hosting --project habitapay-126b4`
  - **URL pública de producción:** https://habitapay-126b4.web.app
  - **Consola del proyecto:** https://console.firebase.google.com/project/habitapay-126b4/overview
- **Repositorio GitHub:**
  - Remoto `origin`: `https://github.com/Keysy2740/HabitaPay.git`
  - Rama: `main`
  - Commit final de entrega: `"feat: finalize HabitaPay for EPISeI-UTEA"` (incluyendo documentos SDD actualizados, código, pruebas y `walkthrough.md`).
