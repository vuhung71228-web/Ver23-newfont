import test from "node:test"
import assert from "node:assert/strict"

import { HEROES, HEROES_BY_ID } from "./data/heroes"
import { SKILLS } from "./data/skills"
import {
  advanceCombatTurn,
  aspExtraHits,
  computeTurnOrder,
  effectiveAsp,
  effectiveCdr,
  effectiveCooldownFromHaste,
  effectiveSpd,
  performBasicAttack,
  performSkill,
  spdCooldownReduction,
} from "./engine/combat"
import { initializeTargetPins } from "./engine/targeting"
import type { BattleUnit, CombatState, Stats } from "./types"

function makeUnit(opts: {
  uid: string
  side: "player" | "enemy"
  row: "front" | "back"
  slotIndex: number
  templateId?: string
  hp?: number
  hpMax?: number
  spd?: number
  asp?: number
  cdr?: number
  isBoss?: boolean
}): BattleUnit {
  const tpl = HEROES_BY_ID[opts.templateId ?? "h_borin"] ?? HEROES[0]
  const hpMax = opts.hpMax ?? 5000
  const stats: Stats = {
    hp: hpMax,
    atk: 300,
    mag: 300,
    def: 100,
    res: 100,
    spd: opts.spd ?? 100,
    asp: opts.asp ?? 100,
    cdr: opts.cdr ?? 0,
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
    slotIndex: opts.slotIndex,
    templateId: tpl.id,
    name: tpl.name,
    rarity: tpl.rarity,
    effectiveRarity: tpl.rarity,
    sealTiers: 0,
    range: tpl.range,
    role: tpl.role,
    origins: tpl.origins,
    level: 20,
    hp: opts.hp ?? hpMax,
    hpMax,
    energy: 0,
    energyMax: 100,
    stats,
    skills: [SKILLS[tpl.skills[0]], SKILLS[tpl.skills[1]], SKILLS[tpl.skills[2]]],
    skillLevels: [1, 1, 1],
    passiveId: tpl.passiveId,
    cooldowns: [0, 0, 0],
    statuses: [],
    build: tpl.build,
    synergyText: [],
    itemPassives: [],
    equipment: {},
    isBoss: opts.isBoss,
  }
}

function makeState(units: BattleUnit[], round = 1): CombatState {
  return {
    stage: 10,
    turn: 1,
    units,
    order: computeTurnOrder(units, round),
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

test("computeTurnOrder alternates teams starting from the fastest side and drains leftovers cleanly", () => {
  const pFast = makeUnit({ uid: "p_fast", side: "player", row: "front", slotIndex: 0, spd: 130 })
  const pMid  = makeUnit({ uid: "p_mid",  side: "player", row: "front", slotIndex: 1, spd: 110 })
  const pSlow = makeUnit({ uid: "p_slow", side: "player", row: "back",  slotIndex: 2, spd: 80 })
  const eTop  = makeUnit({ uid: "e_top",  side: "enemy",  row: "front", slotIndex: 0, spd: 140 })
  const eLow  = makeUnit({ uid: "e_low",  side: "enemy",  row: "back",  slotIndex: 1, spd: 90 })

  const order = computeTurnOrder([pFast, pMid, pSlow, eTop, eLow], 1)
  // Enemy has fastest unit (140 > 130), so Enemy opens, then alternates E, P, E, P, then remaining P
  assert.deepEqual(order, ["e_top", "p_fast", "e_low", "p_mid", "p_slow"])
})

test("computeTurnOrder breaks exact SPD ties fairly by alternating starting side across rounds", () => {
  const p1 = makeUnit({ uid: "p1", side: "player", row: "front", slotIndex: 0, spd: 110 })
  const p2 = makeUnit({ uid: "p2", side: "player", row: "back",  slotIndex: 1, spd: 90 })
  const e1 = makeUnit({ uid: "e1", side: "enemy",  row: "front", slotIndex: 0, spd: 110 })
  const e2 = makeUnit({ uid: "e2", side: "enemy",  row: "back",  slotIndex: 1, spd: 90 })

  assert.deepEqual(computeTurnOrder([p1, p2, e1, e2], 1), ["p1", "e1", "p2", "e2"])
  assert.deepEqual(computeTurnOrder([p1, p2, e1, e2], 2), ["e1", "p1", "e2", "p2"])
  assert.deepEqual(computeTurnOrder([p1, p2, e1, e2], 3), ["p1", "e1", "p2", "e2"])
})

test("Mid-fight SPD buffs/debuffs dynamically reorder the next round via advanceCombatTurn", () => {
  const pSlow = makeUnit({ uid: "p1", side: "player", row: "front", slotIndex: 0, spd: 80 })
  const eFast = makeUnit({ uid: "e1", side: "enemy",  row: "front", slotIndex: 0, spd: 120 })
  const state = makeState([pSlow, eFast], 1)
  assert.deepEqual(state.order, ["e1", "p1"])

  // Buff pSlow by +80% SPD (80 -> 144 > 120)
  pSlow.statuses.push({ id: "s1", kind: "spdUp", value: 80, turns: 3, name: "Tăng Tốc" })
  assert.ok(effectiveSpd(pSlow) > effectiveSpd(eFast))

  // Finish round 1 -> round 2 recomputes turn order dynamically
  state.activeUnitIndex = state.order.length - 1
  const next = advanceCombatTurn(state)
  assert.equal(next.round, 2)
  assert.deepEqual(next.order, ["p1", "e1"])
})

test("Unified computeTurnOrder preserves Raid boss 2nd action in alternating order", () => {
  const p1 = makeUnit({ uid: "p1", side: "player", row: "front", slotIndex: 0, spd: 110 })
  const p2 = makeUnit({ uid: "p2", side: "player", row: "front", slotIndex: 1, spd: 95 })
  const boss = makeUnit({ uid: "boss", side: "enemy", row: "front", slotIndex: 0, spd: 120, isBoss: true })

  const order = computeTurnOrder([p1, p2, boss], 1)
  assert.deepEqual(order, ["boss", "p1", "boss", "p2"])
})

test("SPD no longer grants extra hits or cooldown reduction; ASP and CDR operate independently", () => {
  // Legacy SPD helper returns 0 even at SPD 250
  assert.equal(spdCooldownReduction(250), 0)

  // High SPD with base ASP 100 yields 0 extra hits
  assert.equal(aspExtraHits(100), 0)
  assert.equal(aspExtraHits(200), 2)
  assert.equal(aspExtraHits(350), 4) // hard cap at 4 extra hits

  // Smooth Ability Haste curve never drops active cooldowns to 0
  assert.equal(effectiveCooldownFromHaste(0, 100), 0)
  assert.equal(effectiveCooldownFromHaste(4, 0), 4)
  assert.equal(effectiveCooldownFromHaste(4, 35), 3)
  assert.equal(effectiveCooldownFromHaste(4, 100), 2)
  assert.equal(effectiveCooldownFromHaste(4, 200), 1)

  // Status modifiers affect only their own stat
  const u = makeUnit({ uid: "u1", side: "player", row: "front", slotIndex: 0, spd: 260, asp: 100, cdr: 0 })
  u.statuses.push({ id: "a1", kind: "aspUp", value: 50, turns: 2, name: "Tăng Tốc Đánh" })
  u.statuses.push({ id: "c1", kind: "cdrUp", value: 100, turns: 2, name: "Giảm Hồi Chiêu" })
  assert.equal(effectiveSpd(u), 260)
  assert.equal(effectiveAsp(u), 150)
  assert.equal(effectiveCdr(u), 100)

  // performSkill uses CDR haste (NOT SPD)
  const highSpdNoCdr = makeUnit({ uid: "p_spd", side: "player", row: "front", slotIndex: 0, templateId: "h_borin", spd: 280, asp: 100, cdr: 0 })
  const eDummy = makeUnit({ uid: "e_d", side: "enemy", row: "front", slotIndex: 0, templateId: "h_otto", hpMax: 20000 })
  const st1 = makeState([highSpdNoCdr, eDummy])
  initializeTargetPins(st1)
  const skillIdx = highSpdNoCdr.skills.findIndex((s) => !s.ultimate && s.cooldown >= 3) as 0 | 1 | 2
  const baseCd = highSpdNoCdr.skills[skillIdx].cooldown
  performSkill(st1, highSpdNoCdr, skillIdx, eDummy)
  assert.equal(highSpdNoCdr.cooldowns[skillIdx], baseCd, "High SPD alone must NOT shorten cooldown")

  const lowSpdHighCdr = makeUnit({ uid: "p_cdr", side: "player", row: "front", slotIndex: 0, templateId: "h_borin", spd: 80, asp: 100, cdr: 100 })
  const eDummy2 = makeUnit({ uid: "e_d2", side: "enemy", row: "front", slotIndex: 0, templateId: "h_otto", hpMax: 20000 })
  const st2 = makeState([lowSpdHighCdr, eDummy2])
  initializeTargetPins(st2)
  performSkill(st2, lowSpdHighCdr, skillIdx, eDummy2)
  assert.equal(lowSpdHighCdr.cooldowns[skillIdx], Math.max(1, Math.round(baseCd / 2)), "CDR haste must shorten cooldown cleanly")
})

test("frenzySword ramps ASP (Attack Speed) without mutating SPD turn order", () => {
  const atk = makeUnit({ uid: "p1", side: "player", row: "front", slotIndex: 0, spd: 100, asp: 100 })
  atk.itemPassives.push({ kind: "frenzySword", spdPerHit: 15, description: "Cuồng Đao" })
  const def = makeUnit({ uid: "e1", side: "enemy", row: "front", slotIndex: 0, hpMax: 20000 })
  const state = makeState([atk, def])
  initializeTargetPins(state)

  performBasicAttack(state, atk, def)
  assert.equal(atk.stats.spd, 100, "frenzySword must NOT change turn-order SPD")
  assert.equal(atk.stats.asp, 115, "frenzySword must increase ASP")
})
