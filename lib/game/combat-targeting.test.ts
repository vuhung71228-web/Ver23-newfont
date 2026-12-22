import test from "node:test"
import assert from "node:assert/strict"

import { HEROES, HEROES_BY_ID } from "./data/heroes"
import { SKILLS } from "./data/skills"
import {
  aiChooseAction,
  getValidSingleTargetPool,
  onUnitTurnStart,
  performBasicAttack,
  performSkill,
  pickSkillRuleTarget,
  resolveCombatTarget,
  syncUnitDeaths,
} from "./engine/combat"
import {
  engageAssassinDuel,
  getExposedBacklineUids,
  getLockedTarget,
  getLockedTargetUid,
  initializeTargetPins,
  syncTargetLocks,
} from "./engine/targeting"
import type { BattleUnit, CombatState, Stats } from "./types"

function makeUnit(opts: {
  uid: string
  side: "player" | "enemy"
  row: "front" | "back"
  slotIndex: number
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
    def: opts.def ?? 100,
    res: opts.res ?? 100,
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
    slotIndex: opts.slotIndex,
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
    skills: [SKILLS[tpl.skills[0]], SKILLS[tpl.skills[1]], SKILLS[tpl.skills[2]]],
    skillLevels: [3, 3, 3],
    passiveId: tpl.passiveId,
    cooldowns: [0, 0, 0],
    statuses: [],
    build: tpl.build,
    synergyText: [],
    itemPassives: [],
    equipment: {},
    damageTakenTotal: 0,
  }
}

function makeState(units: BattleUnit[]): CombatState {
  return {
    stage: 12,
    turn: 1,
    units,
    order: units.map((u) => u.uid),
    activeUnitIndex: 0,
    round: 1,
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

test("All units (including ranged and Assassins) initially pin onto front-row enemies", () => {
  const units = [
    makeUnit({ uid: "p_f1", side: "player", row: "front", slotIndex: 0, templateId: "h_otto" }),
    makeUnit({ uid: "p_f2", side: "player", row: "front", slotIndex: 1, templateId: "h_borin" }),
    makeUnit({ uid: "p_b1", side: "player", row: "back", slotIndex: 2, templateId: "h_lyrra" }),
    makeUnit({ uid: "p_sin", side: "player", row: "back", slotIndex: 3, templateId: "h_nyx" }),
    makeUnit({ uid: "e_f1", side: "enemy", row: "front", slotIndex: 0, templateId: "h_morgath" }),
    makeUnit({ uid: "e_f2", side: "enemy", row: "front", slotIndex: 1, templateId: "h_borin" }),
    makeUnit({ uid: "e_b1", side: "enemy", row: "back", slotIndex: 2, templateId: "h_mirelle" }),
    makeUnit({ uid: "e_b2", side: "enemy", row: "back", slotIndex: 3, templateId: "h_aelinor" }),
  ]
  const state = makeState(units)
  initializeTargetPins(state)

  for (const u of units) {
    const pinned = state.units.find((x) => x.uid === u.pinnedTargetUid)
    assert.ok(pinned, `${u.uid} must have a pinned target at start`)
    assert.equal(pinned.side, u.side === "player" ? "enemy" : "player")
    assert.equal(pinned.row, "front", `${u.uid} (${u.role}) must initially pin front row, not backline`)
  }
})

test("Sticky pin holds even when another enemy drops to low HP; AI & pool honor lock", () => {
  const pTank = makeUnit({ uid: "p_tank", side: "player", row: "front", slotIndex: 0, templateId: "h_otto", hpMax: 9000, hp: 9000 })
  const pLowFront = makeUnit({ uid: "p_low", side: "player", row: "front", slotIndex: 1, templateId: "h_borin", hpMax: 5000, hp: 100 })
  const pCarry = makeUnit({ uid: "p_carry", side: "player", row: "back", slotIndex: 2, templateId: "h_lyrra", hpMax: 2500, hp: 80 })
  const eArcher = makeUnit({ uid: "e_arch", side: "enemy", row: "back", slotIndex: 0, templateId: "h_lyrra" })

  const state = makeState([pTank, pLowFront, pCarry, eArcher])
  eArcher.pinnedTargetUid = "p_tank"
  syncTargetLocks(state)

  assert.equal(getLockedTargetUid(eArcher, state.units), "p_tank")
  assert.deepEqual(getValidSingleTargetPool(state.units, eArcher, "player").map((u) => u.uid), ["p_tank"])
  assert.equal(resolveCombatTarget("p_carry", eArcher, state.units), "p_tank")

  const action = aiChooseAction(state, eArcher)
  if (action.kind === "basic" || action.kind === "skill") {
    if (action.targetUid) assert.equal(action.targetUid, "p_tank")
  }
})

test("Taunt overrides pin temporarily and restores original pin after Taunt expires", () => {
  const pTank = makeUnit({ uid: "p_tank", side: "player", row: "front", slotIndex: 0, templateId: "h_otto" })
  const pWar = makeUnit({ uid: "p_war", side: "player", row: "front", slotIndex: 1, templateId: "h_borin" })
  const eArcher = makeUnit({ uid: "e_arch", side: "enemy", row: "back", slotIndex: 0, templateId: "h_lyrra" })

  const state = makeState([pTank, pWar, eArcher])
  eArcher.pinnedTargetUid = "p_war"
  syncTargetLocks(state)
  assert.equal(getLockedTargetUid(eArcher, state.units), "p_war")

  // pTank applies Taunt
  pTank.statuses.push({ id: "t1", kind: "taunt", value: 1, turns: 1, name: "Khiêu Khích" })
  syncTargetLocks(state)
  assert.equal(eArcher.overrideReason, "taunt")
  assert.equal(getLockedTargetUid(eArcher, state.units), "p_tank")
  assert.equal(eArcher.pinnedTargetUid, "p_war", "Saved original pin must stay intact during taunt")

  // Taunt wears off -> snaps back to saved pin p_war
  pTank.statuses = []
  onUnitTurnStart(eArcher, state)
  assert.equal(eArcher.overrideTargetUid, null)
  assert.equal(getLockedTargetUid(eArcher, state.units), "p_war")
})

test("Flank Exposure (Hở cánh) exact 3x2 avatar occlusion geometry", () => {
  const makeTeam = (side: "player" | "enemy", frontCount: number, backCount: number): BattleUnit[] => {
    const arr: BattleUnit[] = []
    for (let i = 0; i < frontCount; i++) {
      arr.push(makeUnit({ uid: `${side}_f${i}`, side, row: "front", slotIndex: i, templateId: "h_otto" }))
    }
    for (let i = 0; i < backCount; i++) {
      arr.push(makeUnit({ uid: `${side}_b${i}`, side, row: "back", slotIndex: 10 + i, templateId: "h_lyrra" }))
    }
    return arr
  }

  // 3 front vs 3 back -> fully covered
  assert.deepEqual([...getExposedBacklineUids(makeTeam("player", 3, 3), "player")], [])

  // 2 front vs 3 back -> STILL fully covered (every back unit keeps >= 50% cover)
  assert.deepEqual([...getExposedBacklineUids(makeTeam("player", 2, 3), "player")], [])

  // 1 front vs 3 back -> outer two (b0, b2) fully exposed; middle (b1) stays covered!
  assert.deepEqual([...getExposedBacklineUids(makeTeam("player", 1, 3), "player")].sort(), ["player_b0", "player_b2"])

  // 1 front vs 2 back -> both backliners remain 50% covered
  assert.deepEqual([...getExposedBacklineUids(makeTeam("player", 1, 2), "player")], [])

  // 2 front vs 4 back -> outer two (b0, b3) exposed; inner two (b1, b2) covered
  assert.deepEqual([...getExposedBacklineUids(makeTeam("player", 2, 4), "player")].sort(), ["player_b0", "player_b3"])
})

test("Killing 1 of 2 front units opens Hở cánh: killer switches to exposed backliner, other ally stays on remaining front", () => {
  const eF0 = makeUnit({ uid: "e_f0", side: "enemy", row: "front", slotIndex: 0, templateId: "h_borin", hp: 10 })
  const eF1 = makeUnit({ uid: "e_f1", side: "enemy", row: "front", slotIndex: 1, templateId: "h_otto", hp: 8000 })
  const eB0 = makeUnit({ uid: "e_b0", side: "enemy", row: "back", slotIndex: 2, templateId: "h_lyrra" })
  const eB1 = makeUnit({ uid: "e_b1", side: "enemy", row: "back", slotIndex: 3, templateId: "h_mirelle" })
  const eB2 = makeUnit({ uid: "e_b2", side: "enemy", row: "back", slotIndex: 4, templateId: "h_aelinor" })

  const pKiller = makeUnit({ uid: "p_killer", side: "player", row: "front", slotIndex: 0, templateId: "h_borin", atk: 900 })
  const pAlly = makeUnit({ uid: "p_ally", side: "player", row: "front", slotIndex: 1, templateId: "h_otto", atk: 300 })

  const state = makeState([eF0, eF1, eB0, eB1, eB2, pKiller, pAlly])
  initializeTargetPins(state)
  pKiller.pinnedTargetUid = "e_f0"
  pAlly.pinnedTargetUid = "e_f0"

  // Before kill: 2 front vs 3 back -> NO flank exposed
  assert.equal(eB0.flankExposed, false)
  assert.equal(eB1.flankExposed, false)
  assert.equal(eB2.flankExposed, false)

  // Killer kills e_f0 -> 1 front left vs 3 back -> e_b0 and e_b2 fully exposed, e_b1 STILL covered
  performBasicAttack(state, pKiller, eF0)
  assert.equal(eF0.hp, 0)
  assert.equal(eB0.flankExposed, true)
  assert.equal(eB1.flankExposed, false)
  assert.equal(eB2.flankExposed, true)

  // Killer switches pin to an exposed backliner (e_b0), NOT covered middle (e_b1)
  assert.equal(pKiller.pinnedTargetUid, "e_b0")
  assert.equal(getLockedTargetUid(pKiller, state.units), "e_b0")
  // Melee killer CAN actually hit its flank-exposed backliner
  assert.deepEqual(getValidSingleTargetPool(state.units, pKiller, "enemy").map((u) => u.uid), ["e_b0"])

  // Other ally who was also hitting dead e_f0 re-pins onto remaining front unit e_f1
  assert.equal(pAlly.pinnedTargetUid, "e_f1")
})

test("Assassin catching a back-row enemy forces a 1v1 Duel; Taunt overrides Duel temporarily, stealth/death clears Duel", () => {
  const pTank = makeUnit({ uid: "p_tank", side: "player", row: "front", slotIndex: 0, templateId: "h_otto", hpMax: 8000 })
  const pCarry = makeUnit({ uid: "p_carry", side: "player", row: "back", slotIndex: 1, templateId: "h_lyrra", hpMax: 5000 })
  const eTank = makeUnit({ uid: "e_tank", side: "enemy", row: "front", slotIndex: 0, templateId: "h_morgath", hpMax: 8000 })
  const eSin = makeUnit({ uid: "e_sin", side: "enemy", row: "back", slotIndex: 1, templateId: "h_nyx", hpMax: 5000, energy: 100 })

  const state = makeState([pTank, pCarry, eTank, eSin])
  initializeTargetPins(state)
  assert.equal(pCarry.pinnedTargetUid, "e_tank", "Carry initially pins enemy front row")
  assert.equal(eSin.pinnedTargetUid, "p_tank", "Assassin initially pins player front row")

  // Assassin catches pCarry via single-target offensive skill -> leaps & forces 1v1 Duel
  const stSkillIdx = eSin.skills.findIndex((s) => s.targeting === "enemy") as 0 | 1 | 2
  assert.ok(stSkillIdx >= 0, "h_nyx should have a single-target enemy skill")
  performSkill(state, eSin, stSkillIdx, null)

  assert.equal(eSin.pinnedTargetUid, "p_carry")
  assert.equal(pCarry.duelOpponentUid, "e_sin")
  assert.equal(pCarry.overrideReason, "duel")
  assert.equal(getLockedTargetUid(pCarry, state.units), "e_sin", "Back-row victim forced to duel Assassin")

  // If enemy tank Taunts pCarry, Taunt takes priority over Duel temporarily
  eTank.statuses.push({ id: "et1", kind: "taunt", value: 1, turns: 1, name: "Khiêu Khích" })
  syncTargetLocks(state)
  assert.equal(pCarry.overrideReason, "taunt")
  assert.equal(getLockedTargetUid(pCarry, state.units), "e_tank")

  // Once Taunt ends, Duel resumes automatically!
  eTank.statuses = []
  syncTargetLocks(state)
  assert.equal(pCarry.overrideReason, "duel")
  assert.equal(getLockedTargetUid(pCarry, state.units), "e_sin")

  // If Assassin dies, Duel breaks and pCarry returns to its saved front pin (e_tank)
  eSin.hp = 0
  syncUnitDeaths(state, pCarry)
  assert.equal(pCarry.duelOpponentUid, null)
  assert.equal(pCarry.overrideReason, null)
  assert.equal(getLockedTargetUid(pCarry, state.units), "e_tank")
})

test("Direct engageAssassinDuel also breaks cleanly when Assassin enters stealth", () => {
  const pCarry = makeUnit({ uid: "p_carry", side: "player", row: "back", slotIndex: 0, templateId: "h_lyrra" })
  const eFront = makeUnit({ uid: "e_front", side: "enemy", row: "front", slotIndex: 0, templateId: "h_otto" })
  const eSin = makeUnit({ uid: "e_sin", side: "enemy", row: "back", slotIndex: 1, templateId: "h_nyx" })
  const state = makeState([pCarry, eFront, eSin])
  initializeTargetPins(state)

  engageAssassinDuel(state, eSin, pCarry, state.log)
  assert.equal(getLockedTargetUid(pCarry, state.units), "e_sin")

  // Assassin enters stealth -> cannot remain duel target; pCarry snaps back to front pin
  eSin.statuses.push({ id: "st", kind: "__tracker", value: 1, turns: 1, name: "__stealth" })
  syncTargetLocks(state)
  assert.equal(pCarry.duelOpponentUid, null)
  assert.equal(getLockedTarget(pCarry, state.units)?.uid, "e_front")
})

test("targetRule picks lowestHp, highestThreat, and buffed targets, and still yields to active Taunt", () => {
  const caster = makeUnit({ uid: "p_cast", side: "player", row: "back", slotIndex: 0, templateId: "h_nyx" })
  const eTank = makeUnit({ uid: "e_tank", side: "enemy", row: "front", slotIndex: 0, templateId: "h_otto", hpMax: 8000, hp: 7000, atk: 200, mag: 100 })
  const eThreat = makeUnit({ uid: "e_threat", side: "enemy", row: "back", slotIndex: 1, templateId: "h_mirelle", hpMax: 4500, hp: 4000, atk: 120, mag: 950 })
  const eLow = makeUnit({ uid: "e_low", side: "enemy", row: "back", slotIndex: 2, templateId: "h_lyrra", hpMax: 4000, hp: 500, atk: 450, mag: 100 })
  const eBuffed = makeUnit({ uid: "e_buffed", side: "enemy", row: "front", slotIndex: 3, templateId: "h_borin", hpMax: 6000, hp: 5500, atk: 350, mag: 50 })
  eBuffed.statuses.push(
    { id: "b1", kind: "atkUp", value: 30, turns: 2, name: "Cường Công" },
    { id: "b2", kind: "shield", value: 0.2, turns: 2, name: "Khiên" },
  )
  const state = makeState([caster, eTank, eThreat, eLow, eBuffed])
  initializeTargetPins(state)

  assert.equal(pickSkillRuleTarget(state, caster, "lowestHp")?.uid, "e_low")
  assert.equal(pickSkillRuleTarget(state, caster, "highestThreat")?.uid, "e_threat")
  assert.equal(pickSkillRuleTarget(state, caster, "buffed")?.uid, "e_buffed")

  // Active Taunt yields pickSkillRuleTarget to null so caller falls back to Taunt lock (e_tank)
  eTank.statuses.push({ id: "t_ovr", kind: "taunt", value: 1, turns: 1, name: "Khiêu Khích" })
  syncTargetLocks(state)
  assert.equal(pickSkillRuleTarget(state, caster, "lowestHp"), null)
  assert.equal(pickSkillRuleTarget(state, caster, "highestThreat"), null)
  assert.equal(pickSkillRuleTarget(state, caster, "buffed"), null)
  assert.equal(getLockedTargetUid(caster, state.units), "e_tank")
})

test("flankExposed backliner does not receive passive 68% Tank intercept while covered backliner still does", () => {
  const eTank = makeUnit({ uid: "e_tank", side: "enemy", row: "front", slotIndex: 0, templateId: "h_otto", hpMax: 9000, def: 120 })
  const eExposed = makeUnit({ uid: "e_b0", side: "enemy", row: "back", slotIndex: 1, templateId: "h_lyrra", hpMax: 5000, def: 50 })
  const eCovered = makeUnit({ uid: "e_b1", side: "enemy", row: "back", slotIndex: 2, templateId: "h_mirelle", hpMax: 5000, def: 50 })
  const eOther = makeUnit({ uid: "e_b2", side: "enemy", row: "back", slotIndex: 3, templateId: "h_priestess", hpMax: 5000, def: 50 })
  const pAttacker = makeUnit({ uid: "p_att", side: "player", row: "front", slotIndex: 0, templateId: "h_borin", atk: 800 })

  const state = makeState([eTank, eExposed, eCovered, eOther, pAttacker])
  initializeTargetPins(state)
  assert.equal(eExposed.flankExposed, true, "Outer backliner with 1 front vs 3 back is exposed")
  assert.equal(eCovered.flankExposed, false, "Middle backliner with 1 front vs 3 back stays covered")

  // Attack exposed backliner -> Tank must NOT passively absorb 68%
  pAttacker.pinnedTargetUid = eExposed.uid
  const tankDmgBefore = eTank.damageTakenTotal ?? 0
  performBasicAttack(state, pAttacker, eExposed)
  const tankDmgExposed = (eTank.damageTakenTotal ?? 0) - tankDmgBefore
  assert.equal(tankDmgExposed, 0, "Exposed backliner receives no passive Tank cover")

  // Attack covered backliner (make attacker ranged so pool allows) -> Tank intercepts ~68%
  const pRanged = makeUnit({ uid: "p_rng", side: "player", row: "back", slotIndex: 1, templateId: "h_lyrra", atk: 800 })
  state.units.push(pRanged)
  pRanged.pinnedTargetUid = eCovered.uid
  const tankDmgBeforeCov = eTank.damageTakenTotal ?? 0
  const covHpBefore = eCovered.hp
  performBasicAttack(state, pRanged, eCovered)
  const tankDmgCov = (eTank.damageTakenTotal ?? 0) - tankDmgBeforeCov
  const covLoss = covHpBefore - eCovered.hp
  assert.ok(tankDmgCov > covLoss, `Tank should intercept majority of damage to covered backliner (tank=${tankDmgCov}, back=${covLoss})`)
})

test("phantomStep scales with ATK/physical and nanotechStrike scales with MAG", () => {
  const phantom = SKILLS.phantomStep
  assert.ok(phantom, "phantomStep skill must exist")
  const phantomDmg = phantom.effects.filter((e) => Boolean(e.damage))
  assert.ok(phantomDmg.length > 0, "phantomStep must have a damage effect")
  for (const e of phantomDmg) {
    assert.equal(e.damage?.stat, "atk")
    assert.equal(e.damage?.type, "physical")
  }

  const nano = SKILLS.nanotechStrike
  assert.ok(nano, "nanotechStrike skill must exist")
  const nanoDmg = nano.effects.filter((e) => Boolean(e.damage))
  assert.ok(nanoDmg.length > 0, "nanotechStrike must have a damage effect")
  for (const e of nanoDmg) {
    assert.equal(e.damage?.stat, "mag")
  }
})

test("ironBulwark grants 1-turn taunt only to Tanks and never chains when another ally is already taunting", () => {
  const pTank1 = makeUnit({ uid: "p_t1", side: "player", row: "front", slotIndex: 0, templateId: "h_otto", energy: 100 })
  const pTank2 = makeUnit({ uid: "p_t2", side: "player", row: "front", slotIndex: 1, templateId: "h_morgath", energy: 100 })
  const pWar = makeUnit({ uid: "p_war", side: "player", row: "front", slotIndex: 2, templateId: "h_wraithblade", energy: 100 })
  const eFront = makeUnit({ uid: "e_f", side: "enemy", row: "front", slotIndex: 0, templateId: "h_borin", hpMax: 9000 })

  const state = makeState([pTank1, pTank2, pWar, eFront])
  initializeTargetPins(state)

  // Warrior using ironBulwark must NOT self-taunt
  const warIdx = pWar.skills.findIndex((s) => s.id === "ironBulwark") as 0 | 1 | 2
  assert.ok(warIdx >= 0, "h_wraithblade should have ironBulwark")
  performSkill(state, pWar, warIdx, null)
  assert.equal(pWar.statuses.some((s) => s.kind === "taunt" && s.turns > 0), false)

  // First Tank using ironBulwark DOES gain 1-turn taunt
  const t1Idx = pTank1.skills.findIndex((s) => s.id === "ironBulwark") as 0 | 1 | 2
  assert.ok(t1Idx >= 0, "h_otto should have ironBulwark")
  performSkill(state, pTank1, t1Idx, null)
  assert.equal(pTank1.statuses.some((s) => s.kind === "taunt" && s.turns === 1), true)

  // Second Tank using ironBulwark while pTank1 is already taunting must NOT chain a second taunt
  const t2Idx = pTank2.skills.findIndex((s) => s.id === "ironBulwark") as 0 | 1 | 2
  assert.ok(t2Idx >= 0, "h_morgath should have ironBulwark")
  performSkill(state, pTank2, t2Idx, null)
  assert.equal(pTank2.statuses.some((s) => s.kind === "taunt" && s.turns > 0), false)
})

test("Assassin Duel Shield triggers once per 3 rounds and Duel kill momentum grants +20 Energy & 12% heal", () => {
  const eSin = makeUnit({ uid: "e_sin", side: "enemy", row: "back", slotIndex: 0, templateId: "h_nyx", hpMax: 5000, hp: 3000, energy: 40 })
  const pBack1 = makeUnit({ uid: "p_b1", side: "player", row: "back", slotIndex: 0, templateId: "h_lyrra", hpMax: 4000, hp: 4000 })
  const pBack2 = makeUnit({ uid: "p_b2", side: "player", row: "back", slotIndex: 1, templateId: "h_mirelle", hpMax: 4000, hp: 4000 })
  const state = makeState([eSin, pBack1, pBack2])
  state.round = 1
  initializeTargetPins(state)

  // First duel at round 1 grants Khiên Ám Sát
  engageAssassinDuel(state, eSin, pBack1, state.log)
  assert.equal(eSin.statuses.some((s) => s.name === "Khiên Ám Sát"), true)

  // Remove shield and engage another duel at round 2 -> cooldown blocks second shield
  eSin.statuses = []
  state.round = 2
  engageAssassinDuel(state, eSin, pBack2, state.log)
  assert.equal(eSin.statuses.some((s) => s.name === "Khiên Ám Sát"), false)

  // At round 4 (1 + 3), shield is available again on a fresh duel engagement
  const pBack3 = makeUnit({ uid: "p_b3", side: "player", row: "back", slotIndex: 2, templateId: "h_priestess", hpMax: 4000, hp: 4000 })
  state.units.push(pBack3)
  state.round = 4
  engageAssassinDuel(state, eSin, pBack3, state.log)
  assert.equal(eSin.statuses.some((s) => s.name === "Khiên Ám Sát"), true)

  // Winning the 1v1 Duel grants +20 Energy and heals 12% HP max (600)
  pBack1.duelOpponentUid = eSin.uid
  pBack1.hp = 0
  const hpBefore = eSin.hp
  const eBefore = eSin.energy
  syncUnitDeaths(state, eSin)
  assert.equal(eSin.energy, eBefore + 20)
  assert.equal(eSin.hp, hpBefore + Math.round(eSin.hpMax * 0.12))
})

test("Adaptive hybrid skill maelstromBomb scales with MAG on Voss and ATK on Darios", () => {
  const voss = makeUnit({ uid: "p_voss", side: "player", row: "back", slotIndex: 0, templateId: "h_navigator_voss", atk: 100, mag: 900, energy: 100 })
  const eDummy1 = makeUnit({ uid: "e_d1", side: "enemy", row: "front", slotIndex: 0, templateId: "h_borin", hpMax: 20000, def: 100, res: 100 })
  const sVoss = makeState([voss, eDummy1])
  const vossIdx = voss.skills.findIndex((s) => s.id === "maelstromBomb") as 0 | 1 | 2
  assert.ok(vossIdx >= 0, "Voss should have maelstromBomb")
  performSkill(sVoss, voss, vossIdx, eDummy1)
  const vossDmg = 20000 - eDummy1.hp

  const darios = makeUnit({ uid: "p_dar", side: "player", row: "front", slotIndex: 0, templateId: "h_pirateking_darios", atk: 900, mag: 100, energy: 100 })
  const eDummy2 = makeUnit({ uid: "e_d2", side: "enemy", row: "front", slotIndex: 0, templateId: "h_borin", hpMax: 20000, def: 100, res: 100 })
  const sDar = makeState([darios, eDummy2])
  const darIdx = darios.skills.findIndex((s) => s.id === "maelstromBomb") as 0 | 1 | 2
  assert.ok(darIdx >= 0, "Darios should have maelstromBomb")
  performSkill(sDar, darios, darIdx, eDummy2)
  const darDmg = 20000 - eDummy2.hp

  // Both should deal comparable high damage using their dominant stat (not gimped to 100)
  assert.ok(vossDmg > 1500, `Voss (900 MAG) should deal strong maelstromBomb damage, got ${vossDmg}`)
  assert.ok(darDmg > 1500, `Darios (900 ATK) should deal strong maelstromBomb damage, got ${darDmg}`)
  assert.ok(Math.abs(vossDmg - darDmg) / Math.max(vossDmg, darDmg) < 0.15, `Adaptive scaling should match across MAG/ATK (voss=${vossDmg}, darios=${darDmg})`)
})

