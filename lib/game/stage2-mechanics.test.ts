import assert from "node:assert/strict"
import test from "node:test"
import {
  applyWarFire,
  GLOBAL_COMBAT_PACING_MULT,
  performBasicAttack,
  performSkill,
  WAR_FIRE_START_ROUND,
} from "./engine/combat"
import { applyHookDamage } from "./data/blessings"
import { SKILLS } from "./data/skills"
import type { BattleUnit, CombatState, Role, Skill, Stats } from "./types"

function baseStats(overrides: Partial<Stats> = {}): Stats {
  return {
    hp: 10000,
    atk: 400,
    mag: 0,
    def: 500,
    res: 500,
    spd: 100,
    asp: 100,
    cdr: 0,
    crit: 0,
    critDmg: 150,
    acc: 100,
    eva: 0,
    lifesteal: 0,
    ...overrides,
  }
}

function makeSkill(id: string, overrides: Partial<Skill> = {}): Skill {
  return {
    id,
    name: id,
    description: id,
    cooldown: 4,
    targeting: "enemy",
    effects: [{ damage: { scale: 1.0, stat: "atk", type: "physical" } }],
    ...overrides,
  }
}

function makeUnit(opts: {
  uid: string
  side: "player" | "enemy"
  role?: Role
  row?: "front" | "back"
  slotIndex?: number
  templateId?: string
  stats?: Partial<Stats>
  skills?: [Skill, Skill, Skill]
  passiveId?: string
}): BattleUnit {
  const st = baseStats(opts.stats)
  const fallback = makeSkill("slash")
  return {
    uid: opts.uid,
    templateId: opts.templateId ?? opts.uid,
    name: opts.uid,
    rarity: "epic",
    role: opts.role ?? "warrior",
    range: opts.row === "back" ? "ranged" : "melee",
    origins: [],
    side: opts.side,
    row: opts.row ?? "front",
    slotIndex: opts.slotIndex ?? 0,
    level: 20,
    stats: st,
    hp: st.hp,
    hpMax: st.hp,
    energy: 100,
    energyMax: 100,
    skills: opts.skills ?? [fallback, fallback, fallback],
    skillLevels: [1, 1, 1],
    cooldowns: [0, 0, 0],
    passiveId: opts.passiveId ?? "",
    statuses: [],
    equipment: {},
    itemPassives: [],
    synergyText: [],
    damageDealtTotal: 0,
    damageTakenTotal: 0,
    healingDoneTotal: 0,
    kills: 0,
  } as BattleUnit
}

function makeState(units: BattleUnit[], round = 1): CombatState {
  return {
    stage: 1,
    round,
    turn: 1,
    units,
    order: units.map((u) => u.uid),
    activeUnitIndex: 0,
    ended: null,
    log: [],
    awaitingPlayerInput: false,
    watchMode: false,
    watchSpeed: 1,
    potionLastUsedRound: -99,
  } as CombatState
}

test("True damage skill bypasses both target personal shield and Tank Intercept shield", () => {
  const trueSkill = makeSkill("truePierce", {
    effects: [{ damage: { scale: 2.0, stat: "atk", type: "true" } }],
  })
  const attacker = makeUnit({
    uid: "atk",
    side: "player",
    role: "marksman",
    row: "back",
    stats: { atk: 500, crit: 0 },
    skills: [trueSkill, trueSkill, trueSkill],
  })
  const tank = makeUnit({
    uid: "tank",
    side: "enemy",
    role: "tank",
    row: "front",
    stats: { hp: 10000, def: 1000, res: 1000 },
  })
  tank.statuses.push({ id: "tsh", kind: "shield", value: 0.30, turns: 3, name: "Khiên Tank" })

  const carry = makeUnit({
    uid: "carry",
    side: "enemy",
    role: "mage",
    row: "back",
    stats: { hp: 10000, def: 1000, res: 1000 },
  })
  carry.statuses.push({ id: "csh", kind: "shield", value: 0.30, turns: 3, name: "Khiên Carry" })

  const st = makeState([attacker, tank, carry])
  performSkill(st, attacker, 0, carry.uid)

  assert.equal(tank.statuses[0].value, 0.30, "Tank shield must remain untouched by true damage")
  assert.equal(carry.statuses[0].value, 0.30, "Carry shield must remain untouched by true damage")
  assert.ok(tank.hp < 10000, "Tank intercepted true damage hits HP directly")
  assert.ok(carry.hp < 10000, "Carry remaining true damage hits HP directly")
})

test("True damage bypasses Khiên Thánh redirect shield", () => {
  const trueSkill = makeSkill("truePierce", {
    effects: [{ damage: { scale: 2.0, stat: "atk", type: "true" } }],
  })
  const attacker = makeUnit({
    uid: "atk",
    side: "player",
    role: "marksman",
    row: "back",
    stats: { atk: 500 },
    skills: [trueSkill, trueSkill, trueSkill],
  })
  const ksan = makeUnit({
    uid: "ksan",
    side: "enemy",
    role: "tank",
    row: "front",
    passiveId: "p_ksan",
    stats: { hp: 10000 },
  })
  // Note: simulate exact Ksan passive check or target shield directly
  ksan.statuses.push({ id: "ks", kind: "shield", value: 0.50, turns: 3, name: "Khiên Thánh" })
  const ally = makeUnit({
    uid: "ally",
    side: "enemy",
    role: "mage",
    row: "back",
    stats: { hp: 10000 },
  })
  ally.statuses.push({ id: "kr", kind: "__tracker", value: 1, turns: 3, name: "__ksan_redirect" })
  ally.statuses.push({ id: "as", kind: "shield", value: 0.40, turns: 3, name: "Khiên" })

  const st = makeState([attacker, ksan, ally])
  performSkill(st, attacker, 0, ally.uid)

  assert.equal(ksan.statuses[0].value, 0.50, "Khiên Thánh must not absorb true damage")
  assert.equal(ally.statuses.find((s) => s.kind === "shield")?.value, 0.40, "Target shield must not absorb true damage")
  assert.ok(ally.hp < 10000, "True damage must pierce directly to HP")
})

test("applyHookDamage bypasses shields when dmgType === 'true'", () => {
  const target = makeUnit({ uid: "tgt", side: "enemy", stats: { hp: 5000 } })
  target.statuses.push({ id: "sh", kind: "shield", value: 0.50, turns: 2, name: "Khiên Thử" })
  const st = makeState([target])

  const dealt = applyHookDamage(st, undefined, target, 800, st.log, { dmgType: "true" })
  assert.equal(dealt, 800)
  assert.equal(target.hp, 4200, "True hook damage hits HP directly")
  assert.equal(target.statuses[0].value, 0.50, "Shield must stay intact against true hook damage")
})

test("Chiến Hỏa pierces existing shields and weakens newly applied shields", () => {
  const shieldSkill = makeSkill("grantShield", {
    targeting: "self",
    effects: [{ status: { kind: "shield", value: 0.50, turns: 2, name: "Khiên Mới" } }],
  })
  const tank = makeUnit({
    uid: "tank",
    side: "player",
    role: "tank",
    stats: { hp: 10000 },
    skills: [shieldSkill, shieldSkill, shieldSkill],
  })
  tank.statuses.push({ id: "old", kind: "shield", value: 0.40, turns: 3, name: "Khiên Cũ" })

  // Stage 4 Chiến Hỏa = round 13 completed (state.round = 14) -> 8% true dmg, -40% heal & shield
  const st = makeState([tank], WAR_FIRE_START_ROUND + 4)
  applyWarFire(st)

  assert.equal(tank.hp, 9200, "Chiến Hỏa deals 8% HP true damage straight through shield")
  assert.equal(tank.statuses.find((s) => s.id === "old")?.value, 0.40, "Existing shield is not consumed by Chiến Hỏa")

  performSkill(st, tank, 0, null)
  const newShield = tank.statuses.find((s) => s.name === "Khiên Mới")
  assert.ok(newShield, "New shield should be applied")
  assert.ok(Math.abs(newShield.value - 0.30) < 0.001, `Expected 0.50 * (1 - 0.40) = 0.30 shield under Chiến Hỏa stage 4, got ${newShield.value}`)
})

test("Hidden role multipliers removed: Assassin vs backline and Warrior vs Tank match baseline", () => {
  const atkStats = { atk: 400, mag: 0, crit: 0, acc: 100 }
  const tgtStats = { hp: 20000, def: 600, res: 600, eva: 0 }

  // Compare Assassin vs Mage (backline) against Warrior vs Mage (backline) — both use ATK basic attack
  const sin = makeUnit({ uid: "sin", side: "player", role: "assassin", row: "front", stats: atkStats })
  const warA = makeUnit({ uid: "warA", side: "player", role: "warrior", row: "front", stats: atkStats })
  const back1 = makeUnit({ uid: "b1", side: "enemy", role: "mage", row: "back", stats: tgtStats })
  const back2 = makeUnit({ uid: "b2", side: "enemy", role: "mage", row: "back", stats: tgtStats })

  performBasicAttack(makeState([sin, back1]), sin, back1)
  performBasicAttack(makeState([warA, back2]), warA, back2)
  assert.ok(20000 - back1.hp > 50, "Expected meaningful ATK damage to verify comparison")
  assert.equal(20000 - back1.hp, 20000 - back2.hp, "Assassin no longer receives hidden 1.32x/+40% pen backline bonus")

  // Compare Warrior vs front-row Tank against Assassin vs front-row Tank — both use ATK basic attack
  const war = makeUnit({ uid: "war", side: "player", role: "warrior", row: "front", stats: atkStats })
  const sinB = makeUnit({ uid: "sinB", side: "player", role: "assassin", row: "front", stats: atkStats })
  const tank1 = makeUnit({ uid: "t1", side: "enemy", role: "tank", row: "front", stats: tgtStats })
  const tank2 = makeUnit({ uid: "t2", side: "enemy", role: "tank", row: "front", stats: tgtStats })

  performBasicAttack(makeState([war, tank1]), war, tank1)
  performBasicAttack(makeState([sinB, tank2]), sinB, tank2)
  assert.ok(20000 - tank1.hp > 50, "Expected meaningful ATK damage to verify comparison")
  assert.equal(20000 - tank1.hp, 20000 - tank2.hp, "Warrior no longer receives hidden 1.35x/+35% pen vs Tank bonus")
})

test("Adaptive skills scale with higher of ATK/MAG (chainLightning, earthquake, seaSerpentSummon, dragonBreath)", () => {
  assert.equal(SKILLS.chainLightning.adaptive, true)
  assert.equal(SKILLS.earthquake.adaptive, true)
  assert.equal(SKILLS.seaSerpentSummon.adaptive, true)
  assert.equal(SKILLS.dragonBreath.adaptive, true)

  // h_kael (ATK 800, MAG 10) casting chainLightning should hit hard with physical ATK scaling
  const kael = makeUnit({
    uid: "kael",
    side: "player",
    role: "warrior",
    templateId: "h_kael",
    stats: { atk: 800, mag: 10 },
    skills: [SKILLS.chainLightning, SKILLS.chainLightning, SKILLS.chainLightning],
  })
  const e1 = makeUnit({ uid: "e1", side: "enemy", stats: { hp: 20000, def: 200, res: 200 } })
  performSkill(makeState([kael, e1]), kael, 0, e1.uid)
  const minAdaptiveDmg = Math.round(1500 * GLOBAL_COMBAT_PACING_MULT)
  assert.ok(20000 - e1.hp > minAdaptiveDmg, `Expected ATK-adaptive chainLightning damage > ${minAdaptiveDmg}, got ${20000 - e1.hp}`)

  // h_tideguard (ATK 500, MAG 0) casting seaSerpentSummon should deal strong true damage via ATK
  const tide = makeUnit({
    uid: "tide",
    side: "player",
    role: "tank",
    templateId: "h_tideguard",
    stats: { atk: 500, mag: 0 },
    skills: [SKILLS.seaSerpentSummon, SKILLS.seaSerpentSummon, SKILLS.seaSerpentSummon],
  })
  const e2 = makeUnit({ uid: "e2", side: "enemy", stats: { hp: 20000, def: 500, res: 500 } })
  performSkill(makeState([tide, e2]), tide, 0, e2.uid)
  assert.ok(20000 - e2.hp > 2000, `Expected ATK-adaptive seaSerpentSummon true dmg > 2000, got ${20000 - e2.hp}`)
})

test("antiHeal data flag on plagueNova/deathMark and resetOnKill on shadowStrike work", () => {
  const carrier = makeUnit({
    uid: "morbus",
    side: "player",
    role: "mage",
    stats: { mag: 500 },
    skills: [SKILLS.plagueNova, SKILLS.plagueNova, SKILLS.plagueNova],
  })
  const foe = makeUnit({ uid: "foe", side: "enemy", stats: { hp: 20000 } })
  performSkill(makeState([carrier, foe]), carrier, 0, foe.uid)
  assert.ok(foe.statuses.some((s) => s.name === "__anti_heal_pct" && s.value >= 50), "plagueNova applies 50% anti-heal")

  const sin = makeUnit({
    uid: "nyx",
    side: "player",
    role: "assassin",
    stats: { atk: 1200 },
    skills: [SKILLS.shadowStrike, SKILLS.shadowStrike, SKILLS.shadowStrike],
  })
  const weak = makeUnit({ uid: "weak", side: "enemy", row: "back", stats: { hp: 100, def: 0 } })
  performSkill(makeState([sin, weak]), sin, 0, weak.uid)
  assert.equal(weak.hp, 0, "shadowStrike kills low-HP target")
  assert.equal(sin.cooldowns[0], 0, "shadowStrike resets cooldown to 0 on kill")
})
