import type { CasePackage, Difficulty, ValidationReport } from "./case-package.entity";

export type GenerationBrief = {
  title?: string;
  theme: string;
  setting: string;
  tone: string;
  difficulty: Difficulty;
  estimatedTime: number;
  twist: string;
  constraints: string[];
};

export type GenerationStage =
  | "QUEUED"
  | "OUTLINE"
  | "CAST"
  | "TIMELINE"
  | "EVIDENCE"
  | "RULES"
  | "CRITIQUE"
  | "VALIDATION"
  | "COMPLETED";

export type GenerationJob = {
  id: string;
  status: "QUEUED" | "RUNNING" | "COMPLETED" | "FAILED";
  stage: GenerationStage;
  progress: number;
  completedStages: GenerationStage[];
  brief: GenerationBrief;
  draftId?: string;
  validation?: ValidationReport;
  error?: string;
  createdAt: string;
  updatedAt: string;
  telemetry: {
    provider: string;
    model: string;
    promptVersion: string;
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number;
  };
};

export type CaseDraft = {
  id: string;
  generationJobId: string;
  package: CasePackage;
  validation: ValidationReport;
  revision: number;
  publishedAt?: string;
};
