BEGIN;

DO $ownership$
DECLARE relation record; schema_name text; procedure_signature regprocedure;
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'talatai_knowledge_owner') THEN
    CREATE ROLE talatai_knowledge_owner NOLOGIN NOBYPASSRLS;
  END IF;
  IF NOT pg_has_role(current_user, 'talatai_knowledge_owner', 'MEMBER') THEN
    EXECUTE format('GRANT talatai_knowledge_owner TO %I', current_user);
  END IF;
  FOREACH schema_name IN ARRAY ARRAY['knowledge_private','knowledge_delivery'] LOOP
    EXECUTE format('ALTER SCHEMA %I OWNER TO talatai_knowledge_owner', schema_name);
  END LOOP;
  FOR relation IN SELECT schemaname, tablename FROM pg_tables
      WHERE schemaname IN ('knowledge_private','knowledge_delivery')
  LOOP
    EXECUTE format('ALTER TABLE %I.%I OWNER TO talatai_knowledge_owner', relation.schemaname, relation.tablename);
  END LOOP;
  FOR procedure_signature IN SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
      WHERE n.nspname='knowledge_private'
  LOOP
    EXECUTE format('ALTER FUNCTION %s OWNER TO talatai_knowledge_owner', procedure_signature);
  END LOOP;
END
$ownership$;
COMMIT;
