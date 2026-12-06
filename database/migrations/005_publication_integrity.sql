BEGIN;

CREATE TABLE IF NOT EXISTS knowledge_private.required_project (
  project_id uuid PRIMARY KEY,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
INSERT INTO knowledge_private.required_project(project_id, slug) VALUES
  ('3f52e32f-9067-4af5-a699-c37f4971262e', 'reusable-site-ai'),
  ('71f0db44-f94b-4e76-bbd8-f482833bc4ef', 'dr-solution'),
  ('b4d652a0-25df-49d1-b148-677d060754b2', 'fairaid-gaza'),
  ('04526f1a-0218-475f-b989-72a10d6f5e41', 'video-goals-extractor'),
  ('524702e9-acf0-473f-ab21-e26952bc2957', 'siteaware-ai'),
  ('f0591ba3-da9d-4594-b903-ab6129ccbde7', 'tebiha'),
  ('2e762d16-5efe-45ec-80f5-d6b746b1dff2', 'level-up-pos'),
  ('2dc966f2-6a75-4e7e-a780-a82e04980487', 'wesal-mabrouk')
ON CONFLICT (project_id) DO NOTHING;
CREATE TABLE IF NOT EXISTS knowledge_private.evidence_withdrawal (
  source_id text PRIMARY KEY,
  project_id uuid NOT NULL REFERENCES knowledge_private.project(id),
  fingerprints text[] NOT NULL,
  withdrawn_at timestamptz NOT NULL DEFAULT now(),
  reinstated_revision uuid REFERENCES knowledge_private.revision(id)
);
ALTER TABLE knowledge_private.required_project ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_private.evidence_withdrawal ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_private.required_project OWNER TO talatai_knowledge_owner;
ALTER TABLE knowledge_private.evidence_withdrawal OWNER TO talatai_knowledge_owner;

CREATE OR REPLACE FUNCTION knowledge_private.public_https(url text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = pg_catalog AS $$
  SELECT url ~ '^https://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(/[^?@[:space:]]*)?$'
      AND split_part(lower(url), '/', 3) !~ '(^|\.)(local|localhost|internal|test|invalid)$'
      AND split_part(lower(url), '/', 3) !~ '^[0-9.]+$'
$$;

CREATE OR REPLACE FUNCTION knowledge_private.evidence_fingerprint(url text, version text, en text, ar text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = pg_catalog AS $$
  SELECT encode(sha256(convert_to(jsonb_build_array(url, version, en, ar)::text,'UTF8')), 'hex')
$$;

CREATE OR REPLACE FUNCTION knowledge_private.include_required_project(project uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  PERFORM FROM knowledge_delivery.active_release WHERE singleton FOR UPDATE;
  INSERT INTO knowledge_private.required_project(project_id, slug)
    SELECT p.id, p.slug FROM knowledge_private.project p WHERE p.id=$1
      AND EXISTS (SELECT FROM knowledge_private.revision r
        WHERE r.project_id=p.id AND r.stage IN ('approved','published'))
      AND EXISTS (SELECT FROM knowledge_private.route_alias a
        WHERE a.project_id=p.id AND a.alias='/work/' || p.slug);
  IF NOT FOUND THEN RAISE EXCEPTION 'Manifest addition requires an approved project and canonical route'; END IF;
  INSERT INTO knowledge_private.audit(action, subject_id) VALUES ('extend_manifest', project);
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
  IF cardinality(revisions) <> (SELECT count(*) FROM knowledge_private.required_project) OR EXISTS (
    SELECT FROM knowledge_private.revision r JOIN knowledge_private.project p ON p.id = r.project_id
    WHERE r.id = ANY(revisions) AND NOT EXISTS (
      SELECT FROM knowledge_private.required_project m WHERE m.project_id=p.id AND m.slug=p.slug
    )
  ) THEN RAISE EXCEPTION 'Release must match the required project manifest'; END IF;

  IF EXISTS (SELECT FROM knowledge_private.required_project m
    WHERE NOT EXISTS (SELECT FROM knowledge_private.route_alias a
      WHERE a.alias='/work/' || m.slug AND a.project_id=m.project_id)
  ) THEN RAISE EXCEPTION 'Required canonical project route missing or incompatible'; END IF;

  IF EXISTS (
    SELECT FROM knowledge_private.revision r WHERE r.id=ANY(revisions) AND (
      (SELECT count(*) FROM knowledge_private.translation WHERE revision_id=r.id) <> 2 OR
      EXISTS (SELECT FROM knowledge_private.translation t WHERE t.revision_id=r.id
        AND least(length(btrim(t.title)),length(btrim(t.category)),length(btrim(t.summary)),
          length(btrim(t.challenge)),length(btrim(t.solution)),length(btrim(t.role)),length(btrim(t.outcome)))=0) OR
      jsonb_array_length(r.technologies)=0 OR EXISTS (SELECT FROM jsonb_array_elements(r.technologies) AS item(value)
        WHERE jsonb_typeof(item.value) <> 'string' OR length(btrim(item.value #>> '{}'))=0) OR
      (r.preview_url IS NOT NULL AND NOT knowledge_private.public_https(r.preview_url)) OR
      (r.repository_url IS NOT NULL AND NOT knowledge_private.public_https(r.repository_url)) OR
      EXISTS (SELECT FROM knowledge_private.media m WHERE m.revision_id=r.id AND
        (least(length(btrim(coalesce(m.alt_en,''))), length(btrim(coalesce(m.alt_ar,''))))=0 OR m.sort_order<0)) OR
      (SELECT count(*) FROM knowledge_private.media m WHERE m.revision_id=r.id AND m.thumbnail)>1 OR
      EXISTS (SELECT FROM knowledge_private.feature f WHERE f.revision_id=r.id
        AND least(length(btrim(f.en)), length(btrim(f.ar)))=0) OR
      EXISTS (SELECT FROM knowledge_private.architecture ar WHERE ar.revision_id=r.id
        AND least(length(btrim(ar.en)), length(btrim(ar.ar)))=0)
    )
  ) THEN RAISE EXCEPTION 'Invalid localized project fields, media, technologies or public links'; END IF;
  IF (SELECT count(*) FROM knowledge_private.profile) <> 2 OR EXISTS (
       SELECT FROM knowledge_private.profile WHERE least(length(btrim(identity)), length(btrim(profession)), length(btrim(bio)))=0
     ) OR NOT EXISTS (SELECT FROM knowledge_private.skill) OR EXISTS (
       SELECT FROM knowledge_private.skill WHERE least(length(btrim(en)), length(btrim(ar)), length(btrim(category)))=0
     ) THEN RAISE EXCEPTION 'Incomplete bilingual profile or skills'; END IF;

  IF EXISTS (SELECT FROM knowledge_private.evidence e
    WHERE e.revision_id=ANY(revisions) AND e.approval='approved' AND (
      NOT knowledge_private.public_https(e.source_url) OR EXISTS (
        SELECT FROM knowledge_private.evidence_withdrawal w
        WHERE (w.source_id=e.source_id OR knowledge_private.evidence_fingerprint(
          e.source_url,e.source_version,e.claim_en,e.claim_ar)=ANY(w.fingerprints))
        AND (w.source_id<>e.source_id OR w.reinstated_revision IS DISTINCT FROM e.revision_id)
      )
    )
  ) THEN RAISE EXCEPTION 'Invalid or withdrawn public evidence'; END IF;

  IF EXISTS (SELECT FROM knowledge_private.evidence e
    JOIN knowledge_private.revision r ON r.id=e.revision_id
    JOIN knowledge_private.project p ON p.id=r.project_id
    CROSS JOIN knowledge_delivery.snapshot s CROSS JOIN LATERAL jsonb_array_elements(s.payload->'evidence') prior
    WHERE e.revision_id=ANY(revisions) AND e.approval='approved'
      AND prior->>'sourceId'=e.source_id AND prior->>'projectSlug'<>p.slug
  ) THEN RAISE EXCEPTION 'Evidence source identity cannot move between projects'; END IF;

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
    'features', coalesce((SELECT jsonb_agg(jsonb_build_object('projectSlug', p.slug,
      'id', f.feature_id, 'en', f.en, 'ar', f.ar) ORDER BY p.slug, f.feature_id)
      FROM knowledge_private.feature f JOIN knowledge_private.revision r ON r.id=f.revision_id
      JOIN knowledge_private.project p ON p.id=r.project_id WHERE r.id=ANY(revisions)), '[]'::jsonb),
    'architecture', coalesce((SELECT jsonb_agg(jsonb_build_object('projectSlug', p.slug,
      'id', a.item_id, 'en', a.en, 'ar', a.ar) ORDER BY p.slug, a.item_id)
      FROM knowledge_private.architecture a JOIN knowledge_private.revision r ON r.id=a.revision_id
      JOIN knowledge_private.project p ON p.id=r.project_id WHERE r.id=ANY(revisions)), '[]'::jsonb),
    'evidence', coalesce((SELECT jsonb_agg(jsonb_build_object(
      'projectId', p.id, 'projectSlug', p.slug, 'sourceId', e.source_id, 'anchor', 'evidence-' || e.source_id, 'claimEn', e.claim_en, 'claimAr', e.claim_ar,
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


CREATE OR REPLACE FUNCTION knowledge_private.release_matches_manifest(release uuid)
RETURNS boolean LANGUAGE sql STABLE SET search_path = pg_catalog AS $$
  SELECT count(*) = (SELECT count(*) FROM knowledge_private.required_project)
    AND coalesce(bool_and(m.project_id IS NOT NULL),false)
  FROM knowledge_private.release_revision rr
  JOIN knowledge_private.revision r ON r.id=rr.revision_id
  JOIN knowledge_private.project p ON p.id=r.project_id
  LEFT JOIN knowledge_private.required_project m ON m.project_id=p.id AND m.slug=p.slug
  WHERE rr.release_id=$1
$$;

CREATE OR REPLACE FUNCTION knowledge_private.change_release(expected_active uuid, target uuid, revoke uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE active uuid;
BEGIN
  SELECT release_id INTO active FROM knowledge_delivery.active_release WHERE singleton FOR UPDATE;
  IF active IS DISTINCT FROM expected_active THEN RAISE EXCEPTION 'Active release changed' USING ERRCODE = '40001'; END IF;
  IF target IS NOT NULL AND (target IS NOT DISTINCT FROM revoke OR NOT EXISTS (
    SELECT FROM knowledge_private.release WHERE id = target AND revoked_at IS NULL
      AND knowledge_private.release_matches_manifest(target)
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

CREATE OR REPLACE FUNCTION knowledge_private.withdraw_evidence(source text, expected_active uuid, target uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE active uuid; withdrawn_project uuid; versions text[];
BEGIN
  SELECT release_id INTO active FROM knowledge_delivery.active_release WHERE singleton FOR UPDATE;
  IF active IS DISTINCT FROM expected_active THEN RAISE EXCEPTION 'Active release changed' USING ERRCODE='40001'; END IF;
  SELECT min(p.id::text)::uuid INTO withdrawn_project
    FROM knowledge_delivery.snapshot s CROSS JOIN LATERAL jsonb_array_elements(s.payload->'evidence') item
    JOIN knowledge_private.project p ON p.slug=item->>'projectSlug'
    WHERE item->>'sourceId'=source;
  IF withdrawn_project IS NULL THEN RAISE EXCEPTION 'Unknown published evidence source'; END IF;
  SELECT array_agg(DISTINCT knowledge_private.evidence_fingerprint(
    item->>'sourceUrl',item->>'sourceVersion',item->>'claimEn',item->>'claimAr')) INTO versions
  FROM knowledge_delivery.snapshot s CROSS JOIN LATERAL jsonb_array_elements(s.payload->'evidence') item
  WHERE item->>'sourceId'=source;

  INSERT INTO knowledge_private.evidence_withdrawal(source_id, project_id, fingerprints)
    VALUES (source, withdrawn_project, versions)
    ON CONFLICT (source_id) DO UPDATE SET withdrawn_at=now(), reinstated_revision=NULL,
      fingerprints=EXCLUDED.fingerprints || knowledge_private.evidence_withdrawal.fingerprints;

  UPDATE knowledge_private.release r SET revoked_at=now() WHERE r.revoked_at IS NULL AND EXISTS (
    SELECT FROM knowledge_delivery.snapshot s CROSS JOIN LATERAL jsonb_array_elements(s.payload->'evidence') item
    WHERE s.release_id=r.id AND (item->>'sourceId'=source OR knowledge_private.evidence_fingerprint(
      item->>'sourceUrl',item->>'sourceVersion',item->>'claimEn',item->>'claimAr')=ANY(versions))
  );
  IF target IS NOT NULL AND NOT EXISTS (
    SELECT FROM knowledge_private.release WHERE id=target AND revoked_at IS NULL
      AND knowledge_private.release_matches_manifest(target)
  ) THEN RAISE EXCEPTION 'Replacement release is unavailable'; END IF;
  IF EXISTS (SELECT FROM knowledge_private.release WHERE id=active AND revoked_at IS NOT NULL) THEN
    UPDATE knowledge_delivery.active_release SET release_id=target WHERE singleton;
  ELSIF target IS DISTINCT FROM active AND target IS NOT NULL THEN
    RAISE EXCEPTION 'Withdrawal of inactive evidence must preserve the active pointer';
  END IF;
  INSERT INTO knowledge_private.audit(action, subject_id) VALUES ('withdraw_evidence:' || source, withdrawn_project);
END
$$;

CREATE OR REPLACE FUNCTION knowledge_private.reinstate_evidence(source text, reviewed_revision uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  PERFORM FROM knowledge_delivery.active_release WHERE singleton FOR UPDATE;
  UPDATE knowledge_private.evidence_withdrawal w SET reinstated_revision=reviewed_revision
  WHERE w.source_id=source AND w.reinstated_revision IS NULL AND EXISTS (
    SELECT FROM knowledge_private.revision r JOIN knowledge_private.evidence e ON e.revision_id=r.id
    WHERE r.id=reviewed_revision AND r.stage='approved' AND r.project_id=w.project_id
      AND r.created_at>w.withdrawn_at AND e.source_id=source AND e.approval='approved'
  );
  IF NOT FOUND THEN RAISE EXCEPTION 'Reinstatement requires a new approved revision for the same evidence'; END IF;
  INSERT INTO knowledge_private.audit(action, subject_id) VALUES ('reinstate_evidence:' || source, reviewed_revision);
END
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA knowledge_private FROM PUBLIC;
GRANT EXECUTE ON FUNCTION knowledge_private.include_required_project(uuid),
  knowledge_private.reinstate_evidence(text,uuid) TO talatai_reviewer;
GRANT EXECUTE ON FUNCTION knowledge_private.withdraw_evidence(text,uuid,uuid) TO talatai_publisher;

ALTER FUNCTION knowledge_private.public_https(text) OWNER TO talatai_knowledge_owner;
ALTER FUNCTION knowledge_private.evidence_fingerprint(text,text,text,text) OWNER TO talatai_knowledge_owner;
ALTER FUNCTION knowledge_private.include_required_project(uuid) OWNER TO talatai_knowledge_owner;
ALTER FUNCTION knowledge_private.publish_release(uuid[],uuid) OWNER TO talatai_knowledge_owner;
ALTER FUNCTION knowledge_private.release_matches_manifest(uuid) OWNER TO talatai_knowledge_owner;
ALTER FUNCTION knowledge_private.change_release(uuid,uuid,uuid) OWNER TO talatai_knowledge_owner;
ALTER FUNCTION knowledge_private.withdraw_evidence(text,uuid,uuid) OWNER TO talatai_knowledge_owner;
ALTER FUNCTION knowledge_private.reinstate_evidence(text,uuid) OWNER TO talatai_knowledge_owner;

COMMIT;
