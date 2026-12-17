-- Migration: Create conversion persistence tables for Meterline consultation
-- requests (high-savings CTA) and price-drop notification alerts (low-savings CTA).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.consultation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  company text,
  role text,
  preferred_window text,
  notes text,
  baseline_monthly_cost numeric NOT NULL,
  optimized_monthly_cost numeric NOT NULL,
  estimated_monthly_savings numeric NOT NULL,
  estimated_annual_savings numeric NOT NULL,
  workload_count integer NOT NULL,
  workloads jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS consultation_requests_email_idx
  ON public.consultation_requests (email);
CREATE INDEX IF NOT EXISTS consultation_requests_created_at_idx
  ON public.consultation_requests (created_at DESC);

ALTER TABLE public.consultation_requests ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.price_drop_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  company text,
  watched_models jsonb NOT NULL DEFAULT '[]'::jsonb,
  baseline_monthly_cost numeric NOT NULL,
  optimized_monthly_cost numeric NOT NULL,
  estimated_monthly_savings numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS price_drop_alerts_email_idx
  ON public.price_drop_alerts (email);
CREATE INDEX IF NOT EXISTS price_drop_alerts_created_at_idx
  ON public.price_drop_alerts (created_at DESC);

ALTER TABLE public.price_drop_alerts ENABLE ROW LEVEL SECURITY;
