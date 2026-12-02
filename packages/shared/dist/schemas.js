"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BlindAnswerSubmitSchema = exports.QuickConfigurePolicySchema = exports.ApprovePolicySchema = exports.ProposePolicySchema = exports.AiFailureBehavior = exports.AiMediumFlagAction = exports.AiHighFlagAction = exports.ModeratorSignoffMode = exports.ReviewerSeesAiReport = exports.AiCheckType = exports.AiReviewMode = exports.ApprovalPolicySchema = exports.ApiResponseSchema = exports.PaginatedResponseSchema = exports.PaginationSchema = exports.BankStatisticsSchema = exports.AuditFilterSchema = exports.AuditVerifyResponseSchema = exports.AuditEventResponseSchema = exports.CsvImportResultSchema = exports.CsvImportRowSchema = exports.QuestionVersionResponseSchema = exports.QuestionFullResponseSchema = exports.QuestionMetadataResponseSchema = exports.UpdateQuestionSchema = exports.CreateQuestionSchema = exports.QuestionMetadataSchema = exports.AnswerKeySchema = exports.QuestionContentSchema = exports.QuestionOptionSchema = exports.CreateSubtopicSchema = exports.CreateTopicSchema = exports.CreateSubjectSchema = exports.CreateExamSchema = exports.UserResponseSchema = exports.MfaVerifySchema = exports.LoginSchema = exports.UpdateUserSchema = exports.CreateUserSchema = exports.AuditAction = exports.Language = exports.CognitiveLevel = exports.RetirementReason = exports.OriginalitySourceType = exports.OriginalityRiskLevel = exports.ReviewDecision = exports.DuplicateDisposition = exports.QuestionStatus = exports.QuestionType = exports.UserRole = void 0;
exports.AiAuthorAssistSchema = exports.AutonomyAckSchema = exports.CreateAiGenerationBatchSchema = exports.ToggleKillSwitchSchema = exports.AttestAiProviderSchema = exports.CreateAiProviderSchema = exports.AiProviderType = exports.SubmitJustificationSchema = exports.DraftCheckResponseSchema = exports.DraftMatchSchema = exports.PastPaperCitationSchema = exports.MatchTypeEnum = exports.DraftCheckRequestSchema = exports.DuplicateHandlingSchema = exports.DisablePaperCorpusSchema = exports.CreatePaperCorpusSchema = exports.PaperCorpusValidationResultSchema = exports.PaperCorpusRowErrorSchema = exports.PaperCorpusJsonFileSchema = exports.PaperCorpusQuestionRowSchema = exports.PaperCorpusQuestionTypeEnum = exports.EligibleQuestionSchema = exports.ApprovalVerificationResponseSchema = exports.ApprovalRecordSchema = exports.CorpusImportSchema = exports.ConflictDeclarationSchema = exports.CreateNewVersionSchema = exports.ResolveDifficultyConflictSchema = exports.DifficultyResolutionAction = exports.RetireQuestionSchema = exports.ReassignReviewerSchema = exports.ModeratorDecisionSchema = exports.DuplicateDispositionSchema = exports.ReviewSubmitSchema = exports.ReviewChecklistSchema = void 0;
const zod_1 = require("zod");
// ── Enums ──────────────────────────────────────────────────────────
exports.UserRole = zod_1.z.enum(['ADMIN', 'EXAMINER', 'REVIEWER', 'AUDITOR', 'MODERATOR', 'CUSTODIAN', 'AI_SERVICE', 'AI_APPROVER']);
exports.QuestionType = zod_1.z.enum(['MCQ_SINGLE', 'MCQ_MULTI', 'INTEGER']);
exports.QuestionStatus = zod_1.z.enum([
    'DRAFT',
    'SUBMITTED',
    'SCREENING',
    'DUPLICATE_FLAGGED',
    'READY_FOR_REVIEW',
    'UNDER_REVIEW',
    'CHANGES_REQUESTED',
    'MODERATION',
    'APPROVED',
    'REJECTED',
    'WITHDRAWN',
    'RETIRED',
]);
exports.DuplicateDisposition = zod_1.z.enum([
    'CONFIRMED_DUPLICATE',
    'NOT_DUPLICATE',
    'SIMILAR_ALLOWED',
]);
exports.ReviewDecision = zod_1.z.enum([
    'APPROVE',
    'REQUEST_CHANGES',
    'REJECT',
]);
exports.OriginalityRiskLevel = zod_1.z.enum([
    'NONE',
    'LOW',
    'MEDIUM',
    'HIGH',
    'EXACT',
]);
exports.OriginalitySourceType = zod_1.z.enum([
    'BANK',
    'PAST_PAPER',
    'PUBLIC',
]);
exports.RetirementReason = zod_1.z.enum([
    'SUPERSEDED',
    'OUTDATED_SYLLABUS',
    'ERRONEOUS_CONTENT',
    'OTHER',
]);
exports.CognitiveLevel = zod_1.z.enum([
    'REMEMBER',
    'UNDERSTAND',
    'APPLY',
    'ANALYZE',
    'EVALUATE',
    'CREATE',
]);
exports.Language = zod_1.z.enum(['EN', 'HI', 'BILINGUAL']);
exports.AuditAction = zod_1.z.enum([
    'LOGIN_SUCCESS',
    'LOGIN_FAILURE',
    'LOGOUT',
    'MFA_SETUP',
    'MFA_VERIFY',
    'MFA_FAILURE',
    'USER_CREATE',
    'USER_UPDATE',
    'USER_DELETE',
    'ROLE_CHANGE',
    'SYLLABUS_CREATE',
    'SYLLABUS_UPDATE',
    'SYLLABUS_DELETE',
    'QUESTION_CREATE',
    'QUESTION_EDIT',
    'QUESTION_SUBMIT',
    'QUESTION_WITHDRAW',
    'QUESTION_READ',
    'QUESTION_CONTENT_READ',
    'IMPORT_START',
    'IMPORT_SUCCESS',
    'IMPORT_FAILURE',
    'ACCESS_DENIED',
    // Step 2 actions:
    'SCREENING_START',
    'SCREENING_COMPLETE',
    'DUPLICATE_FLAGGED',
    'DUPLICATE_DISPOSITION',
    'REVIEWER_ASSIGNMENT',
    'BLIND_ANSWER_SUBMIT',
    'KEY_REVEAL',
    'REVIEW_DECISION',
    'DISAGREEMENT_RAISED',
    'DISAGREEMENT_RESOLVED',
    'MODERATOR_DECISION',
    'APPROVAL_SIGNED',
    'NEW_VERSION_CREATE',
    'VERSION_SUPERSEDED',
    'VERSION_RETIRED',
    'POLICY_PROPOSE',
    'POLICY_APPROVE',
    'CONFLICT_UPDATE',
    'STEP_UP_MFA_SUCCESS',
    'STEP_UP_MFA_FAILURE',
    'ORIGINALITY_SERVICE_FAILURE',
    'REVIEW_COMMENT_READ',
    'REVIEW_REASSIGN',
    // Step 3+ placeholders:
    'QUESTION_REVIEW_START',
    'QUESTION_APPROVE',
    'QUESTION_REJECT',
    'PAPER_GENERATE',
    'KEY_RELEASE',
    // Step 2 Add-On: corpus and draft-check audit events
    'CORPUS_IMPORTED',
    'CORPUS_DISABLED',
    'CORPUS_INDEX_BUILT',
    'DRAFT_CHECK_PERFORMED',
    'DRAFT_CHECK_RATE_LIMITED',
    'SUBMISSION_BLOCKED_PAST_PAPER',
    'JUSTIFICATION_SUBMITTED',
    // AI Add-On audit events
    'AI_PROVIDER_CREATED',
    'AI_PROVIDER_UPDATED',
    'AI_PROVIDER_ATTESTED',
    'AI_KILL_SWITCH_TOGGLED',
    'AI_REVIEW_COMPLETED',
    'AI_REVIEW_FAILED',
    'AI_AUTONOMOUS_APPROVAL',
    'POLICY_AUTO_APPROVAL',
    'AI_GENERATION_BATCH_CREATED',
    'AI_GENERATION_BATCH_COMPLETED',
    'AI_AUTONOMY_ACKNOWLEDGED',
    'AI_RETROSPECTIVE_SAMPLED',
    'AI_EXPOSURE_RECORDED',
    'AI_TEST_CONNECTION',
]);
// ── User Schemas ───────────────────────────────────────────────────
exports.CreateUserSchema = zod_1.z.object({
    email: zod_1.z.string().email().max(255),
    name: zod_1.z.string().min(1).max(255),
    role: exports.UserRole,
    password: zod_1.z
        .string()
        .min(12)
        .max(128)
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/, 'Password must contain uppercase, lowercase, digit, and special character'),
});
exports.UpdateUserSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(255).optional(),
    role: exports.UserRole.optional(),
});
exports.LoginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(1),
});
exports.MfaVerifySchema = zod_1.z.object({
    token: zod_1.z.string().length(6).regex(/^\d{6}$/),
});
// ── User Response ──────────────────────────────────────────────────
exports.UserResponseSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    email: zod_1.z.string().email(),
    name: zod_1.z.string(),
    role: exports.UserRole,
    mfaEnabled: zod_1.z.boolean(),
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
});
// ── Syllabus Schemas ───────────────────────────────────────────────
exports.CreateExamSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(255),
    description: zod_1.z.string().max(1000).optional(),
});
exports.CreateSubjectSchema = zod_1.z.object({
    examId: zod_1.z.string().uuid(),
    name: zod_1.z.string().min(1).max(255),
    code: zod_1.z
        .string()
        .min(2)
        .max(10)
        .regex(/^[A-Z]{2,10}$/, 'Code must be 2-10 uppercase letters'),
});
exports.CreateTopicSchema = zod_1.z.object({
    subjectId: zod_1.z.string().uuid(),
    name: zod_1.z.string().min(1).max(255),
});
exports.CreateSubtopicSchema = zod_1.z.object({
    topicId: zod_1.z.string().uuid(),
    name: zod_1.z.string().min(1).max(255),
});
// ── Question Option Schema ─────────────────────────────────────────
exports.QuestionOptionSchema = zod_1.z.object({
    label: zod_1.z.string().min(1).max(1), // A, B, C, D, etc.
    text: zod_1.z.string().min(1).max(5000), // Markdown + LaTeX
    imageId: zod_1.z.string().uuid().optional(),
});
// ── Question Content (encrypted at rest) ───────────────────────────
exports.QuestionContentSchema = zod_1.z.object({
    type: exports.QuestionType,
    stem: zod_1.z.string().min(1).max(10000), // Markdown + LaTeX, supports Unicode/Devanagari
    options: zod_1.z.array(exports.QuestionOptionSchema).min(2).max(8).optional(), // Required for MCQ types
    imageIds: zod_1.z.array(zod_1.z.string().uuid()).max(5).optional(),
    solution: zod_1.z.string().max(10000).optional(),
    language: exports.Language.default('EN'),
});
// ── Answer Key (encrypted separately) ──────────────────────────────
exports.AnswerKeySchema = zod_1.z.discriminatedUnion('type', [
    zod_1.z.object({
        type: zod_1.z.literal('MCQ_SINGLE'),
        correct: zod_1.z.string().min(1).max(1), // e.g., "B"
    }),
    zod_1.z.object({
        type: zod_1.z.literal('MCQ_MULTI'),
        correct: zod_1.z.array(zod_1.z.string().min(1).max(1)).min(1).max(8), // e.g., ["A", "C"]
    }),
    zod_1.z.object({
        type: zod_1.z.literal('INTEGER'),
        correct: zod_1.z.number().int(),
        tolerance: zod_1.z.number().min(0).default(0),
    }),
]);
// ── Question Metadata (unencrypted, used for filtering) ────────────
exports.QuestionMetadataSchema = zod_1.z.object({
    subjectId: zod_1.z.string().uuid(),
    topicId: zod_1.z.string().uuid().optional(),
    subtopicId: zod_1.z.string().uuid().optional(),
    type: exports.QuestionType,
    difficulty: zod_1.z.number().min(0).max(100),
    cognitiveLevel: exports.CognitiveLevel,
    marks: zod_1.z.number().positive(),
    negativeMarks: zod_1.z.number().min(0).default(0),
    estimatedTimeSeconds: zod_1.z.number().positive().int(),
    language: exports.Language.default('EN'),
});
// ── Create/Update Question ─────────────────────────────────────────
exports.CreateQuestionSchema = zod_1.z.object({
    content: exports.QuestionContentSchema,
    answerKey: exports.AnswerKeySchema,
    metadata: exports.QuestionMetadataSchema,
});
exports.UpdateQuestionSchema = exports.CreateQuestionSchema;
// ── Question Response (metadata only for non-owners/ADMIN/AUDITOR) ─
exports.QuestionMetadataResponseSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    humanId: zod_1.z.string(),
    authorId: zod_1.z.string().uuid(),
    authorName: zod_1.z.string().optional(),
    status: exports.QuestionStatus,
    currentVersion: zod_1.z.number().int(),
    metadata: exports.QuestionMetadataSchema,
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
});
exports.QuestionFullResponseSchema = exports.QuestionMetadataResponseSchema.extend({
    content: exports.QuestionContentSchema,
    answerKey: exports.AnswerKeySchema,
});
exports.QuestionVersionResponseSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    questionId: zod_1.z.string().uuid(),
    versionNo: zod_1.z.number().int(),
    status: exports.QuestionStatus,
    contentCommitment: zod_1.z.string(),
    createdAt: zod_1.z.string().datetime(),
});
// ── CSV Import ─────────────────────────────────────────────────────
exports.CsvImportRowSchema = zod_1.z.object({
    type: exports.QuestionType,
    stem: zod_1.z.string().min(1),
    optionA: zod_1.z.string().optional(),
    optionB: zod_1.z.string().optional(),
    optionC: zod_1.z.string().optional(),
    optionD: zod_1.z.string().optional(),
    correctAnswer: zod_1.z.string().min(1),
    solution: zod_1.z.string().optional(),
    subjectCode: zod_1.z.string().min(2).max(10),
    topicName: zod_1.z.string().optional(),
    difficulty: zod_1.z.coerce.number().min(0).max(1),
    cognitiveLevel: exports.CognitiveLevel,
    marks: zod_1.z.coerce.number().positive(),
    negativeMarks: zod_1.z.coerce.number().min(0).default(0),
    estimatedTimeSeconds: zod_1.z.coerce.number().positive().int(),
    language: exports.Language.default('EN'),
});
exports.CsvImportResultSchema = zod_1.z.object({
    success: zod_1.z.boolean(),
    totalRows: zod_1.z.number().int(),
    importedCount: zod_1.z.number().int(),
    errors: zod_1.z.array(zod_1.z.object({
        row: zod_1.z.number().int(),
        field: zod_1.z.string(),
        message: zod_1.z.string(),
    })),
});
// ── Audit Log ──────────────────────────────────────────────────────
exports.AuditEventResponseSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    timestamp: zod_1.z.string().datetime(),
    actorId: zod_1.z.string().uuid().nullable(),
    actorEmail: zod_1.z.string().optional(),
    action: exports.AuditAction,
    targetType: zod_1.z.string(),
    targetId: zod_1.z.string().optional(),
    metadata: zod_1.z.record(zod_1.z.unknown()).optional(),
    entryHash: zod_1.z.string(),
    prevHash: zod_1.z.string(),
    signature: zod_1.z.string(),
});
exports.AuditVerifyResponseSchema = zod_1.z.object({
    valid: zod_1.z.boolean(),
    totalEntries: zod_1.z.number().int(),
    verifiedEntries: zod_1.z.number().int(),
    firstBrokenEntry: zod_1.z
        .object({
        id: zod_1.z.string().uuid(),
        index: zod_1.z.number().int(),
        expectedHash: zod_1.z.string(),
        actualHash: zod_1.z.string(),
    })
        .optional(),
});
// ── Audit Log Filter ───────────────────────────────────────────────
exports.AuditFilterSchema = zod_1.z.object({
    action: exports.AuditAction.optional(),
    actorId: zod_1.z.string().uuid().optional(),
    targetType: zod_1.z.string().optional(),
    targetId: zod_1.z.string().optional(),
    from: zod_1.z.string().datetime().optional(),
    to: zod_1.z.string().datetime().optional(),
    page: zod_1.z.coerce.number().int().positive().default(1),
    limit: zod_1.z.coerce.number().int().positive().max(100).default(50),
});
// ── Dashboard Statistics ───────────────────────────────────────────
exports.BankStatisticsSchema = zod_1.z.object({
    totalQuestions: zod_1.z.number().int(),
    byStatus: zod_1.z.record(exports.QuestionStatus, zod_1.z.number().int()),
    bySubject: zod_1.z.array(zod_1.z.object({
        subjectId: zod_1.z.string().uuid(),
        subjectName: zod_1.z.string(),
        count: zod_1.z.number().int(),
    })),
    byDifficultyBucket: zod_1.z.array(zod_1.z.object({
        bucket: zod_1.z.string(),
        count: zod_1.z.number().int(),
    })),
    byType: zod_1.z.record(exports.QuestionType, zod_1.z.number().int()),
});
// ── Pagination ─────────────────────────────────────────────────────
exports.PaginationSchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().positive().default(1),
    limit: zod_1.z.coerce.number().int().positive().max(100).default(20),
});
const PaginatedResponseSchema = (itemSchema) => zod_1.z.object({
    items: zod_1.z.array(itemSchema),
    total: zod_1.z.number().int(),
    page: zod_1.z.number().int(),
    limit: zod_1.z.number().int(),
    totalPages: zod_1.z.number().int(),
});
exports.PaginatedResponseSchema = PaginatedResponseSchema;
// ── API Response Wrapper ───────────────────────────────────────────
const ApiResponseSchema = (dataSchema) => zod_1.z.object({
    success: zod_1.z.boolean(),
    data: dataSchema.optional(),
    error: zod_1.z
        .object({
        code: zod_1.z.string(),
        message: zod_1.z.string(),
    })
        .optional(),
});
exports.ApiResponseSchema = ApiResponseSchema;
// ── Step 2: Approval Policy Schemas ────────────────────────────────
exports.ApprovalPolicySchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    examId: zod_1.z.string().uuid().nullable().optional(),
    subjectId: zod_1.z.string().uuid().nullable().optional(),
    questionType: exports.QuestionType.nullable().optional(),
    version: zod_1.z.number().int().positive(),
    requiredReviewers: zod_1.z.number().int().min(1).default(2),
    requireBlindSolve: zod_1.z.boolean().default(true),
    requireModerator: zod_1.z.boolean().default(true),
    requireLanguageReview: zod_1.z.boolean().default(true),
    maxReviewDays: zod_1.z.number().int().min(1).default(7),
    difficultyTolerance: zod_1.z.number().default(20),
    exactMatchThreshold: zod_1.z.number().min(0).max(1).default(1.0),
    highSimilarityThreshold: zod_1.z.number().min(0).max(1).default(0.85),
    mediumSimilarityThreshold: zod_1.z.number().min(0).max(1).default(0.60),
    effectiveFrom: zod_1.z.string().datetime(),
    proposedById: zod_1.z.string().uuid(),
    approvedById: zod_1.z.string().uuid().nullable().optional(),
    isActive: zod_1.z.boolean().default(false),
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
});
exports.AiReviewMode = zod_1.z.enum(['HUMAN_ONLY', 'AI_THEN_HUMAN', 'AI_ONLY']);
exports.AiCheckType = zod_1.z.enum([
    'ANSWER_CORRECTNESS',
    'TOPIC_FIT',
    'DIFFICULTY_AND_TIME',
    'CLARITY_AMBIGUITY',
    'OPTION_QUALITY',
    'LANGUAGE',
]);
exports.ReviewerSeesAiReport = zod_1.z.enum(['AFTER_BLIND_ANSWER', 'HIDDEN']);
exports.ModeratorSignoffMode = zod_1.z.enum(['ALWAYS', 'ON_EXCEPTION']);
exports.AiHighFlagAction = zod_1.z.enum(['ROUTE_TO_MODERATOR', 'RETURN_TO_AUTHOR', 'AUTO_REJECT']);
exports.AiMediumFlagAction = zod_1.z.enum(['SHOW_ONLY', 'ROUTE_TO_MODERATOR']);
exports.AiFailureBehavior = zod_1.z.enum(['HOLD', 'FALLBACK_TO_HUMAN', 'PROCEED_WITHOUT_AI']);
exports.ProposePolicySchema = zod_1.z
    .object({
    examId: zod_1.z.string().uuid().optional(),
    subjectId: zod_1.z.string().uuid().optional(),
    questionType: exports.QuestionType.optional(),
    requiredReviewers: zod_1.z.number().int().min(0).max(5).default(2),
    requireBlindSolve: zod_1.z.boolean().default(true),
    requireModerator: zod_1.z.boolean().default(true),
    requireLanguageReview: zod_1.z.boolean().default(true),
    maxReviewDays: zod_1.z.number().int().min(1).default(7),
    difficultyTolerance: zod_1.z.number().min(0).max(100).default(20),
    exactMatchThreshold: zod_1.z.number().min(0).max(1).default(1.0),
    highSimilarityThreshold: zod_1.z.number().min(0).max(1).default(0.85),
    mediumSimilarityThreshold: zod_1.z.number().min(0).max(1).default(0.60),
    // Step 2 Add-On: past-paper policy fields
    pastPaperMatchAction: zod_1.z.enum(['WARN', 'BLOCK_UNLESS_JUSTIFIED', 'BLOCK']).default('BLOCK_UNLESS_JUSTIFIED'),
    mediumMatchAction: zod_1.z.enum(['WARN', 'NONE']).default('WARN'),
    treatNumberChangedAsDuplicate: zod_1.z.boolean().default(true),
    spotCheckRate: zod_1.z.number().min(0).max(100).default(10),
    // AI Add-On fields (section 4.1)
    aiReviewMode: exports.AiReviewMode.default('HUMAN_ONLY'),
    aiProviderId: zod_1.z.string().uuid().nullable().optional(),
    reviewModelId: zod_1.z.string().max(128).nullable().optional(),
    aiChecks: zod_1.z
        .array(exports.AiCheckType)
        .default([
        'ANSWER_CORRECTNESS',
        'TOPIC_FIT',
        'DIFFICULTY_AND_TIME',
        'CLARITY_AMBIGUITY',
        'OPTION_QUALITY',
        'LANGUAGE',
    ]),
    sendAnswerKeyToProvider: zod_1.z.boolean().default(false),
    reviewerSeesAiReport: exports.ReviewerSeesAiReport.default('AFTER_BLIND_ANSWER'),
    moderatorSignoffAiReviewed: exports.ModeratorSignoffMode.default('ON_EXCEPTION'),
    aiGeneratedHumanReviewers: zod_1.z.number().int().min(0).max(5).default(2),
    moderatorSignoffAiGenerated: exports.ModeratorSignoffMode.default('ON_EXCEPTION'),
    requireDistinctReviewModel: zod_1.z.boolean().default(true),
    aiHighFlagAction: exports.AiHighFlagAction.default('ROUTE_TO_MODERATOR'),
    aiMediumFlagAction: exports.AiMediumFlagAction.default('SHOW_ONLY'),
    aiRunCount: zod_1.z.number().int().min(1).max(7).default(3),
    aiSpreadToleranceDifficulty: zod_1.z.number().min(1).max(100).default(25),
    aiSpreadToleranceTimePercent: zod_1.z.number().min(1).max(200).default(30),
    aiFailureBehavior: exports.AiFailureBehavior.default('HOLD'),
    retrospectiveSampleRate: zod_1.z.number().min(0).max(100).default(10),
    autonomyAckExpiryDays: zod_1.z.number().int().min(1).max(365).default(90),
})
    .superRefine((data, ctx) => {
    if (data.aiFailureBehavior === 'PROCEED_WITHOUT_AI' && data.aiReviewMode !== 'AI_THEN_HUMAN') {
        ctx.addIssue({
            code: zod_1.z.ZodIssueCode.custom,
            path: ['aiFailureBehavior'],
            message: 'PROCEED_WITHOUT_AI is only valid when aiReviewMode is AI_THEN_HUMAN',
        });
    }
    if (data.aiReviewMode !== 'AI_ONLY' && data.requiredReviewers < 1) {
        ctx.addIssue({
            code: zod_1.z.ZodIssueCode.custom,
            path: ['requiredReviewers'],
            message: 'requiredReviewers must be at least 1 unless aiReviewMode is AI_ONLY',
        });
    }
});
exports.ApprovePolicySchema = zod_1.z.object({
    policyId: zod_1.z.string().uuid(),
});
exports.QuickConfigurePolicySchema = zod_1.z.object({
    subjectId: zod_1.z.string().uuid().optional(),
    examId: zod_1.z.string().uuid().optional(),
    requiredReviewers: zod_1.z.number().int().min(1).max(5).default(2),
    difficultyTolerance: zod_1.z.number().min(0).max(100).default(20),
});
// ── Step 2: Reviewer Schemas (Blind Solve & Checklist) ─────────────
exports.BlindAnswerSubmitSchema = zod_1.z.object({
    blindAnswer: zod_1.z.union([zod_1.z.string(), zod_1.z.array(zod_1.z.string()), zod_1.z.number()]),
    timeTakenSeconds: zod_1.z.number().int().positive(),
    difficultyRating: zod_1.z.number().min(0).max(100),
});
exports.ReviewChecklistSchema = zod_1.z.object({
    contentAccuracy: zod_1.z.boolean(),
    singleDefensibleAnswer: zod_1.z.boolean(),
    clarityAndWording: zod_1.z.boolean(),
    distractorPlausibility: zod_1.z.boolean(),
    syllabusTopicAlignment: zod_1.z.boolean(),
    difficultyAppropriate: zod_1.z.boolean(),
    languageEquivalence: zod_1.z.boolean().optional(),
    biasAndSensitivity: zod_1.z.boolean(),
    formattingMathRendering: zod_1.z.boolean(),
});
exports.ReviewSubmitSchema = zod_1.z.object({
    decision: exports.ReviewDecision,
    checklist: exports.ReviewChecklistSchema,
    comments: zod_1.z.string().min(1).max(5000),
    totpToken: zod_1.z.string().length(6).regex(/^\d{6}$/),
});
// ── Step 2: Moderator Schemas ──────────────────────────────────────
exports.DuplicateDispositionSchema = zod_1.z.object({
    disposition: exports.DuplicateDisposition,
    justification: zod_1.z.string().min(10, 'Justification must be at least 10 characters').max(5000),
});
exports.ModeratorDecisionSchema = zod_1.z.object({
    decision: exports.ReviewDecision,
    comments: zod_1.z.string().max(5000).optional().default(''),
    totpToken: zod_1.z.string().length(6).regex(/^\d{6}$/),
});
exports.ReassignReviewerSchema = zod_1.z.object({
    assignmentId: zod_1.z.string().uuid(),
    newReviewerId: zod_1.z.string().uuid(),
    reason: zod_1.z.string().min(5).max(1000),
});
exports.RetireQuestionSchema = zod_1.z.object({
    reason: exports.RetirementReason,
    note: zod_1.z.string().min(5).max(1000),
});
exports.DifficultyResolutionAction = zod_1.z.enum([
    'ACCEPT_MEAN',
    'SET_FINAL_VALUE',
    'REQUEST_THIRD_REVIEW',
    'REQUEST_CHANGES',
]);
exports.ResolveDifficultyConflictSchema = zod_1.z.object({
    action: exports.DifficultyResolutionAction,
    customValue: zod_1.z.number().min(0).max(100).optional(),
    customTimingSeconds: zod_1.z.number().int().positive().optional(),
    autoApprove: zod_1.z.boolean().optional(),
    justification: zod_1.z.string().min(10, 'Justification must be at least 10 characters').max(5000),
});
// ── Step 2: Author Revision & Feedback ─────────────────────────────
exports.CreateNewVersionSchema = zod_1.z.object({
    parentVersionId: zod_1.z.string().uuid(),
    changeJustification: zod_1.z.string().min(15, 'Change justification must be at least 15 characters').max(5000),
    content: exports.QuestionContentSchema,
    answerKey: exports.AnswerKeySchema,
    metadata: exports.QuestionMetadataSchema,
});
// ── Step 2: Conflict Declarations ──────────────────────────────────
exports.ConflictDeclarationSchema = zod_1.z.object({
    conflictType: zod_1.z.enum(['INSTITUTION', 'COACHING_CENTRE', 'PERSON', 'SOURCE']),
    description: zod_1.z.string().min(2).max(1000),
});
// ── Step 2: Corpus Import ──────────────────────────────────────────
exports.CorpusImportSchema = zod_1.z.object({
    name: zod_1.z.string().min(2).max(255),
    sourceType: zod_1.z.enum(['PAST_PAPER', 'PUBLIC']),
    licenseNote: zod_1.z.string().max(1000).optional(),
    documents: zod_1.z.array(zod_1.z.object({
        title: zod_1.z.string().min(1).max(255),
        identifier: zod_1.z.string().min(1).max(100),
        content: zod_1.z.string().min(1),
    })).min(1),
});
// ── Step 2: Signed Approval Verification ───────────────────────────
exports.ApprovalRecordSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    questionId: zod_1.z.string().uuid(),
    versionNo: zod_1.z.number().int(),
    contentCommitment: zod_1.z.string(),
    decision: zod_1.z.string(),
    role: zod_1.z.string(),
    approverId: zod_1.z.string().uuid(),
    reviewRound: zod_1.z.number().int(),
    policyVersion: zod_1.z.number().int(),
    timestamp: zod_1.z.string().datetime(),
    signature: zod_1.z.string(),
    validSignature: zod_1.z.boolean(),
});
exports.ApprovalVerificationResponseSchema = zod_1.z.object({
    questionId: zod_1.z.string().uuid(),
    versionNo: zod_1.z.number().int(),
    contentCommitment: zod_1.z.string(),
    approvals: zod_1.z.array(exports.ApprovalRecordSchema),
    allSignaturesValid: zod_1.z.boolean(),
    meetsPolicyRequirements: zod_1.z.boolean(),
    isEligible: zod_1.z.boolean(),
});
// ── Step 4: Eligible Questions Feed (Metadata Only) ────────────────
exports.EligibleQuestionSchema = zod_1.z.object({
    questionId: zod_1.z.string().uuid(),
    versionId: zod_1.z.string().uuid(),
    humanId: zod_1.z.string(),
    versionNo: zod_1.z.number().int(),
    subjectId: zod_1.z.string().uuid(),
    topicId: zod_1.z.string().uuid().nullable().optional(),
    type: exports.QuestionType,
    difficulty: zod_1.z.number(),
    marks: zod_1.z.number(),
    negativeMarks: zod_1.z.number(),
    contentCommitment: zod_1.z.string(),
    approvedAt: zod_1.z.string().datetime(),
});
// ── Step 2 Add-On: Previous-Year Corpus Schemas ────────────────────
exports.PaperCorpusQuestionTypeEnum = zod_1.z.enum(['MCQ_SINGLE', 'MCQ_MULTI', 'INTEGER']);
const CURRENT_YEAR_SCHEMA = new Date().getFullYear();
/** Shared validation for one past-paper question row (JSON or CSV). */
exports.PaperCorpusQuestionRowSchema = zod_1.z.object({
    source_exam: zod_1.z.string().min(1, 'source_exam required').max(255),
    year: zod_1.z.coerce.number().int().min(1950).max(CURRENT_YEAR_SCHEMA + 1),
    shift: zod_1.z.string().max(100).optional().default(''),
    paper_code: zod_1.z.string().max(100).optional().default(''),
    question_no: zod_1.z.string().min(1).max(50),
    language: zod_1.z.string().min(2).max(10),
    question_type: exports.PaperCorpusQuestionTypeEnum,
    stem: zod_1.z.string().min(1).max(20000),
    options: zod_1.z.array(zod_1.z.string().min(1).max(5000)).max(6).optional(),
    subject: zod_1.z.string().max(255).optional().default(''),
    topic: zod_1.z.string().max(255).optional().default(''),
    correct_answer: zod_1.z.string().max(100).optional().default(''),
}).superRefine((data, ctx) => {
    if (data.question_type !== 'INTEGER') {
        if (!data.options || data.options.length < 2) {
            ctx.addIssue({ code: zod_1.z.ZodIssueCode.custom, message: 'MCQ questions require 2–6 options', path: ['options'] });
        }
    }
    else {
        if (data.options && data.options.length > 0) {
            ctx.addIssue({ code: zod_1.z.ZodIssueCode.custom, message: 'INTEGER questions must not have options', path: ['options'] });
        }
    }
});
/** JSON file top-level format */
exports.PaperCorpusJsonFileSchema = zod_1.z.object({
    corpus: zod_1.z.object({
        name: zod_1.z.string().min(1).max(255),
        licence_note: zod_1.z.string().max(2000).optional(),
    }),
    questions: zod_1.z.array(exports.PaperCorpusQuestionRowSchema).min(1).max(200000),
});
/** Validation error for a row */
exports.PaperCorpusRowErrorSchema = zod_1.z.object({
    row: zod_1.z.number().int(),
    field: zod_1.z.string(),
    message: zod_1.z.string(),
});
/** Result of corpus validation */
exports.PaperCorpusValidationResultSchema = zod_1.z.object({
    valid: zod_1.z.boolean(),
    totalRows: zod_1.z.number().int(),
    validRows: zod_1.z.number().int(),
    errorCount: zod_1.z.number().int(),
    errors: zod_1.z.array(exports.PaperCorpusRowErrorSchema),
    withinFileDupeCount: zod_1.z.number().int(),
    crossCorpusDupeCount: zod_1.z.number().int(),
    withinFileDupes: zod_1.z.array(zod_1.z.object({ row: zod_1.z.number(), key: zod_1.z.string() })),
    crossCorpusDupes: zod_1.z.array(zod_1.z.object({ row: zod_1.z.number(), existingCorpusId: zod_1.z.string(), key: zod_1.z.string() })),
    preview: zod_1.z.array(zod_1.z.any()).max(20),
});
/** Create corpus request body */
exports.CreatePaperCorpusSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(255),
    licenceNote: zod_1.z.string().max(2000).optional(),
    sourceLabel: zod_1.z.string().min(1).max(255),
});
/** Disable corpus request (requires step-up MFA) */
exports.DisablePaperCorpusSchema = zod_1.z.object({
    reason: zod_1.z.string().min(10, 'Reason must be at least 10 characters').max(1000),
    totpToken: zod_1.z.string().length(6).regex(/^\d{6}$/),
});
/** Duplicate handling on commit */
exports.DuplicateHandlingSchema = zod_1.z.object({
    withinFileStrategy: zod_1.z.enum(['SKIP', 'KEEP']).default('SKIP'),
    crossCorpusStrategy: zod_1.z.enum(['SKIP', 'KEEP']).default('SKIP'),
});
// ── Step 2 Add-On: Draft Check API Schemas ─────────────────────────
exports.DraftCheckRequestSchema = zod_1.z.object({
    stem: zod_1.z.string().min(1).max(20000),
    options: zod_1.z.array(zod_1.z.string().min(1).max(5000)).max(6).optional().default([]),
    type: exports.QuestionType,
    language: zod_1.z.string().min(2).max(10).optional().default('en'),
    subject: zod_1.z.string().max(255).optional(),
    topic: zod_1.z.string().max(255).optional(),
});
exports.MatchTypeEnum = zod_1.z.enum(['EXACT', 'NEAR', 'NUMBERS_CHANGED', 'OPTIONS_MATCH', 'SEMANTIC']);
exports.PastPaperCitationSchema = zod_1.z.object({
    source_exam: zod_1.z.string(),
    year: zod_1.z.number().int(),
    shift: zod_1.z.string().nullable().optional(),
    paper_code: zod_1.z.string().nullable().optional(),
    question_no: zod_1.z.string(),
});
exports.DraftMatchSchema = zod_1.z.object({
    sourceType: zod_1.z.enum(['PAST_PAPER', 'BANK']),
    matchType: exports.MatchTypeEnum,
    riskLevel: exports.OriginalityRiskLevel,
    overallScore: zod_1.z.number().min(0).max(1),
    // PAST_PAPER only: full citation and highlighted spans
    citation: exports.PastPaperCitationSchema.optional(),
    matchedText: zod_1.z.string().optional(),
    spans: zod_1.z.array(zod_1.z.object({ start: zod_1.z.number(), end: zod_1.z.number(), text: zod_1.z.string() })).optional(),
    // BANK: only generic message, no code/text/fine-score
    bankMessage: zod_1.z.string().optional(),
});
exports.DraftCheckResponseSchema = zod_1.z.object({
    riskLevel: exports.OriginalityRiskLevel,
    matches: zod_1.z.array(exports.DraftMatchSchema).max(5),
    checkedAt: zod_1.z.string().datetime(),
});
// ── Step 2 Add-On: Examiner Justification (BLOCK_UNLESS_JUSTIFIED) ─
exports.SubmitJustificationSchema = zod_1.z.object({
    justification: zod_1.z.string().min(50, 'Justification must be at least 50 characters').max(5000),
    pastPaperCitation: exports.PastPaperCitationSchema.optional(),
});
// ── AI Add-On Schemas ──────────────────────────────────────────────
exports.AiProviderType = zod_1.z.enum(['MOCK', 'LOCAL', 'HOSTED']);
exports.CreateAiProviderSchema = zod_1.z.object({
    name: zod_1.z.string().min(2).max(128),
    providerType: exports.AiProviderType,
    baseUrl: zod_1.z.string().url().optional(),
    modelId: zod_1.z.string().min(1).max(128),
    modelVersion: zod_1.z.string().min(1).max(128),
    apiKeyRef: zod_1.z.string().min(1).max(128).optional(),
});
exports.AttestAiProviderSchema = zod_1.z.object({
    providerId: zod_1.z.string().uuid(),
    dataLocationNote: zod_1.z.string().min(3).max(500),
    retentionTermsReference: zod_1.z.string().min(5).max(1000),
    retentionTermsLink: zod_1.z.string().url().optional(),
    noTrainingAttested: zod_1.z.boolean(),
    zeroRetentionAttested: zod_1.z.boolean(),
    expiryDays: zod_1.z.number().int().min(1).max(365).default(90),
    totpToken: zod_1.z.string().length(6).regex(/^\d{6}$/),
});
exports.ToggleKillSwitchSchema = zod_1.z.object({
    examId: zod_1.z.string().uuid().optional(),
    isActive: zod_1.z.boolean(),
    reason: zod_1.z.string().min(5).max(500),
    totpToken: zod_1.z.string().length(6).regex(/^\d{6}$/),
});
exports.CreateAiGenerationBatchSchema = zod_1.z.object({
    examId: zod_1.z.string().uuid(),
    subjectId: zod_1.z.string().uuid(),
    topicId: zod_1.z.string().uuid().optional(),
    questionType: exports.QuestionType,
    targetDifficulty: zod_1.z.number().min(0).max(100).default(50),
    cognitiveLevel: exports.CognitiveLevel.default('APPLY'),
    language: exports.Language.default('EN'),
    count: zod_1.z.number().int().min(1).max(10).default(2),
    providerId: zod_1.z.string().uuid().optional(),
    reviewProviderId: zod_1.z.string().uuid().optional(),
    sourceQuestionId: zod_1.z.string().uuid().optional(),
    seedConcept: zod_1.z.string().max(1000).optional(),
});
exports.AutonomyAckSchema = zod_1.z.object({
    examId: zod_1.z.string().uuid().optional(),
    policyId: zod_1.z.string().uuid(),
    totpToken: zod_1.z.string().length(6).regex(/^\d{6}$/),
});
exports.AiAuthorAssistSchema = zod_1.z.object({
    mode: zod_1.z.enum(['convert_text', 'generate_formula', 'suggest_symbols']),
    input: zod_1.z.string().min(1).max(4000),
    context: zod_1.z
        .object({
        subjectName: zod_1.z.string().max(128).optional(),
        topicName: zod_1.z.string().max(128).optional(),
        questionType: zod_1.z.string().max(32).optional(),
        field: zod_1.z.enum(['stem', 'option', 'solution']).optional(),
    })
        .optional(),
});
//# sourceMappingURL=schemas.js.map