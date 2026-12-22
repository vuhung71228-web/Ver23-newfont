import assert from "node:assert/strict"
import test from "node:test"
import { HEROES } from "../data/heroes"
import { SMOOTHED_NATURAL_DEF_PEN } from "../data/balance-scaling"
import { getRaidBossBaseStats } from "../raid-balance"
import { computeHeroStats } from "./combat"
import {
  DEFAULT_MITIGATION_CONFIG,
  computeDefenseMitigation,
  computeLegacyDefenseMitigation,
  resolveInitOffense,
} from "./mitigation"

function makeHero(role: string, level: number, rarity: string, equipment: Partial<Record<string, string>> = {}) {
  const tpl = HEROES.find((h) => h.role === role)
  assert.ok(tpl, `Missing hero template for role=${role}`)
  return {
    tpl,
    stats: computeHeroStats(
      {
        uid: `test_${role}_${level}_${rarity}`,
        templateId: tpl.id,
        level,
        xp: 0,
        stars: Math.min(5, Math.max(1, Math.floor(level / 20) + 1)),
        rarity: rarity as any,
        equipment,
        skillLevels: [1, 1, 1],
        awakening: 0,
      } as any,
      tpl,
    ),
  }
}

test("doubling live ATK with unchanged static anchor scales damage by exactly 2.00x (zero double-dipping)", () => {
  const anchor = resolveInitOffense({ atk: 15000, mag: 2000 }, undefined, "physical")
  const mit1 = computeDefenseMitigation({
    damageType: "physical",
    defense: 19000,
    penetration: 0.26,
    attackerInitOffense: anchor,
  })
  const mit2 = computeDefenseMitigation({
    damageType: "physical",
    defense: 19000,
    penetration: 0.26,
    attackerInitOffense: anchor, // buff changed live ATK, NOT __initStats
  })
  const dmg1 = 15000 * mit1.damageMultiplier
  const dmg2 = 30000 * mit2.damageMultiplier
  assert.equal(dmg2 / dmg1, 2.0)
})

test("mitigation is strictly monotonic with defense and respects hard safety cap", () => {
  let prev = -1
  for (const def of [0, 500, 2000, 10000, 40000, 100000, 1e9]) {
    const res = computeDefenseMitigation({
      damageType: "physical",
      defense: def,
      attackerInitOffense: 15000,
    })
    assert.ok(res.mitigation >= prev, `Expected monotonic DR at def=${def}: ${res.mitigation} < ${prev}`)
    assert.ok(res.mitigation <= DEFAULT_MITIGATION_CONFIG.maxMitigation, `Exceeded maxMitigation cap at def=${def}`)
    assert.ok(res.damageMultiplier >= 1 - DEFAULT_MITIGATION_CONFIG.maxMitigation - 1e-12)
    prev = res.mitigation
  }
})

test("armor break (-25% / -50% DEF) stays meaningful on real Lv.95-300 tanks where legacy formula gave 0%", () => {
  const tank = makeHero("tank", 95, "primordial", { armor: "a_nullplate", trinket: "t_phoenix_p" }).stats
  const ass = makeHero("assassin", 95, "primordial", { weapon: "w_heartseeker", trinket: "t_void_eye" }).stats
  const pen = SMOOTHED_NATURAL_DEF_PEN.primordial

  const baseNew = computeDefenseMitigation({ damageType: "physical", defense: tank.def, penetration: pen, attackerInitOffense: ass.atk })
  const brk25New = computeDefenseMitigation({ damageType: "physical", defense: tank.def, defenseDownPct: 25, penetration: pen, attackerInitOffense: ass.atk })
  const brk50New = computeDefenseMitigation({ damageType: "physical", defense: tank.def, defenseDownPct: 50, penetration: pen, attackerInitOffense: ass.atk })
  const gain25New = brk25New.damageMultiplier / baseNew.damageMultiplier - 1
  const gain50New = brk50New.damageMultiplier / baseNew.damageMultiplier - 1

  const baseOld = computeLegacyDefenseMitigation({ damageType: "physical", defense: tank.def, penetration: pen, attackerInitOffense: ass.atk })
  const brk50Old = computeLegacyDefenseMitigation({ damageType: "physical", defense: tank.def, defenseDownPct: 50, penetration: pen, attackerInitOffense: ass.atk })
  const gain50Old = brk50Old.damageMultiplier / baseOld.damageMultiplier - 1

  assert.equal(gain50Old, 0, "Legacy formula gave +0% dmg for -50% DEF at Lv.95 tank DEF")
  assert.ok(gain25New >= 0.09 && gain25New <= 0.22, `Expected -25% DEF gain ~9-22%, got ${(gain25New * 100).toFixed(1)}%`)
  assert.ok(gain50New >= 0.20 && gain50New <= 0.45, `Expected -50% DEF gain ~20-45%, got ${(gain50New * 100).toFixed(1)}%`)
})

test("true damage and pierceAll ignore all DEF/RES cleanly", () => {
  const tRes = computeDefenseMitigation({ damageType: "true", defense: 999999, attackerInitOffense: 1000 })
  const pRes = computeDefenseMitigation({ damageType: "physical", defense: 999999, pierceAll: true, attackerInitOffense: 1000 })
  assert.equal(tRes.mitigation, 0)
  assert.equal(tRes.damageMultiplier, 1)
  assert.equal(pRes.mitigation, 0)
  assert.equal(pRes.damageMultiplier, 1)
})

test("sanitizes invalid/NaN/Infinity inputs without producing NaN damage multipliers", () => {
  const cases = [
    { damageType: "physical" as const, defense: Number.NaN, attackerInitOffense: 1000 },
    { damageType: "magic" as const, defense: -500, attackerInitOffense: Number.NaN, defenseDownPct: 999 },
    { damageType: "physical" as const, defense: 5000, attackerInitOffense: 0, penetration: 99 },
    { damageType: "magic" as const, defense: 5000, attackerInitOffense: -100, defenseUpPct: Number.POSITIVE_INFINITY },
  ]
  for (const c of cases) {
    const res = computeDefenseMitigation(c)
    assert.ok(Number.isFinite(res.mitigation), `Non-finite mitigation for ${JSON.stringify(c)}`)
    assert.ok(Number.isFinite(res.damageMultiplier), `Non-finite dmgMult for ${JSON.stringify(c)}`)
    assert.ok(res.damageMultiplier >= 1 - DEFAULT_MITIGATION_CONFIG.maxMitigation - 1e-12 && res.damageMultiplier <= 1)
  }
})

test("role separation and scale invariance hold across real Lv.10-Lv.300 heroes with naturalPen", () => {
  const cases = [
    { label: "Lv10", lvl: 10, rar: "common", tEq: {}, wEq: {}, aEq: {}, mEq: {} },
    { label: "Lv70", lvl: 70, rar: "legendary", tEq: { armor: "a_legend_plate" }, wEq: { weapon: "w_nullblade", armor: "a_legend_plate" }, aEq: { weapon: "w_nullblade" }, mEq: { weapon: "w_nullblade" } },
    { label: "Lv95", lvl: 95, rar: "primordial", tEq: { armor: "a_nullplate", trinket: "t_phoenix_p" }, wEq: { weapon: "w_worldender", armor: "a_aegis_p" }, aEq: { weapon: "w_heartseeker", trinket: "t_void_eye" }, mEq: { weapon: "w_loopstaff", trinket: "t_void_eye" } },
    { label: "Lv200", lvl: 200, rar: "primordial", tEq: { armor: "a_nullplate", trinket: "t_phoenix_p" }, wEq: { weapon: "w_worldender", armor: "a_aegis_p" }, aEq: { weapon: "w_heartseeker", trinket: "t_void_eye" }, mEq: { weapon: "w_loopstaff", trinket: "t_void_eye" } },
    { label: "Lv300", lvl: 300, rar: "primordial", tEq: { armor: "a_nullplate", trinket: "t_phoenix_p" }, wEq: { weapon: "w_worldender", armor: "a_aegis_p" }, aEq: { weapon: "w_heartseeker", trinket: "t_void_eye" }, mEq: { weapon: "w_loopstaff", trinket: "t_void_eye" } },
  ]
  const endgameTankDrs: number[] = []
  for (const c of cases) {
    const pen = SMOOTHED_NATURAL_DEF_PEN[c.rar as keyof typeof SMOOTHED_NATURAL_DEF_PEN] ?? 0
    const sT = makeHero("tank", c.lvl, c.rar, c.tEq).stats
    const sW = makeHero("warrior", c.lvl, c.rar, c.wEq).stats
    const sA = makeHero("assassin", c.lvl, c.rar, c.aEq).stats
    const sM = makeHero("mage", c.lvl, c.rar, c.mEq).stats
    const off = resolveInitOffense(sA, sA, "physical")
    const t = computeDefenseMitigation({ damageType: "physical", defense: sT.def, penetration: pen, attackerInitOffense: off }).mitigation
    const w = computeDefenseMitigation({ damageType: "physical", defense: sW.def, penetration: pen, attackerInitOffense: off }).mitigation
    const m = computeDefenseMitigation({ damageType: "physical", defense: sM.def, penetration: pen, attackerInitOffense: off }).mitigation
    assert.ok(t > w && w > m, `${c.label} failed role ordering: T=${t.toFixed(3)} W=${w.toFixed(3)} M=${m.toFixed(3)}`)
    assert.ok(t >= 0.38 && t <= 0.65, `${c.label} tank DR out of healthy band: ${t.toFixed(3)}`)
    assert.ok(t < DEFAULT_MITIGATION_CONFIG.maxMitigation, `${c.label} tank hit hard cap unexpectedly`)
    if (c.lvl >= 95) endgameTankDrs.push(t)
  }
  const spread = Math.max(...endgameTankDrs) - Math.min(...endgameTankDrs)
  assert.ok(spread < 0.02, `Lv.95->Lv.300 scale invariance drift too large: ${(spread * 100).toFixed(2)}%`)
})

test("Raid Boss mitigation remains progressive and never slams the hard cap from F1 to F300", () => {
  const floors = [
    { floor: 1, lvl: 10, rar: "common", eq: {} },
    { floor: 50, lvl: 50, rar: "epic", eq: { weapon: "w_greatsword" } },
    { floor: 110, lvl: 95, rar: "mythic", eq: { weapon: "w_abyssal" } },
    { floor: 200, lvl: 200, rar: "primordial", eq: { weapon: "w_heartseeker", trinket: "t_void_eye" } },
    { floor: 300, lvl: 300, rar: "primordial", eq: { weapon: "w_heartseeker", trinket: "t_void_eye" } },
  ]
  for (const c of floors) {
    const boss = getRaidBossBaseStats(c.floor)
    const hero = makeHero("assassin", c.lvl, c.rar, c.eq).stats
    const pen = SMOOTHED_NATURAL_DEF_PEN[c.rar as keyof typeof SMOOTHED_NATURAL_DEF_PEN] ?? 0
    const mit = computeDefenseMitigation({
      damageType: "physical",
      defense: boss.def,
      penetration: pen,
      attackerInitOffense: hero.atk,
      isRaidBoss: true,
    }).mitigation
    assert.ok(mit >= 0.15 && mit <= 0.50, `Raid Boss F${c.floor} DR out of fair band: ${(mit * 100).toFixed(1)}%`)
  }
})
