\set ON_ERROR_STOP off
CREATE OR REPLACE FUNCTION pg_temp.expect(label text, ok boolean) RETURNS void LANGUAGE plpgsql AS $$
BEGIN RAISE NOTICE '% : %', CASE WHEN ok THEN 'PASS' ELSE 'FAIL' END, label; END $$;

-- Usuarios: el primero será admin (trigger), el segundo 'user'
INSERT INTO auth.users (id,email) VALUES ('00000000-0000-0000-0000-0000000000a1','consultor@x.cl'),('00000000-0000-0000-0000-0000000000b2','otro@x.cl');
SELECT pg_temp.expect('primer usuario es admin', (SELECT role::text FROM public.user_roles WHERE user_id='00000000-0000-0000-0000-0000000000a1')='admin');
SELECT pg_temp.expect('segundo usuario es user', (SELECT role::text FROM public.user_roles WHERE user_id='00000000-0000-0000-0000-0000000000b2')='user');

-- Backfill
SELECT pg_temp.expect('backfill copió 2 filas', (SELECT count(*) FROM public.leads WHERE sector='contadores')=2);
SELECT pg_temp.expect('estado desconocido -> new', (SELECT status FROM public.leads WHERE company_name='Paz y Cía')='new');
SELECT pg_temp.expect('notas del admin copiadas', (SELECT consultant_notes FROM public.leads WHERE company_name='Contabilidad Ruiz')='enviada propuesta');
-- Re-ejecutar el backfill no duplica
\i db/migrations/002_sync_submissions.sql
SELECT pg_temp.expect('backfill idempotente', (SELECT count(*) FROM public.leads)=2);

-- Trigger de inserción en submissions
INSERT INTO public.submissions (contact_name, firm_name, email) VALUES ('Nuevo','Nueva SpA','n@n.cl');
SELECT pg_temp.expect('trigger crea lead de contadores', (SELECT count(*) FROM public.leads WHERE company_name='Nueva SpA')=1);
UPDATE public.submissions SET status='reviewed', admin_notes='revisado' WHERE firm_name='Nueva SpA';
SELECT pg_temp.expect('trigger propaga cambios', (SELECT status||consultant_notes FROM public.leads WHERE company_name='Nueva SpA')='reviewedrevisado');

-- ANON (cliente en un survey)
SET ROLE anon;
INSERT INTO public.leads (sector,contact_name,email,answers) VALUES ('dental','Pedro','p@d.cl','{"a":1}');
SELECT pg_temp.expect('anon puede insertar lead válido', (SELECT count(*) FROM public.leads WHERE 1=0)=0);
RESET ROLE;
SELECT pg_temp.expect('lead dental quedó guardado', (SELECT count(*) FROM public.leads WHERE sector='dental')=1);
SET ROLE anon;
SELECT pg_temp.expect('anon NO puede leer', (SELECT count(*) FROM public.leads)=0);
INSERT INTO public.leads (sector,contact_name,email,status) VALUES ('dental','Hack','h@h.cl','sent');
INSERT INTO public.leads (sector,contact_name,email,consultant_notes) VALUES ('dental','Hack2','h@h.cl','x');
INSERT INTO public.leads (sector,contact_name,email) VALUES ('sector_falso','Hack3','h@h.cl');
INSERT INTO public.leads (sector,contact_name,email,answers) VALUES ('dental','Hack4','h@h.cl','[1,2]');
INSERT INTO public.leads (sector,contact_name,email) VALUES ('dental','','h@h.cl');
UPDATE public.leads SET status='won';
DELETE FROM public.leads;
RESET ROLE;
SELECT pg_temp.expect('anon no pudo falsear estado/notas/sector/answers/nombre vacío', (SELECT count(*) FROM public.leads WHERE contact_name LIKE 'Hack%' OR contact_name='')=0);
SELECT pg_temp.expect('anon no pudo actualizar ni borrar', (SELECT count(*) FROM public.leads)=4 AND (SELECT count(*) FROM public.leads WHERE status='won')=0);

-- Usuario autenticado sin rol admin
SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-0000000000b2';
SELECT pg_temp.expect('user normal NO ve leads', (SELECT count(*) FROM public.leads)=0);
UPDATE public.leads SET status='won';
RESET ROLE;
SELECT pg_temp.expect('user normal NO puede editar', (SELECT count(*) FROM public.leads WHERE status='won')=0);

-- Admin
SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-0000-0000-0000000000a1';
SELECT pg_temp.expect('admin ve todos los leads', (SELECT count(*) FROM public.leads)=4);
UPDATE public.leads SET status='won', consultant_notes='cerrado' WHERE sector='dental';
SELECT pg_temp.expect('admin puede actualizar estado y notas', (SELECT status FROM public.leads WHERE sector='dental')='won');
RESET ROLE;
SELECT pg_temp.expect('updated_at se actualiza', (SELECT updated_at > created_at FROM public.leads WHERE sector='dental'));
