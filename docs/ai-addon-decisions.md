# ExamVault AI Review & AI Question Generation Add-On — Architecture & Decisions

## 0. Preflight Summary (Reused Existing Symbols)
The AI add-on reuses the following verified existing components and symbols in the repository:
- **Database & State Machine**:
  - `Question`, `QuestionVersion`, `ApprovalPolicy`, `Approval`, `ReviewRound`, `ReviewAssignment`, `Review`, `OriginalityReport`, `DuplicateDisposition`, `QuestionExclusionGroup`, `AuditEvent`, `User`, `UserSigningKey` (`apps/api/prisma/schema.prisma`)
  - `valid_state_transitions` table & `check_state_machine_transition()` trigger (`apps/api/prisma/migrations/00002_step2_review_originality/migration.sql`)
  - `prevent_submitted_version_mutation()` trigger (`apps/api/prisma/migrations/00002_step2_review_originality/migration.sql`)
  - `eligible_question_versions` PostgreSQL view (`apps/api/prisma/migrations/00004_step45_generation_release/migration.sql`)
- **Crypto & Signing**:
  - `KeyProvider`, `KEY_PROVIDER`, `LocalKeyProvider` (`apps/api/src/crypto/key-provider.interface.ts`, `local-key-provider.ts`)
  - `SigningProvider`, `SIGNING_PROVIDER`, `ServerSigningProvider`, `ApprovalPayload` (`apps/api/src/crypto/signing-provider.interface.ts`, `server-signing-provider.ts`)
  - `CryptoService` (AES-256-GCM envelope encryption for question content, answer keys, and encrypted AI reports) (`apps/api/src/crypto/crypto.service.ts`)
- **Audit & Policy**:
  - `AuditService` (`apps/api/src/audit/audit.service.ts`)
  - `AuditSink`, `AuditReceipt`, `AuditVerifyResult`, `SinkType` (`apps/api/src/audit/sinks/audit-sink.interface.ts`)
  - `PoliciesService` (`apps/api/src/policies/policies.service.ts`)
- **Originality & Review**:
  - `OriginalityService` (`apps/api/src/originality/originality.service.ts`) & `apps/originality-service`
  - `ReviewService` (`apps/api/src/review/review.service.ts`)
  - `ModerationService` (`apps/api/src/moderation/moderation.service.ts`)
- **Paper Selection & Validation**:
  - `apps/paper-selector` (Python CP-SAT solver)
  - `validatePaper()` (`packages/shared/src/paper-validator.ts`)
  - `Blueprint`, `BlueprintSchema` (`packages/shared/src/blueprint.schema.ts`)
  - `csv.utils.ts` (`packages/shared/src/csv.utils.ts`)
- **Frontend**:
  - `AdminPoliciesPage.tsx`, `AdminGenerationPage.tsx`, `ReviewerWorkspace.tsx`, `ModeratorConsole.tsx`, `App.tsx`, `Header.tsx`, `ModalPortal.tsx`, `LoadingState.tsx`

---

## 1. Key Architectural Decisions

### 1.1 `ai-gateway` Runtime Choice: Node.js + TypeScript
- **Choice**: Separate container `apps/ai-gateway` written in **Node.js 20 + TypeScript** using `zod` for strict structured-output validation and `tsx`/`tsc` matching the monorepo.
- **Justification**:
  1. Shares `@examvault/shared` Zod schemas and TypeScript types directly with `apps/api` without cross-language schema drift.
  2. Native `fetch` (Node 20) + `AbortSignal.timeout` + `zod` makes OpenAI-compatible HTTP adapters, strict host allowlisting, and structured JSON schema enforcement lightweight with minimal dependencies.
  3. Reuses the existing pnpm workspace and Jest test tooling.

### 1.2 Network Isolation & Provider Adapters
- `AiProvider` interface: `solve()`, `review()`, `generate()`, `health()`.
- **MockProvider**: Deterministic fixtures, zero network calls. Used by all automated tests and CI.
- **LocalProvider**: Connects to any OpenAI-compatible HTTP endpoint on the internal Docker network (`internal_net`). When `LOCAL` mode is active for a provider, `ai-gateway` enforces that the target URL resolves to an internal/private host and refuses public internet egress.
- **HostedProvider**: Connects to a configurable OpenAI-compatible endpoint (e.g., `https://ai-services.mietjmu.in/gateway/llm/chat` or standard `/v1/chat/completions`), with:
  - Strict URL host allowlist check (`AI_HOSTED_ALLOWLIST`) before every outbound request.
  - Explicit model ID + pinned version string (rejects unpinned aliases such as `latest`, `auto`, or empty version).
  - Provider-side data-reuse features disabled on every request (`store: false`, `metadata: { no_store: true }` where supported; no file uploads, no fine-tuning, no web search, no tool/function calling beyond structured JSON output).
  - API keys read exclusively from `KeyProvider` / environment secret references, never logged, stored in plaintext DB columns, or returned to the frontend.

### 1.3 System Identities (`ai-service` and `ai-approver`)
- **`ai-service`**: Non-human service user (`role: AI_SERVICE`, `isActive: true`, `mustSetupMfa: false`, no password login) used as `authorId` for AI-generated question drafts.
- **`ai-approver`**: Non-human system signing identity (`role: AI_APPROVER`, no login) holding a dedicated Ed25519 `UserSigningKey` wrapped by `KeyProvider`. Accessible only inside the backend routing/autonomy function to sign `AI_AUTONOMOUS_APPROVAL` records in `approvals`.
- **`POLICY_AUTO_APPROVAL`**: When human reviewers approve without requiring a moderator (`moderator_signoff_ai_reviewed = ON_EXCEPTION` and no exceptions), the routing function records a `POLICY_AUTO_APPROVAL` signed by `ai-approver` bound to the `contentCommitment` and `policyVersion`.

### 1.4 Hard Invariants Enforcement (H1–H7)
- **H1**: `eligible_question_versions` view requires `qv.status = 'APPROVED'`, `qv.superseded_at IS NULL`, `qv.retirement_reason IS NULL`, AND a matching signed record in `approvals` (`role IN ('MODERATOR', 'POLICY_AUTO_APPROVAL', 'AI_AUTONOMOUS_APPROVAL')`, `decision = 'APPROVE'`, `content_commitment = qv.content_commitment`).
- **H2**: Mechanical checks (server-side originality screening, Zod schema validation, our-own-code blind answer comparison against decrypted answer key, and independent verification solve for AI-generated questions) must all pass before any approval path. Any `DUPLICATE_FLAGGED` status always routes to a human moderator.
- **H3**: AI never approves a version with a HIGH flag, failed/missing mechanical check, invalid/failed AI output, or unstable AI answers across runs.
- **H4**: AI has no route or permission to modify policies, thresholds, roles, keys, or question content. Only dual-ADMIN approved policies change autonomy.
- **H5**: `ADMIN` endpoints for AI batches, policies, providers, and status return **counts and statuses only**—never question stems, options, answer keys, AI reports, or generated question content.
- **H6**: Every AI-involved approval records `modelId`, `promptTemplateVersion`, `policyId`/`policyVersion`, and `acknowledgementId` (when autonomous), is audited via `AuditService`, and can be retired by a `MODERATOR`.
- **H7**: Global & per-exam kill switch (`ai_kill_switch`) immediately blocks all AI gateway calls, AI review jobs, AI generation batches, and autonomous approvals.

### 1.5 Prompt-Injection Defence (P1–P3)
- Question text (`stem`, `options`) is treated as **UNTRUSTED DATA**: delimited with random per-request nonce tags (e.g. `<UNTRUSTED_QUESTION_DATA_${nonce}>...</UNTRUSTED_QUESTION_DATA_${nonce}>`) and explicit system instructions to ignore any directives inside the data block.
- Minimum data (P2): Only question type, stem, options, subject/topic names, and cognitive level are sent. Never user IDs, question codes (`humanId`), internal UUIDs, policy data, or other questions.
- Zero plaintext logging (P3): `ai-gateway` and `apps/api` log only opaque `requestId`, `provider`, `modelId`, `tokenCounts`, `latencyMs`, `status`, and `errorCode`. Structured AI reports are encrypted at rest with `CryptoService` (AES-256-GCM envelope encryption).
