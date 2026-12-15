# Base de datos común de leads (Supabase)

Todos los surveys envían sus respuestas a una sola tabla `public.leads`; el panel (`panel/`) las muestra en un solo lugar.

```
Survey abogados ─┐
Survey dental    ├─►  Supabase: tabla leads  ◄── Panel del consultor (login real)
Survey vet…      ┘     (cliente solo INSERTA)
Contadores ── submissions ──(trigger)──► leads
```

## Puesta en marcha (≈15 min)
1. **Proyecto Supabase.** Se asume reutilizar el de `propuestech-chile` (ya tiene login y roles). Si prefieres uno nuevo, funciona igual.
2. **SQL.** En Supabase › SQL Editor ejecuta, en orden: `migrations/000_roles.sql`, `001_leads.sql` y (solo si usas el proyecto de contadores) `002_sync_submissions.sql`. Son idempotentes.
3. **Tu usuario consultor.** Authentication › Users › "Add user" con tu correo. El primer usuario queda como `admin`.
   Luego **desactiva el registro abierto** (Sign In / Providers › "Allow new users to sign up"), para que nadie más pueda crearse una cuenta.
4. **Cada survey.** Define en el hosting (Lovable › variables de entorno) `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (clave *publishable/anon*; **nunca** la `service_role`).
   Instalar dependencias de nuevo (`@supabase/supabase-js` quedó en `package.json`; el lockfile se regenera al instalar).
5. **Panel.** `cd panel && cp .env.example .env` (mismas dos variables) y `bun install && bun run dev`. Sin variables, abre en **modo demostración** con datos ficticios.
6. **Prueba.** Llena un survey de prueba; debe aparecer en el panel en segundos.

## Seguridad (probado en `tests/`)
- El cliente anónimo **solo puede insertar**; no puede leer, editar ni borrar. Tampoco puede fijar estado, notas, sector inexistente, nombres vacíos ni respuestas que no sean un objeto (máx. 200 KB).
- Solo usuarios con rol `admin` leen y gestionan leads (reglas RLS con `has_role`).
- Los datos personales de los clientes (nombre, correo, teléfono) quedan solo detrás del login del panel.
- Pendiente recomendado: limitar la tasa de envíos (CAPTCHA o Edge Function) si empiezas a recibir spam.

## Cómo no se pierden leads
`lead-sync.ts` guarda cada lead en una cola local y lo envía; si no hay conexión o el servidor falla, reintenta al siguiente envío, al recargar la página o al volver la red. El `id` se genera en el navegador, así un reintento nunca duplica el lead.
Los admins locales de cada survey siguen funcionando (se guarda también en el navegador) hasta que decidas retirarlos.

## Pruebas
`tests/` contiene las pruebas SQL (25 comprobaciones de roles, RLS, backfill y triggers) para ejecutar en un Postgres local:
`psql -f tests/00_supabase_stub.sql`, luego `000`, `tests/01_legacy_submissions.sql`, `001`, `002` y `tests/02_rls_tests.sql`.

## Acceso del consultor (único para todo)

Los surveys y el panel usan **la misma cuenta de Supabase** del paso 3. No hay contraseñas en el código.

- Cada survey pide iniciar sesión en su pantalla de administración y deja entrar **solo** a usuarios con rol `admin`
  (tabla `public.user_roles`). Si la cuenta existe pero no es admin, se rechaza.
- Necesitan `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (ver `.env.example`). Sin ellas el acceso queda **cerrado**.
- Para dar acceso a otro consultor: créalo en Authentication › Users y agrega su fila en `user_roles`
  (`insert into public.user_roles (user_id, role) values ('<uuid>', 'admin');`).
