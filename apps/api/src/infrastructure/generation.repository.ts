import { Injectable } from "@nestjs/common";
import type { CaseDraft, GenerationJob } from "../domain/generation.entity";

@Injectable()
export class GenerationRepository {
  private readonly jobs = new Map<string, GenerationJob>();
  private readonly drafts = new Map<string, CaseDraft>();

  saveJob(job: GenerationJob): GenerationJob {
    const value = structuredClone(job);
    this.jobs.set(value.id, value);
    return structuredClone(value);
  }

  findJob(id: string): GenerationJob | null {
    const job = this.jobs.get(id);
    return job ? structuredClone(job) : null;
  }

  saveDraft(draft: CaseDraft): CaseDraft {
    const value = structuredClone(draft);
    this.drafts.set(value.id, value);
    return structuredClone(value);
  }

  findDraft(id: string): CaseDraft | null {
    const draft = this.drafts.get(id);
    return draft ? structuredClone(draft) : null;
  }
}
