import test from "node:test"
import assert from "node:assert/strict"

import { HEROES, HEROES_BY_ID } from "./data/heroes"
import { SKILLS } from "./data/skills"
import {
  aiChooseAction,
  GLOBAL_COMBAT_PACING_MULT,
  getValidSingleTargetPool,
  performBasicAttack,
  performSkill,
  resolveCombatTarget,
  syncUnitDeaths,
} from "./engine/combat"
import type { BattleUnit, CombatState, Stats } from "./types"

function makeUnit(opts: {
  uid: string
  side: "player" | "enemy"
  row: "front" | "back"
  templateId: string
  hp?: number
  hpMax?: number
  atk?: number
  mag?: number
  def?: number
  res?: number
  spd?: number
  energy?: number
}): BattleUnit {
  const tpl = HEROES_BY_ID[opts.templateId] ?? HEROES[0]
  const hpMax = opts.hpMax ?? 5000
  const stats: Stats = {
    hp: hpMax,
    atk: opts.atk ?? 400,
    mag: opts.mag ?? 400,
    def: opts.def ?? 120,
    res: opts.res ?? 120,
    spd: opts.spd ?? 120,
    asp: 100,
    cdr: 0,
    crit: 0,
    critDmg: 150,
    acc: 100,
    eva: 0,
    lifesteal: 0,
  }
  return {
    uid: opts.uid,
    side: opts.side,
    row: opts.row,
    templateId: tpl.id,
    name: tpl.name,
    rarity: tpl.rarity,
    effectiveRarity: tpl.rarity,
    sealTiers: 0,
    range: tpl.range,
    role: tpl.role,
    origins: tpl.origins,
    level: 30,
    hp: opts.hp ?? hpMax,
    hpMax,
    energy: opts.energy ?? 0,
    energyMax: 100,
    stats,
    skills: [
      SKILLS[tpl.skills[0]],
      SKILLS[tpl.skills[1]],
      SKILLS[tpl.skills[2]],
    ],
    skillLevels: [3, 3, 3],
    passiveId: tpl.passiveId,
    cooldowns: [0, 0, 0],
    statuses: [],
    build: tpl.build,
    synergyText: [],
    itemPassives: [],
    equipment: {},
    slotIndex: 0,
    damageTakenTotal: 0,
  }
}

function makeState(units: BattleUnit[], round = 1): CombatState {
  return {
    stage: 12,
    turn: 1,
    units,
    order: units.map((u) => u.uid),
    activeUnitIndex: 0,
    round,
    log: [],
    ended: null,
    awaitingPlayerInput: false,
    watchMode: false,
    watchSpeed: 1,
    potionLastUsedRound: -10,
    reserveUnits: [],
    enemyReserveUnits: [],
  }
}

test("Active Taunt locks non-assassin single-target targeting (AI & resolveCombatTarget)", () => {
  const tank = makeUnit({ uid: "p_tank", side: "player", row: "front", templateId: "h_otto", hpMax: 8000 })
  tank.statuses.push({ id: "t1", kind: "taunt", value: 1, turns: 2, name: "Khiêu Khích" })
  const mage = makeUnit({ uid: "p_mage", side: "player", row: "back", templateId: "h_mirelle", hpMax: 2500, hp: 500 })
  const archer = makeUnit({ uid: "e_arch", side: "enemy", row: "back", templateId: "h_lyrra", atk: 500 })
  const warrior = makeUnit({ uid: "e_war", side: "enemy", row: "front", templateId: "h_borin", atk: 500 })

  const state = makeState([tank, mage, archer, warrior])

  assert.equal(resolveCombatTarget("p_mage", archer, state.units), "p_tank")
  assert.equal(resolveCombatTarget("p_mage", warrior, state.units), "p_tank")

  const poolArcher = getValidSingleTargetPool(state.units, archer, "player")
  assert.deepEqual(poolArcher.map((u) => u.uid), ["p_tank"])

  const action = aiChooseAction(state, archer)
  assert.notEqual(action.kind, "rowChange")
  if (action.kind === "basic" || action.kind === "skill") {
    assert.equal(action.targetUid, "p_tank")
  }
})

test("Melee non-assassins cannot bypass living front row to snipe backline", () => {
  const tank = makeUnit({ uid: "p_tank", side: "player", row: "front", templateId: "h_otto", hpMax: 8000 })
  const carry = makeUnit({ uid: "p_carry", side: "player", row: "back", templateId: "h_lyrra", hpMax: 2400, hp: 400 })
  const warrior = makeUnit({ uid: "e_war", side: "enemy", row: "front", templateId: "h_borin", atk: 600 })
  const assassin = makeUnit({ uid: "e_sin", side: "enemy", row: "back", templateId: "h_nyx", atk: 600 })

  const state = makeState([tank, carry, warrior, assassin])

  // Melee warrior is blocked onto front row
  assert.equal(resolveCombatTarget("p_carry", warrior, state.units), "p_tank")
  const warPool = getValidSingleTargetPool(state.units, warrior, "player")
  assert.deepEqual(warPool.map((u) => u.uid), ["p_tank"])

  const warAction = aiChooseAction(state, warrior)
  if (warAction.kind === "basic" || warAction.kind === "skill") {
    if (warAction.targetUid) assert.equal(warAction.targetUid, "p_tank")
  }

  // Assassin without active Taunt can still target backline
  assert.equal(resolveCombatTarget("p_carry", assassin, state.units), "p_carry")
})

test("Front-row Tank intercepts ~68% ST damage BEFORE backline personal shield, consumes own shield first, and logs takenUid", () => {
  const tank = makeUnit({ uid: "p_tank", side: "player", row: "front", templateId: "h_otto", hpMax: 10000, def: 120, res: 120 })
  // Tank has a 20% shield (2000 shield HP)
  tank.statuses.push({ id: "s_tank", kind: "shield", value: 0.20, turns: 2, name: "Khiên Thép" })

  const carry = makeUnit({ uid: "p_carry", side: "player", row: "back", templateId: "h_lyrra", hpMax: 3000, def: 120, res: 120 })
  // Carry has a 10% shield (300 shield HP)
  carry.statuses.push({ id: "s_carry", kind: "shield", value: 0.10, turns: 2, name: "Khiên Bảo Hộ" })

  const sniper = makeUnit({ uid: "e_sniper", side: "enemy", row: "back", templateId: "h_lyrra", atk: 1000, spd: 100 })
  const state = makeState([tank, carry, sniper])

  const carryShieldBefore = carry.statuses[0].value
  const tankShieldBefore = tank.statuses[0].value

  performBasicAttack(state, sniper, carry)

  // Tank should have intercepted ~68% via its own shield, taking 0 HP damage itself!
  assert.equal(tank.hp, 10000, "Tank shield absorbs intercepted damage before Tank HP")
  assert.ok(tank.statuses[0].value < tankShieldBefore, "Tank shield should decrease from intercepted damage")
  const minIntercept = Math.round(400 * GLOBAL_COMBAT_PACING_MULT)
  assert.ok((tank.damageTakenTotal ?? 0) > minIntercept, "Tank damageTakenTotal reflects intercepted amount")

  // Carry takes only ~32% after Tank intercept, so Carry HP stays near full & Carry shield absorbs less than raw hit
  assert.ok(carry.hp >= 2850, `Carry HP (${carry.hp}) protected by Tank intercept + own shield`)
  assert.ok(carry.statuses[0].value <= carryShieldBefore)

  // Combat log includes structured takenUid pointing to the Tank
  const interceptLog = state.log.find((l) => l.takenUid === "p_tank" && (l.takenAmount ?? 0) > minIntercept)
  assert.ok(interceptLog, "Intercept log carries takenUid and takenAmount for UI damage-taken stats")
})

test("AoE attacks cap front Tank intercept at 20% for backline and 0% for front allies (no AoE self-nuking)", () => {
  const tank = makeUnit({ uid: "p_tank", side: "player", row: "front", templateId: "h_otto", hpMax: 10000, res: 100 })
  const frontWar = makeUnit({ uid: "p_war", side: "player", row: "front", templateId: "h_borin", hpMax: 5000, res: 100 })
  const backMage = makeUnit({ uid: "p_mage", side: "player", row: "back", templateId: "h_mirelle", hpMax: 4000, res: 100 })
  const backSup = makeUnit({ uid: "p_sup", side: "player", row: "back", templateId: "h_aelinor", hpMax: 4000, res: 100 })

  const caster = makeUnit({ uid: "e_mage", side: "enemy", row: "back", templateId: "h_mirelle", mag: 800, energy: 100 })
  const aoeIdx = caster.skills.findIndex((s) => s.targeting === "all-enemies") as 0 | 1 | 2
  assert.ok(aoeIdx >= 0, "h_mirelle must have an AoE skill")

  const state = makeState([tank, frontWar, backMage, backSup, caster])
  performSkill(state, caster, aoeIdx, null)

  // Inspect intercept logs: should only exist for backline units (max 2), never for p_war
  const tankInterceptLogs = state.log.filter((l) => l.takenUid === "p_tank" && l.text.includes("chịu hộ"))
  assert.equal(tankInterceptLogs.length, 2, "Tank only cushions backline allies during AoE, not frontline allies")
  assert.ok(tankInterceptLogs.every((l) => l.text.includes("(20%)")), "Backline AoE cushion is capped at 20%")
})

test("Ve Binh 2 (tank-intercept-1) protects <30% HP backliner even from Assassins; Ve Binh 3 (tank-fortress-2) heals team 15% on Tank death", () => {
  const tank1 = makeUnit({ uid: "p_t1", side: "player", row: "front", templateId: "h_otto", hpMax: 10000, hp: 10000 })
  const tank2 = makeUnit({ uid: "p_t2", side: "player", row: "front", templateId: "h_morgath", hpMax: 10000, hp: 10000 })
  const tank3 = makeUnit({ uid: "p_t3", side: "player", row: "front", templateId: "h_ksan", hpMax: 10000, hp: 500 })
  const woundedCarry = makeUnit({ uid: "p_carry", side: "player", row: "back", templateId: "h_lyrra", hpMax: 4000, hp: 800 }) // 20% HP (<30%)
  const enemySin = makeUnit({ uid: "e_sin", side: "enemy", row: "back", templateId: "h_nyx", atk: 450 })

  const state = makeState([tank1, tank2, tank3, woundedCarry, enemySin])

  // Assassin strikes <30% HP backline carry: Ve Binh 2 triggers intercept despite Assassin
  performBasicAttack(state, enemySin, woundedCarry)
  const interceptTriggered = state.log.some((l) => l.takenUid && l.text.includes("chịu hộ"))
  assert.equal(interceptTriggered, true, "Ve Binh 2 intercepts damage to <30% HP ally even vs Assassin")

  // Now simulate tank3 dying permanently with Ve Binh 3 active: survivors heal 15% hpMax
  tank1.hp = 5000
  const beforeCarryHp = woundedCarry.hp
  tank3.hp = 0
  syncUnitDeaths(state, enemySin)

  assert.equal(tank1.hp, 5000 + Math.round(tank1.hpMax * 0.15), "Ve Binh 3 heals surviving Tank 15% HP")
  assert.ok(
    woundedCarry.hp > beforeCarryHp,
    `Ve Binh 3 heals surviving Carry (+15% = ${Math.round(woundedCarry.hpMax * 0.15)}) on Tank death`,
  )
})
