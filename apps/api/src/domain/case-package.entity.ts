export type Difficulty = "EASY" | "MEDIUM" | "HARD" | "EXPERT";
export type CaseStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type RuleCondition =
  | { op: "HAS_EVIDENCE"; evidenceId: string }
  | { op: "HAS_ALL_EVIDENCE"; evidenceIds: string[] }
  | { op: "FLAG_EQUALS"; key: string; value: boolean | string | number };

export type RuleAction =
  | { type: "UNLOCK_LOCATION"; locationId: string }
  | { type: "UNLOCK_DIALOGUE"; dialogueId: string }
  | { type: "TRIGGER_EVENT"; eventId: string }
  | { type: "SET_FLAG"; key: string; value: boolean | string | number };

export type CasePackage = {
  schemaVersion: "2.0";
  id: string;
  code: string;
  version: string;
  status: CaseStatus;
  title: string;
  description: string;
  difficulty: Difficulty;
  estimatedTime: number;
  playerCount: number;
  tags: string[];
  author: string;
  theme: string;
  murdererId: string;
  story: { intro: string; background: string; crime: string; goal: string };
  characters: Array<Record<string, unknown> & { id: string; name: string; isMurderer: boolean }>;
  locations: Array<Record<string, unknown> & { id: string; name: string; connectedLocationIds: string[] }>;
  timeline: Array<Record<string, unknown> & { id: string; time: string; actor: string; location: string }>;
  evidence: Array<Record<string, unknown> & {
    id: string;
    title: string;
    importance: string;
    relatedCharacterIds: string[];
    relatedEventIds: string[];
  }>;
  dialogues: Array<Record<string, unknown> & { id: string; npcId: string }>;
  objectives: Array<Record<string, unknown> & { id: string }>;
  rules: Array<{ id: string; when: RuleCondition[]; then: RuleAction[]; priority: number; once: boolean }>;
  events: Array<{ id: string; trigger: RuleCondition[]; actions: RuleAction[] }>;
  endings: Array<Record<string, unknown> & {
    id: string;
    type: "good" | "bad" | "neutral" | "secret";
    priority: number;
    conditions: RuleCondition[];
  }>;
  aiMetadata: Record<string, unknown> & {
    theme: string;
    tone: string;
    twist: string;
    difficulty: string;
    constraints: string[];
    provenance?: {
      generationJobId: string;
      provider: string;
      model: string;
      promptVersion: string;
    };
  };
};

export type ValidationIssue = {
  severity: "error" | "warning";
  code: string;
  path: string;
  message: string;
};

export type ValidationReport = {
  valid: boolean;
  issues: ValidationIssue[];
  metrics: Record<string, number>;
};
