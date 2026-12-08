# DRP Ascensores — Plataforma de Servicio Técnico

[![CI](https://github.com/patriciokennyia/ascensores/actions/workflows/ci.yml/badge.svg)](https://github.com/patriciokennyia/ascensores/actions/workflows/ci.yml)

**Demo online (modo demo):** https://patriciokennyia.github.io/ascensores/

Aplicación de gestión de servicio técnico de ascensores: despacho de reclamos (Kanban), vista móvil del técnico con ciclo de vida del trabajo, informes con fotos y firma, remitos digitales, facturación, presupuestos, stock de herramientas y mantenimiento/inspecciones semestrales.

Tiene **dos modos**:

- **Modo servidor** (Express + SQLite + JWT): fuente de verdad, autenticación real y control de acceso por rol (RBAC).
- **Modo demo** (localStorage): fallback cuando la API no está disponible.

> Proyecto de demostración para validar flujos y experiencia de uso. No está pensado para producción tal cual.

## Funcionalidades

- Despacho de reclamos con tablero Kanban (arrastrar y soltar) y prioridad crítica.
- Asignación de técnicos con **traslado automático de herramientas** y devolución al liberar/cerrar.
- Vista móvil del técnico: en camino → llegué → informe → cierre.
- Informe técnico con fotos, firma o motivo de ausencia, y decisión de presupuesto.
- Remito digital, facturación e impresión/PDF de remitos y presupuestos.
- Presupuestos a partir de plantillas con utilidad ajustable.
- Historial técnico por edificio y matriz de rendimiento por técnico.
- Stock de herramientas con alertas de herramientas olvidadas (> 24 h en edificio).
- Mantenimiento: inspecciones semestrales con certificado y vencimiento.
- Alertas críticas (personas encerradas) con descarte persistente.

## Stack

- **Frontend:** React 19, Vite 8, React Router 7, @hello-pangea/dnd, date-fns, lucide-react, react-signature-canvas.
- **Backend:** Express 5, better-sqlite3 (SQLite), jsonwebtoken (JWT), bcryptjs, cors.
- **Tests:** Vitest + Testing Library + jsdom (frontend), `node:test` (API), Playwright (E2E).

## Requisitos

- Node.js 20+ (probado con Node 24).
- npm 10+.

## Instalación y uso

```bash
npm install

# Frontend + API juntos (modo servidor)  -> http://localhost:5173
npm run dev:all

# O por separado:
npm run server   # API en http://localhost:4000
npm run dev      # frontend (modo demo si la API no está arriba)
```

### Credenciales demo

En el login se elige un perfil e se ingresa la contraseña. Todos los perfiles usan:

```
Contraseña: demo1234
```

| Perfil | Rol | Vista |
|---|---|---|
| ADMIN | super_admin | Panel completo |
| Edith | admin | Reclamos y facturación |
| David / Angel / Eduardo | tech | Vista móvil de técnico |

Si la API no responde, el login entra en **modo demo** local (sin contraseña validada en servidor).

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Frontend (Vite) |
| `npm run server` | API (Express + SQLite) |
| `npm run dev:all` | Frontend + API a la vez |
| `npm run build` | Build de producción (tsc + vite) |
| `npm run typecheck` | Chequeo de tipos |
| `npm run test:run` | Tests unitarios (frontend) |
| `npm run test:server` | Tests de la API (node:test) |
| `npm run test:e2e` | Smoke E2E (Playwright) |

## Variables de entorno

**Servidor:** `PORT` (default 4000), `JWT_SECRET`, `JWT_EXPIRES_IN` (default `8h`), `CORS_ORIGIN` (default `http://localhost:5173`), `DB_PATH` (default `server/data/drp.sqlite`), `DEMO_PASSWORD` (default `demo1234`).

**Frontend:** `VITE_API_URL` (default `http://localhost:4000/api`).

## Arquitectura

```
src/            Frontend React
  context/      AuthContext (JWT/sesión) y AppContext (estado + modo servidor/demo)
  pages/        Vistas (despacho, técnico, facturación, presupuestos, mantenimiento, stock…)
  components/   UI (Kanban, formularios, documentos imprimibles…)
  lib/          storage (localStorage), api (cliente HTTP)
  data/         seed de edificios, reclamos, herramientas, técnicos

server/         API Express
  index.js      arranque
  app.js        app Express (montaje de rutas y middleware)
  auth.js       login (bcrypt + JWT) y middleware de RBAC
  routes.js     endpoints de datos protegidos
  logic.js      reglas de negocio (asignación, remitos, facturación, inspecciones…)
  store.js      persistencia en SQLite (tabla `documents`, JSON) + seed
  db.js         conexión SQLite + usuarios
```

### API y RBAC (resumen)

Todas las rutas de datos requieren `Authorization: Bearer <JWT>`.

- `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/state` (estado completo)
- Admin/super_admin: `POST/PATCH /api/claims`, `/assign`, `/bill`, `/quote`, `/problems`, `/inspections`
- Admin o técnico **dueño** del reclamo: `/transit`, `/arrive`, `/complete`, `/release`, `/schedule`
- Autenticado: `POST /api/tools/:id/move`

El rol se toma del usuario en la base (no del cliente). Un técnico sólo opera sus propios reclamos.

### Persistencia

- **Modo servidor:** SQLite en `server/data/drp.sqlite` (gitignoreado). Se siembra automáticamente si está vacía.
- **Modo demo:** `localStorage` con prefijo versionado `drp:<nombre>:v2`. Incluye exportar/importar backup JSON y reiniciar datos de demo desde el login.

## Tests

```bash
npm run test:run     # frontend (Vitest)
npm run test:server  # API (node:test): login, RBAC, acciones
npm run test:e2e     # E2E (Playwright)
```

## Limitaciones conocidas

- Sin sincronización en tiempo real ni bloqueo de edición concurrente entre clientes.
- Seguridad de demo: usar un `JWT_SECRET` propio y HTTPS fuera de este contexto.
- Fotos y firma se guardan como data URLs (podrían migrarse a almacenamiento externo).
- Los datos semilla usan fechas relativas al momento de carga.
