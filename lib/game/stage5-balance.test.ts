import test from "node:test"
import assert from "node:assert/strict"
import { ITEMS } from "./data/items"
import { getRoleCoreStatBudget } from "./data/balance-scaling"
import { ROLE_SECONDARY_BASE } from "./progression"
import type { Rarity } from "./types"

const HIGH_TIERS: Rarity[] = ["legendary", "mythic", "celestial", "transcendent", "divine", "primordial"]

test("Stage 5: high-rarity item pool covers ASP, CDR, assassin, and counter mechanics with zero gaps", () => {
  const equips = ITEMS.filter(i => i.kind === "equip")
  for (const rarity of HIGH_TIERS) {
    const tier = equips.filter(i => i.rarity === rarity)
    assert.ok(tier.some(i => (i.stats?.asp ?? 0) > 0), `${rarity} missing ASP item`)
    assert.ok(tier.some(i => (i.stats?.cdr ?? 0) > 0), `${rarity} missing CDR item`)
    assert.ok(tier.some(i => i.passive?.kind === "edgeOfNight"), `${rarity} missing edgeOfNight item`)
    assert.ok(tier.some(i => i.passive?.kind === "stealthOnKill"), `${rarity} missing stealthOnKill item`)
    assert.ok(tier.some(i => i.passive?.kind === "percentHpBurn"), `${rarity} missing percentHpBurn item`)
    assert.ok(tier.some(i => i.passive?.kind === "armorBreak"), `${rarity} missing armorBreak item`)
    assert.ok(tier.some(i => i.passive?.kind === "shieldBreaker"), `${rarity} missing shieldBreaker item`)
    assert.ok(tier.some(i => i.passive?.kind === "grievousWounds"), `${rarity} missing grievousWounds item`)
  }
})

test("Stage 5: calibrated core and secondary stat ordering holds across levels", () => {
  for (const lv of [1, 20, 50]) {
    const tank = getRoleCoreStatBudget("tank", "legendary", lv)
    const war = getRoleCoreStatBudget("warrior", "legendary", lv)
    const sup = getRoleCoreStatBudget("support", "legendary", lv)
    const mm = getRoleCoreStatBudget("marksman", "legendary", lv)
    const sin = getRoleCoreStatBudget("assassin", "legendary", lv)
    const mage = getRoleCoreStatBudget("mage", "legendary", lv)

    assert.ok(tank.hp > war.hp && war.hp > sup.hp && sup.hp > mm.hp && mm.hp > sin.hp)
    assert.ok(tank.def > war.def && war.def > sup.def && sup.def >= mm.def && mm.def > mage.def)
    assert.ok(tank.res > war.res && war.res > sup.res && sup.res > mage.res && mage.res >= mm.res)
    assert.ok(war.atk > tank.atk)
    assert.ok(mm.atk > war.atk && sin.atk > war.atk)
  }

  assert.ok(ROLE_SECONDARY_BASE.marksman.crit > ROLE_SECONDARY_BASE.assassin.crit)
  assert.ok(ROLE_SECONDARY_BASE.assassin.crit > ROLE_SECONDARY_BASE.tank.crit)
  assert.ok(ROLE_SECONDARY_BASE.assassin.critDmg > ROLE_SECONDARY_BASE.marksman.critDmg)
  assert.ok(ROLE_SECONDARY_BASE.marksman.asp > ROLE_SECONDARY_BASE.assassin.asp)
  assert.ok(ROLE_SECONDARY_BASE.support.cdr > ROLE_SECONDARY_BASE.mage.cdr)
})
