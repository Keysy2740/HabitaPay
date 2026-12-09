# Plan Técnico y de Arquitectura (MVP) — HabitaPay

Este documento traduce la especificación de `spec.md` en una arquitectura técnica concreta, modelo de datos en Cloud Firestore, reglas de seguridad y flujo de integración con Google Stitch y Firebase, conforme a `project-rules.md`.

---

## 1. Arquitectura Web Móvil (*Mobile-First*)

- **Tipo de aplicación:** Aplicación Web de Una Sola Página (**SPA**) con enfoque *mobile-first* (diseño optimizado para viewport móvil de `360px–430px`, centrado en un contenedor tipo móvil de hasta `480px` en pantallas grandes).
- **Stack tecnológico:**
  - **Interfaz y estilos:** HTML5, CSS3 (o Tailwind CSS ligero) y JavaScript modular (ES Modules) empaquetado con **Vite**, facilitando la integración directa del código HTML/CSS exportado desde **Google Stitch**.
  - **Backend como servicio (BaaS):** SDK Web modular de **Firebase v10+** (`firebase/auth`, `firebase/firestore`).
  - **Enrutamiento:** Enrutador SPA del lado del cliente basado en *hash* (`#/login`, `#/dashboard`, `#/rooms`, `#/room-form`, `#/room-detail/:id`) para compatibilidad directa con Firebase Hosting sin configuraciones complejas.
- **Separación de capas:**
  1. `config/`: Inicialización de Firebase (`firebaseConfig`) leyendo variables de entorno `VITE_FIREBASE_*`.
  2. `services/`: Comunicación exclusiva con Firebase Auth y Cloud Firestore (`authService.js`, `roomsService.js`, `paymentsService.js` con `deletePayment` bajo `users/{uid}/payments/{paymentId}`).
  3. `domain/`: Lógica pura de negocio sin dependencias de UI (`statusCalculator.js` para calcular `Al día`, `Pendiente`, `Vencido`, alertas próximas a vencer y métricas/reportes mensuales en `S/`; `formatters.js` para moneda `S/`, fechas, saludo, boucher de WhatsApp y texto de reporte mensual).
  4. `screens/` y `components/`: Las 5 pantallas del MVP y componentes compartidos (barra de navegación, insignia de estado, utilidades DOM/portapapeles, formato `S/` y pie de página académico).

### Estructura de carpetas propuesta

```text
HabitaPay/
├── project-rules.md
├── spec.md
├── plan.md
├── tasks.md                    # Paso 3 SDD
├── walkthrough.md              # Paso 5 SDD
├── firebase.json               # Configuración de Hosting y Firestore Rules
├── firestore.rules             # Reglas de seguridad aisladas por uid
├── package.json
├── index.html
└── src/
    ├── main.js                 # Punto de entrada, guardia de Auth y router SPA
    ├── styles/
    │   └── theme.css           # Paleta oficial (#0F766E, #0EA5E9, semánticos)
    ├── config/
    │   └── firebase.js         # Inicialización de Firebase App, Auth y Firestore
    ├── domain/
    │   ├── statusCalculator.js # Cálculo de estados, vencimientos, resumen y reporte por periodo
    │   └── formatters.js       # Formato S/ (PEN), fechas en español, saludo, periodos sugeridos, boucher WhatsApp y reporte
    ├── services/
    │   ├── authService.js      # Registro, login (correo y Google), logout y observador de sesión
    │   ├── roomsService.js     # CRUD de habitaciones/contratos bajo users/{uid}
    │   └── paymentsService.js  # Registro, consulta y eliminación de pagos bajo users/{uid}
    ├── components/
    │   ├── Footer.js           # "HabitaPay — Programación Móvil EPISeI - UTEA"
    │   ├── BottomNav.js        # Navegación móvil entre Panel, Habitaciones y Nueva
    │   └── StatusBadge.js      # Insignia Al día / Pendiente / Vencido / Libre
    └── screens/
        ├── AuthScreen.js       # Pantalla 1: Inicio de sesión / Registro
        ├── DashboardScreen.js  # Pantalla 2: Panel principal
        ├── RoomsListScreen.js  # Pantalla 3: Habitaciones e inquilinos
        ├── RoomFormScreen.js   # Pantalla 4: Crear / Editar habitación y contrato
        └── RoomDetailScreen.js # Pantalla 5: Detalle e historial de pagos
```

---

## 2. Modelo de Datos en Cloud Firestore (Aislado por `uid`)

Toda la información de negocio vive exclusivamente bajo la ruta raíz del usuario autenticado `users/{uid}/...`, garantizando aislamiento total por arrendador y consultas directas sin necesidad de índices complejos.

### 2.1. Documento de perfil: `users/{uid}`
- `email`: `string | null` — Correo del administrador/arrendador.
- `displayName`: `string | null` — Nombre de perfil (cuando ingresa con Google).
- `role`: `string` — Rol en la aplicación (`"admin"`).
- `authProvider`: `string` — Proveedor de acceso (`"password"` o `"google"`).
- `createdAt`: `timestamp` — Fecha de registro inicial (correo/contraseña).
- `lastLoginAt`: `timestamp` — Último ingreso registrado.

### 2.2. Colección de habitaciones: `users/{uid}/rooms/{roomId}`
- `label`: `string` — Etiqueta de habitación/unidad (ej. `"Habitación 101"`).
- `isOccupied`: `boolean` — `true` si está ocupada, `false` si está libre.
- `tenantName`: `string | null` — Nombre completo del inquilino (`null` si libre).
- `tenantPhone`: `string | null` — Teléfono de contacto (`null` si libre).
- `monthlyRent`: `number` — Renta mensual en Soles (`S/`), `>= 0`.
- `dueDay`: `number | null` — Día de vencimiento mensual (`1` a `31`).
- `startDate`: `string | null` — Fecha de inicio de contrato en formato ISO `"YYYY-MM-DD"`.
- `createdAt`: `timestamp` — Creación del registro.
- `updatedAt`: `timestamp` — Última actualización.

### 2.3. Colección de pagos: `users/{uid}/payments/{paymentId}`
Almacenar los pagos en `users/{uid}/payments` (referenciando `roomId`) permite:
- Consultar con **una sola lectura** todos los pagos del usuario en el Panel Principal para sumar el **Total cobrado** del mes actual.
- Filtrar por `roomId` en **Detalle de habitación** para mostrar su historial cronológico.

Campos del documento de pago:
- `roomId`: `string` — ID de la habitación en `users/{uid}/rooms`.
- `roomLabel`: `string` — Copia de la etiqueta al momento del pago (para trazabilidad histórica).
- `tenantName`: `string` — Nombre del inquilino al momento del pago.
- `period`: `string` — Periodo mensual cubierto en formato `"YYYY-MM"` (ej. `"2026-12"`).
- `amount`: `number` — Monto pagado en `S/` (`> 0`).
- `paidAt`: `string` — Fecha efectiva del pago `"YYYY-MM-DD"`.
- `method`: `string` — `"Efectivo"` | `"Yape/Plin"` | `"Transferencia"`.
- `note`: `string` — Nota opcional (ej. `"Pago puntual"`).
- `createdAt`: `timestamp` — Marca temporal de registro.

---

## 3. Seguridad en Firebase (Auth, Firestore Rules y Hosting)

### 3.1. Firebase Authentication
- Proveedores habilitados: **Correo electrónico / Contraseña** y **Google** (`GoogleAuthProvider` con `signInWithPopup`).
- Al cargar la aplicación, `onAuthStateChanged` determina si el usuario está autenticado.
- Ninguna operación de lectura o escritura se ejecuta sin un `auth.currentUser.uid` válido, preservando el aislamiento total bajo `users/{uid}/...`.

### 3.2. Reglas de Seguridad de Cloud Firestore (`firestore.rules`)
Las reglas deniegan todo acceso por defecto y restringen lectura/escritura estrictamente al propietario (`request.auth.uid == userId`), validando además estructura mínima en escrituras:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      match /rooms/{roomId} {
        allow read, delete: if request.auth != null && request.auth.uid == userId;
        allow create, update: if request.auth != null
          && request.auth.uid == userId
          && request.resource.data.label is string
          && request.resource.data.label.size() > 0
          && request.resource.data.isOccupied is bool
          && request.resource.data.monthlyRent is number
          && request.resource.data.monthlyRent >= 0;
      }

      match /payments/{paymentId} {
        allow read, delete: if request.auth != null && request.auth.uid == userId;
        allow create, update: if request.auth != null
          && request.auth.uid == userId
          && request.resource.data.roomId is string
          && request.resource.data.period is string
          && request.resource.data.amount is number
          && request.resource.data.amount > 0
          && request.resource.data.method is string;
      }
    }

    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

### 3.3. Firebase Hosting (`*.web.app`)
- Configuración en `firebase.json` apuntando el directorio público a `dist/` (salida de `vite build`).
- Regla de *rewrite* SPA (`"**" -> "/index.html"`) y despliegue mediante Firebase CLI (`firebase deploy --only hosting,firestore:rules`) en el dominio oficial `https://<project-id>.web.app`.

---

## 4. Integración de Google Stitch y Siguiente Paso SDD

### Flujo de integración de las 5 pantallas desde Google Stitch
1. **Diseño en Google Stitch:** Generar las 5 pantallas respetando 100% el idioma español, montos en `S/`, paleta visual de `project-rules.md` (`#0F766E`, `#0EA5E9`, semánticos) y el pie de página `HabitaPay — Programación Móvil EPISeI - UTEA`.
2. **Exportación e integración visual:** Extraer la estructura HTML/CSS de cada pantalla desde Stitch hacia los módulos en `src/screens/` y extraer piezas repetidas (cabecera, tarjetas, badges, barra inferior, footer) a `src/components/` y `src/styles/theme.css`.
3. **Conexión funcional:** Enlazar cada vista con `statusCalculator.js` y los servicios de Firebase (`authService`, `roomsService`, `paymentsService`), asegurando validaciones en español y manejo de estados de carga/error.

### Preparación hacia `tasks.md` y `walkthrough.md`
- **Paso 3 (`tasks.md`):** Desglosar este plan en tareas secuenciales pequeñas (inicialización de proyecto y Firebase, diseño en Stitch, capa de dominio + pruebas unitarias de cálculo de estados, servicios Firestore + reglas, implementación de las 5 pantallas, pruebas de integración/seguridad y despliegue en `*.web.app`).
- **Paso 5 (`walkthrough.md`):** Documentar evidencias de verificación (capturas móviles de las 5 pantallas, validación de aislamiento por `uid`, casos de prueba `Al día`/`Pendiente`/`Vencido` y URL final en `*.web.app`).
