-- Persistent server-side limits and idempotency. All functions are service-role only.
CREATE TABLE IF NOT EXISTS public.tokenmeter_rate_windows (
  rate_key text PRIMARY KEY, window_started_at timestamptz NOT NULL, request_count integer NOT NULL
);
CREATE TABLE IF NOT EXISTS public.tokenmeter_gemini_daily (
  usage_date date PRIMARY KEY, reserved_usd numeric(14,8) NOT NULL DEFAULT 0 CHECK (reserved_usd >= 0)
);
CREATE TABLE IF NOT EXISTS public.tokenmeter_gemini_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), usage_date date NOT NULL REFERENCES public.tokenmeter_gemini_daily(usage_date),
  reserved_usd numeric(14,8) NOT NULL CHECK (reserved_usd >= 0), created_at timestamptz NOT NULL DEFAULT now(), reconciled boolean NOT NULL DEFAULT false
);
CREATE TABLE IF NOT EXISTS public.tokenmeter_dedup (
  request_key text PRIMARY KEY, request_kind text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz, record_id text
);
ALTER TABLE public.tokenmeter_rate_windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tokenmeter_gemini_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tokenmeter_gemini_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tokenmeter_dedup ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tokenmeter_rate_windows, public.tokenmeter_gemini_daily, public.tokenmeter_gemini_reservations, public.tokenmeter_dedup FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.tokenmeter_rate_windows, public.tokenmeter_gemini_daily, public.tokenmeter_gemini_reservations, public.tokenmeter_dedup TO service_role;

CREATE OR REPLACE FUNCTION public.tokenmeter_rate_limit(p_key text, p_max_requests integer, p_window_seconds integer)
RETURNS TABLE(allowed boolean, retry_after_seconds integer) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v public.tokenmeter_rate_windows%ROWTYPE; v_now timestamptz := clock_timestamp();
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_key, 0));
  SELECT * INTO v FROM public.tokenmeter_rate_windows WHERE rate_key=p_key FOR UPDATE;
  IF NOT FOUND OR v.window_started_at <= v_now - make_interval(secs => p_window_seconds) THEN
    INSERT INTO public.tokenmeter_rate_windows(rate_key,window_started_at,request_count) VALUES(p_key,v_now,1)
      ON CONFLICT(rate_key) DO UPDATE SET window_started_at=EXCLUDED.window_started_at,request_count=1;
    RETURN QUERY SELECT true, 0; RETURN;
  END IF;
  IF v.request_count >= p_max_requests THEN
    RETURN QUERY SELECT false, GREATEST(1, ceil(extract(epoch FROM (v.window_started_at + make_interval(secs => p_window_seconds) - v_now)))::integer); RETURN;
  END IF;
  UPDATE public.tokenmeter_rate_windows SET request_count=request_count+1 WHERE rate_key=p_key;
  RETURN QUERY SELECT true, 0;
END $$;

CREATE OR REPLACE FUNCTION public.tokenmeter_reserve_gemini(p_ip_key text,p_date date,p_reserved_usd numeric,p_daily_cap_usd numeric)
RETURNS TABLE(allowed boolean,reason text,retry_after_seconds integer,reservation_id uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_spend numeric; v_now timestamptz := clock_timestamp(); v_id uuid; v_rate record;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('gemini:'||p_date::text,0));
  INSERT INTO public.tokenmeter_gemini_daily(usage_date) VALUES(p_date) ON CONFLICT DO NOTHING;
  SELECT reserved_usd INTO v_spend FROM public.tokenmeter_gemini_daily WHERE usage_date=p_date FOR UPDATE;
  SELECT * INTO v_rate FROM public.tokenmeter_rate_limit('extract:'||p_ip_key,10,600);
  IF NOT v_rate.allowed THEN RETURN QUERY SELECT false,'rate_limit',v_rate.retry_after_seconds,NULL::uuid; RETURN; END IF;
  IF v_spend + p_reserved_usd > p_daily_cap_usd THEN RETURN QUERY SELECT false,'daily_cap',NULL::integer,NULL::uuid; RETURN; END IF;
  IF p_reserved_usd <= 0 OR p_reserved_usd > p_daily_cap_usd THEN RETURN QUERY SELECT false,'daily_cap',NULL::integer,NULL::uuid; RETURN; END IF;
  UPDATE public.tokenmeter_gemini_daily SET reserved_usd=reserved_usd+p_reserved_usd WHERE usage_date=p_date;
  INSERT INTO public.tokenmeter_gemini_reservations(usage_date,reserved_usd) VALUES(p_date,p_reserved_usd) RETURNING id INTO v_id;
  RETURN QUERY SELECT true,NULL::text,NULL::integer,v_id;
END $$;

CREATE OR REPLACE FUNCTION public.tokenmeter_reconcile_gemini(p_reservation_id uuid,p_actual_usd numeric)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v public.tokenmeter_gemini_reservations%ROWTYPE;
BEGIN
  SELECT * INTO v FROM public.tokenmeter_gemini_reservations WHERE id=p_reservation_id FOR UPDATE;
  IF NOT FOUND OR v.reconciled THEN RETURN; END IF;
  UPDATE public.tokenmeter_gemini_daily SET reserved_usd=GREATEST(0,reserved_usd-v.reserved_usd+GREATEST(0,p_actual_usd)) WHERE usage_date=v.usage_date;
  UPDATE public.tokenmeter_gemini_reservations SET reconciled=true WHERE id=p_reservation_id;
END $$;

CREATE OR REPLACE FUNCTION public.tokenmeter_reserve_dedup(p_kind text,p_key text)
RETURNS TABLE(allowed boolean,existing_id text) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  DELETE FROM public.tokenmeter_dedup WHERE created_at < now()-interval '30 days';
  INSERT INTO public.tokenmeter_dedup(request_key,request_kind) VALUES(p_key,p_kind) ON CONFLICT DO NOTHING;
  IF FOUND THEN RETURN QUERY SELECT true,NULL::text; ELSE
    RETURN QUERY SELECT false,(SELECT record_id FROM public.tokenmeter_dedup WHERE request_key=p_key);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.tokenmeter_complete_dedup(p_key text,p_success boolean,p_record_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF p_success THEN UPDATE public.tokenmeter_dedup SET completed_at=now(),record_id=p_record_id WHERE request_key=p_key;
  ELSE DELETE FROM public.tokenmeter_dedup WHERE request_key=p_key; END IF;
END $$;

REVOKE ALL ON FUNCTION public.tokenmeter_rate_limit(text,integer,integer), public.tokenmeter_reserve_gemini(text,date,numeric,numeric), public.tokenmeter_reconcile_gemini(uuid,numeric), public.tokenmeter_reserve_dedup(text,text), public.tokenmeter_complete_dedup(text,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tokenmeter_rate_limit(text,integer,integer), public.tokenmeter_reserve_gemini(text,date,numeric,numeric), public.tokenmeter_reconcile_gemini(uuid,numeric), public.tokenmeter_reserve_dedup(text,text), public.tokenmeter_complete_dedup(text,boolean,text) TO service_role;
NOTIFY pgrst, 'reload schema';
