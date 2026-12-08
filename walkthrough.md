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
