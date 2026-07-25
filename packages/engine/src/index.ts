export type GameState = {
  foundEvidence: string[];
  unlockedLocations: string[];
  unlockedDialogues: string[];
  triggeredEvents: string[];
  flags: Record<string, boolean | string | number>;
};

export type Condition =
  | { op: "HAS_EVIDENCE"; evidenceId: string }
  | { op: "HAS_ALL_EVIDENCE"; evidenceIds: string[] }
  | { op: "FLAG_EQUALS"; key: string; value: boolean | string | number };

export type Action =
  | { type: "UNLOCK_LOCATION"; locationId: string }
  | { type: "UNLOCK_DIALOGUE"; dialogueId: string }
  | { type: "TRIGGER_EVENT"; eventId: string }
  | { type: "SET_FLAG"; key: string; value: boolean | string | number };

export type Rule = { id: string; when: Condition[]; then: Action[]; once?: boolean };
export type Ending = { id: string; priority: number; conditions: Condition[] };
export type CaseDefinition = { id: string; version: string; rules: Rule[]; endings: Ending[] };

export const initialGameState = (): GameState => ({ foundEvidence: [], unlockedLocations: [], unlockedDialogues: [], triggeredEvents: [], flags: {} });

export function matches(condition: Condition, state: GameState): boolean {
  if (condition.op === "HAS_EVIDENCE") return state.foundEvidence.includes(condition.evidenceId);
  if (condition.op === "HAS_ALL_EVIDENCE") return condition.evidenceIds.every((id) => state.foundEvidence.includes(id));
  return state.flags[condition.key] === condition.value;
}

export function executeRules(definition: CaseDefinition, input: GameState): GameState {
  const state = structuredClone(input);
  for (const rule of definition.rules) {
    if (rule.once && state.triggeredEvents.includes(`rule:${rule.id}`)) continue;
    if (!rule.when.every((condition) => matches(condition, state))) continue;
    for (const action of rule.then) {
      if (action.type === "UNLOCK_LOCATION" && !state.unlockedLocations.includes(action.locationId)) state.unlockedLocations.push(action.locationId);
      if (action.type === "UNLOCK_DIALOGUE" && !state.unlockedDialogues.includes(action.dialogueId)) state.unlockedDialogues.push(action.dialogueId);
      if (action.type === "TRIGGER_EVENT" && !state.triggeredEvents.includes(action.eventId)) state.triggeredEvents.push(action.eventId);
      if (action.type === "SET_FLAG") state.flags[action.key] = action.value;
    }
    if (rule.once) state.triggeredEvents.push(`rule:${rule.id}`);
  }
  return state;
}

export function checkEnding(definition: CaseDefinition, state: GameState): Ending | null {
  return [...definition.endings].sort((a,b) => b.priority-a.priority).find((ending) => ending.conditions.every((condition) => matches(condition,state))) ?? null;
}
