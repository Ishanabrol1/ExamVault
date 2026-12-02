import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuthService } from '../auth/auth.service';
import { KEY_PROVIDER, KeyProvider } from '../crypto/key-provider.interface';
import { AiGatewayClient, GatewayProviderConfig } from './ai-gateway.client';
import {
  AttestAiProviderInput,
  AutonomyAckInput,
  CreateAiProviderInput,
  ToggleKillSwitchInput,
} from '@examvault/shared';

const UNPINNED_ALIASES = new Set(['latest', 'auto', 'default', 'current', '*', 'main', 'edge']);

@Injectable()
export class AiGovernanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly auth: AuthService,
    private readonly gateway: AiGatewayClient,
    @Inject(KEY_PROVIDER) private readonly keyProvider: KeyProvider,
  ) {}

  /**
   * Ensure non-human system identities exist:
   * - ai-service (AI_SERVICE): authors AI-generated drafts, no login
   * - ai-approver (AI_APPROVER): holds dedicated Ed25519 signing key for AI_AUTONOMOUS_APPROVAL / POLICY_AUTO_APPROVAL
   */
  async ensureSystemIdentities() {
    let aiService = await this.prisma.user.findUnique({
      where: { email: 'ai-service@system.examvault.local' },
    });
    if (!aiService) {
      aiService = await this.prisma.user.create({
        data: {
          email: 'ai-service@system.examvault.local',
          name: 'AI Service Identity',
          passwordHash: '!SYSTEM_IDENTITY_NO_LOGIN!',
          role: 'AI_SERVICE' as any,
          mustSetupMfa: false,
          isActive: true,
        },
      });
    }

    let aiApprover = await this.prisma.user.findUnique({
      where: { email: 'ai-approver@system.examvault.local' },
      include: { signingKey: true },
    });
    if (!aiApprover) {
      aiApprover = await this.prisma.user.create({
        data: {
          email: 'ai-approver@system.examvault.local',
          name: 'AI Approver System Key',
          passwordHash: '!SYSTEM_IDENTITY_NO_LOGIN!',
          role: 'AI_APPROVER' as any,
          mustSetupMfa: false,
          isActive: true,
        },
        include: { signingKey: true },
      });
    }

    if (!aiApprover.signingKey) {
      const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
      const pubDer = publicKey.export({ type: 'spki', format: 'der' }) as Buffer;
      const privDer = privateKey.export({ type: 'pkcs8', format: 'der' }) as Buffer;
      const wrapped = await this.keyProvider.wrapKey(privDer);
      const keyId = this.keyProvider.getKeyId();

      await this.prisma.userSigningKey.create({
        data: {
          userId: aiApprover.id,
          publicKey: pubDer.toString('base64'),
          wrappedPrivateKey: wrapped,
          keyId,
        },
      });
      aiApprover = await this.prisma.user.findUniqueOrThrow({
        where: { id: aiApprover.id },
        include: { signingKey: true },
      });
    }

    return { aiService, aiApprover };
  }

  async assertAdminStepUpMfa(adminId: string, totpToken: string) {
    const admin = await this.prisma.user.findUniqueOrThrow({ where: { id: adminId } });
    if (admin.role !== 'ADMIN') {
      throw new ForbiddenException('Only ADMIN users may perform this operation');
    }
    const valid = await this.auth.verifyStepUpTotp(adminId, totpToken);
    if (!valid) {
      await this.audit.log({
        actorId: adminId,
        action: 'STEP_UP_MFA_FAILURE',
        targetType: 'ai_governance',
        metadata: { reason: 'invalid_totp' },
      });
      throw new ForbiddenException('Step-up MFA verification failed');
    }
    await this.audit.log({
      actorId: adminId,
      action: 'STEP_UP_MFA_SUCCESS',
      targetType: 'ai_governance',
    });
  }

  // ── Kill Switch (H7) ──────────────────────────────────────────────

  async isKillSwitchActive(examId?: string): Promise<boolean> {
    const globalSwitch = await this.prisma.aiKillSwitch.findFirst({
      where: { examId: null, isActive: true },
    });
    if (globalSwitch) return true;

    if (examId) {
      const examSwitch = await this.prisma.aiKillSwitch.findUnique({
        where: { examId },
      });
      if (examSwitch?.isActive) return true;
    }
    return false;
  }

  async getKillSwitchStatus() {
    return this.prisma.aiKillSwitch.findMany({
      orderBy: { toggledAt: 'desc' },
    });
  }

  async toggleKillSwitch(input: ToggleKillSwitchInput, adminId: string) {
    await this.assertAdminStepUpMfa(adminId, input.totpToken);

    const existing = await this.prisma.aiKillSwitch.findFirst({
      where: { examId: input.examId ?? null },
    });

    const record = existing
      ? await this.prisma.aiKillSwitch.update({
          where: { id: existing.id },
          data: {
            isActive: input.isActive,
            reason: input.reason,
            toggledById: adminId,
            toggledAt: new Date(),
          },
        })
      : await this.prisma.aiKillSwitch.create({
          data: {
            examId: input.examId ?? null,
            isActive: input.isActive,
            reason: input.reason,
            toggledById: adminId,
          },
        });

    if (!input.examId) {
      // Sync global kill switch to ai-gateway (best-effort; DB is authoritative)
      await this.gateway.setKillSwitch(input.isActive).catch(() => {});
    }

    await this.audit.log({
      actorId: adminId,
      action: 'AI_KILL_SWITCH_TOGGLED',
      targetType: 'ai_kill_switch',
      targetId: record.id,
      metadata: {
        examId: input.examId ?? 'GLOBAL',
        isActive: input.isActive,
        reason: input.reason,
      },
    });

    return record;
  }

  // ── Providers & Pinning ───────────────────────────────────────────

  private assertPinnedModel(modelId: string, modelVersion: string) {
    const ver = modelVersion.trim().toLowerCase();
    const id = modelId.trim().toLowerCase();
    if (!id || !ver || UNPINNED_ALIASES.has(ver) || id.endsWith(':latest')) {
      throw new BadRequestException(
        `Model must be explicitly pinned with modelId and modelVersion (refused: ${modelId}@${modelVersion})`,
      );
    }
  }

  async createProvider(input: CreateAiProviderInput, adminId: string) {
    const admin = await this.prisma.user.findUniqueOrThrow({ where: { id: adminId } });
    if (admin.role !== 'ADMIN') {
      throw new ForbiddenException('Only ADMIN users can configure AI providers');
    }

    this.assertPinnedModel(input.modelId, input.modelVersion);

    if (input.providerType !== 'MOCK' && !input.baseUrl) {
      throw new BadRequestException('baseUrl is required for LOCAL and HOSTED providers');
    }

    const provider = await this.prisma.aiProviderConfig.create({
      data: {
        name: input.name,
        providerType: input.providerType,
        baseUrl: input.baseUrl ?? null,
        modelId: input.modelId,
        modelVersion: input.modelVersion,
        apiKeyRef: input.apiKeyRef ?? null,
        createdById: adminId,
      },
    });

    await this.audit.log({
      actorId: adminId,
      action: 'AI_PROVIDER_CREATED',
      targetType: 'ai_provider_config',
      targetId: provider.id,
      metadata: {
        providerType: provider.providerType,
        modelId: provider.modelId,
        modelVersion: provider.modelVersion,
      },
    });

    return provider;
  }

  async listProviders() {
    return this.prisma.aiProviderConfig.findMany({
      include: {
        dataPolicies: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async toRuntimeConfig(providerId: string, overrideModelId?: string | null): Promise<GatewayProviderConfig> {
    const provider = await this.prisma.aiProviderConfig.findUnique({
      where: { id: providerId },
      include: {
        dataPolicies: {
          where: { isRevoked: false },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
    if (!provider || !provider.isEnabled) {
      throw new BadRequestException('AI provider is not found or disabled');
    }

    // Fail-closed: HOSTED provider requires an unexpired dual-admin attestation with both flags true
    // (unless explicitly provisioned via .env with AI_ENV_PROVIDER_ENABLED=true)
    const envTrusted =
      provider.providerType === 'HOSTED' &&
      process.env.AI_ENV_PROVIDER_ENABLED === 'true' &&
      provider.apiKeyRef === 'AI_HOSTED_API_KEY' &&
      Boolean(process.env.AI_HOSTED_API_KEY);

    if (provider.providerType === 'HOSTED' && !envTrusted) {
      const att = provider.dataPolicies[0];
      if (
        !att ||
        !att.attestedAt ||
        !att.noTrainingAttested ||
        !att.zeroRetentionAttested ||
        att.expiresAt < new Date()
      ) {
        throw new ForbiddenException(
          'HOSTED_PROVIDER_UNATTESTED: A HOSTED provider cannot be used without an unexpired two-admin data-handling attestation (no-training and zero-retention both true).',
        );
      }
    }

    const timeoutMs =
      provider.providerType === 'LOCAL'
        ? Number(process.env.AI_LOCAL_TIMEOUT_MS || '120000')
        : undefined;

    return {
      providerType: provider.providerType as 'MOCK' | 'LOCAL' | 'HOSTED',
      baseUrl: provider.baseUrl ?? undefined,
      modelId: overrideModelId || provider.modelId,
      modelVersion: provider.modelVersion,
      apiKeyRef: provider.apiKeyRef ?? undefined,
      ...(timeoutMs ? { timeoutMs } : {}),
    };
  }

  private getLocalEnvConfig() {
    const enabled = (process.env.AI_LOCAL_ENABLED || 'true').toLowerCase() !== 'false';
    const baseUrl = process.env.AI_LOCAL_BASE_URL?.trim();
    const modelId = process.env.AI_LOCAL_MODEL_ID?.trim();
    const modelVersion = (process.env.AI_LOCAL_MODEL_VERSION || '2026-12-01').trim();
    if (!enabled || !baseUrl || !modelId) return null;
    this.assertPinnedModel(modelId, modelVersion);
    return { baseUrl, modelId, modelVersion };
  }

  async resolveDefaultProviderId(adminId: string): Promise<string> {
    const localEnv = this.getLocalEnvConfig();
    if (localEnv) {
      const matchingLocal = await this.prisma.aiProviderConfig.findFirst({
        where: {
          isEnabled: true,
          providerType: 'LOCAL',
          baseUrl: localEnv.baseUrl,
          modelId: localEnv.modelId,
        },
        orderBy: { createdAt: 'desc' },
      });
      if (matchingLocal) return matchingLocal.id;

      const anyLocal = await this.prisma.aiProviderConfig.findFirst({
        where: { isEnabled: true, providerType: 'LOCAL' },
        orderBy: { createdAt: 'desc' },
      });
      if (anyLocal) return anyLocal.id;

      const createdLocal = await this.prisma.aiProviderConfig.create({
        data: {
          name: `Local Ollama (${localEnv.modelId})`,
          providerType: 'LOCAL',
          baseUrl: localEnv.baseUrl,
          modelId: localEnv.modelId,
          modelVersion: localEnv.modelVersion,
          createdById: adminId,
        },
      });
      return createdLocal.id;
    }

    const existing = await this.prisma.aiProviderConfig.findFirst({
      where: { isEnabled: true },
      orderBy: { createdAt: 'desc' },
    });
    if (existing) return existing.id;

    if (process.env.AI_HOSTED_BASE_URL && process.env.AI_HOSTED_MODEL_ID) {
      const created = await this.prisma.aiProviderConfig.create({
        data: {
          name: 'Env Hosted Provider',
          providerType: 'HOSTED',
          baseUrl: process.env.AI_HOSTED_BASE_URL,
          modelId: process.env.AI_HOSTED_MODEL_ID,
          modelVersion: process.env.AI_HOSTED_MODEL_VERSION || '2026-11-30',
          apiKeyRef: 'AI_HOSTED_API_KEY',
          createdById: adminId,
        },
      });
      return created.id;
    }

    const mock = await this.prisma.aiProviderConfig.create({
      data: {
        name: 'Default Mock Provider',
        providerType: 'MOCK',
        modelId: 'mock-deterministic-v1',
        modelVersion: '2026-11-30',
        createdById: adminId,
      },
    });
    return mock.id;
  }

  async testConnection(providerId: string, adminId: string) {
    if (await this.isKillSwitchActive()) {
      throw new ForbiddenException('AI kill switch is active');
    }
    const provider = await this.prisma.aiProviderConfig.findUnique({ where: { id: providerId } });
    if (!provider) throw new NotFoundException('Provider not found');

    const runtime: GatewayProviderConfig = {
      providerType: provider.providerType as any,
      baseUrl: provider.baseUrl ?? undefined,
      modelId: provider.modelId,
      modelVersion: provider.modelVersion,
      apiKeyRef: provider.apiKeyRef ?? undefined,
      ...(provider.providerType === 'LOCAL'
        ? { timeoutMs: Number(process.env.AI_LOCAL_TIMEOUT_MS || '120000') }
        : {}),
    };

    const result = await this.gateway.testConnection(runtime);
    await this.audit.log({
      actorId: adminId,
      action: 'AI_TEST_CONNECTION',
      targetType: 'ai_provider_config',
      targetId: providerId,
      metadata: { ok: result.ok, modelId: provider.modelId },
    });
    return result;
  }

  // ── Data-Handling Attestation (Section 3) ─────────────────────────

  async proposeAttestation(input: AttestAiProviderInput, adminId: string) {
    await this.assertAdminStepUpMfa(adminId, input.totpToken);

    const provider = await this.prisma.aiProviderConfig.findUnique({
      where: { id: input.providerId },
    });
    if (!provider) throw new NotFoundException('AI provider not found');

    const expiresAt = new Date(Date.now() + input.expiryDays * 86400000);
    const attestation = await this.prisma.aiProviderDataPolicy.create({
      data: {
        providerId: input.providerId,
        providerType: provider.providerType,
        dataLocationNote: input.dataLocationNote,
        retentionTermsReference: input.retentionTermsReference,
        retentionTermsLink: input.retentionTermsLink ?? null,
        noTrainingAttested: input.noTrainingAttested,
        zeroRetentionAttested: input.zeroRetentionAttested,
        attestedByFirstId: adminId,
        expiresAt,
      },
    });

    return attestation;
  }

  async cosignAttestation(attestationId: string, totpToken: string, adminId: string) {
    await this.assertAdminStepUpMfa(adminId, totpToken);

    const att = await this.prisma.aiProviderDataPolicy.findUnique({
      where: { id: attestationId },
    });
    if (!att) throw new NotFoundException('Attestation not found');
    if (att.attestedByFirstId === adminId) {
      throw new ForbiddenException(
        'Two-person rule: A different ADMIN user must co-sign the provider data-handling attestation.',
      );
    }
    if (att.attestedAt) {
      throw new BadRequestException('Attestation is already co-signed');
    }

    const updated = await this.prisma.aiProviderDataPolicy.update({
      where: { id: attestationId },
      data: {
        attestedBySecondId: adminId,
        secondSignedAt: new Date(),
        attestedAt: new Date(),
      },
    });

    await this.audit.log({
      actorId: adminId,
      action: 'AI_PROVIDER_ATTESTED',
      targetType: 'ai_provider_data_policy',
      targetId: updated.id,
      metadata: {
        providerId: updated.providerId,
        noTrainingAttested: updated.noTrainingAttested,
        zeroRetentionAttested: updated.zeroRetentionAttested,
        expiresAt: updated.expiresAt.toISOString(),
      },
    });

    return updated;
  }

  // ── Autonomy Acknowledgements (Two-Admin, Expiring) ───────────────

  async proposeAutonomyAcknowledgement(input: AutonomyAckInput, adminId: string) {
    await this.assertAdminStepUpMfa(adminId, input.totpToken);
    const policy = await this.prisma.approvalPolicy.findUnique({ where: { id: input.policyId } });
    if (!policy) throw new NotFoundException('Policy not found');

    const expiryDays = policy.autonomyAckExpiryDays || 90;
    const expiresAt = new Date(Date.now() + expiryDays * 86400000);

    return this.prisma.aiAutonomyAcknowledgement.create({
      data: {
        examId: input.examId ?? policy.examId ?? null,
        policyId: policy.id,
        acknowledgedByFirstId: adminId,
        expiresAt,
      },
    });
  }

  async cosignAutonomyAcknowledgement(ackId: string, totpToken: string, adminId: string) {
    await this.assertAdminStepUpMfa(adminId, totpToken);
    const ack = await this.prisma.aiAutonomyAcknowledgement.findUnique({ where: { id: ackId } });
    if (!ack) throw new NotFoundException('Acknowledgement not found');
    if (ack.acknowledgedByFirstId === adminId) {
      throw new ForbiddenException(
        'Two-person rule: A different ADMIN user must co-sign the autonomy acknowledgement.',
      );
    }

    const updated = await this.prisma.aiAutonomyAcknowledgement.update({
      where: { id: ackId },
      data: {
        acknowledgedBySecondId: adminId,
        secondSignedAt: new Date(),
      },
    });

    await this.audit.log({
      actorId: adminId,
      action: 'AI_AUTONOMY_ACKNOWLEDGED',
      targetType: 'ai_autonomy_acknowledgement',
      targetId: updated.id,
      metadata: {
        policyId: updated.policyId,
        expiresAt: updated.expiresAt.toISOString(),
      },
    });

    return updated;
  }

  async findValidAutonomyAcknowledgement(policyId: string) {
    return this.prisma.aiAutonomyAcknowledgement.findFirst({
      where: {
        policyId,
        isRevoked: false,
        acknowledgedBySecondId: { not: null },
        expiresAt: { gt: new Date() },
      },
      orderBy: { secondSignedAt: 'desc' },
    });
  }

  // ── Exposure Reports (P4) ─────────────────────────────────────────

  async recordExposure(params: {
    questionVersionId: string;
    providerId?: string;
    providerType: string;
    modelId: string;
    operation: string;
  }) {
    const rec = await this.prisma.aiExposureRecord.create({
      data: {
        questionVersionId: params.questionVersionId,
        providerId: params.providerId ?? null,
        providerType: params.providerType,
        modelId: params.modelId,
        operation: params.operation,
      },
    });

    if (params.providerType === 'HOSTED') {
      await this.audit.log({
        action: 'AI_EXPOSURE_RECORDED',
        targetType: 'question_version',
        targetId: params.questionVersionId,
        metadata: {
          providerType: params.providerType,
          modelId: params.modelId,
          operation: params.operation,
        },
      });
    }
    return rec;
  }

  async getExposureSummary() {
    const grouped = await this.prisma.aiExposureRecord.groupBy({
      by: ['providerType', 'modelId', 'operation'],
      _count: { id: true },
    });
    return grouped.map((g) => ({
      providerType: g.providerType,
      modelId: g.modelId,
      operation: g.operation,
      count: g._count.id,
    }));
  }
}
