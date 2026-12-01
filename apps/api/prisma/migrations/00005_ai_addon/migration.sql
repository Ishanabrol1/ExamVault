-- Step 6 / Add-On: AI Review and AI Question Generation
-- Enforces Hard Invariants H1-H7 at database level

-- 1. Extend Role enum with non-human service identities
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'AI_SERVICE';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'AI_APPROVER';

-- 2. Extend questions & question_versions
ALTER TABLE "questions"
  ADD COLUMN IF NOT EXISTS "is_ai_generated" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "ai_batch_id" UUID;

ALTER TABLE "question_versions"
  ADD COLUMN IF NOT EXISTS "ai_skipped" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "ai_autonomous_approved" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "ai_review_status" VARCHAR(32);

-- 3. Extend approval_policies with AI configuration (section 4.1)
ALTER TABLE "approval_policies"
  ADD COLUMN IF NOT EXISTS "spot_check_rate" DOUBLE PRECISION NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS "ai_review_mode" VARCHAR(32) NOT NULL DEFAULT 'HUMAN_ONLY',
  ADD COLUMN IF NOT EXISTS "ai_provider_id" UUID,
  ADD COLUMN IF NOT EXISTS "review_model_id" VARCHAR(128),
  ADD COLUMN IF NOT EXISTS "ai_checks" JSONB,
  ADD COLUMN IF NOT EXISTS "send_answer_key_to_provider" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "reviewer_sees_ai_report" VARCHAR(32) NOT NULL DEFAULT 'AFTER_BLIND_ANSWER',
  ADD COLUMN IF NOT EXISTS "moderator_signoff_ai_reviewed" VARCHAR(32) NOT NULL DEFAULT 'ON_EXCEPTION',
  ADD COLUMN IF NOT EXISTS "ai_generated_human_reviewers" INTEGER NOT NULL DEFAULT 2,
  ADD COLUMN IF NOT EXISTS "moderator_signoff_ai_generated" VARCHAR(32) NOT NULL DEFAULT 'ON_EXCEPTION',
  ADD COLUMN IF NOT EXISTS "require_distinct_review_model" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "ai_high_flag_action" VARCHAR(32) NOT NULL DEFAULT 'ROUTE_TO_MODERATOR',
  ADD COLUMN IF NOT EXISTS "ai_medium_flag_action" VARCHAR(32) NOT NULL DEFAULT 'SHOW_ONLY',
  ADD COLUMN IF NOT EXISTS "ai_run_count" INTEGER NOT NULL DEFAULT 3,
  ADD COLUMN IF NOT EXISTS "ai_spread_tolerance_difficulty" DOUBLE PRECISION NOT NULL DEFAULT 25,
  ADD COLUMN IF NOT EXISTS "ai_spread_tolerance_time_percent" DOUBLE PRECISION NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS "ai_failure_behavior" VARCHAR(32) NOT NULL DEFAULT 'HOLD',
  ADD COLUMN IF NOT EXISTS "retrospective_sample_rate" DOUBLE PRECISION NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS "autonomy_ack_expiry_days" INTEGER NOT NULL DEFAULT 90;

-- 4. AI Provider Configs
CREATE TABLE IF NOT EXISTS "ai_provider_configs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" VARCHAR(128) NOT NULL,
  "provider_type" VARCHAR(16) NOT NULL,
  "base_url" VARCHAR(512),
  "model_id" VARCHAR(128) NOT NULL,
  "model_version" VARCHAR(128) NOT NULL,
  "api_key_ref" VARCHAR(128),
  "is_enabled" BOOLEAN NOT NULL DEFAULT true,
  "created_by_id" UUID NOT NULL,
  "updated_by_id" UUID,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ai_provider_configs_pkey" PRIMARY KEY ("id")
);

-- 5. AI Provider Data-Handling Attestations (two-admin signed, 90-day expiry)
CREATE TABLE IF NOT EXISTS "ai_provider_data_policies" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "provider_id" UUID NOT NULL,
  "provider_type" VARCHAR(16) NOT NULL,
  "data_location_note" TEXT NOT NULL,
  "retention_terms_reference" TEXT NOT NULL,
  "retention_terms_link" VARCHAR(512),
  "no_training_attested" BOOLEAN NOT NULL DEFAULT false,
  "zero_retention_attested" BOOLEAN NOT NULL DEFAULT false,
  "attested_by_first_id" UUID NOT NULL,
  "attested_by_second_id" UUID,
  "first_signed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "second_signed_at" TIMESTAMP(3),
  "attested_at" TIMESTAMP(3),
  "expires_at" TIMESTAMP(3) NOT NULL,
  "is_revoked" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ai_provider_data_policies_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ai_provider_data_policies_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "ai_provider_configs"("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "ai_provider_data_policies_provider_id_idx" ON "ai_provider_data_policies"("provider_id");

-- 6. Encrypted AI Review Reports (P3: no plaintext model output)
CREATE TABLE IF NOT EXISTS "ai_review_reports" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "question_version_id" UUID NOT NULL UNIQUE,
  "provider_id" UUID,
  "model_id" VARCHAR(128) NOT NULL,
  "model_version" VARCHAR(128) NOT NULL,
  "prompt_template_version" VARCHAR(32) NOT NULL,
  "params_hash" VARCHAR(64) NOT NULL,
  "encrypted_report" BYTEA NOT NULL,
  "report_nonce" BYTEA NOT NULL,
  "report_tag" BYTEA NOT NULL,
  "encrypted_report_key" BYTEA NOT NULL,
  "key_id" VARCHAR(64) NOT NULL,
  "has_high_flag" BOOLEAN NOT NULL DEFAULT false,
  "has_medium_flag" BOOLEAN NOT NULL DEFAULT false,
  "key_mismatch" BOOLEAN NOT NULL DEFAULT false,
  "unstable_answers" BOOLEAN NOT NULL DEFAULT false,
  "spread_exceeded" BOOLEAN NOT NULL DEFAULT false,
  "flag_codes" JSONB,
  "ai_estimated_difficulty" DOUBLE PRECISION,
  "ai_estimated_time_seconds" INTEGER,
  "run_count" INTEGER NOT NULL DEFAULT 1,
  "status" VARCHAR(32) NOT NULL DEFAULT 'COMPLETED',
  "error_code" VARCHAR(64),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ai_review_reports_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ai_review_reports_question_version_id_idx" ON "ai_review_reports"("question_version_id");

-- 7. AI Generation Batches
CREATE TABLE IF NOT EXISTS "ai_generation_batches" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "exam_id" UUID NOT NULL,
  "subject_id" UUID NOT NULL,
  "topic_id" UUID,
  "question_type" VARCHAR(32) NOT NULL,
  "target_difficulty" DOUBLE PRECISION NOT NULL,
  "cognitive_level" VARCHAR(32) NOT NULL,
  "language" VARCHAR(16) NOT NULL DEFAULT 'EN',
  "requested_count" INTEGER NOT NULL,
  "generated_count" INTEGER NOT NULL DEFAULT 0,
  "approved_count" INTEGER NOT NULL DEFAULT 0,
  "flagged_count" INTEGER NOT NULL DEFAULT 0,
  "rejected_count" INTEGER NOT NULL DEFAULT 0,
  "status" VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
  "provider_id" UUID NOT NULL,
  "review_provider_id" UUID,
  "policy_id" UUID,
  "created_by_id" UUID NOT NULL,
  "error_code" VARCHAR(64),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMP(3),
  CONSTRAINT "ai_generation_batches_pkey" PRIMARY KEY ("id")
);

-- 8. AI Autonomy Acknowledgements (two-person, expiring)
CREATE TABLE IF NOT EXISTS "ai_autonomy_acknowledgements" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "exam_id" UUID,
  "policy_id" UUID NOT NULL,
  "acknowledged_by_first_id" UUID NOT NULL,
  "acknowledged_by_second_id" UUID,
  "first_signed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "second_signed_at" TIMESTAMP(3),
  "expires_at" TIMESTAMP(3) NOT NULL,
  "is_revoked" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ai_autonomy_acknowledgements_pkey" PRIMARY KEY ("id")
);

-- 9. AI Kill Switch (H7)
CREATE TABLE IF NOT EXISTS "ai_kill_switch" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "exam_id" UUID UNIQUE,
  "is_active" BOOLEAN NOT NULL DEFAULT false,
  "reason" VARCHAR(500),
  "toggled_by_id" UUID,
  "toggled_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ai_kill_switch_pkey" PRIMARY KEY ("id")
);

-- 10. Retrospective Sampling & Exposure Tracking (P4, 5.6)
CREATE TABLE IF NOT EXISTS "ai_retrospective_samples" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "question_version_id" UUID NOT NULL UNIQUE,
  "reviewer_id" UUID,
  "status" VARCHAR(32) NOT NULL DEFAULT 'PENDING',
  "agrees_with_ai" BOOLEAN,
  "sampled_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMP(3),
  CONSTRAINT "ai_retrospective_samples_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ai_exposure_records" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "question_version_id" UUID NOT NULL,
  "provider_id" UUID,
  "provider_type" VARCHAR(16) NOT NULL,
  "model_id" VARCHAR(128) NOT NULL,
  "operation" VARCHAR(32) NOT NULL,
  "exposed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ai_exposure_records_pkey" PRIMARY KEY ("id")
);

-- 11. Extend valid_state_transitions for AI routing & autonomous approval paths
INSERT INTO "valid_state_transitions" ("from_status", "to_status") VALUES
  ('SCREENING', 'MODERATION'),
  ('SCREENING', 'APPROVED'),
  ('SCREENING', 'REJECTED'),
  ('SCREENING', 'CHANGES_REQUESTED'),
  ('UNDER_REVIEW', 'APPROVED')
ON CONFLICT DO NOTHING;

-- 12. Update eligible_question_versions view (Hard Invariant H1)
-- Eligibility is recomputed from signed approval records (MODERATOR, POLICY_AUTO_APPROVAL, or AI_AUTONOMOUS_APPROVAL)
-- bound to qv.content_commitment, never from a status flag alone.
DROP VIEW IF EXISTS "eligible_question_versions" CASCADE;
CREATE OR REPLACE VIEW "eligible_question_versions" AS
SELECT
  qv.id AS version_id,
  q.id AS question_id,
  q.human_id,
  qv.version_no,
  q.subject_id,
  q.topic_id,
  q.type,
  COALESCE(qv.final_difficulty, q.difficulty) AS difficulty,
  COALESCE(qv.final_difficulty, q.difficulty) AS final_difficulty,
  COALESCE(qv.final_time_seconds, q.estimated_time) AS final_time_seconds,
  q.marks,
  q.negative_marks,
  qv.content_commitment,
  qv.created_at,
  appr_final.timestamp AS approved_at
FROM "question_versions" qv
JOIN "questions" q ON q.id = qv.question_id
LEFT JOIN "approval_policies" pol ON (
  pol.is_active = TRUE
  AND (pol.subject_id IS NULL OR pol.subject_id = q.subject_id)
)
JOIN "approvals" appr_final ON (
  appr_final.question_id = qv.question_id
  AND appr_final.version_no = qv.version_no
  AND appr_final.content_commitment = qv.content_commitment
  AND appr_final.decision = 'APPROVE'
  AND appr_final.role IN ('MODERATOR', 'POLICY_AUTO_APPROVAL', 'AI_AUTONOMOUS_APPROVAL')
)
WHERE
  qv.status = 'APPROVED'
  AND qv.superseded_at IS NULL
  AND qv.retirement_reason IS NULL
  AND (
    -- Autonomous AI approval: signed AI_AUTONOMOUS_APPROVAL record satisfies H1
    appr_final.role = 'AI_AUTONOMOUS_APPROVAL'
    OR (
      -- Human path: signed reviewer approvals must satisfy policy requirement
      SELECT COUNT(DISTINCT a.approver_id)
      FROM "approvals" a
      WHERE a.question_id = qv.question_id
        AND a.version_no = qv.version_no
        AND a.content_commitment = qv.content_commitment
        AND a.role = 'REVIEWER'
        AND a.decision = 'APPROVE'
    ) >= COALESCE(pol.required_reviewers, 2)
  )
  AND NOT EXISTS (
    SELECT 1 FROM "reviews" r
    WHERE r.question_version_id = qv.id
      AND r.disagreement_flag = TRUE
      AND r.disagreement_resolved = FALSE
  );
