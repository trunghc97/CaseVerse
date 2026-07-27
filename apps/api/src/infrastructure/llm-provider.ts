import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomUUID } from "node:crypto";
import type { CasePackage } from "../domain/case-package.entity";
import type { GenerationBrief } from "../domain/generation.entity";

export type GenerationResult = {
  package: CasePackage;
  telemetry: {
    provider: string;
    model: string;
    promptVersion: string;
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number;
  };
};

export abstract class LlmProvider {
  abstract generate(brief: GenerationBrief, template: CasePackage, jobId: string): Promise<GenerationResult>;
}

@Injectable()
export class DeterministicLlmProvider extends LlmProvider {
  async generate(brief: GenerationBrief, template: CasePackage, jobId: string): Promise<GenerationResult> {
    const suffix = randomUUID().slice(0, 8);
    const id = `draft-${suffix}`;
    const title = brief.title?.trim() || `Bí Ẩn ${brief.theme}`;
    const packageData = structuredClone(template);
    packageData.id = id;
    packageData.code = `AI-${suffix.toUpperCase()}`;
    packageData.version = "0.1.0";
    packageData.status = "DRAFT";
    packageData.title = title;
    packageData.description = `Một vụ án ${brief.tone.toLowerCase()} tại ${brief.setting}, được tạo từ brief: ${brief.theme}.`;
    packageData.difficulty = brief.difficulty;
    packageData.estimatedTime = brief.estimatedTime;
    packageData.theme = brief.setting;
    packageData.author = "CaseVerse AI Studio";
    packageData.story.intro = `${title} bắt đầu tại ${brief.setting}. ${packageData.story.intro}`;
    packageData.story.background = `Chủ đề ${brief.theme}; tone ${brief.tone}. ${packageData.story.background}`;
    packageData.story.goal = `${packageData.story.goal} Đồng thời phải giải thích twist: ${brief.twist}.`;
    packageData.tags = [...new Set([brief.theme, brief.tone, ...packageData.tags])].slice(0, 6);
    packageData.aiMetadata = {
      theme: brief.theme,
      tone: brief.tone,
      twist: brief.twist,
      difficulty: brief.difficulty.toLowerCase(),
      constraints: brief.constraints,
      provenance: {
        generationJobId: jobId,
        provider: "deterministic",
        model: "case-template-v1",
        promptVersion: "mvp2-v1",
      },
    };

    return {
      package: packageData,
      telemetry: {
        provider: "deterministic",
        model: "case-template-v1",
        promptVersion: "mvp2-v1",
        inputTokens: 0,
        outputTokens: 0,
        estimatedCostUsd: 0,
      },
    };
  }
}

@Injectable()
export class ConfiguredLlmProvider extends LlmProvider {
  constructor(
    private readonly config: ConfigService,
    private readonly fallback: DeterministicLlmProvider,
  ) {
    super();
  }

  async generate(brief: GenerationBrief, template: CasePackage, jobId: string): Promise<GenerationResult> {
    const endpoint = this.config.get<string>("LLM_BASE_URL");
    const apiKey = this.config.get<string>("LLM_API_KEY");
    if (!endpoint || !apiKey) return this.fallback.generate(brief, template, jobId);

    const model = this.config.get<string>("LLM_MODEL") ?? "structured-case-model";
    const provider = this.config.get<string>("LLM_PROVIDER") ?? "configured-http";
    const promptVersion = "mvp2-v1";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: [
              "You create deterministic, solvable detective case content.",
              "Return only one complete Case Package v2 JSON object.",
              "Keep every rule operator and field shape found in the supplied template.",
              "Use 4–6 characters, 15–20 evidence items, exactly one murderer, and 2–3 endings.",
              "All IDs must be unique and every reference must resolve.",
              "AI writes content; it must never invent executable rule operators.",
            ].join(" "),
          },
          {
            role: "user",
            content: JSON.stringify({ brief, casePackageTemplate: template }),
          },
        ],
      }),
      signal: AbortSignal.timeout(Number(this.config.get<string>("LLM_TIMEOUT_MS") ?? 120_000)),
    });
    if (!response.ok) throw new Error(`Configured LLM provider returned HTTP ${response.status}.`);
    const body = await response.json() as {
      choices?: Array<{ message?: { content?: string | Record<string, unknown> } }>;
      casePackage?: CasePackage;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const content = body.casePackage ?? body.choices?.[0]?.message?.content;
    if (!content) throw new Error("Configured LLM provider returned no structured case package.");
    const packageData = (typeof content === "string" ? JSON.parse(content) : content) as CasePackage;
    packageData.id ||= `draft-${randomUUID().slice(0, 8)}`;
    packageData.code ||= `AI-${jobId.slice(0, 8).toUpperCase()}`;
    packageData.version = "0.1.0";
    packageData.status = "DRAFT";
    packageData.aiMetadata.provenance = { generationJobId: jobId, provider, model, promptVersion };

    const inputTokens = body.usage?.prompt_tokens ?? 0;
    const outputTokens = body.usage?.completion_tokens ?? 0;
    const inputRate = Number(this.config.get<string>("LLM_INPUT_USD_PER_MILLION") ?? 0);
    const outputRate = Number(this.config.get<string>("LLM_OUTPUT_USD_PER_MILLION") ?? 0);
    return {
      package: packageData,
      telemetry: {
        provider,
        model,
        promptVersion,
        inputTokens,
        outputTokens,
        estimatedCostUsd: (inputTokens * inputRate + outputTokens * outputRate) / 1_000_000,
      },
    };
  }
}
