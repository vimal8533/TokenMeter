-- Read-only verification. Run in Supabase SQL Editor after applying migrations.
-- Expected: all eight tables show RLS enabled, no PUBLIC/anon/authenticated
-- table privileges, and service_role privileges for the server-side app.
WITH required_tables(table_name) AS (
  VALUES
    ('leads'),
    ('reports'),
    ('consultation_requests'),
    ('price_drop_alerts'),
    ('tokenmeter_rate_windows'),
    ('tokenmeter_gemini_daily'),
    ('tokenmeter_gemini_reservations'),
    ('tokenmeter_dedup')
)
SELECT
  r.table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS force_rls,
  COALESCE((
    SELECT bool_or(x.privilege_type IS NOT NULL)
    FROM aclexplode(COALESCE(c.relacl, acldefault('r', c.relowner))) AS x
    WHERE x.grantee = 0
  ), false) AS public_has_any_privilege,
  ARRAY(SELECT privilege FROM (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) AS p(privilege) WHERE has_table_privilege('anon', c.oid, p.privilege)) AS anon_table_privileges,
  ARRAY(SELECT privilege FROM (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) AS p(privilege) WHERE has_table_privilege('authenticated', c.oid, p.privilege)) AS authenticated_table_privileges,
  ARRAY(SELECT privilege FROM (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) AS p(privilege) WHERE has_table_privilege('service_role', c.oid, p.privilege)) AS service_role_table_privileges,
  COALESCE((
    SELECT array_agg(format('%s(%s)', cp.privilege_type, cp.column_name) ORDER BY cp.column_name, cp.privilege_type)
    FROM information_schema.column_privileges AS cp
    WHERE cp.table_schema = 'public' AND cp.table_name = r.table_name
      AND cp.grantee IN ('PUBLIC', 'anon', 'authenticated')
  ), ARRAY[]::text[]) AS untrusted_column_privileges
FROM required_tables AS r
LEFT JOIN pg_namespace AS n ON n.nspname = 'public'
LEFT JOIN pg_class AS c ON c.relnamespace = n.oid AND c.relname = r.table_name
ORDER BY r.table_name;

-- Expected: each function exists and has service_role_execute=true;
-- PUBLIC, anon, and authenticated execute flags are false.
WITH required_functions(function_name) AS (
  VALUES
    ('create_lead_and_report'),
    ('tokenmeter_rate_limit'),
    ('tokenmeter_reserve_gemini'),
    ('tokenmeter_reconcile_gemini'),
    ('tokenmeter_reserve_dedup'),
    ('tokenmeter_complete_dedup')
)
SELECT
  r.function_name,
  p.oid IS NOT NULL AS function_exists,
  pg_get_function_identity_arguments(p.oid) AS identity_arguments,
  p.prosecdef AS security_definer,
  COALESCE((
    SELECT bool_or(x.privilege_type = 'EXECUTE')
    FROM aclexplode(COALESCE(p.proacl, acldefault('f', p.proowner))) AS x
    WHERE x.grantee = 0
  ), false) AS public_execute,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_execute,
  has_function_privilege('service_role', p.oid, 'EXECUTE') AS service_role_execute
FROM required_functions AS r
LEFT JOIN pg_namespace AS n ON n.nspname = 'public'
LEFT JOIN pg_proc AS p ON p.pronamespace = n.oid AND p.proname = r.function_name
ORDER BY r.function_name, identity_arguments;
