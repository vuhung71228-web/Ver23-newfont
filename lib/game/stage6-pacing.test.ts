import test from "node:test"
import assert from "node:assert/strict"
import {
  WAR_FIRE_START_ROUND,
  WAR_FIRE_MAX_STAGE,
  GLOBAL_COMBAT_PACING_MULT,
  warFireStage,
  applyWarFire,
} from "./engine/combat"
import { generateEnemyTeamEquipment } from "./data/items"
import type { BattleUnit, CombatState } from "./types"

function makeDummyUnit(uid: string, side: "player" | "enemy"): BattleUnit {
  return {
    uid,
    templateId: "test_hero",
    name: uid,
    role: "tank",
    element: "earth",
    range: "melee",
    row: "front",
    rarity: "common",
    effectiveRarity: "common",
    side,
    level: 10,
    stars: 1,
    hp: 10000,
    hpMax: 10000,
    energy: 0,
    energyMax: 100,
    stats: {
      hp: 10000,
      atk: 200,
      mag: 200,
      def: 100,
      res: 100,
      spd: 100,
      asp: 100,
      cdr: 0,
      crit: 0,
      critDmg: 150,
      acc: 100,
      eva: 0,
      lifesteal: 0,
    },
    skills: [],
    cooldowns: [0, 0, 0],
    statuses: [],
    passiveId: "",
    equipment: {},
    itemPassives: [],
  } as unknown as BattleUnit
}

test("Stage 6: Chiến Hỏa starts at round 20 and escalates up to stage 8", () => {
  assert.equal(WAR_FIRE_START_ROUND, 20)
  assert.equal(WAR_FIRE_MAX_STAGE, 8)
  assert.equal(warFireStage(1), 0)
  assert.equal(warFireStage(10), 0)
  assert.equal(warFireStage(19), 0)
  assert.equal(warFireStage(20), 1)
  assert.equal(warFireStage(27), 8)
  assert.equal(warFireStage(40), 8)
})

test("Stage 6: applyWarFire skips completed round 19 and triggers at completed round 20", () => {
  const u1 = makeDummyUnit("p1", "player")
  const st19 = {
    stage: 1,
    turn: 0,
    units: [u1],
    order: ["p1"],
    activeUnitIndex: 0,
    round: 20, // completedRound = 19
    log: [],
    ended: null,
    awaitingPlayerInput: false,
    watchMode: false,
    watchSpeed: 1,
    potionLastUsedRound: -99,
  } as unknown as CombatState
  applyWarFire(st19)
  assert.equal(u1.hp, 10000, "Chiến Hỏa must not trigger before completed round 20")
  assert.equal(u1.statuses.filter(s => s.kind === "warFire").length, 0)

  st19.round = 21 // completedRound = 20
  applyWarFire(st19)
  assert.equal(u1.hp, 9800, "Chiến Hỏa stage 1 must deal 2% HP true dmg at completed round 20")
  assert.equal(u1.statuses.filter(s => s.kind === "warFire").length, 1)
})

test("Stage 6: global pacing multiplier stays transparent and within target range", () => {
  assert.ok(
    GLOBAL_COMBAT_PACING_MULT >= 0.40 && GLOBAL_COMBAT_PACING_MULT <= 0.60,
    `Expected pacing multiplier in [0.40, 0.60], got ${GLOBAL_COMBAT_PACING_MULT}`,
  )
})

test("Stage 6: enemy squad equipment never assigns duplicate item IDs to one hero", () => {
  const roles = ["tank", "warrior", "assassin", "mage", "marksman", "support"]
  for (const stage of [10, 60, 120, 240]) {
    for (let trial = 0; trial < 10; trial++) {
      const teamEq = generateEnemyTeamEquipment(stage, roles)
      for (const eq of teamEq) {
        const ids = Object.values(eq).filter((id): id is string => !!id)
        assert.equal(
          new Set(ids).size,
          ids.length,
          `Duplicate item ID found on enemy hero at stage ${stage}: ${ids.join(",")}`,
        )
      }
    }
  }
})
