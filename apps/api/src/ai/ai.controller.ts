import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { Roles } from '../auth/auth.guard';
import { AiGatewayClient } from './ai-gateway.client';
import { AiGovernanceService } from './ai-governance.service';
import { AiReviewService } from './ai-review.service';
import { AiGenerationService } from './ai-generation.service';
import { AiAuthorAssistService } from './ai-author-assist.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  AiAuthorAssistSchema,
  AttestAiProviderSchema,
  AutonomyAckSchema,
  CreateAiGenerationBatchSchema,
  CreateAiProviderSchema,
  ToggleKillSwitchSchema,
} from '@examvault/shared';

@ApiTags('AI')
@Controller('ai')
export class AiController {
  constructor(
    private readonly gateway: AiGatewayClient,
    private readonly governance: AiGovernanceService,
    private readonly aiReview: AiReviewService,
    private readonly generation: AiGenerationService,
    private readonly authorAssist: AiAuthorAssistService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('health')
  @Roles('ADMIN', 'MODERATOR', 'AUDITOR')
  @ApiOperation({ summary: 'Get AI gateway and kill-switch status (counts/statuses only)' })
  async health() {
    const [gw, killSwitches] = await Promise.all([
      this.gateway.health(),
      this.governance.getKillSwitchStatus(),
    ]);
    const localOllama = {
      enabled: (process.env.AI_LOCAL_ENABLED || 'true').toLowerCase() !== 'false',
      baseUrl: process.env.AI_LOCAL_BASE_URL || 'http://localhost:11434',
      modelId: process.env.AI_LOCAL_MODEL_ID || 'qwen2.5:3b',
      modelVersion: process.env.AI_LOCAL_MODEL_VERSION || '2026-12-01',
    };
    return { success: true, data: { gateway: gw, killSwitches, localOllama } };
  }

  @Post('kill-switch')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Toggle global or exam AI kill switch (ADMIN + step-up MFA)' })
  async toggleKillSwitch(@Body() body: any, @Req() req: Request) {
    const parsed = ToggleKillSwitchSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues);
    const data = await this.governance.toggleKillSwitch(parsed.data, req.userId!);
    return { success: true, data };
  }

  @Get('providers')
  @Roles('ADMIN', 'AUDITOR')
  @ApiOperation({ summary: 'List configured AI providers and attestation statuses (no secrets)' })
  async listProviders() {
    const providers = await this.governance.listProviders();
    return { success: true, data: providers };
  }

  @Post('providers')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Register a pinned AI provider (ADMIN only)' })
  async createProvider(@Body() body: any, @Req() req: Request) {
    const parsed = CreateAiProviderSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues);
    const data = await this.governance.createProvider(parsed.data, req.userId!);
    return { success: true, data };
  }

  @Post('test-connection')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Test the default/.env AI provider using a SYNTHETIC question only' })
  async testDefaultConnection(@Req() req: Request) {
    const providerId = await this.governance.resolveDefaultProviderId(req.userId!);
    const data = await this.governance.testConnection(providerId, req.userId!);
    return { success: true, data };
  }

  @Post('providers/:id/test-connection')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Test AI provider connection using a SYNTHETIC question only' })
  async testConnection(@Param('id') id: string, @Req() req: Request) {
    const data = await this.governance.testConnection(id, req.userId!);
    return { success: true, data };
  }

  @Post('attestations')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Propose provider data-handling attestation (ADMIN + step-up MFA)' })
  async proposeAttestation(@Body() body: any, @Req() req: Request) {
    const parsed = AttestAiProviderSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues);
    const data = await this.governance.proposeAttestation(parsed.data, req.userId!);
    return { success: true, data };
  }

  @Post('attestations/:id/cosign')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Co-sign provider data-handling attestation (second ADMIN + step-up MFA)' })
  async cosignAttestation(
    @Param('id') id: string,
    @Body('totpToken') totpToken: string,
    @Req() req: Request,
  ) {
    if (!totpToken || !/^\d{6}$/.test(totpToken)) {
      throw new BadRequestException('Valid 6-digit totpToken is required');
    }
    const data = await this.governance.cosignAttestation(id, totpToken, req.userId!);
    return { success: true, data };
  }

  @Post('autonomy-ack')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Propose AI autonomy acknowledgement (ADMIN + step-up MFA)' })
  async proposeAutonomyAck(@Body() body: any, @Req() req: Request) {
    const parsed = AutonomyAckSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues);
    const data = await this.governance.proposeAutonomyAcknowledgement(parsed.data, req.userId!);
    return { success: true, data };
  }

  @Post('autonomy-ack/:id/cosign')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Co-sign AI autonomy acknowledgement (second ADMIN + step-up MFA)' })
  async cosignAutonomyAck(
    @Param('id') id: string,
    @Body('totpToken') totpToken: string,
    @Req() req: Request,
  ) {
    if (!totpToken || !/^\d{6}$/.test(totpToken)) {
      throw new BadRequestException('Valid 6-digit totpToken is required');
    }
    const data = await this.governance.cosignAutonomyAcknowledgement(id, totpToken, req.userId!);
    return { success: true, data };
  }

  @Get('autonomy-ack')
  @Roles('ADMIN', 'AUDITOR')
  @ApiOperation({ summary: 'List AI autonomy acknowledgements' })
  async listAutonomyAcks() {
    const data = await this.prisma.aiAutonomyAcknowledgement.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return { success: true, data };
  }

  @Get('batches')
  @Roles('ADMIN', 'AUDITOR')
  @ApiOperation({ summary: 'List AI generation batches (counts and statuses ONLY — H5)' })
  async listBatches() {
    const data = await this.generation.listBatches();
    return { success: true, data };
  }

  @Post('batches')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Launch AI question generation batch (returns counts/statuses ONLY — H5)' })
  async createBatch(@Body() body: any, @Req() req: Request) {
    const parsed = CreateAiGenerationBatchSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues);
    const data = await this.generation.createAndRunBatch(parsed.data, req.userId!);
    return { success: true, data };
  }

  @Get('exposure')
  @Roles('ADMIN', 'AUDITOR')
  @ApiOperation({ summary: 'Get AI provider content exposure summary counts (P4)' })
  async exposureSummary() {
    const data = await this.governance.getExposureSummary();
    return { success: true, data };
  }

  @Get('submitted-questions')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({
    summary: 'List submitted human-authored question metadata ONLY (no stem/options/answer — H5)',
  })
  async listSubmittedQuestions(
    @Query('subjectId') subjectId?: string,
    @Query('topicId') topicId?: string,
    @Query('onlyWithoutAiReport') onlyWithoutAiReport?: string,
    @Query('limit') limit?: string,
  ) {
    const data = await this.aiReview.listSubmittedQuestionMetadata({
      subjectId: subjectId || undefined,
      topicId: topicId || undefined,
      onlyWithoutAiReport: onlyWithoutAiReport === 'true',
      limit: limit ? Number(limit) : undefined,
    });
    return { success: true, data };
  }

  @Post('review/:versionId')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Run local Ollama AI review on a submitted question version (status/flags only)' })
  async reviewQuestionVersion(@Param('versionId') versionId: string, @Req() req: Request) {
    const providerId = await this.governance.resolveDefaultProviderId(req.userId!);
    const saved = await this.aiReview.runAiReview(versionId, { overrideProviderId: providerId });
    return {
      success: true,
      data: {
        questionVersionId: saved.questionVersionId,
        modelId: saved.modelId,
        modelVersion: saved.modelVersion,
        hasHighFlag: saved.hasHighFlag,
        hasMediumFlag: saved.hasMediumFlag,
        keyMismatch: saved.keyMismatch,
        unstableAnswers: saved.unstableAnswers,
        spreadExceeded: saved.spreadExceeded,
        status: saved.status,
      },
    };
  }

  @Post('review-submitted')
  @Roles('ADMIN', 'MODERATOR')
  @ApiOperation({ summary: 'Run local Ollama AI review on pending already-submitted questions (counts/statuses only)' })
  async reviewPendingSubmitted(@Body() body: { limit?: number }, @Req() req: Request) {
    const data = await this.aiReview.reviewPendingSubmittedQuestions(body?.limit ?? 5, req.userId!);
    return { success: true, data };
  }

  @Get('reports/:versionId/reviewer')
  @Roles('REVIEWER')
  @ApiOperation({ summary: 'Get AI report for reviewer (enforces AFTER_BLIND_ANSWER / HIDDEN on server)' })
  async getReportForReviewer(@Param('versionId') versionId: string, @Req() req: Request) {
    const data = await this.aiReview.getDecryptedReportForReviewer(versionId, req.userId!);
    return { success: true, data };
  }

  @Get('reports/:versionId/moderator')
  @Roles('MODERATOR')
  @ApiOperation({ summary: 'Get AI report for moderator (ADMIN excluded — H5)' })
  async getReportForModerator(@Param('versionId') versionId: string) {
    const data = await this.aiReview.getDecryptedReportForModerator(versionId);
    return { success: true, data };
  }

  @Post('author-assist')
  @Roles('EXAMINER', 'ADMIN', 'MODERATOR', 'REVIEWER')
  @ApiOperation({ summary: 'AI Question Authoring Assist: convert plain text / symbol names to LaTeX' })
  async assistAuthoring(@Body() body: any) {
    const parsed = AiAuthorAssistSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.issues);
    const data = await this.authorAssist.assist(parsed.data);
    return { success: true, data };
  }

  @Get('retrospective-samples')
  @Roles('MODERATOR', 'REVIEWER', 'AUDITOR')
  @ApiOperation({ summary: 'List retrospective AI approval samples (section 5.6)' })
  async listRetrospectiveSamples() {
    const data = await this.prisma.aiRetrospectiveSample.findMany({
      orderBy: { sampledAt: 'desc' },
      take: 50,
    });
    return { success: true, data };
  }
}
