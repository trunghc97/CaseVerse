import { Injectable } from "@nestjs/common";
import Ajv2020, { type ErrorObject, type ValidateFunction } from "ajv/dist/2020";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { CasePackage, RuleCondition, ValidationIssue, ValidationReport } from "../domain/case-package.entity";

const schemaCandidates = () => [
  process.env.CASE_SCHEMA_PATH,
  resolve(process.cwd(), "cases/schema/case-package.v2.schema.json"),
  resolve(process.cwd(), "../../cases/schema/case-package.v2.schema.json"),
  "/app/cases/schema/case-package.v2.schema.json",
].filter((value): value is string => Boolean(value));

@Injectable()
export class CaseValidationService {
  private schemaValidator?: ValidateFunction;

  private async loadSchemaValidator(): Promise<ValidateFunction> {
    if (this.schemaValidator) return this.schemaValidator;
    for (const path of schemaCandidates()) {
      try {
        const schema = JSON.parse(await readFile(path, "utf8")) as object;
        this.schemaValidator = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
        return this.schemaValidator;
      } catch {
        // Try the next deployment layout.
      }
    }
    throw new Error("Unable to locate or compile the Case Package v2 JSON Schema.");
  }

  async validate(packageData: CasePackage): Promise<ValidationReport> {
    const issues: ValidationIssue[] = [];
    const add = (severity: ValidationIssue["severity"], code: string, path: string, message: string) => {
      issues.push({ severity, code, path, message });
    };
    const schemaValidator = await this.loadSchemaValidator();
    if (!schemaValidator(packageData)) {
      for (const issue of schemaValidator.errors ?? []) {
        add("error", "SCHEMA", this.ajvPath(issue), issue.message ?? "Schema validation failed.");
      }
    }

    const characterIds = new Set(packageData.characters.map((item) => item.id));
    const evidenceIds = new Set(packageData.evidence.map((item) => item.id));
    const locationIds = new Set(packageData.locations.map((item) => item.id));
    const dialogueIds = new Set(packageData.dialogues.map((item) => item.id));
    const eventIds = new Set(packageData.events.map((item) => item.id));
    const timelineIds = new Set(packageData.timeline.map((item) => item.id));

    this.unique(packageData.characters.map((item) => item.id), "characters", add);
    this.unique(packageData.evidence.map((item) => item.id), "evidence", add);
    this.unique(packageData.locations.map((item) => item.id), "locations", add);
    if (!characterIds.has(packageData.murdererId)) add("error", "MURDERER_REFERENCE", "murdererId", "Murderer does not reference an existing character.");
    if (packageData.characters.filter((item) => item.isMurderer).length !== 1) add("error", "MURDERER_UNIQUENESS", "characters", "Exactly one murderer is required.");

    packageData.locations.forEach((location, index) => location.connectedLocationIds.forEach((id) => {
      if (!locationIds.has(id)) add("error", "LOCATION_REFERENCE", `locations.${index}`, `Unknown connected location ${id}.`);
    }));
    packageData.evidence.forEach((evidence, index) => {
      evidence.relatedCharacterIds.forEach((id) => {
        if (!characterIds.has(id)) add("error", "CHARACTER_REFERENCE", `evidence.${index}`, `Unknown character ${id}.`);
      });
      evidence.relatedEventIds.forEach((id) => {
        if (!timelineIds.has(id)) add("error", "TIMELINE_REFERENCE", `evidence.${index}`, `Unknown timeline event ${id}.`);
      });
      const unlockCondition = evidence.unlockCondition as RuleCondition | null | undefined;
      if (unlockCondition?.op === "HAS_EVIDENCE" && unlockCondition.evidenceId === evidence.id) {
        add("error", "SELF_UNLOCK", `evidence.${index}.unlockCondition`, "Evidence cannot unlock itself.");
      }
      if (unlockCondition?.op === "HAS_ALL_EVIDENCE" && unlockCondition.evidenceIds.includes(evidence.id)) {
        add("error", "SELF_UNLOCK", `evidence.${index}.unlockCondition`, "Evidence cannot depend on itself.");
      }
    });
    packageData.dialogues.forEach((dialogue, index) => {
      if (!characterIds.has(dialogue.npcId)) add("error", "DIALOGUE_NPC", `dialogues.${index}`, `Unknown character ${dialogue.npcId}.`);
    });

    const validateCondition = (condition: RuleCondition, path: string) => {
      if (condition.op === "HAS_EVIDENCE" && !evidenceIds.has(condition.evidenceId)) add("error", "RULE_EVIDENCE", path, `Unknown evidence ${condition.evidenceId}.`);
      if (condition.op === "HAS_ALL_EVIDENCE") condition.evidenceIds.forEach((id) => {
        if (!evidenceIds.has(id)) add("error", "RULE_EVIDENCE", path, `Unknown evidence ${id}.`);
      });
    };
    packageData.rules.forEach((rule, ruleIndex) => {
      rule.when.forEach((condition, index) => validateCondition(condition, `rules.${ruleIndex}.when.${index}`));
      rule.then.forEach((action, index) => {
        const path = `rules.${ruleIndex}.then.${index}`;
        if (action.type === "UNLOCK_LOCATION" && !locationIds.has(action.locationId)) add("error", "RULE_LOCATION", path, `Unknown location ${action.locationId}.`);
        if (action.type === "UNLOCK_DIALOGUE" && !dialogueIds.has(action.dialogueId)) add("error", "RULE_DIALOGUE", path, `Unknown dialogue ${action.dialogueId}.`);
        if (action.type === "TRIGGER_EVENT" && !eventIds.has(action.eventId)) add("error", "RULE_EVENT", path, `Unknown event ${action.eventId}.`);
      });
      if (!rule.once) {
        const triggerFlags = rule.when.filter((condition) => condition.op === "FLAG_EQUALS");
        const writtenFlags = rule.then.filter((action) => action.type === "SET_FLAG");
        if (triggerFlags.some((condition) => writtenFlags.some((action) => action.key === condition.key && action.value === condition.value))) {
          add("error", "INFINITE_RULE", `rules.${ruleIndex}`, "A repeatable rule cannot rewrite its own trigger flag to the same value.");
        }
      }
    });
    packageData.endings.forEach((ending, endingIndex) => ending.conditions.forEach((condition, index) => {
      validateCondition(condition, `endings.${endingIndex}.conditions.${index}`);
    }));

    const good = packageData.endings.find((ending) => ending.type === "good");
    if (!good) add("error", "GOOD_ENDING", "endings", "A good ending is required.");
    if (!packageData.endings.some((ending) => ending.type === "bad")) add("error", "BAD_ENDING", "endings", "A fallback bad ending is required.");
    if (good && !good.conditions.some((condition) => condition.op === "FLAG_EQUALS" && condition.key === "accused" && condition.value === packageData.murdererId)) {
      add("error", "ENDING_ACCUSATION", "endings", "The good ending must require accusing the canonical murderer.");
    }
    const minimumEndingEvidence = packageData.difficulty === "EASY" ? 3 : packageData.difficulty === "MEDIUM" ? 5 : 8;
    const goodEvidenceCondition = good?.conditions.find((condition) => condition.op === "HAS_ALL_EVIDENCE");
    if (!goodEvidenceCondition || goodEvidenceCondition.evidenceIds.length < minimumEndingEvidence) {
      add("error", "ENDING_EVIDENCE_THRESHOLD", "endings", `The good ending must require at least ${minimumEndingEvidence} evidence items for this difficulty.`);
    }
    const actorLocations = new Map<string, string>();
    packageData.timeline.forEach((event, index) => {
      const key = `${event.time}:${String(event.actor)}`;
      const previous = actorLocations.get(key);
      if (previous && previous !== event.location) add("error", "TIMELINE_CONFLICT", `timeline.${index}`, `${String(event.actor)} cannot be in ${previous} and ${event.location} at ${event.time}.`);
      actorLocations.set(key, event.location);
    });
    const keyEvidence = packageData.evidence.filter((item) => item.importance === "then chốt").length;
    if (keyEvidence < 3) add("error", "KEY_EVIDENCE", "evidence", "At least three key evidence items are required.");
    if (packageData.difficulty === "HARD" && keyEvidence < 6) add("warning", "DIFFICULTY", "evidence", "Hard cases should include at least six key evidence items.");

    return {
      valid: !issues.some((issue) => issue.severity === "error"),
      issues,
      metrics: {
        characters: packageData.characters.length,
        evidence: packageData.evidence.length,
        keyEvidence,
        rules: packageData.rules.length,
        endings: packageData.endings.length,
        maxRuleDepth: packageData.rules.length ? Math.max(...packageData.rules.map((rule) => rule.when.length)) : 0,
      },
    };
  }

  private unique(ids: string[], path: string, add: (severity: ValidationIssue["severity"], code: string, path: string, message: string) => void) {
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    if (duplicates.length) add("error", "DUPLICATE_ID", path, `Duplicate ids: ${[...new Set(duplicates)].join(", ")}.`);
  }

  private ajvPath(error: ErrorObject): string {
    return error.instancePath.replace(/^\//, "").replaceAll("/", ".") || "root";
  }
}
