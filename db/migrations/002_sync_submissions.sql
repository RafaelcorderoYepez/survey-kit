-- 002_sync_submissions.sql — SOLO para el proyecto de contadores (tabla public.submissions).
-- Copia lo ya existente a public.leads y mantiene ambas tablas sincronizadas, sin tocar la app de contadores.
-- Es idempotente: se puede ejecutar más de una vez.

CREATE OR REPLACE FUNCTION public.submission_to_lead_row(s public.submissions)
RETURNS public.leads LANGUAGE plpgsql STABLE AS $$
DECLARE r public.leads;
BEGIN
  r.created_at := s.created_at;
  r.sector := 'contadores';
  r.source := 'propuestech-chile';
  r.contact_name := s.contact_name;
  r.company_name := s.firm_name;
  r.email := s.email;
  r.phone := s.phone;
  r.wants_website := s.wants_website;
  r.wants_automation := s.wants_automation;
  r.answers := to_jsonb(s) - 'id' - 'created_at' - 'updated_at' - 'status' - 'admin_notes' - 'proposal_sent_at';
  r.status := CASE WHEN s.status IN ('new','reviewed','sent') THEN s.status ELSE 'new' END;
  r.consultant_notes := s.admin_notes;
  r.proposal_sent_at := s.proposal_sent_at;
  r.legacy_submission_id := s.id;
  RETURN r;
END; $$;

-- 1) Copia lo existente
INSERT INTO public.leads (created_at, sector, source, contact_name, company_name, email, phone,
  wants_website, wants_automation, answers, status, consultant_notes, proposal_sent_at, legacy_submission_id)
SELECT (x).created_at, (x).sector, (x).source, (x).contact_name, (x).company_name, (x).email, (x).phone,
  (x).wants_website, (x).wants_automation, (x).answers, (x).status, (x).consultant_notes, (x).proposal_sent_at, (x).legacy_submission_id
FROM (SELECT public.submission_to_lead_row(s) AS x FROM public.submissions s) t
ON CONFLICT (legacy_submission_id) DO NOTHING;

-- 2) Mantiene la sincronía (inserciones y cambios de estado/notas hechos en la app de contadores)
CREATE OR REPLACE FUNCTION public.sync_submission_to_lead()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE x public.leads;
BEGIN
  x := public.submission_to_lead_row(NEW);
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.leads (created_at, sector, source, contact_name, company_name, email, phone,
      wants_website, wants_automation, answers, status, consultant_notes, proposal_sent_at, legacy_submission_id)
    VALUES (x.created_at, x.sector, x.source, x.contact_name, x.company_name, x.email, x.phone,
      x.wants_website, x.wants_automation, x.answers, x.status, x.consultant_notes, x.proposal_sent_at, x.legacy_submission_id)
    ON CONFLICT (legacy_submission_id) DO NOTHING;
  ELSE
    UPDATE public.leads SET status = x.status, consultant_notes = x.consultant_notes,
      proposal_sent_at = x.proposal_sent_at, answers = x.answers
    WHERE legacy_submission_id = NEW.id;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS submissions_sync_leads ON public.submissions;
CREATE TRIGGER submissions_sync_leads
  AFTER INSERT OR UPDATE ON public.submissions FOR EACH ROW EXECUTE FUNCTION public.sync_submission_to_lead();
