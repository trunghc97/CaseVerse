import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import { CaseGenerationService } from "../src/application/case-generation.service";
import { CaseValidationService } from "../src/application/case-validation.service";
import type { GenerationBrief, GenerationJob } from "../src/domain/generation.entity";
import { CaseRepository } from "../src/infrastructure/case.repository";
import { GenerationRepository } from "../src/infrastructure/generation.repository";
import { DeterministicLlmProvider } from "../src/infrastructure/llm-provider";

const waitForCompletion = async (service: CaseGenerationService, jobs: GenerationJob[]) => {
  const deadline = Date.now() + 5_000;
  while (Date.now() < deadline) {
    const results = jobs.map((job) => service.getJob(job.id));
    if (results.every((job) => job.status === "COMPLETED")) return results;
    if (results.some((job) => job.status === "FAILED")) {
      assert.fail(results.filter((job) => job.status === "FAILED").map((job) => job.error).join("; "));
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 20));
  }
  assert.fail("Generation jobs did not complete before the acceptance timeout.");
};

const createService = () => {
  const cases = new CaseRepository();
  const generations = new GenerationRepository();
  const validator = new CaseValidationService();
  const provider = new DeterministicLlmProvider();
  return { cases, validator, service: new CaseGenerationService(generations, cases, provider, validator) };
};

test("all authored cases pass the API schema and logic validator", async () => {
  const { cases, validator } = createService();
  const authored = await cases.findPublished();
  assert.equal(authored.length, 6);
  for (const packageData of authored) {
    const report = await validator.validate(packageData);
    assert.equal(report.valid, true, `${packageData.id}: ${JSON.stringify(report.issues)}`);
  }
});

test("20 benchmark briefs generate valid drafts with provenance", async () => {
  const { service } = createService();
  const benchmarkPath = resolve(process.cwd(), "../../benchmarks/ai-case-briefs.json");
  const briefs = JSON.parse(await readFile(benchmarkPath, "utf8")) as GenerationBrief[];
  assert.equal(briefs.length, 20);
  const jobs = briefs.map((brief) => service.create(brief));
  const completed = await waitForCompletion(service, jobs);
  assert.equal(completed.filter((job) => job.validation?.valid).length, 20);
  for (const job of completed) {
    assert.equal(job.completedStages.length, 7);
    assert.equal(job.telemetry.provider, "deterministic");
    const draft = service.getDraft(job.draftId!);
    assert.equal(draft.package.aiMetadata.provenance?.generationJobId, job.id);
    assert.equal(draft.package.status, "DRAFT");
  }
});

test("blocking validation prevents publish and valid revision becomes immutable", async () => {
  const { cases, service } = createService();
  const brief: GenerationBrief = {
    title: "Hồ sơ nghiệm thu",
    theme: "acceptance",
    setting: "phòng kiểm định",
    tone: "procedural",
    difficulty: "MEDIUM",
    estimatedTime: 60,
    twist: "dữ liệu kiểm thử là chứng cứ",
    constraints: ["one murderer"],
  };
  const [job] = await waitForCompletion(service, [service.create(brief)]);
  const original = service.getDraft(job.draftId!);
  const invalidPackage = structuredClone(original.package);
  invalidPackage.rules.push({
    id: "dangling-reference",
    when: [],
    then: [{ type: "UNLOCK_LOCATION", locationId: "not-found" }],
    priority: 0,
    once: true,
  });
  const invalidDraft = await service.updateDraft(original.id, invalidPackage);
  assert.equal(invalidDraft.validation.valid, false);
  await assert.rejects(() => service.publish(original.id));

  const validDraft = await service.updateDraft(original.id, original.package);
  assert.equal(validDraft.revision, 3);
  const published = await service.publish(original.id);
  assert.equal(published.status, "PUBLISHED");
  assert.equal((await cases.findPublished()).length, 7);
  await assert.rejects(() => service.updateDraft(original.id, original.package));
  await assert.rejects(() => service.publish(original.id));
});
