-- 001_leads.sql — tabla común de leads para todos los surveys por sector.
-- Requiere 000_roles.sql (has_role).

CREATE TABLE IF NOT EXISTS public.leads (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),

  sector               TEXT NOT NULL,   -- de qué survey viene
  source               TEXT,            -- repo/app de origen (informativo)

  contact_name         TEXT NOT NULL,
  company_name         TEXT,
  email                TEXT NOT NULL,
  phone                TEXT,
  wants_website        BOOLEAN,
  wants_automation     BOOLEAN,

  answers              JSONB NOT NULL DEFAULT '{}'::jsonb,  -- survey completo, tal como lo llena el cliente

  -- Gestión del consultor (solo admins; el cliente no puede escribirlos)
  status               TEXT NOT NULL DEFAULT 'new',
  consultant_notes     TEXT,
  proposal_sent_at     TIMESTAMPTZ,
  legacy_submission_id UUID UNIQUE,     -- enlace con public.submissions (contadores)

  CONSTRAINT leads_sector_chk CHECK (sector IN
    ('abogados','contadores','veterinarias','dental','talleres','cafes_restaurantes','salones_belleza')),
  CONSTRAINT leads_status_chk CHECK (status IN ('new','reviewed','sent','won','lost')),
  CONSTRAINT leads_len_chk CHECK (
    char_length(contact_name) BETWEEN 1 AND 160
    AND char_length(email) BETWEEN 3 AND 200
    AND (company_name IS NULL OR char_length(company_name) <= 200)
    AND (phone IS NULL OR char_length(phone) <= 40)
    AND (source IS NULL OR char_length(source) <= 80)
    AND (consultant_notes IS NULL OR char_length(consultant_notes) <= 20000)),
  CONSTRAINT leads_answers_chk CHECK (jsonb_typeof(answers) = 'object' AND pg_column_size(answers) <= 200000)
);

CREATE INDEX IF NOT EXISTS leads_sector_created_idx ON public.leads (sector, created_at DESC);
CREATE INDEX IF NOT EXISTS leads_status_idx ON public.leads (status);
CREATE INDEX IF NOT EXISTS leads_created_idx ON public.leads (created_at DESC);

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.leads TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.leads TO authenticated;
GRANT ALL ON public.leads TO service_role;

-- Cualquiera (el cliente que llena el survey) puede crear un lead nuevo, pero no fijar campos de gestión.
DROP POLICY IF EXISTS "Public can insert new leads" ON public.leads;
CREATE POLICY "Public can insert new leads" ON public.leads
  FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'new' AND consultant_notes IS NULL AND proposal_sent_at IS NULL AND legacy_submission_id IS NULL);

-- Solo admins leen, editan y borran.
DROP POLICY IF EXISTS "Admins can read leads" ON public.leads;
CREATE POLICY "Admins can read leads" ON public.leads
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update leads" ON public.leads;
CREATE POLICY "Admins can update leads" ON public.leads
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete leads" ON public.leads;
CREATE POLICY "Admins can delete leads" ON public.leads
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS update_leads_updated_at ON public.leads;
CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
