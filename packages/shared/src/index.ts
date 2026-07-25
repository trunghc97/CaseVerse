export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type CaseStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type ApiResponse<T> = { data: T; meta?: Record<string, unknown> };
export const API_VERSION = "v1";
