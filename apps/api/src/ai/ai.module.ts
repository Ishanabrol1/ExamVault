import { Module, forwardRef } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiGatewayClient } from './ai-gateway.client';
import { AiGovernanceService } from './ai-governance.service';
import { AiReviewService } from './ai-review.service';
import { AiAutonomyService } from './ai-autonomy.service';
import { AiGenerationService } from './ai-generation.service';
import { AiAuthorAssistService } from './ai-author-assist.service';
import { CryptoModule } from '../crypto/crypto.module';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { PoliciesModule } from '../policies/policies.module';
import { ReviewModule } from '../review/review.module';
import { OriginalityModule } from '../originality/originality.module';
import { ServerSigningProvider } from '../crypto/server-signing-provider';

@Module({
  imports: [
    CryptoModule,
    AuditModule,
    AuthModule,
    PoliciesModule,
    forwardRef(() => ReviewModule),
    forwardRef(() => OriginalityModule),
  ],
  controllers: [AiController],
  providers: [
    AiGatewayClient,
    AiGovernanceService,
    AiReviewService,
    AiAutonomyService,
    AiGenerationService,
    AiAuthorAssistService,
    ServerSigningProvider,
  ],
  exports: [
    AiGatewayClient,
    AiGovernanceService,
    AiReviewService,
    AiAutonomyService,
    AiGenerationService,
    AiAuthorAssistService,
  ],
})
export class AiModule {}
