BEGIN;

GRANT SELECT ON knowledge_private.project, knowledge_private.revision, knowledge_private.translation,
  knowledge_private.feature, knowledge_private.architecture, knowledge_private.media, knowledge_private.evidence
  TO talatai_reviewer;
DO $review$
DECLARE item text;
BEGIN
  FOREACH item IN ARRAY ARRAY['project','revision','translation','feature','architecture','media','evidence'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS review_content ON knowledge_private.%I', item);
    EXECUTE format('CREATE POLICY review_content ON knowledge_private.%I FOR SELECT TO talatai_reviewer USING (true)', item);
  END LOOP;
END
$review$;

CREATE OR REPLACE FUNCTION knowledge_private.protect_immutable_row() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  IF TG_TABLE_NAME = 'revision' THEN
    IF OLD.stage = 'published' THEN RAISE EXCEPTION 'Published revisions are immutable'; END IF;
  ELSE
    RAISE EXCEPTION 'Published snapshots are immutable';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END
$$;
REVOKE ALL ON FUNCTION knowledge_private.protect_immutable_row() FROM PUBLIC;
ALTER FUNCTION knowledge_private.protect_immutable_row() OWNER TO talatai_knowledge_owner;

DROP TRIGGER IF EXISTS freeze_published_revision ON knowledge_private.revision;
CREATE TRIGGER freeze_published_revision BEFORE UPDATE OR DELETE ON knowledge_private.revision
FOR EACH ROW EXECUTE FUNCTION knowledge_private.protect_immutable_row();
DROP TRIGGER IF EXISTS freeze_published_snapshot ON knowledge_delivery.snapshot;
CREATE TRIGGER freeze_published_snapshot BEFORE UPDATE OR DELETE ON knowledge_delivery.snapshot
FOR EACH ROW EXECUTE FUNCTION knowledge_private.protect_immutable_row();

COMMIT;
