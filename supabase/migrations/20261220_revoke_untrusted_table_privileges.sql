-- Remove direct access to private application and guard state from browser roles.
-- Keep service_role access for the existing server-side API implementation.

REVOKE ALL PRIVILEGES ON TABLE
  public.leads,
  public.reports,
  public.consultation_requests,
  public.price_drop_alerts,
  public.tokenmeter_rate_windows,
  public.tokenmeter_gemini_daily,
  public.tokenmeter_gemini_reservations,
  public.tokenmeter_dedup
FROM PUBLIC, anon, authenticated;

GRANT ALL PRIVILEGES ON TABLE
  public.leads,
  public.reports,
  public.consultation_requests,
  public.price_drop_alerts,
  public.tokenmeter_rate_windows,
  public.tokenmeter_gemini_daily,
  public.tokenmeter_gemini_reservations,
  public.tokenmeter_dedup
TO service_role;

-- Clear any separately granted column-level rights as well.
DO $migration$
DECLARE
  v_table text;
  v_column text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'leads', 'reports', 'consultation_requests', 'price_drop_alerts',
    'tokenmeter_rate_windows', 'tokenmeter_gemini_daily',
    'tokenmeter_gemini_reservations', 'tokenmeter_dedup'
  ] LOOP
    FOR v_column IN
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = v_table
    LOOP
      EXECUTE format(
        'REVOKE ALL PRIVILEGES (%I) ON TABLE public.%I FROM PUBLIC, anon, authenticated',
        v_column,
        v_table
      );
    END LOOP;
  END LOOP;
END
$migration$;

-- PostgreSQL grants EXECUTE on new functions to PUBLIC by default. Explicitly
-- remove that grant for every application RPC and restore service-role access.
REVOKE ALL PRIVILEGES ON FUNCTION
  public.create_lead_and_report(text, text, text, text, uuid, jsonb, jsonb, numeric, numeric, numeric, numeric, numeric),
  public.tokenmeter_rate_limit(text, integer, integer),
  public.tokenmeter_reserve_gemini(text, date, numeric, numeric),
  public.tokenmeter_reconcile_gemini(uuid, numeric),
  public.tokenmeter_reserve_dedup(text, text),
  public.tokenmeter_complete_dedup(text, boolean, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.create_lead_and_report(text, text, text, text, uuid, jsonb, jsonb, numeric, numeric, numeric, numeric, numeric),
  public.tokenmeter_rate_limit(text, integer, integer),
  public.tokenmeter_reserve_gemini(text, date, numeric, numeric),
  public.tokenmeter_reconcile_gemini(uuid, numeric),
  public.tokenmeter_reserve_dedup(text, text),
  public.tokenmeter_complete_dedup(text, boolean, text)
TO service_role;

NOTIFY pgrst, 'reload schema';
