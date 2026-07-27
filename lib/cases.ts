import catalog from "../cases/catalog.json";
import type { CasePackage } from "../packages/shared/src/index";

export type Evidence = CasePackage["evidence"][number];
export type Character = CasePackage["characters"][number];
export type CaseFile = Omit<CasePackage, "difficulty"> & { difficulty: string };

const difficultyLabels: Record<CasePackage["difficulty"], string> = {
  EASY: "DỄ",
  MEDIUM: "TRUNG BÌNH",
  HARD: "KHÓ",
  EXPERT: "CHUYÊN GIA",
};

export const CASE_PACKAGES = catalog as CasePackage[];
export const CASES: CaseFile[] = CASE_PACKAGES
  .filter((item) => item.status === "PUBLISHED")
  .map((item) => ({ ...item, difficulty: difficultyLabels[item.difficulty] }));

export async function fetchCases(apiUrl = process.env.NEXT_PUBLIC_API_URL): Promise<CaseFile[]> {
  if (!apiUrl) return CASES;
  try {
    const response = await fetch(`${apiUrl}/cases`, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Case API returned ${response.status}`);
    const payload = await response.json() as CasePackage[];
    return payload.map((item) => ({ ...item, difficulty: difficultyLabels[item.difficulty] ?? item.difficulty }));
  } catch {
    return CASES;
  }
}
