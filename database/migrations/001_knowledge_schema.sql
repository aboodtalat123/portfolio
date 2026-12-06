BEGIN;

DO $roles$
DECLARE role_name text;
BEGIN
  FOREACH role_name IN ARRAY ARRAY['talatai_reader', 'talatai_editor', 'talatai_reviewer', 'talatai_publisher'] LOOP
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('CREATE ROLE %I NOLOGIN NOBYPASSRLS', role_name);
    END IF;
  END LOOP;
END
$roles$;

CREATE SCHEMA IF NOT EXISTS knowledge_private;
CREATE SCHEMA IF NOT EXISTS knowledge_delivery;
REVOKE ALL ON SCHEMA knowledge_private, knowledge_delivery FROM PUBLIC;

CREATE TABLE IF NOT EXISTS knowledge_private.profile (
  locale text PRIMARY KEY CHECK (locale IN ('en','ar')),
  identity text NOT NULL, profession text NOT NULL, bio text NOT NULL
);
CREATE TABLE IF NOT EXISTS knowledge_private.skill (
  skill_id text PRIMARY KEY,
  en text NOT NULL, ar text NOT NULL,
  category text NOT NULL
);
CREATE TABLE IF NOT EXISTS knowledge_private.project (
  id uuid PRIMARY KEY,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
CREATE TABLE IF NOT EXISTS knowledge_private.route_alias (
  alias text PRIMARY KEY CHECK (alias ~ '^/work/[a-z0-9]+(-[a-z0-9]+)*$'),
  project_id uuid NOT NULL REFERENCES knowledge_private.project(id)
);
CREATE TABLE IF NOT EXISTS knowledge_private.revision (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES knowledge_private.project(id),
  stage text NOT NULL DEFAULT 'draft' CHECK (stage IN ('draft','review','approved','published')),
  completed_year integer NOT NULL DEFAULT 0 CHECK (completed_year >= 0),
  featured boolean NOT NULL DEFAULT false,
  preview_url text, repository_url text,
  technologies jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(technologies) = 'array'),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS knowledge_private.translation (
  revision_id uuid NOT NULL REFERENCES knowledge_private.revision(id),
  locale text NOT NULL CHECK (locale IN ('en','ar')),
  title text NOT NULL, category text NOT NULL, summary text NOT NULL,
  challenge text NOT NULL, solution text NOT NULL, role text NOT NULL, outcome text NOT NULL,
  PRIMARY KEY (revision_id, locale),
  CHECK (least(length(btrim(title)), length(btrim(summary)), length(btrim(role))) > 0)
);
CREATE TABLE IF NOT EXISTS knowledge_private.feature (
  revision_id uuid NOT NULL REFERENCES knowledge_private.revision(id),
  feature_id text NOT NULL, en text NOT NULL, ar text NOT NULL,
  PRIMARY KEY (revision_id, feature_id)
);
CREATE TABLE IF NOT EXISTS knowledge_private.architecture (
  revision_id uuid NOT NULL REFERENCES knowledge_private.revision(id),
  item_id text NOT NULL, en text NOT NULL, ar text NOT NULL,
  PRIMARY KEY (revision_id, item_id)
);
CREATE TABLE IF NOT EXISTS knowledge_private.media (
  revision_id uuid NOT NULL REFERENCES knowledge_private.revision(id),
  path text NOT NULL CHECK (path ~ '^/media/[A-Za-z0-9._/-]+$' AND path !~ '\.\.'),
  alt_en text, alt_ar text, thumbnail boolean NOT NULL, sort_order integer NOT NULL,
  PRIMARY KEY (revision_id, path)
);
CREATE TABLE IF NOT EXISTS knowledge_private.evidence (
  revision_id uuid NOT NULL REFERENCES knowledge_private.revision(id),
  source_id text NOT NULL CHECK (source_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  claim_en text NOT NULL, claim_ar text NOT NULL,
  limit_en text NOT NULL, limit_ar text NOT NULL,
  source_url text NOT NULL, source_version text NOT NULL,
  verification_method text, verified_on date,
  approval text NOT NULL DEFAULT 'pending' CHECK (approval IN ('private','pending','approved')),
  PRIMARY KEY (revision_id, source_id),
  CHECK (approval <> 'approved' OR
    (verified_on IS NOT NULL AND verified_on <= CURRENT_DATE AND
     length(btrim(coalesce(verification_method,''))) > 0 AND
     least(length(btrim(claim_en)), length(btrim(claim_ar)), length(btrim(limit_en)),
           length(btrim(limit_ar)), length(btrim(source_version))) > 0 AND
     source_url ~ '^https://[^/?#@[:space:]]+(/[^?[:space:]]*)?$'))
);
CREATE TABLE IF NOT EXISTS knowledge_private.release (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
CREATE TABLE IF NOT EXISTS knowledge_private.release_revision (
  release_id uuid NOT NULL REFERENCES knowledge_private.release(id),
  revision_id uuid NOT NULL REFERENCES knowledge_private.revision(id),
  PRIMARY KEY (release_id, revision_id)
);
CREATE TABLE IF NOT EXISTS knowledge_delivery.snapshot (
  release_id uuid PRIMARY KEY REFERENCES knowledge_private.release(id),
  digest text NOT NULL CHECK (digest ~ '^[a-f0-9]{64}$'),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object')
);
CREATE TABLE IF NOT EXISTS knowledge_delivery.active_release (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  release_id uuid REFERENCES knowledge_delivery.snapshot(release_id)
);
INSERT INTO knowledge_delivery.active_release(singleton) VALUES (true) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS knowledge_private.audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor name NOT NULL DEFAULT session_user,
  action text NOT NULL, subject_id uuid NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

DO $rls$
DECLARE relation record;
BEGIN
  FOR relation IN SELECT schemaname, tablename FROM pg_tables
      WHERE schemaname IN ('knowledge_private','knowledge_delivery')
  LOOP
    EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY', relation.schemaname, relation.tablename);
  END LOOP;
END
$rls$;

GRANT USAGE ON SCHEMA knowledge_delivery TO talatai_reader;
GRANT SELECT ON knowledge_delivery.snapshot, knowledge_delivery.active_release TO talatai_reader;
DROP POLICY IF EXISTS read_pointer ON knowledge_delivery.active_release;
CREATE POLICY read_pointer ON knowledge_delivery.active_release FOR SELECT TO talatai_reader USING (true);
DROP POLICY IF EXISTS read_active_snapshot ON knowledge_delivery.snapshot;
CREATE POLICY read_active_snapshot ON knowledge_delivery.snapshot FOR SELECT TO talatai_reader USING (
  release_id = (SELECT release_id FROM knowledge_delivery.active_release WHERE singleton)
);

CREATE OR REPLACE FUNCTION knowledge_private.protect_revision_child() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
DECLARE current_stage text;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.revision_id <> NEW.revision_id THEN
    RAISE EXCEPTION 'Cannot move content between revisions';
  END IF;
  SELECT stage INTO current_stage FROM knowledge_private.revision
  WHERE id = CASE WHEN TG_OP = 'DELETE' THEN OLD.revision_id ELSE NEW.revision_id END FOR UPDATE;
  IF current_stage <> 'draft' THEN RAISE EXCEPTION 'Revision content is frozen'; END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END
$$;

DO $triggers$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['translation','feature','architecture','media','evidence'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS freeze_revision_child ON knowledge_private.%I', table_name);
    EXECUTE format('CREATE TRIGGER freeze_revision_child BEFORE INSERT OR UPDATE OR DELETE ON knowledge_private.%I FOR EACH ROW EXECUTE FUNCTION knowledge_private.protect_revision_child()', table_name);
  END LOOP;
END
$triggers$;

COMMIT;
