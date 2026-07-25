import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { CasesController } from "./presentation/cases.controller";
import { HealthController } from "./presentation/health.controller";
import { CaseRepository } from "./infrastructure/case.repository";
import { ListCasesUseCase } from "./application/list-cases.use-case";

@Module({ imports:[ConfigModule.forRoot({isGlobal:true})], controllers:[HealthController,CasesController], providers:[CaseRepository,ListCasesUseCase] })
export class AppModule {}
