# DRP Ascensores — Documentación funcional y plan de pruebas

## 1. Resumen

Aplicación de gestión de servicio técnico de ascensores. Permite despachar reclamos a técnicos, registrar el trabajo de campo (llegada, informe, fotos, firma), generar remitos digitales y controlar facturación, presupuestos, stock de herramientas y mantenimiento de edificios.

Es una **demo 100% frontend** (sin backend) con **persistencia local** en el navegador. Pensada para validar flujos y experiencia de uso, no para producción.

## 2. Stack y ejecución

- **React 19 + Vite 8** (JavaScript, `checkJs` desactivado).
- **React Router 7**, **@hello-pangea/dnd** (Kanban), **date-fns**, **lucide-react**, **react-signature-canvas**.
- **Tests:** Vitest 5 + Testing Library + jsdom; smoke E2E con Playwright.
- Datos semilla: 65 edificios, 3 tǸcnicos, 5 herramientas, 14 reclamos representativos.

Comandos:

```bash
npm install
npm run dev        # desarrollo
npm run build      # build de producción (tsc + vite build)
npm run typecheck  # chequeo de tipos
npm run test:run   # tests automatizados (unitarios)
npm run test:e2e   # smoke E2E (Playwright)
npm test           # tests en watch
```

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

**No incluido (por ser demo)**
- Backend, base de datos y sincronización entre dispositivos.
- Autenticación real con contraseña (el login es selección de perfil).
- Seguridad de servidor: el control de acceso por rol es solo del lado cliente.

## 4. Roles y acceso

No hay contraseña: en la pantalla de acceso se elige un perfil.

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

## 5. Persistencia de datos

- Claves en `localStorage` con prefijo y versión: `drp:<nombre>:v2`.
- Se persisten: `session`, `claims`, `tools`, `toolMovements`, `problems`, `dismissedAlerts`, `inspections`.
- Botón **“Reiniciar datos de demo”** en la pantalla de login: borra todas las claves `drp:*` y vuelve al seed.
- **Exportar/Importar backup** (JSON) desde el login: permite guardar y restaurar el estado local de la demo.
- Cambiar la constante `VERSION` en `src/lib/storage.js` invalida datos viejos (útil al cambiar el seed).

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
1. Elegir perfil.
2. Redirección automática según rol (`/admin` o `/tecnico`).
3. Sesión persistente hasta cerrar sesión o reiniciar datos.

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

- Sin backend: los datos viven en el navegador; no hay multiusuario real.
- Login sin contraseña; RBAC sólo en cliente (no es seguridad real).
- Fotos y firma se guardan como data URLs en `localStorage` (pueden ocupar espacio).
- Los datos semilla usan fechas relativas al momento de carga.
- `npm audit` actual: sin vulnerabilidades reportadas (verificar antes de producción).

## 10. Pruebas automatizadas

Configuradas con Vitest + jsdom + Testing Library (`vite.config.js`, `src/test/setup.js`).

| Archivo | Cobertura |
|---|---|
| `src/lib/storage.test.js` | load/save/remove/clearAll, prefijo y versión |
| `src/data/claims.test.js` | integridad del seed: ids únicos, referencias válidas, estados y casos clave |
| `src/context/AppContext.test.jsx` | herramientas al asignar/liberar/cerrar, reagendado e inspecciones |

Ejecutar: `npm run test:run` → **15 tests** (unitarios) y `npm run test:e2e` → **5 tests** (smoke Playwright).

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

**Pendiente (requiere backend / decisiones de arquitectura)**
- Backend + autenticación real y RBAC en servidor.
- Sincronización y bloqueo de edición concurrente.
- Adjuntos en almacenamiento externo (no `localStorage`).

**Completado**
- Persistir inspecciones de mantenimiento y certificados. *(implementado)*
- Exportación de remitos/presupuestos (PDF). *(implementado)*
- Mantener dependencias actualizadas y revisar `npm audit` periódicamente. *(implementado)*
