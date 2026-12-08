# DRP Ascensores — Documentación funcional y plan de pruebas

## 1. Resumen

Aplicación de gestión de servicio técnico de ascensores. Permite despachar reclamos a técnicos, registrar el trabajo de campo (llegada, informe, fotos, firma), generar remitos digitales y controlar facturación, presupuestos, stock de herramientas y mantenimiento de edificios.

Tiene **dos modos**: un **modo servidor** (Express + SQLite + JWT) que es la fuente de verdad y aplica control de acceso por rol (RBAC), y un **modo demo** local (localStorage) que actúa como fallback cuando la API no está disponible. Pensada para validar flujos y experiencia de uso, no para producción.

## 2. Stack y ejecución

- **Frontend:** React 19 + Vite 8 (JavaScript, `checkJs` desactivado).
- **Librerías:** React Router 7, **@hello-pangea/dnd** (Kanban), **date-fns**, **lucide-react**, **react-signature-canvas**.
- **Backend:** Express 5, **better-sqlite3** (SQLite), **jsonwebtoken** (JWT), **bcryptjs** (hash de contraseñas), **cors**.
- **Tests:** Vitest 5 + Testing Library + jsdom (frontend), `node:test` (API) y smoke E2E con Playwright (corre en modo demo y en modo servidor). CI con GitHub Actions en cada push/PR.
- Datos semilla: 65 edificios, 3 técnicos, 5 herramientas, 14 reclamos representativos.

Comandos:

```bash
npm install
npm run dev        # solo frontend (modo demo si no hay API)
npm run server     # solo API (Express + SQLite en :4000)
npm run dev:all    # frontend + API juntos (modo servidor)
npm run build      # build de producción (tsc + vite build)
npm run typecheck  # chequeo de tipos
npm run test:run   # tests automatizados (unitarios frontend)
npm run test:server # tests de la API (node:test)
npm run test:e2e   # smoke E2E (Playwright)
npm test           # tests en watch
```

Variables de entorno del servidor: `PORT` (default 4000), `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `DB_PATH`, `DEMO_PASSWORD`. Del frontend: `VITE_API_URL` (default `http://localhost:4000/api`).

## 3. Alcance del demo

**Incluido**
- Despacho de reclamos con tablero Kanban y arrastrar/soltar.
- Asignación de técnicos con traslado automático de herramientas.
- Vista móvil del técnico con ciclo de vida del trabajo.
- Informe técnico con fotos, firma o motivo de ausencia.
- Remito digital y facturación.
- Presupuestos de reparaciones.
- Impresión / exportación a PDF de remitos y presupuestos.
- Historial técnico por edificio.
- Stock de herramientas con alertas de herramientas olvidadas.
- Matriz de rendimiento por técnico.
- Mantenimiento / inspecciones semestrales.
- Alertas críticas (personas encerradas).

**Fuera de alcance / limitado (demo)**
- Sincronización en tiempo real y bloqueo de edición concurrente entre dispositivos.
- Endurecimiento de seguridad para producción (JWT secret propio, rate limiting, HTTPS, refresh de tokens).
- El login se valida en el servidor y la API aplica RBAC, pero el filtrado de rutas del frontend es sólo de UI (defensa en profundidad).

## 4. Roles y acceso

En la pantalla de acceso se elige un perfil y se ingresa una contraseña. En modo servidor se valida contra la API (hash `bcrypt` + JWT) y se aplica RBAC; la contraseña demo de todos los perfiles es **`demo1234`**. Si la API no está disponible, el ingreso cae al modo demo local.

| Perfil | Rol interno | Técnico asociado | Descripción |
|---|---|---|---|
| ADMIN | `super_admin` | — | Acceso total al panel |
| Edith | `admin` | — | Reclamos y facturación |
| David | `tech` | `tech1` | Vista móvil de técnico |
| Angel | `tech` | `tech2` | Vista móvil de técnico |
| Eduardo | `tech` | `tech3` | Vista móvil de técnico |

Rutas protegidas:
- Admin/super_admin: `/admin`, `/historial`, `/facturacion`, `/mantenimiento`, `/rendimiento`, `/stock`, `/presupuestos`.
- Técnico: `/tecnico`.

## 5. Persistencia de datos y backend

### 5.1 Modo servidor (fuente de verdad)

- API **Express 5** con datos en **SQLite** (`server/data/drp.sqlite`, gitignoreado).
- Al arrancar, si la base está vacía se siembra desde `src/data` (reclamos, herramientas, movimientos, problemas) y se crean los usuarios con hash `bcrypt`.
- El frontend hidrata su estado desde `GET /api/state` al iniciar sesión y cada acción se persiste vía API.
- Modelo de almacenamiento: tabla `documents` (collection, id, data JSON, orden), lo que conserva sin cambios la forma de los objetos del frontend (informe, remito, presupuesto, etc.).

**Endpoints principales** (todos requieren `Authorization: Bearer <JWT>`):

| Método | Ruta | Roles |
|---|---|---|
| POST | `/api/auth/login` | público |
| GET | `/api/auth/me` | autenticado |
| GET | `/api/state` | autenticado |
| POST | `/api/claims` | admin / super_admin |
| PATCH | `/api/claims/:id` | admin / super_admin |
| POST | `/api/claims/:id/assign` | admin / super_admin |
| POST | `/api/claims/:id/transit` · `/arrive` · `/complete` · `/release` · `/schedule` | admin o técnico **dueño** del reclamo |
| POST | `/api/claims/:id/bill` · `/quote` | admin / super_admin |
| POST | `/api/problems` | admin / super_admin |
| POST | `/api/inspections` | admin / super_admin |
| POST | `/api/tools/:id/move` | autenticado |

**RBAC:** el rol se toma del usuario en la base (no del cliente). Un técnico sólo puede operar reclamos donde `technicianId` coincide con el suyo; crear/asignar/facturar/presupuestar/problemas/inspecciones quedan restringidos a admin.

### 5.2 Modo demo local (fallback)

- Sin API disponible, el login cae a modo demo y los datos usan `localStorage`.
- Claves con prefijo y versión: `drp:<nombre>:v2` (`session`, `claims`, `tools`, `toolMovements`, `problems`, `dismissedAlerts`, `inspections`).
- **Reiniciar datos de demo** (login): borra las claves `drp:*` y vuelve al seed.
- **Exportar/Importar backup** (JSON) desde el login.
- Cambiar la constante `VERSION` en `src/lib/storage.js` invalida datos viejos.

## 6. Modelo de datos

**Reclamo (`claim`)**
- `id`, `buildingId`, `problem`, `priority` (`normal` | `critical`), `status`, `technicianId`, `unit`.
- `timestamps`: `assigned`, `arrived`, `left`.
- `toolIds`: herramientas vinculadas.
- `report`: informe técnico (ver abajo).
- `remito`: `{ id, number, generatedAt, billed, amount }`.
- `quoteId`: presupuesto generado (si aplica).
- `quote`: datos del presupuesto (n°, ítems, utilidad, total, términos).
- `scheduledFor`: fecha de reagendado (si aplica).
- `createdAt`, `notes`.

**Estados del reclamo:** `pending` → `assigned` → `transit` → `onsite` → `done`.

**Herramienta (`tool`)**
- `id`, `name`, `category` (`alto_valor` | `reparacion`), `imageUrl`, `description`.
- `location`: `{ type: 'oficina' | 'tecnico' | 'edificio', id, since }`.

**Movimiento de herramienta (`toolMovement`)**
- `id`, `toolId`, `date`, `from`, `to`, `user`.

**Informe (`report`)**
- `fault`, `category`, `unit`, `photos[]`, `notes`, `signature`, `signedBy`, `noSignatureReason`, `needsBudget`.

**Inspección (`inspection`)**
- `id`, `buildingId`, `date`, `engineer`, `certificate`, `notes`.

## 7. Flujos funcionales

### 7.1 Acceso
1. Elegir perfil e ingresar la contraseña (`demo1234` en demo).
2. Validación en la API (modo servidor) o fallback local (modo demo).
3. Redirección automática según rol (`/admin` o `/tecnico`).
4. Sesión persistente (JWT + session) hasta cerrar sesión o reiniciar datos.

### 7.2 Despacho (Admin)
- **Crear reclamo:** edificio, problema, prioridad, unidad y (opcional) herramientas.
- **Tablero Kanban:** columnas *Pendientes* + una por técnico.
- **Asignar/reasignar:** arrastrar tarjeta a la columna del técnico.
  - Pasa a `assigned`, registra timestamp y **mueve las herramientas del reclamo** al técnico.
- **Mover a Pendientes:** libera técnico, vuelve a `pending` y **devuelve herramientas** a oficina si las tenía.
- **Alertas críticas:** reclamos `critical` activos muestran banner persistente hasta descartarlo.

### 7.3 Vista técnico
1. **En camino** → `transit`.
2. **Llegué** → `onsite` (timestamp de llegada).
3. **Completar informe** (asistente de 3 pasos):
   - Falla (categoría + subfallas + ¿requiere presupuesto?).
   - Fotos (mínimo 1) y notas.
   - Firma o motivo de ausencia.
   - Al finalizar: `done`, genera remito y **devuelve herramientas** a oficina.
4. **Liberar** (en sitio): vuelve a `pending` y devuelve herramientas.
5. **Reagendar para mañana:** vuelve a `pending` sin técnico y fija `scheduledFor`.

### 7.4 Historial técnico
- Búsqueda por edificio.
- Detalle de reclamos, informes y fotos por edificio.

### 7.5 Facturación
- Remitos pendientes y facturados.
- Totales facturados.
- **Marcar como facturado** con importe.
- Indicador de reclamos sin firma (motivo registrado).
- **Imprimir remito / Guardar PDF** (pendientes y facturados) con vista de documento y `window.print()`.

### 7.6 Presupuestos
- Lista de reclamos que requieren presupuesto (informe con `needsBudget`).
- Selección de plantilla, ajuste de utilidad y **generación** (guarda `quoteId` + `quote` en el reclamo).
- **Imprimir borrador** y **Guardar PDF** del presupuesto con ítems y total (impresión del navegador).

### 7.7 Mantenimiento y seguridad
- Vista de abono mensual (grilla anual por edificio).
- Revisiones semestrales de ingeniería: estado *al día* / *programar*.
- **Iniciar/Registrar revisión:** guarda una inspección persistente con fecha, ingeniero y número de certificado, y recalcula el vencimiento a 6 meses.
- **Ver certificado digital:** abre el detalle (n° de certificado, fecha, vencimiento, ingeniero).
- Búsqueda por edificio o barrio.
- Los edificios sin inspección registrada usan una programación de referencia determinística; al registrar una revisión manda la fecha real.

### 7.8 Rendimiento
- Matriz técnico × tipo de problema con promedios de los últimos 6 meses (desde remitos cerrados).
- Alta de nuevos tipos de problema.

### 7.9 Stock y herramientas
- Inventario con ubicación actual (oficina / técnico / edificio).
- Alertas de **herramientas olvidadas** en edificio (> 24 h).
- Movimiento manual de herramientas.
- Historial de movimientos.

### 7.10 Alertas críticas
- Banner superior para reclamos críticos no cerrados.
- Se puede descartar; el descarte **persiste** entre recargas.

## 8. Reglas de negocio clave (implementadas)

- Al **asignar** un reclamo, sus herramientas viajan al técnico.
- Al **liberar** o **cerrar** un reclamo, las herramientas del técnico vuelven a oficina.
- La asignación sólo mueve herramientas si el técnico cambió (no en reordenamientos).
- Al **cerrar** un reclamo se genera remito con número y estado `billed: false`.
- **Facturar** sólo afecta remitos existentes y guarda importe.
- **Reagendar** limpia técnico y timestamps y fija fecha para el día siguiente.
- **Generar presupuesto** vincula `quoteId` al reclamo.
- **Registrar revisión** crea una inspección persistente con certificado y vencimiento a 6 meses.

## 9. Limitaciones conocidas

- Un solo servidor/instancia; el token se firma con `JWT_SECRET` (usar un valor propio fuera de demo).
- Sin bloqueo de edición concurrente ni sincronización en tiempo real entre clientes.
- En modo servidor el orden de las tarjetas dentro de cada columna del Kanban ya se persiste (columna `ord`), junto con la asignación y el estado.
- Los errores de API se muestran como aviso (toast) en la UI, pero no hay reintentos automáticos.
- Fotos y firma se guardan como data URLs (SQLite o `localStorage` según el modo) y pueden ocupar espacio.
- Los datos semilla usan fechas relativas al momento de carga.
- `npm audit` actual: sin vulnerabilidades reportadas (verificar antes de producción).

## 10. Pruebas automatizadas

Configuradas con Vitest + jsdom + Testing Library (`vite.config.js`, `src/test/setup.js`) para el frontend y `node:test` para la API (`server/api.test.js`).

| Archivo | Cobertura |
|---|---|
| `src/lib/storage.test.js` | load/save/remove/clearAll, prefijo y versión |
| `src/data/claims.test.js` | integridad del seed: ids únicos, referencias válidas, estados y casos clave |
| `src/context/AppContext.test.jsx` | herramientas al asignar/liberar/cerrar, reagendado e inspecciones |
| `server/api.test.js` | login/JWT, RBAC (admin/técnico y propiedad), asignación, orden del Kanban, ciclo del técnico, remito y facturación |

Ejecutar: `npm run test:run` → **15 tests** (unitarios frontend), `npm run test:server` → **13 tests** (API) y `npm run test:e2e` → **5 tests** (smoke Playwright). El E2E pasa tanto en modo demo (sin API) como en modo servidor (con la API levantada en `:4000`). El CI de GitHub Actions corre typecheck, tests y build.

## 11. Checklist QA manual

### Acceso y sesión
- [ ] Elegir cada perfil redirige a la vista correcta.
- [ ] La sesión persiste al recargar.
- [ ] Cerrar sesión vuelve al login.
- [ ] “Reiniciar datos de demo” restaura el seed.
- [ ] Exportar backup descarga un JSON y al importarlo restaura el estado.

### Despacho
- [ ] Crear reclamo normal y crítico.
- [ ] Arrastrar tarjeta a columna de técnico → estado `assigned`.
- [ ] Asignar reclamo con herramientas → herramientas pasan al técnico en Stock.
- [ ] Mover tarjeta a Pendientes → vuelve a `pending`.
- [ ] Reordenar dentro de una columna no altera estado ni herramientas.
- [ ] Contadores/columnas coinciden con los reclamos.

### Vista técnico
- [ ] “En camino” y “Llegué” actualizan estado y timestamps.
- [ ] Informe bloquea avance sin subfalla o sin decisión de presupuesto.
- [ ] Fotos: carga y previsualización; exige al menos una.
- [ ] Firma o motivo de ausencia habilita finalizar.
- [ ] Finalizar genera remito y cierra el reclamo.
- [ ] Cerrar devuelve herramientas a oficina.
- [ ] Liberar devuelve a pendientes y herramientas a oficina.
- [ ] Reagendar deja el reclamo pendiente y sin técnico.

### Facturación
- [ ] Lista pendientes vs. facturados correctamente.
- [ ] Marcar facturado pide/guarda importe y actualiza totales.
- [ ] Remitos sin firma muestran el motivo.
- [ ] Imprimir remito abre el documento y permite Guardar PDF.
- [ ] El documento incluye firma o motivo, técnico, fechas e importe.

### Presupuestos
- [ ] Sólo aparecen reclamos con `needsBudget`.
- [ ] Generar presupuesto guarda `quoteId` y el reclamo sale de pendientes.
- [ ] Imprimir borrador y PDF muestran ítems, utilidad y total.

### Mantenimiento
- [ ] Alternar vistas Abono / Seguridad.
- [ ] Búsqueda filtra por nombre y barrio.
- [ ] Fechas y estado *programar* son coherentes.
- [ ] Registrar revisión guarda certificado y la persiste al recargar.
- [ ] Ver certificado muestra número, fecha, vencimiento e ingeniero.

### Rendimiento
- [ ] Promedios corresponden a reclamos cerrados.
- [ ] Agregar tipo de problema lo muestra como columna.

### Stock
- [ ] Ubicación coincide con movimientos.
- [ ] Alerta de “olvidada” para herramientas en edificio > 24 h.
- [ ] Mover herramienta manualmente actualiza ubicación e historial.

### Alertas críticas
- [ ] Banner aparece con reclamo crítico activo.
- [ ] Descartar oculta el banner y persiste tras recarga.
- [ ] Cerrado el reclamo, no vuelve a aparecer.

### General
- [ ] Sin errores en consola.
- [ ] Navegación por todas las rutas según rol.
- [ ] Build (`npm run build`) y typecheck (`npm run typecheck`) sin errores.

## 12. Backlog sugerido

**Pendiente**
- Sincronización en tiempo real y bloqueo de edición concurrente.
- Adjuntos (fotos/firma) en almacenamiento externo en vez de data URLs.
- Reintentos automáticos de llamadas a la API.

**Completado**
- Backend Express + autenticación real (bcrypt + JWT) y RBAC en servidor. *(implementado)*
- Persistencia de reclamos, facturación, presupuestos, herramientas e inspecciones en SQLite. *(implementado)*
- Persistir el orden de tarjetas dentro de cada columna del Kanban en modo servidor. *(implementado)*
- Feedback de error de las llamadas a la API en la UI (toast). *(implementado)*
- Tests de la API (login/JWT, RBAC, acciones) y CI con GitHub Actions. *(implementado)*
- Persistir inspecciones de mantenimiento y certificados. *(implementado)*
- Exportación de remitos/presupuestos (PDF). *(implementado)*
- Mantener dependencias actualizadas y revisar `npm audit` periódicamente. *(implementado)*
