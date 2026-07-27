export type Difficulty = "EASY" | "MEDIUM" | "HARD" | "EXPERT";
export type CaseStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type ApiResponse<T> = { data: T; meta?: Record<string, unknown> };
export const API_VERSION = "v1";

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
  characters: Array<{
    id: string;
    name: string;
    age: number;
    occupation: string;
    personality: string;
    relationship: string;
    secret: string;
    knowledge: string[];
    schedule: Array<{ time: string; location: string; action: string }>;
    portrait: string | null;
    isMurderer: boolean;
  }>;
  locations: Array<{
    id: string;
    name: string;
    description: string;
    connectedLocationIds: string[];
    locked: boolean;
    unlockCondition: RuleCondition | null;
  }>;
  timeline: Array<{ id: string; time: string; actor: string; action: string; location: string }>;
  evidence: Array<{
    id: string;
    title: string;
    type: string;
    location: string;
    description: string;
    detail: string;
    importance: "then chốt" | "quan trọng" | "bổ trợ";
    hidden: boolean;
    unlockCondition: RuleCondition | null;
    relatedCharacterIds: string[];
    relatedEventIds: string[];
    isFake: boolean;
  }>;
  dialogues: Array<{ id: string; npcId: string; question: string; answer: string; condition: RuleCondition | null }>;
  objectives: Array<{ id: string; title: string; completedCondition: RuleCondition; reward: Record<string, unknown> | null }>;
  rules: Array<{ id: string; when: RuleCondition[]; then: RuleAction[]; priority: number; once: boolean }>;
  events: Array<{ id: string; trigger: RuleCondition[]; actions: RuleAction[] }>;
  endings: Array<{
    id: string;
    type: "good" | "bad" | "neutral" | "secret";
    title: string;
    description: string;
    priority: number;
    conditions: RuleCondition[];
    scoreModifier: number;
  }>;
  aiMetadata: {
    theme: string;
    tone: string;
    twist: string;
    difficulty: "easy" | "medium" | "hard" | "expert";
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

export type CaseValidationReport = {
  valid: boolean;
  issues: ValidationIssue[];
  metrics: {
    characters: number;
    evidence: number;
    keyEvidence: number;
    rules: number;
    endings: number;
    maxRuleDepth: number;
  };
};

const duplicateIds = (ids: string[]) => ids.filter((id, index) => ids.indexOf(id) !== index);

export function validateCasePackage(input: CasePackage): CaseValidationReport {
  const issues: ValidationIssue[] = [];
  const error = (code: string, path: string, message: string) => issues.push({ severity: "error", code, path, message });
  const warning = (code: string, path: string, message: string) => issues.push({ severity: "warning", code, path, message });
  const characterIds = new Set(input.characters.map((item) => item.id));
  const evidenceIds = new Set(input.evidence.map((item) => item.id));
  const locationIds = new Set(input.locations.map((item) => item.id));
  const dialogueIds = new Set(input.dialogues.map((item) => item.id));
  const eventIds = new Set(input.events.map((item) => item.id));

  if (input.schemaVersion !== "2.0") error("SCHEMA_VERSION", "schemaVersion", "Case Package must use schema version 2.0.");
  if (!input.id || !input.title) error("REQUIRED_FIELD", "id", "Case id and title are required.");
  if (input.characters.length < 4 || input.characters.length > 6) error("CHARACTER_COUNT", "characters", "A case must contain 4–6 characters.");
  if (input.evidence.length < 15 || input.evidence.length > 20) error("EVIDENCE_COUNT", "evidence", "A case must contain 15–20 evidence items.");
  if (!characterIds.has(input.murdererId)) error("MURDERER_REFERENCE", "murdererId", "The murderer must reference an existing character.");
  if (input.characters.filter((item) => item.isMurderer).length !== 1) error("MURDERER_UNIQUENESS", "characters", "Exactly one character must be marked as murderer.");
  if (duplicateIds(input.characters.map((item) => item.id)).length) error("DUPLICATE_ID", "characters", "Character ids must be unique.");
  if (duplicateIds(input.evidence.map((item) => item.id)).length) error("DUPLICATE_ID", "evidence", "Evidence ids must be unique.");
  if (duplicateIds(input.locations.map((item) => item.id)).length) error("DUPLICATE_ID", "locations", "Location ids must be unique.");

  input.locations.forEach((location, index) => {
    location.connectedLocationIds.forEach((id) => {
      if (!locationIds.has(id)) error("LOCATION_REFERENCE", `locations.${index}.connectedLocationIds`, `Unknown location: ${id}.`);
    });
  });
  input.evidence.forEach((item, index) => {
    item.relatedCharacterIds.forEach((id) => {
      if (!characterIds.has(id)) error("CHARACTER_REFERENCE", `evidence.${index}.relatedCharacterIds`, `Unknown character: ${id}.`);
    });
    item.relatedEventIds.forEach((id) => {
      if (!input.timeline.some((event) => event.id === id)) error("TIMELINE_REFERENCE", `evidence.${index}.relatedEventIds`, `Unknown timeline event: ${id}.`);
    });
    if (item.unlockCondition?.op === "HAS_EVIDENCE" && item.unlockCondition.evidenceId === item.id) {
      error("SELF_UNLOCK", `evidence.${index}.unlockCondition`, "Evidence cannot unlock itself.");
    }
    if (item.unlockCondition?.op === "HAS_ALL_EVIDENCE" && item.unlockCondition.evidenceIds.includes(item.id)) {
      error("SELF_UNLOCK", `evidence.${index}.unlockCondition`, "Evidence cannot depend on itself.");
    }
  });
  input.dialogues.forEach((dialogue, index) => {
    if (!characterIds.has(dialogue.npcId)) error("DIALOGUE_NPC", `dialogues.${index}.npcId`, `Unknown character: ${dialogue.npcId}.`);
  });

  const validateCondition = (condition: RuleCondition, path: string) => {
    if (condition.op === "HAS_EVIDENCE" && !evidenceIds.has(condition.evidenceId)) error("RULE_EVIDENCE", path, `Unknown evidence: ${condition.evidenceId}.`);
    if (condition.op === "HAS_ALL_EVIDENCE") condition.evidenceIds.forEach((id) => {
      if (!evidenceIds.has(id)) error("RULE_EVIDENCE", path, `Unknown evidence: ${id}.`);
    });
  };
  input.rules.forEach((rule, ruleIndex) => {
    rule.when.forEach((condition, index) => validateCondition(condition, `rules.${ruleIndex}.when.${index}`));
    rule.then.forEach((action, index) => {
      const path = `rules.${ruleIndex}.then.${index}`;
      if (action.type === "UNLOCK_LOCATION" && !locationIds.has(action.locationId)) error("RULE_LOCATION", path, `Unknown location: ${action.locationId}.`);
      if (action.type === "UNLOCK_DIALOGUE" && !dialogueIds.has(action.dialogueId)) error("RULE_DIALOGUE", path, `Unknown dialogue: ${action.dialogueId}.`);
      if (action.type === "TRIGGER_EVENT" && !eventIds.has(action.eventId)) error("RULE_EVENT", path, `Unknown event: ${action.eventId}.`);
    });
    if (!rule.once) {
      const triggerFlags = rule.when.filter((condition) => condition.op === "FLAG_EQUALS");
      const writtenFlags = rule.then.filter((action) => action.type === "SET_FLAG");
      if (triggerFlags.some((condition) => writtenFlags.some((action) => action.key === condition.key && action.value === condition.value))) {
        error("INFINITE_RULE", `rules.${ruleIndex}`, "A repeatable rule cannot rewrite its own trigger flag to the same value.");
      }
    }
  });
  input.endings.forEach((ending, endingIndex) => ending.conditions.forEach((condition, index) => validateCondition(condition, `endings.${endingIndex}.conditions.${index}`)));

  if (!input.endings.some((ending) => ending.type === "good")) error("GOOD_ENDING", "endings", "A good ending is required.");
  if (!input.endings.some((ending) => ending.type === "bad")) error("BAD_ENDING", "endings", "A fallback bad ending is required.");
  const goodEnding = input.endings.find((ending) => ending.type === "good");
  if (goodEnding && !goodEnding.conditions.some((condition) => condition.op === "FLAG_EQUALS" && condition.key === "accused" && condition.value === input.murdererId)) {
    error("ENDING_ACCUSATION", "endings", "The good ending must require accusing the canonical murderer.");
  }
  const minimumEndingEvidence = input.difficulty === "EASY" ? 3 : input.difficulty === "MEDIUM" ? 5 : 8;
  const goodEvidenceCondition = goodEnding?.conditions.find((condition) => condition.op === "HAS_ALL_EVIDENCE");
  if (!goodEvidenceCondition || goodEvidenceCondition.evidenceIds.length < minimumEndingEvidence) {
    error("ENDING_EVIDENCE_THRESHOLD", "endings", `The good ending must require at least ${minimumEndingEvidence} evidence items for this difficulty.`);
  }
  const actorLocations = new Map<string, string>();
  input.timeline.forEach((event, index) => {
    const key = `${event.time}:${event.actor}`;
    const previous = actorLocations.get(key);
    if (previous && previous !== event.location) error("TIMELINE_CONFLICT", `timeline.${index}`, `${event.actor} cannot be in ${previous} and ${event.location} at ${event.time}.`);
    actorLocations.set(key, event.location);
  });
  const keyEvidence = input.evidence.filter((item) => item.importance === "then chốt").length;
  if (keyEvidence < 3) error("KEY_EVIDENCE", "evidence", "At least three key evidence items are required.");
  if (input.difficulty === "EASY" && input.rules.length > 4) warning("DIFFICULTY_COMPLEXITY", "rules", "Easy cases should keep rule chains short.");
  if (input.difficulty === "HARD" && keyEvidence < 6) warning("DIFFICULTY_COMPLEXITY", "evidence", "Hard cases should contain at least six key evidence items.");

  return {
    valid: !issues.some((issue) => issue.severity === "error"),
    issues,
    metrics: {
      characters: input.characters.length,
      evidence: input.evidence.length,
      keyEvidence,
      rules: input.rules.length,
      endings: input.endings.length,
      maxRuleDepth: input.rules.length ? Math.max(...input.rules.map((rule) => rule.when.length)) : 0,
    },
  };
}
