import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as http from 'http';

import { AiGatewayClient } from '../src/ai/ai-gateway.client';
import { AiGovernanceService } from '../src/ai/ai-governance.service';
import { AiReviewService, compareAnswersWithKey } from '../src/ai/ai-review.service';
import { AiAutonomyService } from '../src/ai/ai-autonomy.service';
import { PoliciesService } from '../src/policies/policies.service';
import { AuditService } from '../src/audit/audit.service';
import { AuthService } from '../src/auth/auth.service';
import { ReviewService } from '../src/review/review.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { CryptoService } from '../src/crypto/crypto.service';
import { LocalKeyProvider } from '../src/crypto/local-key-provider';
import { KEY_PROVIDER } from '../src/crypto/key-provider.interface';
import { ServerSigningProvider } from '../src/crypto/server-signing-provider';

// Import the real ai-gateway Express app for true HTTP end-to-end testing against MockProvider
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { createGatewayApp } = require('../../ai-gateway/src/server');

describe('AI Review & AI Question Generation Add-On (End-to-End & Invariants H1-H7, P1-P5)', () => {
  let gatewayServer: http.Server;
  let gatewayPort: number;
  const GATEWAY_TOKEN = 'e2e-test-gateway-token';

  let governance: AiGovernanceService;
  let aiReview: AiReviewService;
  let autonomy: AiAutonomyService;
  let policiesService: PoliciesService;
  let cryptoService: CryptoService;
  let signingProvider: ServerSigningProvider;

  const auditLogs: any[] = [];
  const exposureLogs: any[] = [];
  const approvalsStore: any[] = [];
  const retroSamples: any[] = [];

  // Pre-generate an Ed25519 keypair for ai-approver wrapped by LocalKeyProvider
  let aiApproverPubKeyB64: string;
  let aiApproverWrappedPriv: Buffer;
  let aiApproverKeyId: string;

  let activePolicy: any;
  let currentVersion: any;
  let currentProvider: any;
  let currentKillSwitchActive = false;
  let currentAutonomyAck: any;
  let currentReviewRecord: any;

  const mockPrisma: any = {
    user: {
      findUnique: jest.fn(async ({ where }: any) => {
        if (where.email === 'ai-service@system.examvault.local') {
          return { id: 'user-ai-service', role: 'AI_SERVICE', email: where.email };
        }
        if (where.email === 'ai-approver@system.examvault.local') {
          return {
            id: 'user-ai-approver',
            role: 'AI_APPROVER',
            email: where.email,
            signingKey: {
              publicKey: aiApproverPubKeyB64,
              wrappedPrivateKey: aiApproverWrappedPriv,
              keyId: aiApproverKeyId,
            },
          };
        }
        return null;
      }),
      findUniqueOrThrow: jest.fn(async ({ where }: any) => {
        if (where.id === 'admin-1' || where.id === 'admin-2') {
          return { id: where.id, role: 'ADMIN' };
        }
        if (where.id === 'user-ai-approver') {
          return {
            id: 'user-ai-approver',
            role: 'AI_APPROVER',
            signingKey: {
              publicKey: aiApproverPubKeyB64,
              wrappedPrivateKey: aiApproverWrappedPriv,
              keyId: aiApproverKeyId,
            },
          };
        }
        return { id: where.id, role: 'ADMIN' };
      }),
    },
    aiKillSwitch: {
      findFirst: jest.fn(async ({ where }: any) => {
        if (where?.isActive && currentKillSwitchActive) {
          return { id: 'ks-1', examId: null, isActive: true };
        }
        return null;
      }),
      findUnique: jest.fn(async () => null),
      findMany: jest.fn(async () => []),
    },
    aiProviderConfig: {
      findUnique: jest.fn(async () => currentProvider),
    },
    aiProviderDataPolicy: {
      create: jest.fn(async ({ data }: any) => ({ id: 'att-1', ...data })),
      findUnique: jest.fn(async ({ where }: any) => ({
        id: where.id,
        providerId: 'prov-hosted',
        attestedByFirstId: 'admin-1',
        attestedAt: null,
      })),
      update: jest.fn(async ({ data }: any) => ({ id: 'att-1', ...data })),
    },
    aiAutonomyAcknowledgement: {
      findFirst: jest.fn(async () => currentAutonomyAck),
      findUnique: jest.fn(async ({ where }: any) => ({
        id: where.id,
        policyId: activePolicy.id,
        acknowledgedByFirstId: 'admin-1',
      })),
      create: jest.fn(async ({ data }: any) => ({ id: 'ack-1', ...data })),
      update: jest.fn(async ({ data }: any) => ({ id: 'ack-1', ...data })),
    },
    aiExposureRecord: {
      create: jest.fn(async ({ data }: any) => {
        exposureLogs.push(data);
        return { id: crypto.randomUUID(), ...data };
      }),
    },
    aiReviewReport: {
      upsert: jest.fn(async ({ create }: any) => ({
        id: 'rep-1',
        ...create,
      })),
      findUnique: jest.fn(async () => null),
    },
    aiRetrospectiveSample: {
      create: jest.fn(async ({ data }: any) => {
        retroSamples.push(data);
        return { id: 'retro-1', ...data };
      }),
    },
    approvalPolicy: {
      findFirst: jest.fn(async () => activePolicy),
      findMany: jest.fn(async () => [activePolicy]),
      create: jest.fn(async ({ data }: any) => ({ id: 'pol-new', ...data })),
    },
    questionVersion: {
      findUnique: jest.fn(async () => currentVersion),
      findUniqueOrThrow: jest.fn(async () => currentVersion),
      update: jest.fn(async ({ data }: any) => {
        currentVersion = { ...currentVersion, ...data };
        return currentVersion;
      }),
    },
    approval: {
      create: jest.fn(async ({ data }: any) => {
        approvalsStore.push(data);
        return data;
      }),
    },
    review: {
      findFirst: jest.fn(async () => currentReviewRecord),
    },
  };

  beforeAll(async () => {
    const { app } = createGatewayApp({ token: GATEWAY_TOKEN });
    await new Promise<void>((resolve) => {
      gatewayServer = app.listen(0, '127.0.0.1', () => {
        const addr = gatewayServer.address() as any;
        gatewayPort = addr.port;
        resolve();
      });
    });

    process.env.AI_GATEWAY_URL = `http://127.0.0.1:${gatewayPort}`;
    process.env.AI_GATEWAY_TOKEN = GATEWAY_TOKEN;
    process.env.MASTER_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        AiGatewayClient,
        AiGovernanceService,
        AiReviewService,
        AiAutonomyService,
        PoliciesService,
        CryptoService,
        ServerSigningProvider,
        {
          provide: ConfigService,
          useValue: {
            get: (k: string, def?: any) => process.env[k] ?? def,
          },
        },
        { provide: KEY_PROVIDER, useClass: LocalKeyProvider },
        { provide: PrismaService, useValue: mockPrisma },
        {
          provide: AuditService,
          useValue: {
            log: jest.fn(async (entry: any) => {
              auditLogs.push(entry);
              return entry;
            }),
          },
        },
        {
          provide: AuthService,
          useValue: {
            verifyStepUpTotp: jest.fn(async () => true),
          },
        },
        {
          provide: ReviewService,
          useValue: {
            assignReviewers: jest.fn(async () => ({ assigned: true })),
          },
        },
      ],
    }).compile();

    governance = moduleRef.get(AiGovernanceService);
    aiReview = moduleRef.get(AiReviewService);
    autonomy = moduleRef.get(AiAutonomyService);
    policiesService = moduleRef.get(PoliciesService);
    cryptoService = moduleRef.get(CryptoService);
    signingProvider = moduleRef.get(ServerSigningProvider);

    const keyProv = moduleRef.get<LocalKeyProvider>(KEY_PROVIDER);
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
    aiApproverPubKeyB64 = (publicKey.export({ type: 'spki', format: 'der' }) as Buffer).toString('base64');
    aiApproverWrappedPriv = await keyProv.wrapKey(
      privateKey.export({ type: 'pkcs8', format: 'der' }) as Buffer,
    );
    aiApproverKeyId = keyProv.getKeyId();
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => gatewayServer.close(() => resolve()));
  });

  async function buildEncryptedVersion(stem: string, opts?: { isAiGenerated?: boolean; status?: string; dupFlag?: boolean }) {
    const qId = crypto.randomUUID();
    const aad = `${qId}:1`;
    const content = {
      type: 'MCQ_SINGLE',
      stem,
      options: [
        { label: 'A', text: 'Option A' },
        { label: 'B', text: 'Option B' },
      ],
      language: 'EN',
    };
    const answer = { type: 'MCQ_SINGLE', correct: 'A' };
    const encC = await cryptoService.encrypt(JSON.stringify(content), aad);
    const encA = await cryptoService.encrypt(JSON.stringify(answer), aad);

    return {
      id: crypto.randomUUID(),
      questionId: qId,
      versionNo: 1,
      status: opts?.status ?? 'SCREENING',
      contentCommitment: crypto.createHash('sha256').update(stem).digest('hex'),
      encryptedContent: encC.ciphertext,
      contentNonce: encC.nonce,
      contentTag: encC.tag,
      encryptedContentKey: encC.wrappedKey,
      encryptedAnswer: encA.ciphertext,
      answerNonce: encA.nonce,
      answerTag: encA.tag,
      encryptedAnswerKey: encA.wrappedKey,
      keyId: encC.keyId,
      originalityReport: opts?.dupFlag ? { id: 'orig-1', riskLevel: 'HIGH' } : { id: 'orig-1', riskLevel: 'NONE' },
      duplicateDisposition: null,
      question: {
        id: qId,
        subjectId: 'sub-1',
        type: 'MCQ_SINGLE',
        difficulty: 50,
        estimatedTime: 120,
        cognitiveLevel: 'APPLY',
        language: 'EN',
        isAiGenerated: opts?.isAiGenerated ?? false,
        subject: { id: 'sub-1', examId: 'exam-1', name: 'Physics' },
        topic: { id: 'top-1', name: 'Mechanics' },
      },
    };
  }

  beforeEach(() => {
    auditLogs.length = 0;
    exposureLogs.length = 0;
    approvalsStore.length = 0;
    retroSamples.length = 0;
    currentKillSwitchActive = false;
    currentReviewRecord = null;

    currentProvider = {
      id: 'prov-mock',
      providerType: 'MOCK',
      modelId: 'mock-reviewer-v1',
      modelVersion: '2026-11-30',
      isEnabled: true,
      dataPolicies: [],
    };

    activePolicy = {
      id: 'pol-1',
      version: 1,
      requiredReviewers: 0,
      aiReviewMode: 'AI_ONLY',
      aiProviderId: 'prov-mock',
      reviewModelId: null,
      aiChecks: ['ANSWER_CORRECTNESS', 'CLARITY_AMBIGUITY'],
      sendAnswerKeyToProvider: false,
      reviewerSeesAiReport: 'AFTER_BLIND_ANSWER',
      moderatorSignoffAiReviewed: 'ON_EXCEPTION',
      aiGeneratedHumanReviewers: 0,
      moderatorSignoffAiGenerated: 'ON_EXCEPTION',
      requireDistinctReviewModel: true,
      aiHighFlagAction: 'ROUTE_TO_MODERATOR',
      aiMediumFlagAction: 'SHOW_ONLY',
      aiRunCount: 3,
      aiSpreadToleranceDifficulty: 25,
      aiSpreadToleranceTimePercent: 30,
      aiFailureBehavior: 'HOLD',
      retrospectiveSampleRate: 100,
      autonomyAckExpiryDays: 90,
    };

    currentAutonomyAck = {
      id: 'ack-1',
      policyId: 'pol-1',
      acknowledgedByFirstId: 'admin-1',
      acknowledgedBySecondId: 'admin-2',
      expiresAt: new Date(Date.now() + 86400000),
      isRevoked: false,
    };
  });

  it('H1 + H2 + H6: Autonomously approves clean question with signed AI_AUTONOMOUS_APPROVAL & retrospective sample', async () => {
    currentVersion = await buildEncryptedVersion('Clean physics question about Newton laws');
    const outcome = await autonomy.routeQuestionVersion(currentVersion.id);

    expect(outcome.path).toBe('AI_AUTONOMOUS_APPROVAL');
    expect(outcome.finalStatus).toBe('APPROVED');
    expect(approvalsStore).toHaveLength(1);
    expect(approvalsStore[0].role).toBe('AI_AUTONOMOUS_APPROVAL');
    expect(approvalsStore[0].contentCommitment).toBe(currentVersion.contentCommitment);

    // Verify Ed25519 signature cryptographically
    const verified = await signingProvider.verifyApproval(
      {
        approvalId: approvalsStore[0].id,
        questionId: approvalsStore[0].questionId,
        versionNo: approvalsStore[0].versionNo,
        contentCommitment: approvalsStore[0].contentCommitment,
        decision: 'APPROVE',
        role: 'AI_AUTONOMOUS_APPROVAL',
        approverId: approvalsStore[0].approverId,
        reviewRound: 1,
        policyVersion: 1,
        timestamp: approvalsStore[0].timestamp,
      },
      approvalsStore[0].signature,
      aiApproverPubKeyB64,
    );
    expect(verified).toBe(true);
    expect(retroSamples).toHaveLength(1);
    expect(auditLogs.some((l) => l.action === 'AI_AUTONOMOUS_APPROVAL')).toBe(true);
  });

  it('H2 + H3: Our-own-code key comparison detects KEY_MISMATCH and routes to MODERATION', async () => {
    expect(compareAnswersWithKey('MCQ_SINGLE', 'A', { type: 'MCQ_SINGLE', correct: 'A' })).toBe(true);
    expect(compareAnswersWithKey('MCQ_MULTI', ['C', 'A'], { type: 'MCQ_MULTI', correct: ['A', 'C'] })).toBe(true);
    expect(compareAnswersWithKey('INTEGER', 42, { type: 'INTEGER', correct: 42 })).toBe(true);

    currentVersion = await buildEncryptedVersion('[TEST_KEY_MISMATCH] Question with wrong key');
    const outcome = await autonomy.routeQuestionVersion(currentVersion.id);

    expect(outcome.path).toBe('MODERATION');
    expect(outcome.reason).toBe('KEY_MISMATCH');
    expect(approvalsStore).toHaveLength(0);
  });

  it('H3: Unstable AI answers across runs route to MODERATION and never approve', async () => {
    currentVersion = await buildEncryptedVersion('[TEST_UNSTABLE] Question with unstable answer');
    const outcome = await autonomy.routeQuestionVersion(currentVersion.id);

    expect(outcome.path).toBe('MODERATION');
    expect(outcome.reason).toBe('UNSTABLE_ANSWER');
    expect(approvalsStore).toHaveLength(0);
  });

  it('H2: Duplicate flagged question ALWAYS requires human moderator disposition', async () => {
    currentVersion = await buildEncryptedVersion('Duplicate question', {
      status: 'DUPLICATE_FLAGGED',
      dupFlag: true,
    });
    const outcome = await autonomy.routeQuestionVersion(currentVersion.id);

    expect(outcome.path).toBe('MODERATION');
    expect(outcome.reason).toBe('DUPLICATE_FLAGGED_REQUIRES_HUMAN_MODERATOR');
    expect(approvalsStore).toHaveLength(0);
  });

  it('Distinct review model: blocks autonomous approval for AI-generated question if same model used', async () => {
    currentVersion = await buildEncryptedVersion('AI generated question', { isAiGenerated: true });
    const outcome = await autonomy.routeQuestionVersion(currentVersion.id, {
      generatingModelId: 'mock-reviewer-v1',
      reviewProviderId: 'prov-mock',
      reviewModelId: 'mock-reviewer-v1',
    });

    expect(outcome.path).toBe('MODERATION');
    expect(outcome.reason).toBe('NO_DISTINCT_REVIEW_MODEL');
    expect(approvalsStore).toHaveLength(0);
  });

  it('Fail-closed: Missing or expired autonomy acknowledgement blocks AI_AUTONOMOUS_APPROVAL', async () => {
    currentAutonomyAck = null;
    currentVersion = await buildEncryptedVersion('Clean question without ack');
    const outcome = await autonomy.routeQuestionVersion(currentVersion.id);

    expect(outcome.path).toBe('MODERATION');
    expect(outcome.reason).toBe('AUTONOMY_ACK_MISSING_OR_EXPIRED');
    expect(approvalsStore).toHaveLength(0);
  });

  it('H7: Kill switch immediately halts AI review (HOLD)', async () => {
    currentKillSwitchActive = true;
    currentVersion = await buildEncryptedVersion('Question during kill switch');
    const outcome = await autonomy.routeQuestionVersion(currentVersion.id);

    expect(outcome.path).toBe('HELD');
    expect(outcome.reason).toBe('KILL_SWITCH_ACTIVE');
    expect(approvalsStore).toHaveLength(0);
  });

  it('Section 3: Refuses HOSTED provider without unexpired two-admin data-handling attestation', async () => {
    currentProvider = {
      id: 'prov-hosted',
      providerType: 'HOSTED',
      baseUrl: 'https://ai-services.mietjmu.in/gateway/llm/chat',
      modelId: 'qwen3.5:9b',
      modelVersion: '2026-11-30',
      isEnabled: true,
      dataPolicies: [],
    };
    await expect(governance.toRuntimeConfig('prov-hosted')).rejects.toThrow(
      /HOSTED_PROVIDER_UNATTESTED/,
    );
  });

  it('Section 3: Enforces two-person rule on attestation and autonomy acknowledgement co-signing', async () => {
    await expect(governance.cosignAttestation('att-1', '123456', 'admin-1')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      governance.cosignAutonomyAcknowledgement('ack-1', '123456', 'admin-1'),
    ).rejects.toThrow(ForbiddenException);
  });

  it('Section 4.1: Rejects PROCEED_WITHOUT_AI when aiReviewMode is AI_ONLY', async () => {
    await expect(
      policiesService.proposePolicy(
        {
          requiredReviewers: 0,
          aiReviewMode: 'AI_ONLY',
          aiFailureBehavior: 'PROCEED_WITHOUT_AI',
        } as any,
        'admin-1',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('Section 4.1: Server-side AFTER_BLIND_ANSWER blocks AI report before blind answer is saved', async () => {
    currentVersion = await buildEncryptedVersion('Question for blind review');
    currentReviewRecord = null;
    await expect(
      aiReview.getDecryptedReportForReviewer(currentVersion.id, 'rev-1'),
    ).rejects.toThrow(/BLIND_ANSWER_REQUIRED/);
  });
});
