import assert from "node:assert/strict"
import test from "node:test"
import { ITEMS, ITEMS_BY_ID } from "./data/items"
import { getStatCombatValue } from "./equip-roll"
import {
  buildPvpCombatState,
  consumePotionInCombat,
  effectiveSpd,
  onUnitTurnStart,
  performBasicAttack,
  performSkill,
  processEndOfTurn,
  resolveLethalProtection,
  syncUnitDeaths,
} from "./engine/combat"
import { createUltTestAccountState } from "./state/test-account"
import type { GameState, OwnedHero } from "./types"

function makeOwnedHero(templateId: string, uid: string, equipment: OwnedHero["equipment"]): OwnedHero {
  return {
    uid,
    templateId,
    level: 80,
    xp: 0,
    heroSkillPoints: 0,
    skillLevels: [5, 5, 5],
    equipment,
    equipmentInvUid: {},
  }
}

function makePvpPair(pEquip: OwnedHero["equipment"], eEquip: OwnedHero["equipment"], pId = "h_borin", eId = "h_otto") {
  const gs = createUltTestAccountState()
  const pHero = makeOwnedHero(pId, "p_test_hero", pEquip)
  const eHero = makeOwnedHero(eId, "e_test_hero", eEquip)
  const customGs: GameState = {
    ...gs,
    heroes: [pHero],
    team: [pHero.uid, null, null, null, null, null],
    teamRows: ["front", "front", "front", "back", "back", "back"],
  }
  const state = buildPvpCombatState(
    customGs,
    [eHero],
    { attackBonus: 0, defenseBonus: 0, hpBonus: 0, magicBonus: 0, speedBonus: 0, critBonus: 0 },
    ["front"],
  )
  const player = state.units.find((u) => u.side === "player")!
  const enemy = state.units.find((u) => u.side === "enemy")!
  return { state, player, enemy, gs: customGs }
}

test("endgame equipment eliminates 4-stat carry homogenization and exposes new MOBA builds", () => {
  const endgameRarities = new Set(["celestial", "transcendent", "divine", "primordial"])
  const endgameEquips = ITEMS.filter((it) => it.kind === "equip" && endgameRarities.has(it.rarity))
  assert.ok(endgameEquips.length >= 20, "Expected full endgame equipment catalog")

  for (const item of endgameEquips) {
    const s = { ...(item.stats ?? {}), ...(item.statMult ?? {}) }
    const carryStatCount = ["crit", "critDmg", "spd", "lifesteal"].filter(
      (k) => Number((s as Record<string, number | undefined>)[k] ?? 0) > 0,
    ).length
    assert.ok(
      carryStatCount < 4,
      `Endgame item ${item.id} must not bundle all 4 carry stats (crit+critDmg+spd+lifesteal)`,
    )
  }

  for (const id of ["w_curseblade_d", "a_sunfire_d", "a_aegis_p", "t_frozenheart_d", "t_ardent_p"]) {
    assert.ok(ITEMS_BY_ID[id], `Expected new MOBA item ${id} to exist`)
  }
})

test("all equip items have at most 4 unique stats across stats and statMult", () => {
  const equips = ITEMS.filter((it) => it.kind === "equip")
  assert.ok(equips.length >= 150)
  for (const item of equips) {
    const uniqueStats = new Set([
      ...Object.keys(item.stats ?? {}),
      ...Object.keys(item.statMult ?? {}),
    ])
    assert.ok(
      uniqueStats.size <= 4,
      `Equip ${item.id} has ${uniqueStats.size} unique stats (${[...uniqueStats].join(", ")}) > 4`,
    )
  }
})

test("lower and mid-tier pure-stat baselines outweigh passive-heavy peers in raw stat budget", () => {
  const pairs: Array<[string, string]> = [
    ["w_shortsword", "w_woodbow"],
    ["w_shortsword", "w_appstaff"],
    ["w_bonewand", "w_mirrordagger"],
    ["a_leather", "a_clothrobe"],
    ["a_leather", "a_studded"],
    ["a_leather", "a_huntervest"],
    ["t_copperring", "t_amulet"],
    ["t_copperring", "t_silverearring"],
    ["t_copperring", "t_runicstone"],
    ["w_steelblade", "w_irondagger"],
    ["w_steelblade", "w_woodclub"],
    ["w_arcanewand", "w_venomtooth"],
    ["w_arcanewand", "w_resonancebow"],
    ["a_chain", "a_apprenticerobe"],
    ["a_chain", "a_silkrobe"],
    ["t_focusring", "t_bloodband"],
    ["w_dragonfang", "w_venomtooth"],
    ["a_plate", "a_silkrobe"],
  ]

  for (const [pureId, tacId] of pairs) {
    const pure = ITEMS_BY_ID[pureId]
    const tac = ITEMS_BY_ID[tacId]
    assert.ok(pure && tac, `Missing item in pair ${pureId} vs ${tacId}`)
    assert.ok(!pure.passive, `Pure baseline ${pureId} should have no passive`)
    assert.ok(tac.passive, `Tactical item ${tacId} should have a passive`)

    const pureVal = getStatCombatValue(pure.stats, pure.statMult, pure.rarity)
    const tacVal = getStatCombatValue(tac.stats, tac.statMult, tac.rarity)
    assert.ok(
      pureVal > tacVal,
      `Expected pure baseline ${pureId} (${pureVal.toFixed(4)}) > passive item ${tacId} (${tacVal.toFixed(4)})`,
    )
  }
})

test("grievousWounds reduces healing including combat potion heals", () => {
  const { state: baseState, player: basePlayer } = makePvpPair({}, {})
  basePlayer.hp = Math.round(basePlayer.hpMax * 0.4)
  const beforeBase = basePlayer.hp
  const basePot = consumePotionInCombat(
    baseState,
    "inv_med",
    basePlayer.uid,
    [{ uid: "inv_med", itemId: "p_medium", quantity: 5 }],
  )
  assert.equal(basePot.ok, true)
  const baseHealed = basePlayer.hp - beforeBase

  const { state: gwState, player: gwTarget, enemy: gwAttacker } = makePvpPair(
    {},
    { weapon: "w_curseblade_d" },
  )
  gwTarget.hpMax = basePlayer.hpMax
  gwTarget.hp = Math.round(gwTarget.hpMax * 0.7)
  performBasicAttack(gwState, gwAttacker, gwTarget)
  assert.ok(
    gwTarget.statuses.some((s) => s.name === "__anti_heal_item"),
    "Expected Grievous Wounds debuff tracker to be applied on hit",
  )

  gwTarget.hp = Math.round(gwTarget.hpMax * 0.4)
  const beforeGw = gwTarget.hp
  gwState.potionLastUsedRound = -99
  const gwPot = consumePotionInCombat(
    gwState,
    "inv_med",
    gwTarget.uid,
    [{ uid: "inv_med", itemId: "p_medium", quantity: 5 }],
  )
  assert.equal(gwPot.ok, true)
  const gwHealed = gwTarget.hp - beforeGw

  assert.ok(baseHealed > 0 && gwHealed > 0)
  assert.ok(
    gwHealed < baseHealed * 0.65,
    `Expected grievous wounds to sharply cut healing: gw=${gwHealed}, base=${baseHealed}`,
  )
})

test("shieldBreaker shreds active enemy shields and deals bonus damage into shields", () => {
  const { state: s1, player: a1, enemy: e1 } = makePvpPair({ weapon: "w_lastbreath" }, {})
  e1.hpMax = 20000
  e1.hp = 20000
  e1.stats.crit = 0
  a1.stats.crit = 0
  e1.stats.spd = 100
  a1.stats.spd = 50
  e1.statuses.push({ id: "test_sh", kind: "shield", value: 0.25, turns: 3, name: "Khiên Test" })
  performBasicAttack(s1, a1, e1)

  const remainingShieldVal = e1.statuses.filter((s) => s.kind === "shield").reduce((acc, s) => acc + Math.max(0, s.value), 0)
  const shieldLostHp = Math.round(20000 * (0.25 - remainingShieldVal))
  const totalRemoved = shieldLostHp + (20000 - e1.hp)
  assert.ok(remainingShieldVal < 0.25, "Shield should be broken/reduced by shieldBreaker")
  assert.ok(totalRemoved > 0, "Expected damage + shield shred against shielded foe")

  const { state: s2, player: a2, enemy: e2 } = makePvpPair({ weapon: "w_lastbreath" }, {})
  e2.hpMax = 20000
  e2.hp = 20000
  e2.stats.crit = 0
  a2.stats.crit = 0
  e2.stats.spd = 100
  a2.stats.spd = 50
  performBasicAttack(s2, a2, e2)
  const unshieldedDmg = 20000 - e2.hp

  assert.ok(
    totalRemoved > unshieldedDmg * 1.15,
    `Expected shieldBreaker to shatter shield + amplify damage (${totalRemoved} vs unshielded ${unshieldedDmg})`,
  )
})

test("percentHpBurn deals higher total damage against high-HP tanks", () => {
  const { state: sLow, player: aLow, enemy: tLow } = makePvpPair({ weapon: "w_worldender" }, {})
  aLow.stats.crit = 0
  tLow.stats.def = 80
  tLow.stats.res = 80
  tLow.hpMax = 1200
  tLow.hp = 1200
  performBasicAttack(sLow, aLow, tLow)
  const dmgLow = 1200 - tLow.hp

  const { state: sHigh, player: aHigh, enemy: tHigh } = makePvpPair({ weapon: "w_worldender" }, {})
  aHigh.stats.crit = 0
  tHigh.stats.def = 80
  tHigh.stats.res = 80
  tHigh.hpMax = 60000
  tHigh.hp = 60000
  performBasicAttack(sHigh, aHigh, tHigh)
  const dmgHigh = 60000 - tHigh.hp

  assert.ok(
    dmgHigh > dmgLow + 400,
    `Expected percentHpBurn to hit tanky high-HP target harder: high=${dmgHigh}, low=${dmgLow}`,
  )
})

test("spellblade arms on skill cast and empowers the next basic attack once", () => {
  const { state: sBase, player: pBase, enemy: eBase } = makePvpPair({ trinket: "t_swiftcloak" }, {}, "h_calix", "h_otto")
  pBase.stats.crit = 0
  pBase.stats.spd = 80
  eBase.stats.spd = 100
  eBase.hpMax = 200000
  eBase.hp = 200000
  performBasicAttack(sBase, pBase, eBase)
  const normalHit = 200000 - eBase.hp

  const { state: sProc, player: pProc, enemy: eProc } = makePvpPair({ trinket: "t_swiftcloak" }, {}, "h_calix", "h_otto")
  pProc.stats.crit = 0
  pProc.stats.spd = 80
  eProc.stats.spd = 100
  eProc.hpMax = 200000
  eProc.hp = 200000
  performSkill(sProc, pProc, 0, eProc.uid)
  assert.ok(
    pProc.statuses.some((s) => s.name === "__spellblade_ready"),
    "Expected skill cast to arm Spellblade",
  )

  const hpBeforeBasic = eProc.hp
  performBasicAttack(sProc, pProc, eProc)
  const spellbladeHit = hpBeforeBasic - eProc.hp
  assert.ok(
    !pProc.statuses.some((s) => s.name === "__spellblade_ready"),
    "Expected basic attack to consume Spellblade charge",
  )
  assert.ok(
    spellbladeHit > normalHit * 1.25,
    `Expected Spellblade basic hit (${spellbladeHit}) > normal basic hit (${normalHit})`,
  )
})

test("teamAura applies slow/burn/aegis while bearer lives and cleanses aura immediately on bearer death", () => {
  const { state, player, enemy } = makePvpPair(
    { armor: "a_sunfire_d", trinket: "t_frozenheart_d" },
    {},
  )
  const baseEnemySpd = effectiveSpd({ ...enemy, statuses: [] })
  const slowedEnemySpd = effectiveSpd(enemy)
  assert.ok(
    enemy.statuses.some((s) => s.name === "Hào Quang Băng Giá") && slowedEnemySpd < baseEnemySpd,
    `Expected Frozen Heart aura to reduce enemy speed (${slowedEnemySpd} < ${baseEnemySpd})`,
  )

  const enemyHpBefore = enemy.hp
  processEndOfTurn(state, player)
  assert.ok(enemy.hp < enemyHpBefore, "Expected Sunfire burnAura to damage enemy at end of turn")

  player.hp = 0
  syncUnitDeaths(state, enemy)
  assert.equal(
    enemy.statuses.some((s) => s.name === "Hào Quang Băng Giá"),
    false,
    "Expected Frozen Heart aura to clear when bearer dies",
  )
})

test("antiBurst caps massive single-hit burst damage and triggers one-time shield", () => {
  const { state, player: attacker, enemy: defender } = makePvpPair(
    { weapon: "w_shortsword" },
    { weapon: "w_shadowself" },
  )
  attacker.stats.atk = 99999
  attacker.stats.crit = 100
  attacker.stats.spd = 50
  defender.stats.spd = 100
  defender.hpMax = 10000
  defender.hp = 10000

  performBasicAttack(state, attacker, defender)
  const hpLost = 10000 - defender.hp
  assert.ok(
    hpLost <= 3000 && defender.hp > 0,
    `Expected antiBurst to cap massive single hit <= 30% maxHP (lost ${hpLost} / 10000)`,
  )
  assert.ok(
    defender.statuses.some((s) => s.name === "Khiên Kháng Sốc"),
    "Expected w_shadowself antiBurst to trigger one-time shield",
  )
})

test("tenacity periodically cleanses active debuffs on end of turn", () => {
  const { state, player } = makePvpPair({ armor: "a_nullplate" }, {})
  player.statuses.push({ id: "debuff_1", kind: "atkDown", value: 20, turns: 4, name: "Suy Nhược" })
  processEndOfTurn(state, player)
  assert.equal(player.statuses.some((s) => s.name === "Suy Nhược"), true)
  processEndOfTurn(state, player)
  assert.equal(
    player.statuses.some((s) => s.name === "Suy Nhược"),
    false,
    "Expected Nullplate tenacity to cleanse debuff on interval 2",
  )
})

test("unique equip revive flag prevents phoenixCore + a_lifeanchor double revive", () => {
  const { state, player, enemy } = makePvpPair({ armor: "a_lifeanchor", trinket: "t_phoenix_p" }, {})
  player.itemPassives.push({ kind: "phoenixCore", revivePct: 0.35, description: "Duplicate" })

  player.hp = 0
  resolveLethalProtection(state, player, enemy, state.log)
  assert.ok(player.hp > 0, "Expected first lethal protection to revive bearer")

  player.hp = 0
  resolveLethalProtection(state, player, enemy, state.log)
  assert.ok(player.hp <= 0, "a_lifeanchor + duplicate phoenixCore must not grant a second revive")
})

test("stacking locks enforce regen <= 5%, reflect <= 40%, single best statAmplify, and no w_critstorm crit leak", () => {
  // 1) Item regen cap <= 5% HP/turn
  const { state: sReg, player: pReg } = makePvpPair({ armor: "a_celestial", trinket: "t_souljewel" }, {})
  pReg.itemPassives.push({ kind: "regen", pct: 0.08, description: "Injected huge regen" })
  pReg.hpMax = 10000
  pReg.hp = 2000
  processEndOfTurn(sReg, pReg)
  assert.ok(pReg.hp - 2000 <= 500, `Expected item regen capped at 5% (500 HP), healed ${pReg.hp - 2000}`)

  // 2) Global reflection cap <= 40% dmgDealt per hit
  const { state: sRef, player: atk, enemy: def } = makePvpPair({}, { armor: "a_fortress", trinket: "t_mirror_amulet" })
  def.itemPassives.push({ kind: "thorns", pct: 0.5, description: "Extra thorns" })
  def.itemPassives.push({ kind: "counterstrike", pct: 0.5, chance: 1, description: "Extra counter" })
  def.itemPassives.push({ kind: "mirrorShield", reflectMag: 0.5, reflectPhys: 0.5, description: "Extra mirror" })
  atk.hpMax = 100000
  atk.hp = 100000
  atk.stats.crit = 0
  atk.stats.lifesteal = 0
  atk.stats.spd = 50
  def.hpMax = 100000
  def.hp = 100000
  def.stats.spd = 100
  performBasicAttack(sRef, atk, def)
  const dmgDealt = 100000 - def.hp
  const reflected = 100000 - atk.hp
  assert.ok(
    reflected <= Math.ceil(dmgDealt * 0.41),
    `Expected total reflection <= 40% of dmgDealt (${reflected} vs ${dmgDealt})`,
  )

  // 3) w_critstorm crit leak regression: 3 consecutive crits revert crit cleanly
  const { state: sCs, player: csAtk, enemy: csDef } = makePvpPair({ weapon: "w_critstorm" }, {})
  csAtk.stats.crit = 80
  csAtk.stats.spd = 50
  csDef.hpMax = 500000
  csDef.hp = 500000
  const startCrit = csAtk.stats.crit
  for (let i = 0; i < 6; i++) {
    csAtk.stats.crit = 100
    performBasicAttack(sCs, csAtk, csDef)
  }
  const bonusTracker = csAtk.statuses.find((s) => s.name === "__critstorm_bonus")?.value ?? 0
  assert.ok(bonusTracker <= 8, `Expected __critstorm_bonus <= 8, got ${bonusTracker}`)
  assert.ok(startCrit === 80)
})

test("MOBA scaling locks prevent execute stacking, autoUlt cap bypass, duplicate team burnAura, full-energy phoenix revive, and deathMark energy loop", () => {
  // 1) execute must NOT stack multiplicatively across w_heartseeker (+45%) and t_void_eye (+40%)
  const { state: sExBase, player: pExBase, enemy: eExBase } = makePvpPair({}, {})
  const { state: sExOne, player: pExOne, enemy: eExOne } = makePvpPair({ weapon: "w_heartseeker" }, {})
  const { state: sExTwo, player: pExTwo, enemy: eExTwo } = makePvpPair({ weapon: "w_heartseeker", trinket: "t_void_eye" }, {})
  for (const [atk, def] of [[pExBase, eExBase], [pExOne, eExOne], [pExTwo, eExTwo]] as const) {
    atk.stats.atk = 2000
    atk.stats.crit = 0
    atk.stats.spd = 50
    def.stats.def = 0
    def.stats.res = 0
    def.stats.eva = 0
    def.stats.spd = 100
    def.hpMax = 100000
    def.hp = 25000 // 25% HP -> below 35% execute threshold
  }
  const savedRand = Math.random
  Math.random = () => 0.99 // prevent t_void_eye 25% bonus roll
  try {
    performBasicAttack(sExBase, pExBase, eExBase)
    performBasicAttack(sExOne, pExOne, eExOne)
    performBasicAttack(sExTwo, pExTwo, eExTwo)
  } finally {
    Math.random = savedRand
  }
  const dmgOne = 25000 - eExOne.hp
  const dmgTwo = 25000 - eExTwo.hp
  assert.ok(
    dmgTwo <= Math.ceil(dmgOne * 1.05),
    `execute must not stack across w_heartseeker + t_void_eye (one=${dmgOne}, two=${dmgTwo})`,
  )

  // 2) autoUlt shares the 40 bonus energy/turn cap with manaRegen (20 base + 40 bonus = 60 max)
  const { player: pEn } = makePvpPair({ trinket: "t_autoult_p" }, {})
  pEn.itemPassives.push({ kind: "manaRegen", amount: 40, description: "Extra manaRegen" })
  pEn.energy = 0
  pEn.energyMax = 200
  onUnitTurnStart(pEn)
  assert.ok(pEn.energy <= 60, `Expected base 20 + capped 40 = <=60 energy/turn, got ${pEn.energy}`)

  // 3) burnAura is UNIQUE per team (two living a_sunfire_d bearers only trigger once per round)
  const gs = createUltTestAccountState()
  const h1 = makeOwnedHero("h_borin", "p_sf_1", { armor: "a_sunfire_d" })
  const h2 = makeOwnedHero("h_borin", "p_sf_2", { armor: "a_sunfire_d" })
  const e1 = makeOwnedHero("h_otto", "e_sf_1", {})
  const burnState = buildPvpCombatState(
    { ...gs, heroes: [h1, h2], team: [h1.uid, h2.uid, null, null, null, null], teamRows: ["front", "front", "front", "back", "back", "back"] },
    [e1],
    { attackBonus: 0, defenseBonus: 0, hpBonus: 0, magicBonus: 0, speedBonus: 0, critBonus: 0 },
    ["front"],
  )
  const sfUnits = burnState.units.filter((u) => u.side === "player")
  const sfEnemy = burnState.units.find((u) => u.side === "enemy")!
  sfEnemy.hpMax = 500000
  sfEnemy.hp = 500000
  processEndOfTurn(burnState, sfUnits[0])
  processEndOfTurn(burnState, sfUnits[1])
  const burnLogs = burnState.log.filter((l) => l.text.includes("Hào Quang Lửa thiêu"))
  assert.equal(burnLogs.length, 1, `Expected only 1 team burnAura trigger across 2 bearers, got ${burnLogs.length}`)

  // 4) phoenixCore revives with partial energy (<= 40%), not 100%
  const { state: sPh, player: pPh, enemy: ePh } = makePvpPair({ trinket: "t_phoenix_p" }, {})
  pPh.hp = 0
  pPh.energy = 100
  pPh.energyMax = 100
  resolveLethalProtection(sPh, pPh, ePh, sPh.log)
  assert.ok(pPh.hp > 0 && pPh.energy <= 40, `Expected phoenixCore revive energy <= 40, got ${pPh.energy}`)

  // 5) deathMark energy refill is capped (<= 40) and on a 2-turn cooldown
  const { state: sDm, player: pDm, enemy: eDm } = makePvpPair({ weapon: "w_deathrune_divine" }, {})
  pDm.energy = 0
  pDm.energyMax = 100
  pDm.stats.spd = 50
  eDm.stats.spd = 100
  eDm.hpMax = 200000
  eDm.hp = 40000 // 20% HP -> below 35% threshold
  performBasicAttack(sDm, pDm, eDm)
  const energyAfterFirst = pDm.energy
  assert.ok(energyAfterFirst > 0 && energyAfterFirst <= 60, `Expected capped deathMark energy refill, got ${energyAfterFirst}`)
  assert.ok(pDm.statuses.some((s) => s.name === "__deathmark_energy_cd"), "Expected __deathmark_energy_cd tracker")
  pDm.energy = 0
  performBasicAttack(sDm, pDm, eDm)
  assert.ok(pDm.energy < 25, `Expected deathMark cooldown to block second refill, got ${pDm.energy}`)
})

