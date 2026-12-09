# Plan de Tareas (MVP) — HabitaPay

Lista de tareas atómicas y verificables para ejecutar la implementación del MVP de **HabitaPay** siguiendo estrictamente `project-rules.md`, `spec.md` y `plan.md`.

> **Regla SDD:** No marcar una tarea como completada sin cumplir su criterio de verificación. Cualquier ajuste técnico o funcional debe actualizar primero `spec.md` o `plan.md`.

---

## Fase 1: Configuración del entorno, repositorio y proyecto Firebase

- [x] **1.1. Inicializar proyecto web con Vite y estructura base**
  - Crear `package.json`, `index.html` y la estructura de carpetas en `src/` (`config/`, `domain/`, `services/`, `components/`, `screens/`, `styles/`) según `plan.md`.
  - **Verificación:** `npm run dev` inicia el servidor local sin errores en consola.
- [x] **1.2. Crear y configurar proyecto en Firebase**
  - Crear el proyecto Firebase para HabitaPay, habilitar **Authentication** (Correo/Contraseña), **Cloud Firestore** y **Firebase Hosting**.
  - Registrar la app web y configurar `.env` local con variables `VITE_FIREBASE_*` (añadiendo `.env` a `.gitignore`).
  - **Verificación:** `src/config/firebase.js` inicializa `app`, `auth` y `db` sin errores al cargar la app.
- [x] **1.3. Configurar `firebase.json` y `firestore.rules`**
  - Crear `firebase.json` con directorio público `dist`, *rewrite* SPA a `/index.html` y referencia a `firestore.rules`.
  - Escribir `firestore.rules` con bloqueo por defecto y acceso restringido a `request.auth.uid == userId` para `users/{userId}/rooms` y `users/{userId}/payments`.
  - **Verificación:** `firebase deploy --only firestore:rules` (o emulador/validador de reglas) compila sin errores de sintaxis.

---

## Fase 2: Diseño de las 5 pantallas en Google Stitch

- [x] **2.1. Diseñar Pantalla 1 (Inicio de sesión / Registro) y Pantalla 2 (Panel principal) en Google Stitch**
  - Aplicar vista *mobile-first* (`360px–430px`), paleta oficial (`#0F766E`, `#0EA5E9`, `#F8FAFC`), textos 100% en español, montos en `S/` y pie de página `HabitaPay — Programación Móvil EPISeI - UTEA`.
  - **Verificación:** Ambas vistas incluyen todos los campos y métricas descritas en `spec.md` sin textos en inglés.
- [x] **2.2. Diseñar Pantalla 3 (Habitaciones e inquilinos), Pantalla 4 (Crear / Editar habitación y contrato) y Pantalla 5 (Detalle e historial de pagos)**
  - Incluir badges semánticos (`Al día` verde, `Pendiente` ámbar, `Vencido` rojo, `Libre` neutro), filtros por estado, formulario de contrato y formulario de pago (`Efectivo`, `Yape/Plin`, `Transferencia`).
  - **Verificación:** Exportar HTML/CSS de las 5 pantallas y confirmar consistencia visual y presencia del pie de página académico en todas.

---

## Fase 3: Capa de dominio y verificación de reglas de estado

- [x] **3.1. Implementar `src/domain/formatters.js`**
  - Crear utilidades puras para formatear moneda en Soles (`S/ 0.00`), fechas en español (`Diciembre 2026`, `dd/mm/aaaa`) y cálculo del periodo actual `"YYYY-MM"`.
  - **Verificación:** Los montos y meses se formatean en español y `S/` de forma consistente.
- [x] **3.2. Implementar `src/domain/statusCalculator.js`**
  - Implementar cálculo de fecha de vencimiento efectiva (`min(dueDay, últimoDíaDelMes)`), estado por habitación (`Al día`, `Pendiente`, `Vencido`, `Libre`), alertas próximas a vencer (`0–3` días) y resumen mensual (`totalCobrado`, `totalPendiente`, `ocupadas`, `libres`).
  - **Verificación:** Validar con casos de prueba unitarios los escenarios de mes corto (febrero día 31), contrato iniciado después del día de vencimiento, habitación libre, cambio de mes y pago ya registrado en el periodo actual.

---

## Fase 4: Servicios de Firebase con aislamiento por `uid`

- [x] **4.1. Implementar `src/services/authService.js`**
  - Implementar registro (`createUserWithEmailAndPassword` + creación de `users/{uid}`), inicio de sesión, cierre de sesión, observador `onAuthStateChanged` y traducción de errores de Firebase Auth a mensajes claros en español.
  - **Verificación:** Un usuario nuevo queda registrado en Auth y crea su documento `users/{uid}`.
- [x] **4.2. Implementar `src/services/roomsService.js`**
  - Implementar listado, obtención por ID, creación y actualización de habitaciones/contratos estrictamente bajo `users/{uid}/rooms`.
  - **Verificación:** Crear y editar habitaciones tanto `Ocupada` como `Libre` persiste correctamente bajo el `uid` activo.
- [x] **4.3. Implementar `src/services/paymentsService.js`**
  - Implementar registro de pago y consulta de pagos del usuario (y por `roomId`) bajo `users/{uid}/payments`, ordenando el historial del más reciente al más antiguo.
  - **Verificación:** Registrar un pago crea el documento en `users/{uid}/payments` con `period`, `amount`, `paidAt`, `method` y `note`.

---

## Fase 5: Integración de las 5 pantallas y componentes reutilizables

- [x] **5.1. Crear tema global, componentes compartidos y enrutador SPA (`src/main.js`)**
  - Implementar `src/styles/theme.css`, `Footer.js` (`HabitaPay — Programación Móvil EPISeI - UTEA`), `BottomNav.js`, `StatusBadge.js` y el guardia de rutas en `main.js`.
  - **Verificación:** Usuario sin sesión es redirigido a `#/login`; usuario autenticado navega entre rutas sin recargar la página.
- [x] **5.2. Integrar Pantalla 1 (`AuthScreen.js`) y Pantalla 2 (`DashboardScreen.js`)**
  - Conectar formulario de acceso/registro con `authService` y el Panel principal con `roomsService`, `paymentsService` y `statusCalculator`.
  - **Verificación:** El Panel principal muestra métricas reales en `S/`, conteo ocupadas/libres y alertas próximas a vencer clicables.
- [x] **5.3. Integrar Pantalla 3 (`RoomsListScreen.js`) y Pantalla 4 (`RoomFormScreen.js`)**
  - Conectar listado con filtros (`Todas`, `Al día`, `Pendiente`, `Vencido`), estados vacíos y formulario de creación/edición con validaciones en español.
  - **Verificación:** Crear, editar, pasar a `Libre` y filtrar habitaciones refleja cambios inmediatos en la UI y Firestore.
- [x] **5.4. Integrar Pantalla 5 (`RoomDetailScreen.js`)**
  - Mostrar detalle del contrato, historial de pagos, botón de edición y formulario de registro de pago (`Efectivo`, `Yape/Plin`, `Transferencia`) con aviso ante pago duplicado en el mismo mes.
  - **Verificación:** Al registrar el pago del mes actual, el estado cambia a `Al día` y el Panel principal actualiza `Total cobrado` y `Total pendiente`.

---

## Fase 6: Pruebas, verificación de seguridad, despliegue y cierre SDD

- [x] **6.1. Ejecutar pruebas funcionales end-to-end en vista móvil**
  - Probar el flujo completo en viewport móvil (`360px–430px`): registro -> crear habitación -> verificar estado `Pendiente`/`Vencido` -> registrar pago -> verificar `Al día` y resumen mensual -> cerrar sesión.
  - **Verificación:** Las 5 pantallas cumplen todos los criterios de aceptación de `spec.md` sin errores en consola ni textos fuera del español.
- [x] **6.2. Verificar aislamiento de seguridad por `uid` en Firestore**
  - Probar con dos cuentas distintas (`Usuario A` y `Usuario B`) que un usuario no puede leer ni escribir documentos en `users/{otroUid}/...`, y confirmar rechazo de peticiones no autenticadas.
  - **Verificación:** Las pruebas con dos `uid` confirman aislamiento total (`permission-denied` ante acceso cruzado).
- [x] **6.3. Desplegar en Firebase Hosting (`*.web.app`)**
  - Ejecutar `npm run build` y `firebase deploy --only hosting,firestore:rules`.
  - Validar la aplicación en producción desde la URL `https://<project-id>.web.app` (en navegador móvil y escritorio).
  - **Verificación:** La URL pública `*.web.app` carga correctamente, permite autenticarse y persiste datos en Firestore.
- [x] **6.4. Redactar `walkthrough.md` (Paso 5 SDD)**
  - Documentar resultados de pruebas, verificación de reglas de seguridad, casos de estado probados, URL desplegada y capturas/evidencias de las 5 pantallas.
  - **Verificación:** Todos los documentos SDD (`project-rules.md`, `spec.md`, `plan.md`, `tasks.md`, `walkthrough.md`) quedan sincronizados y actualizados.

---

## Fase 7: Iteración 1 — Saludo personalizado en cabecera móvil (`390×844px`)

- [x] **7.1. Mostrar saludo personalizado junto al logo en la cabecera del Panel principal**
  - Implementar en `src/domain/formatters.js` la extracción del primer nombre (`displayName` del perfil o segmento previo al `@` capitalizado; respaldo `'Hola'` si no es claro) con pruebas unitarias en `tests/domain.test.mjs`.
  - Actualizar la cabecera superior de `src/screens/DashboardScreen.js` para mostrar el logo de HabitaPay (`#0F766E`) y a su lado `Hola, [Nombre]` (o `Hola`), manteniendo idioma español, `S/`, pie `HabitaPay — Programación Móvil EPISeI - UTEA` y evitando que el botón `Cerrar sesión` se corte en `390×844px`.
  - **Verificación:** `npm test` (`10/10` aprobadas), `npm run build` (`36` módulos) y revisión de diseño `390×844px` confirman el saludo y la visibilidad completa del botón `Cerrar sesión`.

---

## Fase 8: Iteración 2 — Inicio de sesión con Google (Rol Administrador)

- [x] **8.1. Agregar autenticación con Google en `authService.js` y traducción de errores en `serviceHelpers.js`**
  - Implementar `loginWithGoogle()` usando `GoogleAuthProvider` y `signInWithPopup` en `src/services/authService.js`, persistiendo el perfil base bajo `users/{uid}` (`{ merge: true }`) sin alterar el aislamiento estricto por `uid`.
  - Traducir al español los códigos de error de ventana emergente/proveedor de Google (`auth/popup-closed-by-user`, `auth/popup-blocked`, `auth/cancelled-popup-request`, `auth/account-exists-with-different-credential`, `auth/operation-not-allowed`, `auth/unauthorized-domain`) en `src/services/serviceHelpers.js`.
  - **Verificación:** Los errores de Google Auth se traducen al español y `users/{uid}` conserva aislamiento por `uid`.
- [x] **8.2. Integrar botón de Google en `AuthScreen.js` y validar saludo de perfil + build**
  - Añadir el botón **Continuar con Google** (para acceso administrador) en `src/screens/AuthScreen.js`, manteniendo el formulario de correo/contraseña, paleta `#0F766E`, idioma español, indicador de `S/`, pie de página `HabitaPay — Programación Móvil EPISeI - UTEA` y vista móvil `390×844px`.
  - Verificar con pruebas unitarias que `formatUserGreeting(getCurrentUser())` prioriza el nombre del perfil de Google (`displayName`) cuando existe.
  - **Verificación:** `npm test`, `npm run build` y servidor local (`npm run dev`) funcionando sin errores.

---

## Fase 9: Iteración 3 — Boucher WhatsApp, eliminación de pago y reporte mensual

- [x] **9.1. Implementar utilidades de dominio para boucher WhatsApp, reporte mensual por periodo y `deletePayment`**
  - Añadir en `src/domain/formatters.js` las funciones puras `buildPaymentReceiptText()`, `buildWhatsAppShareUrl()`, `buildMonthlyReportText()` y `buildPeriodOptions()`.
  - Añadir en `src/domain/statusCalculator.js` `getReferenceDateForPeriod()` y `calculatePeriodReport()` para evaluar total cobrado y total pendiente en `S/` de cualquier mes seleccionado.
  - Añadir `deletePayment(paymentId)` en `src/services/paymentsService.js` restringido estrictamente a `users/{uid}/payments/{paymentId}` mediante `requireUid()`.
  - **Verificación:** Pruebas unitarias en `tests/domain.test.mjs` y `tests/services.test.mjs` cubren boucher, enlaces `https://wa.me/...` y cálculo por mes seleccionado.
- [x] **9.2. Integrar boucher WhatsApp y eliminación con confirmación en `RoomDetailScreen.js`**
  - Mostrar el comprobante/boucher limpio en español (inquilino, habitación, periodo, monto en `S/` y fecha) al registrar un pago o al tocar **Boucher** en el historial, con botones **Copiar mensaje** y **Compartir por WhatsApp** (`https://wa.me/...`).
  - Añadir botón **Eliminar** en cada pago del historial con confirmación explícita en UI antes de llamar a `deletePayment()`, recalculando al instante estado e historial.
  - **Verificación:** Al confirmar eliminación se elimina bajo `users/{uid}/payments`, cambia el estado si corresponde y actualiza los totales en `S/`.
- [x] **9.3. Integrar sección de Resumen / reporte mensual en `DashboardScreen.js` y validar build**
  - Añadir en el Panel principal el selector de mes y la vista del resumen del total cobrado y pendiente en `S/`, con botones **Copiar resumen** y **Exportar reporte** (`.txt`), manteniendo `390×844px`, `#0F766E`, idioma español y pie `HabitaPay — Programación Móvil EPISeI - UTEA`.
  - **Verificación:** `npm test`, `npm run build` y comprobación visual en `390×844px` pasan sin errores.

---

## Fase 10: Iteración 4 — Rango amplio de periodos y avance automático al siguiente mes sin pago

- [x] **10.1. Ampliar `buildPeriodOptions()` y crear `suggestNextUnpaidPeriod()` en `src/domain/formatters.js`**
  - Ampliar el rango base de `buildPeriodOptions()` (`-12` a `+12` meses) incorporando además el rango desde `room.startDate` cuando aplique y los periodos de pagos ya registrados.
  - Implementar `suggestNextUnpaidPeriod(periodOptions, payments, referenceDate, anchorPeriod)` para sugerir el mes actual si aún no tiene pago o avanzar automáticamente al siguiente mes sin pago registrado.
  - **Verificación:** Pruebas unitarias en `tests/domain.test.mjs` validan el rango ampliado (incluyendo `startDate`), el avance al siguiente mes sin pago tras registrar un cobro y el retorno al mes actual al eliminar un pago.
- [x] **10.2. Integrar selector ampliado y periodo sugerido en `src/screens/RoomDetailScreen.js`**
  - Pasar `room.startDate` a `buildPeriodOptions()` y preseleccionar `suggestNextUnpaidPeriod()` en `#input-period` al cargar y después de cada registro de pago (evitando reaparición innecesaria del aviso de pago duplicado), manteniendo intacto el selector de calendario `<input type="date">` en **Fecha de pago**, vista `390×844px`, `#0F766E`, idioma español, `S/` y pie `HabitaPay — Programación Móvil EPISeI - UTEA`.
  - **Verificación:** `npm test` y `npm run build` pasan sin errores.
