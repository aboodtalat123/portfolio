BEGIN;

GRANT USAGE ON SCHEMA knowledge_private TO talatai_editor, talatai_reviewer, talatai_publisher;
GRANT SELECT, INSERT ON knowledge_private.project, knowledge_private.route_alias TO talatai_editor;
GRANT SELECT, INSERT (id, project_id, completed_year, featured, preview_url, repository_url, technologies, sort_order),
  UPDATE (completed_year, featured, preview_url, repository_url, technologies, sort_order)
  ON knowledge_private.revision TO talatai_editor;
DROP POLICY IF EXISTS edit_projects ON knowledge_private.project;
CREATE POLICY edit_projects ON knowledge_private.project TO talatai_editor USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS edit_aliases ON knowledge_private.route_alias;
CREATE POLICY edit_aliases ON knowledge_private.route_alias TO talatai_editor USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS edit_drafts ON knowledge_private.revision;
CREATE POLICY edit_drafts ON knowledge_private.revision TO talatai_editor
  USING (stage = 'draft') WITH CHECK (stage = 'draft');

DO $editor$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['translation','feature','architecture','media'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON knowledge_private.%I TO talatai_editor', table_name);
    EXECUTE format('DROP POLICY IF EXISTS edit_children ON knowledge_private.%I', table_name);
    EXECUTE format('CREATE POLICY edit_children ON knowledge_private.%I TO talatai_editor
      USING (EXISTS (SELECT FROM knowledge_private.revision WHERE id = revision_id))
      WITH CHECK (EXISTS (SELECT FROM knowledge_private.revision WHERE id = revision_id))', table_name);
  END LOOP;
END
$editor$;
GRANT SELECT, INSERT (revision_id, source_id, claim_en, claim_ar, limit_en, limit_ar, source_url, source_version)
  ON knowledge_private.evidence TO talatai_editor;
DROP POLICY IF EXISTS edit_evidence ON knowledge_private.evidence;
CREATE POLICY edit_evidence ON knowledge_private.evidence TO talatai_editor
  USING (EXISTS (SELECT FROM knowledge_private.revision WHERE id = revision_id))
  WITH CHECK (approval = 'pending' AND EXISTS (SELECT FROM knowledge_private.revision WHERE id = revision_id));

CREATE OR REPLACE FUNCTION knowledge_private.verify_evidence(revision uuid, source text, decision text, method text, checked_on date)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  IF decision NOT IN ('approved','private') OR decision IS NULL THEN RAISE EXCEPTION 'Invalid evidence decision'; END IF;
  UPDATE knowledge_private.evidence SET approval = decision, verification_method = method, verified_on = checked_on
  WHERE revision_id = $1 AND source_id = source AND approval = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'Evidence missing or already decided'; END IF;
  INSERT INTO knowledge_private.audit(action, subject_id) VALUES ('evidence_' || decision, $1);
END
$$;

CREATE OR REPLACE FUNCTION knowledge_private.submit_revision(revision uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  PERFORM FROM knowledge_private.revision WHERE id = $1 AND stage = 'draft' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Revision is not draft'; END IF;
  IF (SELECT count(*) FROM knowledge_private.translation WHERE revision_id = $1) <> 2 THEN
    RAISE EXCEPTION 'Both locales are required';
  END IF;
  UPDATE knowledge_private.revision SET stage = 'review' WHERE id = $1;
  INSERT INTO knowledge_private.audit(action, subject_id) VALUES ('submit_revision', $1);
END
$$;

CREATE OR REPLACE FUNCTION knowledge_private.approve_revision(revision uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  UPDATE knowledge_private.revision SET stage = 'approved' WHERE id = $1 AND stage = 'review';
  IF NOT FOUND THEN RAISE EXCEPTION 'Revision is not in review'; END IF;
  INSERT INTO knowledge_private.audit(action, subject_id) VALUES ('approve_revision', $1);
END
$$;

CREATE OR REPLACE FUNCTION knowledge_private.publish_release(revisions uuid[], expected_active uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE active uuid; published uuid; payload jsonb;
BEGIN
  SELECT release_id INTO active FROM knowledge_delivery.active_release WHERE singleton FOR UPDATE;
  IF active IS DISTINCT FROM expected_active THEN RAISE EXCEPTION 'Active release changed' USING ERRCODE = '40001'; END IF;
  IF coalesce(cardinality(revisions), 0) = 0 OR
     cardinality(revisions) <> (SELECT count(DISTINCT project_id) FROM knowledge_private.revision
                                 WHERE id = ANY(revisions) AND stage IN ('approved','published')) THEN
    RAISE EXCEPTION 'Release requires approved, unique project revisions';
  END IF;
  IF EXISTS (SELECT source_id FROM knowledge_private.evidence
      WHERE revision_id = ANY(revisions) AND approval = 'approved' GROUP BY source_id HAVING count(*) > 1) OR
      EXISTS (SELECT FROM knowledge_private.evidence e CROSS JOIN knowledge_private.project p
      WHERE e.revision_id = ANY(revisions) AND e.approval = 'approved' AND
        e.source_id IN (p.slug || '-overview', p.slug || '-challenge', p.slug || '-engineering',
                        p.slug || '-status', p.slug || '-stack', 'profile', 'profile-experience',
                        'profile-skills', 'profile-education', 'pitch', 'contact', 'lab')) THEN
    RAISE EXCEPTION 'Duplicate or reserved evidence identifier';
  END IF;

  WITH localized AS (
    SELECT t.locale, r.sort_order, p.slug, jsonb_build_object(
      'id', p.id, 'slug', p.slug, 'title', t.title, 'category', t.category, 'summary', t.summary,
      'challenge', t.challenge, 'solution', t.solution, 'role', t.role, 'outcome', t.outcome,
      'completedYear', r.completed_year, 'isFeatured', r.featured,
      'previewUrl', r.preview_url, 'repositoryUrl', r.repository_url, 'technologies', r.technologies,
      'media', coalesce((SELECT jsonb_agg(jsonb_build_object('path', m.path,
        'altText', CASE WHEN t.locale = 'ar' THEN m.alt_ar ELSE m.alt_en END,
        'isThumbnail', m.thumbnail, 'sortOrder', m.sort_order)
        ORDER BY m.thumbnail DESC, m.sort_order, m.path)
        FROM knowledge_private.media m WHERE m.revision_id = r.id), '[]'::jsonb)
    ) AS project
    FROM knowledge_private.revision r JOIN knowledge_private.project p ON p.id = r.project_id
    JOIN knowledge_private.translation t ON t.revision_id = r.id
    WHERE r.id = ANY(revisions)
  )
  SELECT jsonb_build_object(
    'schemaVersion', 1,
    'profile', coalesce((SELECT jsonb_object_agg(locale, jsonb_build_object(
      'identity', identity, 'profession', profession, 'bio', bio)) FROM knowledge_private.profile), '{}'::jsonb),
    'skills', coalesce((SELECT jsonb_agg(jsonb_build_object(
      'id', skill_id, 'en', en, 'ar', ar, 'category', category) ORDER BY skill_id) FROM knowledge_private.skill), '[]'::jsonb),
    'aliases', coalesce((SELECT jsonb_object_agg(a.alias, p.slug)
      FROM knowledge_private.route_alias a JOIN knowledge_private.project p ON p.id=a.project_id
      JOIN knowledge_private.revision r ON r.project_id=p.id WHERE r.id=ANY(revisions)), '{}'::jsonb),
    'en', (SELECT jsonb_agg(project ORDER BY sort_order, slug) FROM localized WHERE locale = 'en'),
    'ar', (SELECT jsonb_agg(project ORDER BY sort_order, slug) FROM localized WHERE locale = 'ar'),
    'evidence', coalesce((SELECT jsonb_agg(jsonb_build_object(
      'projectSlug', p.slug, 'sourceId', e.source_id, 'claimEn', e.claim_en, 'claimAr', e.claim_ar,
      'limitEn', e.limit_en, 'limitAr', e.limit_ar, 'sourceUrl', e.source_url,
      'sourceVersion', e.source_version, 'verifiedOn', e.verified_on) ORDER BY e.source_id)
      FROM knowledge_private.evidence e JOIN knowledge_private.revision r ON r.id=e.revision_id
      JOIN knowledge_private.project p ON p.id=r.project_id
      WHERE e.revision_id=ANY(revisions) AND e.approval='approved'), '[]'::jsonb)
  ) INTO payload;

  INSERT INTO knowledge_private.release DEFAULT VALUES RETURNING id INTO published;
  INSERT INTO knowledge_private.release_revision SELECT published, unnest(revisions);
  INSERT INTO knowledge_delivery.snapshot VALUES (published, encode(sha256(convert_to(payload::text,'UTF8')), 'hex'), payload);
  UPDATE knowledge_private.revision SET stage = 'published' WHERE id = ANY(revisions) AND stage = 'approved';
  UPDATE knowledge_delivery.active_release SET release_id = published WHERE singleton;
  INSERT INTO knowledge_private.audit(action, subject_id) VALUES ('publish_release', published);
  RETURN published;
END
$$;

CREATE OR REPLACE FUNCTION knowledge_private.change_release(expected_active uuid, target uuid, revoke uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE active uuid;
BEGIN
  SELECT release_id INTO active FROM knowledge_delivery.active_release WHERE singleton FOR UPDATE;
  IF active IS DISTINCT FROM expected_active THEN RAISE EXCEPTION 'Active release changed' USING ERRCODE = '40001'; END IF;
  IF target IS NOT NULL AND (target IS NOT DISTINCT FROM revoke OR NOT EXISTS (
    SELECT FROM knowledge_private.release WHERE id = target AND revoked_at IS NULL
  )) THEN RAISE EXCEPTION 'Target release is unavailable'; END IF;
  IF revoke IS NOT NULL THEN
    IF target IS DISTINCT FROM active AND revoke IS DISTINCT FROM active THEN
      RAISE EXCEPTION 'Revoking an inactive release must preserve the active pointer';
    END IF;
    UPDATE knowledge_private.release SET revoked_at = now() WHERE id = revoke AND revoked_at IS NULL;
    IF NOT FOUND THEN RAISE EXCEPTION 'Release is missing or revoked'; END IF;
    INSERT INTO knowledge_private.audit(action, subject_id) VALUES ('revoke_release', revoke);
  ELSIF target IS NULL THEN
    RAISE EXCEPTION 'Rollback requires a target';
  END IF;
  UPDATE knowledge_delivery.active_release SET release_id = target WHERE singleton;
  IF target IS NOT NULL AND target IS DISTINCT FROM active THEN
    INSERT INTO knowledge_private.audit(action, subject_id) VALUES ('activate_release', target);
  END IF;
END
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA knowledge_private FROM PUBLIC;
GRANT EXECUTE ON FUNCTION knowledge_private.submit_revision(uuid) TO talatai_editor;
GRANT EXECUTE ON FUNCTION knowledge_private.verify_evidence(uuid,text,text,text,date),
  knowledge_private.approve_revision(uuid) TO talatai_reviewer;
GRANT EXECUTE ON FUNCTION knowledge_private.publish_release(uuid[],uuid),
  knowledge_private.change_release(uuid,uuid,uuid) TO talatai_publisher;

COMMIT;
