-- Migration: Align public.leads and public.reports schemas (share_id uuid) and
-- create the atomic RPC function to persist both records in a single transaction.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  company text,
  role text,
  monthly_spend_band text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  share_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  workloads jsonb NOT NULL,
  optimization_results jsonb NOT NULL,
  current_monthly_cost numeric NOT NULL,
  optimized_monthly_cost numeric NOT NULL,
  monthly_savings numeric NOT NULL,
  annual_savings numeric NOT NULL,
  savings_percentage numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reports_lead_id_idx ON public.reports (lead_id);
CREATE INDEX IF NOT EXISTS reports_created_at_idx ON public.reports (created_at DESC);

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Remove previous text-typed overload if it exists before creating uuid overload
DROP FUNCTION IF EXISTS public.create_lead_and_report(
  text,
  text,
  text,
  text,
  text,
  jsonb,
  jsonb,
  numeric,
  numeric,
  numeric,
  numeric,
  numeric
);

-- Atomic lead + report persistence wrapped inside a single database function transaction.
-- Any failure inserting into public.reports automatically rolls back the public.leads insert.
CREATE OR REPLACE FUNCTION public.create_lead_and_report(
  p_email text,
  p_company text DEFAULT NULL,
  p_role text DEFAULT NULL,
  p_monthly_spend_band text DEFAULT NULL,
  p_share_id uuid DEFAULT NULL,
  p_workloads jsonb DEFAULT '[]'::jsonb,
  p_optimization_results jsonb DEFAULT '{}'::jsonb,
  p_current_monthly_cost numeric DEFAULT 0,
  p_optimized_monthly_cost numeric DEFAULT 0,
  p_monthly_savings numeric DEFAULT 0,
  p_annual_savings numeric DEFAULT 0,
  p_savings_percentage numeric DEFAULT 0
)
RETURNS TABLE (
  lead_id uuid,
  report_id uuid,
  share_id uuid,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_lead_id uuid;
  v_report_id uuid;
  v_share_id uuid;
  v_created_at timestamptz;
BEGIN
  IF p_email IS NULL OR length(trim(p_email)) < 3 THEN
    RAISE EXCEPTION 'Lead email is required';
  END IF;

  v_share_id := COALESCE(p_share_id, gen_random_uuid());

  INSERT INTO public.leads (email, company, role, monthly_spend_band)
  VALUES (
    lower(trim(p_email)),
    NULLIF(trim(p_company), ''),
    NULLIF(trim(p_role), ''),
    NULLIF(trim(p_monthly_spend_band), '')
  )
  RETURNING id INTO v_lead_id;

  INSERT INTO public.reports (
    lead_id,
    share_id,
    workloads,
    optimization_results,
    current_monthly_cost,
    optimized_monthly_cost,
    monthly_savings,
    annual_savings,
    savings_percentage
  )
  VALUES (
    v_lead_id,
    v_share_id,
    COALESCE(p_workloads, '[]'::jsonb),
    COALESCE(p_optimization_results, '{}'::jsonb),
    p_current_monthly_cost,
    p_optimized_monthly_cost,
    p_monthly_savings,
    p_annual_savings,
    p_savings_percentage
  )
  RETURNING public.reports.id, public.reports.share_id, public.reports.created_at
  INTO v_report_id, v_share_id, v_created_at;

  RETURN QUERY SELECT v_lead_id, v_report_id, v_share_id, v_created_at;
END;
$$;

REVOKE ALL ON FUNCTION public.create_lead_and_report(
  text,
  text,
  text,
  text,
  uuid,
  jsonb,
  jsonb,
  numeric,
  numeric,
  numeric,
  numeric,
  numeric
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_lead_and_report(
  text,
  text,
  text,
  text,
  uuid,
  jsonb,
  jsonb,
  numeric,
  numeric,
  numeric,
  numeric,
  numeric
) TO service_role;

NOTIFY pgrst, 'reload schema';
