import test from "node:test"
import assert from "node:assert/strict"

import {
  DAY_DURATION_MS,
  DIG_COST_GOLD,
  PLAYER_STAT_PER_POINT,
  PLAYER_STAT_POINT_CAPS,
  applyBannerGateToRates,
  getDayCycleProgress,
  getUnlockedSummonMaxRarity,
} from "./progression"
import { DIG_RATES } from "./data/rarity"
import { ITEMS_BY_ID } from "./data/items"
import { getItemSellPrice } from "./equip-roll"
import { HEROES_BY_ID } from "./data/heroes"
import { computeSkillTreePassives } from "./data/skill-tree"
import {
  _setStpCache,
  applySkillTreeToPlayerUnit,
  buildCombatState,
  consumePotionInCombat,
  ownedToUnit,
  performBasicAttack,
  processEndOfTurn,
} from "./engine/combat"
import type { BattleUnit, CombatState, OwnedHero } from "./types"

function makeCombatState(units: BattleUnit[]): CombatState {
  return {
    stage: 1,
    turn: 1,
    round: 1,
    units,
    order: units.map((u) => u.uid),
    activeUnitIndex: 0,
    log: [],
    ended: null,
    awaitingPlayerInput: false,
    watchMode: false,
    watchSpeed: 1,
    potionLastUsedRound: -99,
    reserveUnits: [],
    enemyReserveUnits: [],
  }
}

function makeUnit(overrides: Partial<BattleUnit> = {}): BattleUnit {
  const baseStats = {
    hp: 1000,
    atk: 100,
    mag: 100,
    def: 0,
    res: 0,
    spd: 100,
    crit: 0,
    critDmg: 150,
    acc: 100,
    eva: 0,
    lifesteal: 0,
    ...(overrides.stats ?? {}),
  }
  return {
    uid: overrides.uid ?? Math.random().toString(36).slice(2, 9),
    side: overrides.side ?? "player",
    templateId: overrides.templateId ?? "test_hero",
    name: overrides.name ?? "Test Unit",
    rarity: overrides.rarity ?? "common",
    range: overrides.range ?? "melee",
    role: overrides.role ?? "warrior",
    origins: overrides.origins ?? [],
    level: overrides.level ?? 1,
    hp: overrides.hp ?? baseStats.hp,
    hpMax: overrides.hpMax ?? baseStats.hp,
    energy: overrides.energy ?? 0,
    energyMax: overrides.energyMax ?? 100,
    stats: baseStats,
    row: overrides.row ?? "front",
    skills: overrides.skills ?? ([
      { id: "s1", name: "S1", description: "", cooldown: 0, targeting: "enemy", effects: [], tier: 1 },
      { id: "s2", name: "S2", description: "", cooldown: 0, targeting: "enemy", effects: [], tier: 1 },
      { id: "s3", name: "S3", description: "", cooldown: 0, targeting: "enemy", effects: [], tier: 1 },
    ] as BattleUnit["skills"]),
    skillLevels: overrides.skillLevels ?? [1, 1, 1],
    passiveId: overrides.passiveId ?? "",
    slotIndex: overrides.slotIndex ?? 0,
    cooldowns: overrides.cooldowns ?? [0, 0, 0],
    statuses: overrides.statuses ?? [],
    itemPassives: overrides.itemPassives ?? [],
    synergyText: overrides.synergyText ?? [],
    equipment: overrides.equipment ?? {},
    build: overrides.build ?? "bruiser",
    isDummy: overrides.isDummy,
    isBoss: overrides.isBoss,
    sourceOwnedUid: overrides.sourceOwnedUid,
  }
}

test("DIG_COST_GOLD yields strictly negative EV across Stage 0, 10, and 25+", () => {
  assert.equal(DIG_COST_GOLD, 120)
  for (const clearedStage of [0, 10, 25, 300]) {
    const maxRarity = getUnlockedSummonMaxRarity(clearedStage)
    const rates = applyBannerGateToRates(DIG_RATES, maxRarity)
    let ev = 0
    for (const [rarity, prob] of Object.entries(rates)) {
      if (rarity === "nothing" || prob <= 0) continue
      const pool = Object.values(ITEMS_BY_ID).filter(
        (i) => i.kind === "artifact" && i.rarity === rarity,
      )
      if (pool.length === 0) continue
      const avgSell = pool.reduce((s, it) => s + getItemSellPrice(it), 0) / pool.length
      ev += prob * avgSell
    }
    const roi = ev / DIG_COST_GOLD
    assert.ok(roi < 1, `Expected ROI < 1 at stage ${clearedStage}, got ${roi.toFixed(3)} (EV=${ev.toFixed(2)})`)
  }
})

test("PLAYER_STAT_POINT_CAPS caps ONLY speedBonus and critBonus at 30 points each", () => {
  assert.equal(PLAYER_STAT_POINT_CAPS.speedBonus, 30)
  assert.equal(PLAYER_STAT_POINT_CAPS.critBonus, 30)
  assert.equal(PLAYER_STAT_POINT_CAPS.attackBonus, undefined)
  assert.equal(PLAYER_STAT_POINT_CAPS.magicBonus, undefined)
  assert.equal(PLAYER_STAT_POINT_CAPS.defenseBonus, undefined)
  assert.equal(PLAYER_STAT_POINT_CAPS.hpBonus, undefined)
  assert.equal(PLAYER_STAT_PER_POINT.speedBonus * 30, 60)
  assert.equal(PLAYER_STAT_PER_POINT.critBonus * 30, 30)
})

test("getDayCycleProgress rejects backwards clocks safely", () => {
  const now = 1_000_000
  const futureStart = now + 60_000
  const backwards = getDayCycleProgress(futureStart, now)
  assert.equal(backwards.elapsedMs, 0)
  assert.equal(backwards.isDue, false)

  const due = getDayCycleProgress(now - DAY_DURATION_MS, now)
  assert.equal(due.isDue, true)
})

test("critChainBoost delta never drops unit crit below original value after expiring", () => {
  const stp = computeSkillTreePassives({})
  _setStpCache({ ...stp, critChainBonus: 136 })
  try {
    const caster = makeUnit({
      uid: "c1",
      side: "player",
      stats: { hp: 1000, atk: 100, mag: 0, def: 0, res: 0, spd: 100, crit: 100, critDmg: 100, acc: 100, eva: 0, lifesteal: 0 },
    })
    const target = makeUnit({ uid: "t1", side: "enemy", hp: 5000, hpMax: 5000, stats: { hp: 5000, atk: 10, mag: 0, def: 0, res: 0, spd: 50, crit: 0, critDmg: 100, acc: 100, eva: 0, lifesteal: 0 } })
    const origCrit = 80
    caster.stats.crit = origCrit
    caster.statuses.push({ id: "cu", name: "__crit_up", kind: "__tracker", value: 100, turns: 5 })
    const state = makeCombatState([caster, target])
    performBasicAttack(state, caster, target)
    processEndOfTurn(state, caster)
    processEndOfTurn(state, caster)
    assert.equal(caster.stats.crit, origCrit, `Expected crit to return to ${origCrit}, got ${caster.stats.crit}`)
  } finally {
    _setStpCache(stp)
  }
})

test("lifeLink splits damage to 30% target + 70% protector (100% total, never 130%)", () => {
  const attacker = makeUnit({ uid: "a1", side: "enemy", stats: { hp: 1000, atk: 200, mag: 0, def: 0, res: 0, spd: 100, crit: 0, critDmg: 100, acc: 100, eva: 0, lifesteal: 0 } })
  const target = makeUnit({ uid: "t1", side: "player", hp: 150, hpMax: 1000, stats: { hp: 1000, atk: 50, mag: 0, def: 0, res: 0, spd: 50, crit: 0, critDmg: 100, acc: 100, eva: 0, lifesteal: 0 } })
  const protector = makeUnit({
    uid: "p1",
    side: "player",
    hp: 1000,
    hpMax: 1000,
    itemPassives: [{ kind: "lifeLink", pct: 0.3, description: "test" }],
    stats: { hp: 1000, atk: 50, mag: 0, def: 0, res: 0, spd: 50, crit: 0, critDmg: 100, acc: 100, eva: 0, lifesteal: 0 },
  })
  const state = makeCombatState([attacker, target, protector])
  const beforeTotalHp = target.hp + protector.hp
  performBasicAttack(state, attacker, target)
  const totalLost = beforeTotalHp - (target.hp + protector.hp)
  const targetLost = 150 - target.hp
  const protectorLost = 1000 - protector.hp
  assert.ok(protectorLost > 0, "Protector should intercept 70% of damage")
  assert.ok(
    Math.abs(targetLost / totalLost - 0.3) < 0.05,
    `Expected target share ~30%, got targetLost=${targetLost}, protectorLost=${protectorLost}, total=${totalLost}`,
  )
})

test("Ksan Phản Uy (__phanuy_) reduces outgoing damage and Khiên Thánh does not double-damage ksan.hp", () => {
  const ksanHero = HEROES_BY_ID["h_ksan"]
  assert.ok(ksanHero, "Expected Ksan hero (h_ksan) to exist in HEROES_BY_ID")
  const attackerNormal = makeUnit({ uid: "a_norm", side: "enemy", stats: { hp: 1000, atk: 300, mag: 0, def: 0, res: 0, spd: 100, crit: 0, critDmg: 100, acc: 100, eva: 0, lifesteal: 0 } })
  const dummy1 = makeUnit({ uid: "d1", side: "player", hp: 5000, hpMax: 5000 })
  const state1 = makeCombatState([attackerNormal, dummy1])
  performBasicAttack(state1, attackerNormal, dummy1)
  const normalDmg = 5000 - dummy1.hp

  const attackerDebuffed = makeUnit({
    uid: "a_deb",
    side: "enemy",
    stats: { hp: 1000, atk: 300, mag: 0, def: 0, res: 0, spd: 100, crit: 0, critDmg: 100, acc: 100, eva: 0, lifesteal: 0 },
    statuses: [{ id: "pu", name: "__phanuy_k1", kind: "atkDown", value: 50, turns: 3 }],
  })
  const dummy2 = makeUnit({ uid: "d2", side: "player", hp: 5000, hpMax: 5000 })
  const state2 = makeCombatState([attackerDebuffed, dummy2])
  performBasicAttack(state2, attackerDebuffed, dummy2)
  const debuffedDmg = 5000 - dummy2.hp
  assert.ok(debuffedDmg < normalDmg * 0.65, `Expected __phanuy_ 50% atkDown to reduce damage significantly (normal=${normalDmg}, debuffed=${debuffedDmg})`)

  const ksanUnit = ownedToUnit(
    { uid: "k1", templateId: "h_ksan", level: 10, xp: 0, heroSkillPoints: 0, skillLevels: [1, 1, 1], equipment: {}, equipmentInvUid: {} },
    "player",
  )
  ksanUnit.hp = ksanUnit.hpMax
  ksanUnit.statuses.push({ id: "ks", name: "Khiên Thánh", kind: "shield", value: 1.0, turns: 3 })
  const ally = makeUnit({
    uid: "al1",
    side: "player",
    hp: 1000,
    hpMax: 1000,
    statuses: [{ id: "kr", name: "__ksan_redirect", kind: "__tracker", value: 1, turns: 3 }],
  })
  const enemy = makeUnit({ uid: "en1", side: "enemy", stats: { hp: 1000, atk: 200, mag: 0, def: 0, res: 0, spd: 100, crit: 0, critDmg: 100, acc: 100, eva: 0, lifesteal: 0 } })
  const ksanHpBefore = ksanUnit.hp
  const state3 = makeCombatState([enemy, ally, ksanUnit])
  performBasicAttack(state3, enemy, ally)
  assert.equal(ksanUnit.hp, ksanHpBefore, "Ksan's HP must not be damaged when Khiên Thánh absorbs the hit")
  assert.equal(ally.hp, 1000, "Redirected ally HP must remain intact")
})

test("Lifesteal is capped at 75% and dead units do not trigger thorns", () => {
  const caster = makeUnit({
    uid: "ls1",
    side: "player",
    hp: 100,
    hpMax: 5000,
    stats: { hp: 5000, atk: 400, mag: 0, def: 0, res: 0, spd: 100, crit: 0, critDmg: 100, acc: 100, eva: 0, lifesteal: 200 },
  })
  const target = makeUnit({
    uid: "ls_t",
    side: "enemy",
    hp: 5000,
    hpMax: 5000,
    stats: { hp: 5000, atk: 0, mag: 0, def: 0, res: 0, spd: 10, crit: 0, critDmg: 100, acc: 100, eva: 0, lifesteal: 0 },
  })
  const state = makeCombatState([caster, target])
  performBasicAttack(state, caster, target)
  const dealt = 5000 - target.hp
  const healed = caster.hp - 100
  assert.ok(healed <= Math.ceil(dealt * 0.75) + 1, `Expected lifesteal <= 75% (dealt=${dealt}, healed=${healed})`)

  const killer = makeUnit({
    uid: "kl1",
    side: "player",
    hp: 1000,
    hpMax: 1000,
    stats: { hp: 1000, atk: 500, mag: 0, def: 0, res: 0, spd: 100, crit: 0, critDmg: 100, acc: 100, eva: 0, lifesteal: 0 },
  })
  const fragileThorns = makeUnit({
    uid: "th1",
    side: "enemy",
    hp: 10,
    hpMax: 1000,
    itemPassives: [{ kind: "thorns", pct: 0.5, description: "test" }],
    equipment: { armor: "a_ironwrath" },
  })
  const state2 = makeCombatState([killer, fragileThorns])
  performBasicAttack(state2, killer, fragileThorns)
  assert.equal(fragileThorns.hp, 0)
  assert.equal(killer.hp, 1000, "Dead target must not reflect thorns or ironwrath damage")
})

test("applySkillTreeToPlayerUnit and ownedToUnit preserve sourceOwnedUid parity for Raid", () => {
  const tpl = Object.values(HEROES_BY_ID)[0]
  const owned: OwnedHero = {
    uid: "hero-uid-123",
    templateId: tpl.id,
    level: 20,
    xp: 0,
    heroSkillPoints: 0,
    skillLevels: [1, 1, 1],
    equipment: {},
    equipmentInvUid: {},
  }
  const stp = computeSkillTreePassives({})
  const base = ownedToUnit(owned, "player", { atk: 20, spd: 10, crit: 5 }, { clearedStage: 50, accountLevel: 30 }, [], stp.itemSynergyBonus ?? 0)
  const unit = applySkillTreeToPlayerUnit({ ...base, sourceOwnedUid: owned.uid }, stp)
  assert.equal(unit.sourceOwnedUid, "hero-uid-123")
  assert.ok(unit.stats.spd >= base.stats.spd)
  assert.ok(unit.hpMax > 0)
})

test("buildCombatState deduplicates reserve heroes already in main team", () => {
  const tpl = Object.values(HEROES_BY_ID)[0]
  const h1: OwnedHero = {
    uid: "dup-hero-1",
    templateId: tpl.id,
    level: 5,
    xp: 0,
    heroSkillPoints: 0,
    skillLevels: [1, 1, 1],
    equipment: {},
    equipmentInvUid: {},
  }
  const h2: OwnedHero = {
    uid: "res-hero-2",
    templateId: tpl.id,
    level: 9,
    xp: 0,
    heroSkillPoints: 0,
    skillLevels: [1, 1, 1],
    equipment: {},
    equipmentInvUid: {},
  }
  const cs = buildCombatState({
    gold: 0,
    gems: 0,
    level: 1,
    xp: 0,
    statPoints: 0,
    skillPoints: 0,
    playerStats: { attackBonus: 0, defenseBonus: 0, hpBonus: 0, magicBonus: 0, speedBonus: 0, critBonus: 0 },
    skillTree: { nodes: {} },
    heroes: [h1, h2],
    inventory: [],
    team: ["dup-hero-1", null, null, null, null, null],
    teamRows: ["front", "back", "front", "front", "back", "back"],
    teamReserve: ["dup-hero-1", "res-hero-2", "res-hero-2", null],
    teamReserveRows: ["front", "front", "back", "back"],
    highestStage: 1,
    currentStage: 1,
    clearedStage: 0,
    totalRolls: 0,
    totalDigs: 0,
    battlesWon: 0,
    combat: null,
    notifications: [],
    shopStock: {},
    blessingShards: 0,
    pactShards: 0,
    towerState: null,
    towerRecord: 0,
    towerClaimedMilestones: [],
    questState: { active: [], completed: [], lastRefreshed: 0, killStreak: 0, noDeathStreak: 0, consecutiveWins: 0 },
    activeEvents: [],
    daysSinceLastEvent: 0,
    currentDay: 1,
    dayStartedAt: Date.now(),
    lastClockNow: Date.now(),
    luckBuff: null,
    autoSellRarities: [],
    gachaPity: { gemSinceLegendary: 0, gemSinceMythic: 0, goldSinceEpic: 0 },
    battleHistory: [],
  } as any)
  assert.equal(cs.reserveUnits.length, 1, "Reserve should contain only unique non-main hero")
  assert.equal(cs.reserveUnits[0].level, 9, "Reserve must keep h2 (level 9), not duplicate h1 (level 5)")
})

test("consumePotionInCombat blocks applying potions to enemy units", () => {
  const potionItem = Object.values(ITEMS_BY_ID).find((it) => it.kind === "potion" && it.potion && (it.potion.heal || it.potion.healPct))
  assert.ok(potionItem, "Expected at least one healing potion in ITEMS_BY_ID")
  const player = makeUnit({ uid: "p1", side: "player", hp: 100, hpMax: 1000 })
  const enemy = makeUnit({ uid: "e1", side: "enemy", hp: 100, hpMax: 1000 })
  const cs = makeCombatState([player, enemy])
  const inv = [{ uid: "inv-pot-1", itemId: potionItem!.id, quantity: 1 }]

  const badRes = consumePotionInCombat(cs, "inv-pot-1", "e1", inv)
  assert.equal(badRes.ok, false)
  assert.equal(enemy.hp, 100)
  assert.equal(badRes.nextInventory.length, 1)

  const okRes = consumePotionInCombat(cs, "inv-pot-1", "p1", inv)
  assert.equal(okRes.ok, true)
  assert.ok(player.hp > 100)
  assert.equal(okRes.nextInventory.length, 0)
})

