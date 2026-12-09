# Reglas del Proyecto — HabitaPay

Este documento define la constitución, identidad y estándares obligatorios de desarrollo para **HabitaPay**, aplicación web móvil individual para la gestión de habitaciones, inquilinos y cobros mensuales de alquiler.

---

## 1. Identidad de Marca, Idioma y Moneda

- **Nombre del producto:** HabitaPay.
- **Propósito:** Digitalizar y centralizar el control de habitaciones/unidades, contratos, fechas de vencimiento y pagos mensuales para un arrendador individual, reemplazando el registro manual en cuadernos.
- **Idioma obligatorio (100% español):** Toda la interfaz de usuario (textos, etiquetas, estados, alertas, validaciones, mensajes de error) y toda la documentación del proyecto deben redactarse exclusivamente en español.
- **Moneda y formato numérico:** Todos los montos monetarios se expresan en **Soles peruanos (`S/`)** (ej. `S/ 450.00`).
- **Alcance del MVP (5 pantallas):**
  1. Inicio de sesión / Registro (correo electrónico y contraseña, más acceso con Google para rol administrador).
  2. Panel principal (resumen mensual en `S/`: total cobrado, total pendiente, habitaciones ocupadas/libres y alertas próximas a vencer).
  3. Habitaciones e inquilinos (listado con filtro por estado: `Al día`, `Pendiente`, `Vencido`).
  4. Crear / Editar habitación y contrato (etiqueta de habitación/unidad, nombre del inquilino, teléfono, renta mensual en `S/`, día de vencimiento mensual y fecha de inicio).
  5. Detalle de habitación e historial de pagos (registro de pago mensual con monto, fecha, método de pago como `Efectivo` o `Yape/Plin` y nota, actualizando el estado a `Al día`).

---

## 2. Identidad Visual, Paleta y Pie de Página Académico

- **Enfoque de diseño:** Interfaz *mobile-first* diseñada en **Google Stitch**, limpia, legible y orientada a uso rápido desde dispositivos móviles.
- **Paleta visual base:**
  - **Primario (Marca / Acción principal):** `#0F766E` (Verde azulado profundo — confianza y gestión financiera).
  - **Secundario / Acento:** `#0EA5E9` (Azul claro — enlaces y acciones secundarias).
  - **Fondo principal:** `#F8FAFC` (Gris muy claro) y superficies/tarjetas en `#FFFFFF`.
  - **Texto:** `#0F172A` (principal) y `#475569` (secundario).
  - **Estados semánticos obligatorios:**
    - `Al día`: `#16A34A` (verde) sobre fondo `#DCFCE7`.
    - `Pendiente`: `#D97706` (ámbar) sobre fondo `#FEF3C7`.
    - `Vencido`: `#DC2626` (rojo) sobre fondo `#FEE2E2`.
- **Pie de página académico obligatorio:** Todas las vistas principales autenticadas y la pantalla de acceso deben incluir de forma visible y discreta el texto exacto:
  > `HabitaPay — Programación Móvil EPISeI - UTEA`

---

## 3. Reglas Estrictas de Desarrollo Basado en Especificaciones (SDD)

- **Agente SDD:** Antigravity APP.
- **Flujo secuencial obligatorio:**
  `project-rules.md` → `spec.md` → `plan.md` → `tasks.md` → `walkthrough.md`
- **Prohibición de código sin aprobación:** No se debe escribir código de aplicación, configurar pantallas ni generar componentes antes de contar con `spec.md`, `plan.md` y `tasks.md` revisados y aprobados.
- **Trazabilidad viva:** Ante cualquier cambio de alcance, diseño, modelo de datos o regla de negocio, se deben actualizar primero los archivos `.md` correspondientes (`spec.md`, `plan.md`, `tasks.md` o `project-rules.md`) antes de modificar código, y documentar el resultado final en `walkthrough.md`.
- **Control de alcance:** Mantener estrictamente las 5 pantallas del MVP; cualquier funcionalidad adicional debe aprobarse explícitamente en `spec.md` antes de implementarse.

---

## 4. Estándar Tecnológico y Seguridad en Firebase

- **Stack estandarizado del curso:**
  - **Diseño UI:** Google Stitch.
  - **Autenticación:** Firebase Authentication (proveedores Correo/Contraseña y Google).
  - **Base de datos:** Cloud Firestore.
  - **Despliegue / Hosting:** Firebase Hosting (`*.web.app`).
- **Aislamiento estricto por usuario (`uid`):**
  - Toda colección o documento de habitaciones, inquilinos, contratos y pagos debe estar asociada y anidada o filtrada de forma estricta bajo el `uid` del usuario autenticado (`request.auth.uid`).
  - Las Reglas de Seguridad de Cloud Firestore deben denegar por defecto cualquier lectura o escritura no autenticada y permitir operaciones únicamente cuando `request.auth != null && request.auth.uid == userId` (o coincida con el propietario del recurso).
  - Ningún usuario puede consultar, listar, crear, editar ni eliminar registros pertenecientes a otro `uid`.
  - Las credenciales y configuraciones sensibles no deben exponerse fuera de los parámetros públicos estándar del SDK web de Firebase; la seguridad real debe residir en las Reglas de Seguridad de Firestore y Firebase Auth.
