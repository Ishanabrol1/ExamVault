-- Add set_mode to generation_requests (SHUFFLED_SAME | DIFFERENT_PER_SET)
ALTER TABLE "generation_requests"
  ADD COLUMN IF NOT EXISTS "set_mode" VARCHAR(32) NOT NULL DEFAULT 'SHUFFLED_SAME';
