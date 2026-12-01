import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PoliciesService } from '../policies/policies.service';
import { ServerSigningProvider } from '../crypto/server-signing-provider';
import { ReviewService } from '../review/review.service';
import { AiGovernanceService } from './ai-governance.service';
import { AiReviewService } from './ai-review.service';

export interface RoutingOutcome {
  versionId: string;
  finalStatus: string;
  path:
    | 'HUMAN_REVIEW'
    | 'MODERATION'
    | 'AI_AUTONOMOUS_APPROVAL'
    | 'POLICY_AUTO_APPROVAL'
    | 'RETURNED_TO_AUTHOR'
    | 'REJECTED'
    | 'HELD';
  reason?: string;
  approvalId?: string;
}

@Injectable()
export class AiAutonomyService {
  private readonly logger = new Logger(AiAutonomyService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly policies: PoliciesService,
    private readonly signingProvider: ServerSigningProvider,
    private readonly reviewService: ReviewService,
    private readonly governance: AiGovernanceService,
    private readonly aiReview: AiReviewService,
  ) {}

  /**
   * Signs an approval record in `approvals` using the dedicated `ai-approver` Ed25519 system key.
   * Accessible ONLY through this routing/autonomy service (section 2, H1, H4).
   */
  private async createSystemApproval(params: {
    questionId: string;
    versionNo: number;
    contentCommitment: string;
    role: 'AI_AUTONOMOUS_APPROVAL' | 'POLICY_AUTO_APPROVAL';
    policyVersion: number;
    reviewRound?: number;
  }) {
    const { aiApprover } = await this.governance.ensureSystemIdentities();
    if (!aiApprover.signingKey) {
      throw new ForbiddenException('ai-approver signing key is not initialized');
    }

    const approvalId = crypto.randomUUID();
    const timestamp = new Date();
    const signature = await this.signingProvider.signApproval(
      {
        approvalId,
        questionId: params.questionId,
        versionNo: params.versionNo,
        contentCommitment: params.contentCommitment,
        decision: 'APPROVE',
        role: params.role,
        approverId: aiApprover.id,
        reviewRound: params.reviewRound ?? 1,
        policyVersion: params.policyVersion,
        timestamp,
      },
      Buffer.from(aiApprover.signingKey.wrappedPrivateKey),
      aiApprover.signingKey.keyId,
    );

    return this.prisma.approval.create({
      data: {
        id: approvalId,
        questionId: params.questionId,
        versionNo: params.versionNo,
        contentCommitment: params.contentCommitment,
        decision: 'APPROVE',
        role: params.role,
        approverId: aiApprover.id,
        reviewRound: params.reviewRound ?? 1,
        policyVersion: params.policyVersion,
        timestamp,
        signature,
      },
    });
  }

  /**
   * Main routing function after server-side originality screening & AI review (H1-H3, H6, H7).
   */
  async routeQuestionVersion(
    versionId: string,
    context?: {
      generatingModelId?: string;
      reviewProviderId?: string;
      reviewModelId?: string;
    },
  ): Promise<RoutingOutcome> {
    const version = await this.prisma.questionVersion.findUniqueOrThrow({
      where: { id: versionId },
      include: {
        question: { include: { subject: true } },
        originalityReport: true,
        duplicateDisposition: true,
      },
    });

    const examId = version.question.subject.examId;
    const isAiGenerated = version.question.isAiGenerated;
    const policy = await this.policies.getActivePolicy(
      version.question.subjectId,
      examId,
      version.question.type,
    );

    if (!policy) {
      throw new ForbiddenException('No active policy found for routing');
    }

    // H2: Duplicate flag ALWAYS requires a human moderator disposition
    if (version.status === 'DUPLICATE_FLAGGED' && !version.duplicateDisposition) {
      return {
        versionId,
        finalStatus: 'DUPLICATE_FLAGGED',
        path: 'MODERATION',
        reason: 'DUPLICATE_FLAGGED_REQUIRES_HUMAN_MODERATOR',
      };
    }

    // H2: Mechanical originality report must exist
    if (!version.originalityReport) {
      await this.prisma.questionVersion.update({
        where: { id: versionId },
        data: { status: 'MODERATION', aiReviewStatus: 'HELD' },
      });
      return {
        versionId,
        finalStatus: 'MODERATION',
        path: 'MODERATION',
        reason: 'MISSING_ORIGINALITY_REPORT',
      };
    }

    const aiMode = isAiGenerated ? 'AI_GENERATED' : policy.aiReviewMode;

    // HUMAN_ONLY for human-authored questions: unchanged existing flow
    if (!isAiGenerated && aiMode === 'HUMAN_ONLY') {
      await this.prisma.questionVersion.update({
        where: { id: versionId },
        data: { status: 'READY_FOR_REVIEW' },
      });
      await this.reviewService.assignReviewers(versionId);
      return { versionId, finalStatus: 'READY_FOR_REVIEW', path: 'HUMAN_REVIEW' };
    }

    // H7: Kill switch disables all AI immediately
    if (await this.governance.isKillSwitchActive(examId)) {
      return this.handleAiFailureOrKillSwitch(versionId, isAiGenerated, policy, 'KILL_SWITCH_ACTIVE');
    }

    // Run AI Review (with failure handling per policy.aiFailureBehavior)
    let report: any;
    try {
      report = await this.aiReview.runAiReview(versionId, {
        overrideProviderId: context?.reviewProviderId,
        overrideModelId: context?.reviewModelId,
      });
    } catch (err: any) {
      return this.handleAiFailureOrKillSwitch(
        versionId,
        isAiGenerated,
        policy,
        err?.code || 'AI_FAILURE',
      );
    }

    // H3: Check HIGH flags, key mismatch, unstable answers
    if (report.hasHighFlag || report.keyMismatch || report.unstableAnswers) {
      const action = policy.aiHighFlagAction || 'ROUTE_TO_MODERATOR';
      if (action === 'AUTO_REJECT') {
        await this.prisma.questionVersion.update({
          where: { id: versionId },
          data: { status: 'REJECTED' },
        });
        return {
          versionId,
          finalStatus: 'REJECTED',
          path: 'REJECTED',
          reason: 'AI_HIGH_FLAG_AUTO_REJECT',
        };
      }
      if (action === 'RETURN_TO_AUTHOR') {
        const nextStatus = isAiGenerated ? 'REJECTED' : 'CHANGES_REQUESTED';
        await this.prisma.questionVersion.update({
          where: { id: versionId },
          data: { status: nextStatus },
        });
        return {
          versionId,
          finalStatus: nextStatus,
          path: isAiGenerated ? 'REJECTED' : 'RETURNED_TO_AUTHOR',
          reason: 'AI_HIGH_FLAG_RETURNED',
        };
      }
      // Default: ROUTE_TO_MODERATOR
      await this.prisma.questionVersion.update({
        where: { id: versionId },
        data: { status: 'MODERATION' },
      });
      return {
        versionId,
        finalStatus: 'MODERATION',
        path: 'MODERATION',
        reason: report.unstableAnswers
          ? 'UNSTABLE_ANSWER'
          : report.keyMismatch
            ? 'KEY_MISMATCH'
            : 'AI_HIGH_FLAG',
      };
    }

    // Medium flag routing
    if (report.hasMediumFlag && policy.aiMediumFlagAction === 'ROUTE_TO_MODERATOR') {
      await this.prisma.questionVersion.update({
        where: { id: versionId },
        data: { status: 'MODERATION' },
      });
      return {
        versionId,
        finalStatus: 'MODERATION',
        path: 'MODERATION',
        reason: report.spreadExceeded ? 'AI_SPREAD' : 'AI_MEDIUM_FLAG',
      };
    }

    // Determine whether human reviewers are required
    const humanReviewersNeeded = isAiGenerated
      ? policy.aiGeneratedHumanReviewers
      : policy.aiReviewMode === 'AI_ONLY'
        ? 0
        : policy.requiredReviewers;

    if (humanReviewersNeeded > 0) {
      await this.prisma.questionVersion.update({
        where: { id: versionId },
        data: { status: 'READY_FOR_REVIEW' },
      });
      await this.reviewService.assignReviewers(versionId);
      return { versionId, finalStatus: 'READY_FOR_REVIEW', path: 'HUMAN_REVIEW' };
    }

    // Zero human reviewers -> check autonomous path eligibility
    // 1. Distinct review model check for AI-generated questions
    if (
      isAiGenerated &&
      policy.requireDistinctReviewModel &&
      (!context?.generatingModelId || context.generatingModelId === report.modelId)
    ) {
      await this.prisma.questionVersion.update({
        where: { id: versionId },
        data: { status: 'MODERATION' },
      });
      return {
        versionId,
        finalStatus: 'MODERATION',
        path: 'MODERATION',
        reason: 'NO_DISTINCT_REVIEW_MODEL',
      };
    }

    // 2. Spread tolerance check when no human reviewers
    if (report.spreadExceeded) {
      await this.prisma.questionVersion.update({
        where: { id: versionId },
        data: { status: 'MODERATION' },
      });
      return {
        versionId,
        finalStatus: 'MODERATION',
        path: 'MODERATION',
        reason: 'AI_SPREAD',
      };
    }

    // 3. Moderator signoff ALWAYS vs ON_EXCEPTION
    const modSignoff = isAiGenerated
      ? policy.moderatorSignoffAiGenerated
      : policy.moderatorSignoffAiReviewed;
    if (modSignoff === 'ALWAYS') {
      await this.prisma.questionVersion.update({
        where: { id: versionId },
        data: { status: 'MODERATION' },
      });
      return {
        versionId,
        finalStatus: 'MODERATION',
        path: 'MODERATION',
        reason: 'MODERATOR_SIGNOFF_ALWAYS',
      };
    }

    // 4. Unexpired dual-admin autonomy acknowledgement required (fail closed)
    const ack = await this.governance.findValidAutonomyAcknowledgement(policy.id);
    if (!ack) {
      await this.prisma.questionVersion.update({
        where: { id: versionId },
        data: { status: 'MODERATION' },
      });
      return {
        versionId,
        finalStatus: 'MODERATION',
        path: 'MODERATION',
        reason: 'AUTONOMY_ACK_MISSING_OR_EXPIRED',
      };
    }

    // 5. All H1-H3 checks passed -> Sign AI_AUTONOMOUS_APPROVAL
    const approval = await this.createSystemApproval({
      questionId: version.questionId,
      versionNo: version.versionNo,
      contentCommitment: version.contentCommitment,
      role: 'AI_AUTONOMOUS_APPROVAL',
      policyVersion: policy.version,
    });

    await this.prisma.questionVersion.update({
      where: { id: versionId },
      data: {
        status: 'APPROVED',
        aiAutonomousApproved: true,
        finalDifficulty: report.aiEstimatedDifficulty ?? version.question.difficulty,
        finalTimeSeconds: report.aiEstimatedTimeSeconds ?? version.question.estimatedTime,
        difficultySource: 'AI_MEDIAN',
        difficultyDerivationMethod: `AI_MEDIAN_${report.runCount}_RUNS`,
      },
    });

    await this.audit.log({
      action: 'AI_AUTONOMOUS_APPROVAL',
      targetType: 'question_version',
      targetId: versionId,
      metadata: {
        approvalId: approval.id,
        modelId: report.modelId,
        modelVersion: report.modelVersion,
        promptTemplateVersion: report.promptTemplateVersion,
        policyId: policy.id,
        policyVersion: policy.version,
        acknowledgementId: ack.id,
        contentCommitment: version.contentCommitment,
      },
    });

    // 6. Retrospective sampling (section 5.6)
    const sampleRate = Number(policy.retrospectiveSampleRate ?? 10);
    if (sampleRate > 0 && Math.random() * 100 < sampleRate) {
      await this.prisma.aiRetrospectiveSample.create({
        data: {
          questionVersionId: versionId,
          status: 'PENDING',
        },
      });
      await this.audit.log({
        action: 'AI_RETROSPECTIVE_SAMPLED',
        targetType: 'question_version',
        targetId: versionId,
        metadata: { sampleRate },
      });
    }

    return {
      versionId,
      finalStatus: 'APPROVED',
      path: 'AI_AUTONOMOUS_APPROVAL',
      approvalId: approval.id,
    };
  }

  private async handleAiFailureOrKillSwitch(
    versionId: string,
    isAiGenerated: boolean,
    policy: any,
    reason: string,
  ): Promise<RoutingOutcome> {
    const behavior = policy.aiFailureBehavior || 'HOLD';

    if (behavior === 'PROCEED_WITHOUT_AI') {
      if (isAiGenerated || policy.aiReviewMode !== 'AI_THEN_HUMAN') {
        // Fail closed (section 4.1): PROCEED_WITHOUT_AI is invalid outside AI_THEN_HUMAN
        await this.prisma.questionVersion.update({
          where: { id: versionId },
          data: { status: 'MODERATION', aiReviewStatus: 'FAILED' },
        });
        return { versionId, finalStatus: 'MODERATION', path: 'MODERATION', reason };
      }
      await this.prisma.questionVersion.update({
        where: { id: versionId },
        data: { status: 'READY_FOR_REVIEW', aiSkipped: true, aiReviewStatus: 'SKIPPED' },
      });
      await this.reviewService.assignReviewers(versionId);
      return {
        versionId,
        finalStatus: 'READY_FOR_REVIEW',
        path: 'HUMAN_REVIEW',
        reason: 'AI_SKIPPED',
      };
    }

    if (behavior === 'FALLBACK_TO_HUMAN') {
      await this.prisma.questionVersion.update({
        where: { id: versionId },
        data: { status: 'READY_FOR_REVIEW', aiReviewStatus: 'FAILED' },
      });
      await this.reviewService.assignReviewers(versionId);
      return {
        versionId,
        finalStatus: 'READY_FOR_REVIEW',
        path: 'HUMAN_REVIEW',
        reason: `FALLBACK_TO_HUMAN:${reason}`,
      };
    }

    // Default: HOLD
    await this.prisma.questionVersion.update({
      where: { id: versionId },
      data: { aiReviewStatus: 'HELD' },
    });
    return {
      versionId,
      finalStatus: 'SCREENING',
      path: 'HELD',
      reason,
    };
  }

  /**
   * Records a POLICY_AUTO_APPROVAL signed by `ai-approver` when human reviewers approve
   * and moderator signoff is ON_EXCEPTION with zero exceptions.
   */
  async signPolicyAutoApproval(versionId: string): Promise<RoutingOutcome> {
    const version = await this.prisma.questionVersion.findUniqueOrThrow({
      where: { id: versionId },
      include: { question: { include: { subject: true } } },
    });
    const policy = await this.policies.getActivePolicy(
      version.question.subjectId,
      version.question.subject.examId,
      version.question.type,
    );
    if (!policy) throw new ForbiddenException('No active policy found');

    const approval = await this.createSystemApproval({
      questionId: version.questionId,
      versionNo: version.versionNo,
      contentCommitment: version.contentCommitment,
      role: 'POLICY_AUTO_APPROVAL',
      policyVersion: policy.version,
    });

    await this.prisma.questionVersion.update({
      where: { id: versionId },
      data: { status: 'APPROVED' },
    });

    await this.audit.log({
      action: 'POLICY_AUTO_APPROVAL',
      targetType: 'question_version',
      targetId: versionId,
      metadata: {
        approvalId: approval.id,
        policyId: policy.id,
        policyVersion: policy.version,
        contentCommitment: version.contentCommitment,
      },
    });

    return {
      versionId,
      finalStatus: 'APPROVED',
      path: 'POLICY_AUTO_APPROVAL',
      approvalId: approval.id,
    };
  }
}
