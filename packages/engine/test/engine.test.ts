import test from "node:test";
import assert from "node:assert/strict";
import { executeRules, initialGameState, checkEnding, type CaseDefinition } from "../src/index";
const definition:CaseDefinition={id:"test",version:"1",rules:[{id:"r1",when:[{op:"HAS_EVIDENCE",evidenceId:"key"}],then:[{type:"UNLOCK_LOCATION",locationId:"room"}],once:true}],endings:[{id:"good",priority:10,conditions:[{op:"FLAG_EQUALS",key:"accused",value:"mai"}]}]};
test("unlocks content from data rule",()=>{const input=initialGameState();input.foundEvidence.push("key");const output=executeRules(definition,input);assert.deepEqual(output.unlockedLocations,["room"]);assert.deepEqual(input.unlockedLocations,[])});
test("selects matching ending",()=>{const state=initialGameState();state.flags.accused="mai";assert.equal(checkEnding(definition,state)?.id,"good")});
