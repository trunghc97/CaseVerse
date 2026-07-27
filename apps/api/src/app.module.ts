import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { CasesController } from "./presentation/cases.controller";
import { HealthController } from "./presentation/health.controller";
import { CaseRepository } from "./infrastructure/case.repository";
import { ListCasesUseCase } from "./application/list-cases.use-case";
import { CaseGenerationController } from "./presentation/case-generation.controller";
import { GenerationRepository } from "./infrastructure/generation.repository";
import { ConfiguredLlmProvider, DeterministicLlmProvider, LlmProvider } from "./infrastructure/llm-provider";
import { CaseValidationService } from "./application/case-validation.service";
import { CaseGenerationService } from "./application/case-generation.service";

@Module({
  imports:[ConfigModule.forRoot({isGlobal:true})],
  controllers:[HealthController,CasesController,CaseGenerationController],
  providers:[
    CaseRepository,
    GenerationRepository,
    ListCasesUseCase,
    CaseValidationService,
    CaseGenerationService,
    DeterministicLlmProvider,
    ConfiguredLlmProvider,
    { provide:LlmProvider, useExisting:ConfiguredLlmProvider },
  ],
})
export class AppModule {}
