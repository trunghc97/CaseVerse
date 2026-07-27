import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { CASES } from "../lib/cases";
import type { CasePackage, RuleAction, RuleCondition } from "../packages/shared/src/index";

type LegacyPackage = {
  aiMetadata?: CasePackage["aiMetadata"];
  rules?: Array<{ id: string; when: RuleCondition[]; then: RuleAction[]; priority?: number; once?: boolean }>;
  endings?: Array<{ id: string; priority: number; conditions: RuleCondition[] }>;
};

const difficultyMap = {
  "DỄ": "EASY",
  "TRUNG BÌNH": "MEDIUM",
  "KHÓ": "HARD",
} as const;

const slug = (value: string) => value
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/đ/g, "d")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");

const packages: CasePackage[] = [];

for (const source of CASES) {
  const directory = join(process.cwd(), "cases", source.id);
  const file = join(directory, "case.json");
  let legacy: LegacyPackage = {};
  try {
    legacy = JSON.parse(await readFile(file, "utf8")) as LegacyPackage;
  } catch {
    await mkdir(directory, { recursive: true });
  }

  const locationIds = source.locations.map((location, index) => `${source.id}-loc-${index + 1}-${slug(location.name)}`);
  const referencedDialogues = new Set<string>();
  const referencedEvents = new Set<string>();
  const referencedLocations = new Set<string>();
  for (const rule of legacy.rules ?? []) {
    for (const action of rule.then) {
      if (action.type === "UNLOCK_DIALOGUE") referencedDialogues.add(action.dialogueId);
      if (action.type === "TRIGGER_EVENT") referencedEvents.add(action.eventId);
      if (action.type === "UNLOCK_LOCATION") referencedLocations.add(action.locationId);
    }
  }
  const missingRuleLocations = [...referencedLocations].filter((id) => !locationIds.includes(id));
  const timeline = source.timeline.map((item, index) => ({
    id: `${source.id}-time-${index + 1}`,
    ...item,
  }));
  const murderer = source.characters.find((character) => character.id === source.murdererId);
  if (!murderer) throw new Error(`${source.id}: murderer is not in character list`);

  const packageData: CasePackage = {
    schemaVersion: "2.0",
    id: source.id,
    code: source.code,
    version: source.version,
    status: "PUBLISHED",
    title: source.title,
    description: source.description,
    difficulty: difficultyMap[source.difficulty as keyof typeof difficultyMap] ?? "MEDIUM",
    estimatedTime: source.estimatedTime,
    playerCount: 1,
    tags: source.tags,
    author: source.author,
    theme: source.theme,
    murdererId: source.murdererId,
    story: {
      ...source.story,
      background: `Vụ án diễn ra tại ${source.theme}. Tất cả thông tin cần thiết để suy luận đều nằm trong hồ sơ.`,
    },
    characters: source.characters.map((character, index) => ({
      ...character,
      personality: index % 2 === 0 ? "Điềm tĩnh, quan sát kỹ và ít bộc lộ cảm xúc." : "Cởi mở nhưng phản ứng phòng thủ khi bị hỏi về timeline.",
      secret: character.id === source.murdererId ? "Che giấu vai trò trong vụ án và tìm cách bảo vệ alibi." : "Giữ lại một chi tiết cá nhân chưa muốn công khai.",
      knowledge: ["Biết một phần timeline", "Có thông tin về ít nhất một nhân vật khác"],
      schedule: source.timeline
        .filter((event) => event.actor.includes(character.name.split(" ").at(-1) ?? character.name))
        .map((event) => ({ time: event.time, location: event.location, action: event.action })),
      portrait: null,
      isMurderer: character.id === source.murdererId,
    })),
    locations: [
      ...source.locations.map((location, index) => ({
        ...location,
        id: locationIds[index],
        connectedLocationIds: locationIds.filter((_, targetIndex) => targetIndex !== index).slice(0, 2),
        locked: index > 0,
        unlockCondition: index > 0 ? { op: "HAS_ALL_EVIDENCE" as const, evidenceIds: source.evidence.slice(0, index + 2).map((item) => item.id) } : null,
      })),
      ...missingRuleLocations.map((id) => ({
        id,
        name: id.split("-").map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`).join(" "),
        description: "Khu vực chỉ mở khi người chơi hoàn thành điều kiện điều tra tương ứng.",
        connectedLocationIds: locationIds.slice(0, 2),
        locked: true,
        unlockCondition: null,
      })),
    ],
    timeline,
    evidence: source.evidence.map((item, index) => ({
      ...item,
      hidden: index > 2,
      unlockCondition: index > 2 ? { op: "HAS_EVIDENCE", evidenceId: source.evidence[Math.max(0, index - 3)].id } : null,
      relatedCharacterIds: index % 3 === 0 ? [source.murdererId] : [source.characters[index % source.characters.length].id],
      relatedEventIds: [timeline[index % timeline.length].id],
      isFake: false,
    })),
    dialogues: [
      ...source.characters.map((character) => ({
        id: `${source.id}-dialogue-${character.id}`,
        npcId: character.id,
        question: "Bạn đã ở đâu trong thời điểm xảy ra vụ án?",
        answer: character.id === source.murdererId ? "Tôi đã khai tất cả những gì mình nhớ." : character.relationship,
        condition: null,
      })),
      ...[...referencedDialogues]
        .filter((id) => !source.characters.some((character) => `${source.id}-dialogue-${character.id}` === id))
        .map((id) => ({
          id,
          npcId: source.murdererId,
          question: "Những chứng cứ mới này thay đổi lời khai của bạn thế nào?",
          answer: "Tôi cần xem lại lời khai của mình.",
          condition: null,
        })),
    ],
    objectives: [{
      id: `${source.id}-objective-solve`,
      title: "Xác định hung thủ và chứng minh thủ pháp",
      completedCondition: { op: "FLAG_EQUALS", key: "accused", value: source.murdererId },
      reward: { score: 500 },
    }],
    rules: (legacy.rules ?? []).map((rule) => ({
      ...rule,
      priority: rule.priority ?? 0,
      once: rule.once ?? true,
    })),
    events: [...referencedEvents].map((id) => ({
      id,
      trigger: [],
      actions: [{ type: "SET_FLAG", key: `event:${id}`, value: true }],
    })),
    endings: source.endings.map((ending, index) => {
      const legacyEnding = legacy.endings?.find((item) => item.id === ending.type);
      const conditions = structuredClone(legacyEnding?.conditions ?? (ending.type === "good"
        ? [{ op: "FLAG_EQUALS" as const, key: "accused", value: source.murdererId }]
        : []));
      if (ending.type === "good" && !conditions.some((condition) => condition.op === "HAS_ALL_EVIDENCE")) {
        const requiredEvidence = packageDataDifficultyEvidenceCount(
          difficultyMap[source.difficulty as keyof typeof difficultyMap] ?? "MEDIUM",
        );
        conditions.push({ op: "HAS_ALL_EVIDENCE", evidenceIds: source.evidence.slice(0, requiredEvidence).map((item) => item.id) });
      }
      return {
        id: ending.type,
        type: ending.type as CasePackage["endings"][number]["type"],
        title: ending.title,
        description: ending.description,
        priority: legacyEnding?.priority ?? Math.max(1, 20 - index * 10),
        conditions,
        scoreModifier: ending.type === "good" ? 500 : ending.type === "secret" ? 750 : 0,
      };
    }),
    aiMetadata: {
      theme: legacy.aiMetadata?.theme ?? slug(source.theme),
      tone: legacy.aiMetadata?.tone ?? "noir",
      twist: legacy.aiMetadata?.twist ?? "evidence-driven reveal",
      difficulty: legacy.aiMetadata?.difficulty ?? source.difficulty.toLowerCase().replace("trung bình", "medium") as CasePackage["aiMetadata"]["difficulty"],
      constraints: legacy.aiMetadata?.constraints ?? ["single murderer", "solvable from reachable evidence"],
    },
  };

  packages.push(packageData);
  await writeFile(file, `${JSON.stringify(packageData, null, 2)}\n`);
}

await writeFile(
  join(process.cwd(), "cases", "catalog.json"),
  `${JSON.stringify(packages, null, 2)}\n`,
);

console.log(`Migrated ${CASES.length} Case Package v2 files.`);

function packageDataDifficultyEvidenceCount(difficulty: CasePackage["difficulty"]) {
  if (difficulty === "EASY") return 3;
  if (difficulty === "MEDIUM") return 5;
  return 8;
}
