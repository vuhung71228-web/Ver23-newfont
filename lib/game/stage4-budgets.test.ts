import test from "node:test"
import assert from "node:assert/strict"
import { HEROES } from "./data/heroes"
import { RARITY_ORDER } from "./data/rarity"
import {
  getRoleCoreStatBudget,
  ROLE_BASE_BUDGET,
  ROLE_GROWTH_PCT_PER_LEVEL,
  RARITY_POWER_MULT,
} from "./data/balance-scaling"
import { ROLE_SECONDARY_BASE } from "./progression"
import { computeHeroStats, effectiveCooldownFromHaste, ownedToUnit } from "./engine/combat"
import type { OwnedHero, Role } from "./types"

const ROLES: Role[] = ["tank", "warrior", "assassin", "mage", "marksman", "support"]

function makeOwned(templateId: string, level = 20): OwnedHero {
  return {
    uid: `u_${templateId}`,
    templateId,
    level,
    xp: 0,
    heroSkillPoints: 0,
    skillLevels: [1, 1, 1],
    equipment: {},
    equipmentInvUid: {},
  }
}

test("Stage 4: 6x9 core stat budget is strictly monotonic across rarities and levels", () => {
  for (const role of ROLES) {
    for (let i = 1; i < RARITY_ORDER.length; i++) {
      const prev = getRoleCoreStatBudget(role, RARITY_ORDER[i - 1], 20)
      const curr = getRoleCoreStatBudget(role, RARITY_ORDER[i], 20)
      assert.ok(curr.hp > prev.hp, `${role} hp ${RARITY_ORDER[i]} > ${RARITY_ORDER[i - 1]}`)
      assert.ok(curr.def > prev.def, `${role} def`)
      assert.ok(curr.res > prev.res, `${role} res`)
      assert.ok(curr.atk > prev.atk && curr.mag > prev.mag, `${role} offense`)
      const step = RARITY_POWER_MULT[RARITY_ORDER[i]] / RARITY_POWER_MULT[RARITY_ORDER[i - 1]]
      assert.ok(step >= 1.24 && step <= 1.29, `Expected smooth rarity step ~25-28%, got ${step.toFixed(3)}`)
    }
    const lv1 = getRoleCoreStatBudget(role, "epic", 1)
    const lv20 = getRoleCoreStatBudget(role, "epic", 20)
    const lv50 = getRoleCoreStatBudget(role, "epic", 50)
    assert.ok(lv1.hp < lv20.hp && lv20.hp < lv50.hp)
  }
})

test("Stage 4: Support and Mage no longer have Tank-tier excess RES", () => {
  for (const lv of [1, 20, 50]) {
    const tank = getRoleCoreStatBudget("tank", "legendary", lv)
    const warrior = getRoleCoreStatBudget("warrior", "legendary", lv)
    const support = getRoleCoreStatBudget("support", "legendary", lv)
    const mage = getRoleCoreStatBudget("mage", "legendary", lv)
    const marksman = getRoleCoreStatBudget("marksman", "legendary", lv)
    assert.ok(support.res < warrior.res, `Lv${lv} Support RES (${support.res}) must sit below Warrior (${warrior.res})`)
    assert.ok(support.res < tank.res * 0.66, `Lv${lv} Support RES (${support.res}) must stay well below Tank (${tank.res})`)
    assert.ok(mage.res <= support.res, `Lv${lv} Mage RES (${mage.res}) <= Support (${support.res})`)
    assert.ok(mage.res >= marksman.res, `Lv${lv} Mage RES (${mage.res}) >= Marksman (${marksman.res})`)
    assert.ok(support.def < warrior.def, `Lv${lv} Support DEF (${support.def}) < Warrior (${warrior.def})`)
  }
  assert.ok(ROLE_GROWTH_PCT_PER_LEVEL.support.res < ROLE_GROWTH_PCT_PER_LEVEL.warrior.res)
  assert.ok(ROLE_BASE_BUDGET.support.res < ROLE_BASE_BUDGET.warrior.res)
})

test("Stage 4: Secondary stat budgets (SPD/ASP/CDR/CRIT) propagate cleanly into units and cooldowns", () => {
  const byRole = (role: Role) => HEROES.find(h => h.role === role && !h.isBoss)!
  const tankS = computeHeroStats(makeOwned(byRole("tank").id), byRole("tank"))
  const supS = computeHeroStats(makeOwned(byRole("support").id), byRole("support"))
  const mageS = computeHeroStats(makeOwned(byRole("mage").id), byRole("mage"))
  const mmS = computeHeroStats(makeOwned(byRole("marksman").id), byRole("marksman"))
  const sinS = computeHeroStats(makeOwned(byRole("assassin").id), byRole("assassin"))

  assert.equal(tankS.asp, ROLE_SECONDARY_BASE.tank.asp)
  assert.equal(tankS.cdr, ROLE_SECONDARY_BASE.tank.cdr)
  assert.equal(mmS.asp, 120)
  assert.equal(mmS.crit, 15)
  assert.ok(sinS.spd >= 130)
  assert.ok(sinS.crit >= 10)
  assert.ok(sinS.critDmg >= 200)
  assert.equal(supS.cdr, 15)
  assert.equal(mageS.cdr, 12)

  // Support natively trims CD4 -> 3; Mage trims CD5 -> 4
  assert.equal(effectiveCooldownFromHaste(4, supS.cdr), 3)
  assert.equal(effectiveCooldownFromHaste(5, mageS.cdr), 4)
  assert.equal(effectiveCooldownFromHaste(4, tankS.cdr), 4)

  // Unit builder keeps ASP & CDR synced with computeHeroStats
  const mmUnit = ownedToUnit(makeOwned(byRole("marksman").id), "player")
  assert.equal(mmUnit.stats.asp, 120)
  assert.equal(mmUnit.stats.spd, mmS.spd)
  const supUnit = ownedToUnit(makeOwned(byRole("support").id), "player")
  assert.equal(supUnit.stats.cdr, 15)
})
