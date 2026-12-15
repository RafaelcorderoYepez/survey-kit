-- Tabla submissions de contadores (resumen de sus migraciones reales) con datos previos.
CREATE TABLE public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  contact_name TEXT NOT NULL, firm_name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT, target_audience TEXT,
  knowledge JSONB NOT NULL DEFAULT '{}', bottlenecks JSONB NOT NULL DEFAULT '{}', features JSONB NOT NULL DEFAULT '{}',
  adjustments JSONB NOT NULL DEFAULT '{}', admin_notes TEXT, payment_terms TEXT,
  status TEXT NOT NULL DEFAULT 'new', proposal_sent_at TIMESTAMPTZ,
  wants_website boolean NOT NULL DEFAULT true, wants_automation boolean NOT NULL DEFAULT false);
INSERT INTO public.submissions (contact_name, firm_name, email, status, admin_notes, created_at)
VALUES ('Ana Ruiz','Contabilidad Ruiz','ana@ruiz.cl','sent','enviada propuesta', now() - interval '10 days'),
       ('Luis Paz','Paz y Cía','luis@paz.cl','weird_status', NULL, now() - interval '2 days');
