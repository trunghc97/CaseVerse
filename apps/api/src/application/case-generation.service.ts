import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { CasePackage } from "../domain/case-package.entity";
import type { CaseDraft, GenerationBrief, GenerationJob, GenerationStage } from "../domain/generation.entity";
import { CaseRepository } from "../infrastructure/case.repository";
import { GenerationRepository } from "../infrastructure/generation.repository";
import { LlmProvider } from "../infrastructure/llm-provider";
import { CaseValidationService } from "./case-validation.service";

const stageProgress: Array<[GenerationStage, number]> = [
  ["OUTLINE", 12],
  ["CAST", 25],
  ["TIMELINE", 40],
  ["EVIDENCE", 58],
  ["RULES", 72],
  ["CRITIQUE", 84],
  ["VALIDATION", 94],
];

@Injectable()
export class CaseGenerationService {
  constructor(
    private readonly generations: GenerationRepository,
    private readonly cases: CaseRepository,
    private readonly provider: LlmProvider,
    private readonly validator: CaseValidationService,
  ) {}

  create(brief: GenerationBrief): GenerationJob {
    const now = new Date().toISOString();
    const job: GenerationJob = {
      id: randomUUID(),
      status: "QUEUED",
      stage: "QUEUED",
      progress: 0,
      completedStages: [],
      brief,
      createdAt: now,
      updatedAt: now,
      telemetry: {
        provider: "pending",
        model: "pending",
        promptVersion: "mvp2-v1",
        inputTokens: 0,
        outputTokens: 0,
        estimatedCostUsd: 0,
      },
    };
    this.generations.saveJob(job);
    void this.run(job.id);
    return job;
  }

  retry(id: string): GenerationJob {
    const job = this.getJob(id);
    if (job.status !== "FAILED") throw new ConflictException("Only failed generation jobs can be retried.");
    job.status = "QUEUED";
    job.error = undefined;
    job.updatedAt = new Date().toISOString();
    this.generations.saveJob(job);
    void this.run(job.id);
    return job;
  }

  getJob(id: string): GenerationJob {
    const job = this.generations.findJob(id);
    if (!job) throw new NotFoundException(`Generation job ${id} was not found.`);
    return job;
  }

  getDraft(id: string): CaseDraft {
    const draft = this.generations.findDraft(id);
    if (!draft) throw new NotFoundException(`Case draft ${id} was not found.`);
    return draft;
  }

  async updateDraft(id: string, packageData: CasePackage): Promise<CaseDraft> {
    const draft = this.getDraft(id);
    if (draft.publishedAt) throw new ConflictException("Published draft versions are immutable.");
    draft.package = structuredClone(packageData);
    draft.package.id = draft.id;
    draft.package.status = "DRAFT";
    draft.validation = await this.validator.validate(draft.package);
    draft.revision += 1;
    return this.generations.saveDraft(draft);
  }

  async validateDraft(id: string): Promise<CaseDraft> {
    const draft = this.getDraft(id);
    draft.validation = await this.validator.validate(draft.package);
    return this.generations.saveDraft(draft);
  }

  async repairDraft(id: string): Promise<CaseDraft> {
    const draft = this.getDraft(id);
    const murderer = draft.package.characters.find((item) => item.id === draft.package.murdererId);
    draft.package.characters.forEach((item) => { item.isMurderer = item.id === draft.package.murdererId; });
    if (!murderer) throw new ConflictException("The draft has no valid canonical murderer and cannot be auto-repaired.");
    if (!draft.package.endings.some((ending) => ending.type === "bad")) {
      draft.package.endings.push({ id: "bad", type: "bad", title: "Hồ sơ chưa khép lại", description: "Lập luận chưa đủ sức thuyết phục.", priority: 1, conditions: [] });
    }
    draft.validation = await this.validator.validate(draft.package);
    draft.revision += 1;
    return this.generations.saveDraft(draft);
  }

  async publish(id: string): Promise<CasePackage> {
    const draft = await this.validateDraft(id);
    if (!draft.validation.valid) throw new ConflictException({ message: "Draft has blocking validation errors.", validation: draft.validation });
    if (draft.publishedAt) throw new ConflictException("This immutable draft version was already published.");
    const published = this.cases.publishRuntime(draft.package);
    draft.publishedAt = new Date().toISOString();
    draft.package = published;
    this.generations.saveDraft(draft);
    return published;
  }

  private async run(id: string) {
    const job = this.getJob(id);
    try {
      job.status = "RUNNING";
      for (const [stage, progress] of stageProgress.filter(([stage]) => !job.completedStages.includes(stage))) {
        job.stage = stage;
        job.progress = progress;
        job.updatedAt = new Date().toISOString();
        this.generations.saveJob(job);
        await new Promise((resolve) => setTimeout(resolve, 12));
        job.completedStages.push(stage);
      }
      const template = await this.cases.findTemplate(job.brief.difficulty);
      const result = await this.provider.generate(job.brief, template, job.id);
      const validation = await this.validator.validate(result.package);
      const draft: CaseDraft = {
        id: result.package.id,
        generationJobId: job.id,
        package: result.package,
        validation,
        revision: 1,
      };
      this.generations.saveDraft(draft);
      job.status = "COMPLETED";
      job.stage = "COMPLETED";
      job.progress = 100;
      job.draftId = draft.id;
      job.validation = validation;
      job.telemetry = result.telemetry;
      job.updatedAt = new Date().toISOString();
      this.generations.saveJob(job);
    } catch (error) {
      job.status = "FAILED";
      job.error = error instanceof Error ? error.message : "Generation failed.";
      job.updatedAt = new Date().toISOString();
      this.generations.saveJob(job);
    }
  }
}
