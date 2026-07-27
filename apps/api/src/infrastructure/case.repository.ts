import { Injectable, Logger } from "@nestjs/common";
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { CasePackage } from "../domain/case-package.entity";

const candidateDirectories = () => [
  process.env.CASES_DIR,
  resolve(process.cwd(), "cases"),
  resolve(process.cwd(), "../../cases"),
  "/app/cases",
].filter((value): value is string => Boolean(value));

@Injectable()
export class CaseRepository {
  private readonly logger = new Logger(CaseRepository.name);
  private cache: CasePackage[] | null = null;
  private loading: Promise<CasePackage[]> | null = null;
  private readonly runtimePublished = new Map<string, CasePackage>();

  private async findCasesDirectory(): Promise<string> {
    for (const directory of candidateDirectories()) {
      try {
        await readdir(directory);
        return directory;
      } catch {
        // Try the next deployment layout.
      }
    }
    throw new Error("Unable to locate the CaseVerse cases directory.");
  }

  private async loadPackages(): Promise<CasePackage[]> {
    if (this.cache) return this.cache;
    if (!this.loading) {
      this.loading = (async () => {
        const directory = await this.findCasesDirectory();
        const entries = await readdir(directory, { withFileTypes: true });
        const packages = await Promise.all(entries
          .filter((entry) => entry.isDirectory() && entry.name.startsWith("case"))
          .map(async (entry) => {
            const raw = await readFile(join(directory, entry.name, "case.json"), "utf8");
            return JSON.parse(raw) as CasePackage;
          }));
        this.cache = packages.sort((a, b) => a.code.localeCompare(b.code));
        this.logger.log(`Loaded ${this.cache.length} versioned Case Package files from ${directory}`);
        return this.cache;
      })();
    }
    return this.loading;
  }

  async findPublished(): Promise<CasePackage[]> {
    const authored = (await this.loadPackages()).filter((item) => item.status === "PUBLISHED");
    return [...authored, ...this.runtimePublished.values()];
  }

  async findById(id: string): Promise<CasePackage | null> {
    const runtime = this.runtimePublished.get(id);
    if (runtime) return runtime;
    return (await this.loadPackages()).find((item) => item.id === id) ?? null;
  }

  async findTemplate(difficulty: CasePackage["difficulty"]): Promise<CasePackage> {
    const candidates = await this.findPublished();
    return candidates.find((item) => item.difficulty === difficulty) ?? candidates[0];
  }

  publishRuntime(packageData: CasePackage): CasePackage {
    const key = `${packageData.id}@${packageData.version}`;
    if ([...this.runtimePublished.values()].some((item) => `${item.id}@${item.version}` === key)) {
      throw new Error(`Case version ${key} is already published.`);
    }
    const published = structuredClone({ ...packageData, status: "PUBLISHED" as const });
    this.runtimePublished.set(published.id, published);
    return published;
  }
}
