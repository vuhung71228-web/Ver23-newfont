import test from "node:test"
import assert from "node:assert/strict"
import { HEROES, HEROES_BY_ID } from "./data/heroes"
import { ITEMS, ITEMS_BY_ID, pickRandomShopItems, SHOP_STOCK_COUNT } from "./data/items"
import { DIG_RATES, HERO_GACHA_RATES, rarityRank } from "./data/rarity"
import { computeHeroStats, getEnemyLevel, xpToNextLevel } from "./engine/combat"
import {
  applyBannerGateToRates,
  evaluateWinStreakEligibility,
  getHeroMaxLevel,
  getTeamSlotUnlockStage,
  getUnlockedShopMaxRarity,
  getUnlockedSummonMaxRarity,
  getUnlockedTeamSlots,
  perfectGemBonus,
  RARITY_TRAIN_GOLD_MULT,
  resolveEquipmentSuppression,
  resolveHeroProgressionSeal,
  ROLE_SECONDARY_BASE,
  SECONDARY_STAT_KEYS,
  streakGemBonus,
  streakGoldMultiplier,
  SUMMON_COST_GEM,
  SUMMON_COST_GOLD,
} from "./progression"
import type { OwnedHero } from "./types"

function makeHero(templateId: string, overrides: Partial<OwnedHero> = {}): OwnedHero {
  return {
    uid: `test_${templateId}`,
    templateId,
    level: 1,
    xp: 0,
    heroSkillPoints: 0,
    skillLevels: [1, 1, 1],
    equipment: {},
    equipmentInvUid: {},
    ...overrides,
  }
}

const rareTpl = HEROES.find((h) => h.rarity === "rare")!
const epicTpl = HEROES.find((h) => h.rarity === "epic")!
const legendaryTpl = HEROES.find((h) => h.rarity === "legendary")!
const mythicTpl = HEROES.find((h) => h.rarity === "mythic")!
const celestialTpl = HEROES.find((h) => h.rarity === "celestial")!

test("Lv.1 Celestial and Mythic heroes are sealed to Rare at Stage 0", () => {
  const earlyCtx = { clearedStage: 0, accountLevel: 1 }
  const cel = makeHero(celestialTpl.id, { level: 1 })
  const myth = makeHero(mythicTpl.id, { level: 1 })
  const rare = makeHero(rareTpl.id, { level: 1 })

  const celSeal = resolveHeroProgressionSeal(cel, "celestial", earlyCtx)
  const mythSeal = resolveHeroProgressionSeal(myth, "mythic", earlyCtx)
  const rareSeal = resolveHeroProgressionSeal(rare, "rare", earlyCtx)

  assert.equal(celSeal.isSealed, true)
  assert.equal(celSeal.effectiveRarity, "rare")
  assert.equal(mythSeal.isSealed, true)
  assert.equal(mythSeal.effectiveRarity, "rare")
  assert.equal(rareSeal.isSealed, false)
  assert.equal(rareSeal.effectiveRarity, "rare")

  const rareStats = computeHeroStats(rare, rareTpl, undefined, earlyCtx)
  const celSealedStats = computeHeroStats(cel, celestialTpl, undefined, earlyCtx)
  const celUnsealedStats = computeHeroStats(cel, celestialTpl)

  // Sealed Lv.1 Celestial matches Rare tier (1.25x / 3.25x ≈ 0.385 of unsealed) instead of full unsealed Celestial
  assert.ok(celSealedStats.hp < celUnsealedStats.hp * 0.45, `Expected sealed HP (${celSealedStats.hp}) < 45% of unsealed (${celUnsealedStats.hp})`)
  assert.ok(celSealedStats.hp <= rareStats.hp * 1.6, `Expected sealed Celestial HP (${celSealedStats.hp}) near Rare (${rareStats.hp})`)
  assert.ok(celSealedStats.spd <= 140, `Expected sealed SPD (${celSealedStats.spd}) restrained`)
})

test("Hero progression seal unlocks step-by-step across campaign milestones", () => {
  const cel = makeHero(celestialTpl.id, { level: 1, skillLevels: [1, 1, 1] })

  // Epic milestone: stage 8, acc 5, hero 8, skillSum 3
  assert.equal(
    resolveHeroProgressionSeal({ ...cel, level: 8 }, "celestial", { clearedStage: 8, accountLevel: 5 }).effectiveRarity,
    "epic",
  )

  // Legendary milestone: stage 20, acc 12, hero 20, skillSum 6
  assert.equal(
    resolveHeroProgressionSeal({ ...cel, level: 20, skillLevels: [2, 2, 2] }, "celestial", { clearedStage: 20, accountLevel: 12 }).effectiveRarity,
    "legendary",
  )

  // Mythic milestone: stage 40, acc 22, hero 35, skillSum 9
  assert.equal(
    resolveHeroProgressionSeal({ ...cel, level: 35, skillLevels: [3, 3, 3] }, "celestial", { clearedStage: 40, accountLevel: 22 }).effectiveRarity,
    "mythic",
  )

  // Missing skill investment blocks full Celestial unseal even at stage 65
  const underSkilled = resolveHeroProgressionSeal(
    { ...cel, level: 55, skillLevels: [3, 3, 3] },
    "celestial",
    { clearedStage: 65, accountLevel: 35 },
  )
  assert.equal(underSkilled.effectiveRarity, "mythic")
  assert.equal(underSkilled.isSealed, true)

  // Full Celestial unseal when all 4 pillars meet milestone
  const fullUnsealed = resolveHeroProgressionSeal(
    { ...cel, level: 55, skillLevels: [4, 4, 4] },
    "celestial",
    { clearedStage: 65, accountLevel: 35 },
  )
  assert.equal(fullUnsealed.effectiveRarity, "celestial")
  assert.equal(fullUnsealed.isSealed, false)
})

test("Omitting progression context leaves enemies and uncontextualized lookups unsealed", () => {
  const cel = makeHero(celestialTpl.id, { level: 25 })
  const seal = resolveHeroProgressionSeal(cel, "celestial")
  assert.equal(seal.isSealed, false)
  assert.equal(seal.effectiveRarity, "celestial")
})

test("Level caps, rarity XP requirements, and training gold costs scale with progression", () => {
  assert.equal(getHeroMaxLevel(1, 0), 10)
  assert.ok(getHeroMaxLevel(12, 20) >= 60)

  assert.ok(xpToNextLevel(10, "celestial") > xpToNextLevel(10, "common") * 2)
  assert.ok(RARITY_TRAIN_GOLD_MULT.celestial >= 4)
  assert.ok(RARITY_TRAIN_GOLD_MULT.legendary > RARITY_TRAIN_GOLD_MULT.epic)
})

test("Astral Gate blocks Mythic/Celestial before stages 10 and 25 while preserving rate sum", () => {
  assert.equal(getUnlockedSummonMaxRarity(0), "legendary")
  assert.equal(getUnlockedSummonMaxRarity(9), "legendary")
  assert.equal(getUnlockedSummonMaxRarity(10), "mythic")
  assert.equal(getUnlockedSummonMaxRarity(24), "mythic")
  assert.equal(getUnlockedSummonMaxRarity(25), "primordial")

  const stage0Rates = applyBannerGateToRates(HERO_GACHA_RATES, getUnlockedSummonMaxRarity(0))
  assert.equal(stage0Rates.mythic, 0)
  assert.equal(stage0Rates.celestial, 0)
  assert.ok(stage0Rates.epic > HERO_GACHA_RATES.epic)
  const sumHero = Object.values(stage0Rates).reduce((a, b) => a + b, 0)
  assert.ok(Math.abs(sumHero - Object.values(HERO_GACHA_RATES).reduce((a, b) => a + b, 0)) < 1e-9)

  const stage0Dig = applyBannerGateToRates(DIG_RATES, getUnlockedSummonMaxRarity(0))
  assert.equal(stage0Dig.mythic, 0)
  assert.equal(stage0Dig.celestial, 0)
  assert.equal(stage0Dig.primordial, 0)
  const sumDig = Object.values(stage0Dig).reduce((a, b) => a + b, 0)
  assert.ok(Math.abs(sumDig - Object.values(DIG_RATES).reduce((a, b) => a + b, 0)) < 1e-9)
})

test("Equipment stats are never suppressed by hero rarity", () => {
  const celWeapon = ITEMS.find((i) => i.kind === "equip" && i.slot === "weapon" && rarityRank(i.rarity) >= rarityRank("mythic"))
  assert.ok(celWeapon, "Expected a mythic+ weapon in ITEMS")
  assert.equal(resolveEquipmentSuppression(celWeapon!.rarity, "rare"), 1)
  assert.equal(resolveEquipmentSuppression("rare", "rare"), 1)

  const ctxEarly = { clearedStage: 0, accountLevel: 1 }
  const rareBare = makeHero(rareTpl.id, { level: 20, skillLevels: [1, 1, 1] })
  const rareArmed = makeHero(rareTpl.id, { level: 20, skillLevels: [1, 1, 1], equipment: { weapon: celWeapon!.id } })

  const bareEarly = computeHeroStats(rareBare, rareTpl, undefined, ctxEarly)
  const armedEarly = computeHeroStats(rareArmed, rareTpl, undefined, ctxEarly)
  const armedUnsealed = computeHeroStats(rareArmed, rareTpl)

  // With progression context vs without progression context, a Rare hero gets 100% identical full weapon stats
  assert.equal(armedEarly.atk, armedUnsealed.atk)
  assert.equal(armedEarly.mag, armedUnsealed.mag)
  assert.equal(armedEarly.crit, armedUnsealed.crit)
  assert.ok(armedEarly.atk + armedEarly.mag > bareEarly.atk + bareEarly.mag, "High-tier weapon must apply full offensive bonus")
})

test("Team slots unlock progressively across campaign milestones", () => {
  assert.equal(getUnlockedTeamSlots(0), 3)
  assert.equal(getUnlockedTeamSlots(2), 3)
  assert.equal(getUnlockedTeamSlots(3), 4)
  assert.equal(getUnlockedTeamSlots(5), 4)
  assert.equal(getUnlockedTeamSlots(6), 5)
  assert.equal(getUnlockedTeamSlots(14), 5)
  assert.equal(getUnlockedTeamSlots(15), 6)
  assert.equal(getTeamSlotUnlockStage(3), 3)
  assert.equal(getTeamSlotUnlockStage(4), 6)
  assert.equal(getTeamSlotUnlockStage(5), 15)
})

test("Shop stock slots are trimmed and normal shop is open without hard stage locks", async () => {
  const { SHOP_GATE_STAGE } = await import("./progression")
  const { roundDynamicPrice } = await import("./equip-roll")

  assert.deepEqual(SHOP_STOCK_COUNT, { weapon: 4, armor: 4, trinket: 4, potion: 6 })
  assert.deepEqual(SHOP_GATE_STAGE, { epic: 0, legendary: 0, mythic: 0, celestial: 0 })
  assert.equal(getUnlockedShopMaxRarity(0), "primordial")
  assert.equal(getUnlockedShopMaxRarity(100), "primordial")

  // Normal shop draws unique valid items across all pools even at stage 0
  for (let i = 0; i < 10; i++) {
    const stock0 = pickRandomShopItems("weapon", SHOP_STOCK_COUNT.weapon, 0)
    assert.equal(stock0.length, 4)
    const ids = new Set(stock0.map((entry) => entry.itemId))
    assert.equal(ids.size, 4)
    for (const entry of stock0) {
      assert.ok(ITEMS_BY_ID[entry.itemId])
    }
  }

  const potion0 = pickRandomShopItems("potion", SHOP_STOCK_COUNT.potion, 0)
  assert.equal(potion0.length, 6)
  for (const entry of potion0) {
    assert.ok(ITEMS_BY_ID[entry.itemId])
  }

  // Dynamic price rounding >= 1M rounds cleanly to multiples of 5,000
  assert.equal(roundDynamicPrice(1_234_567), 1_235_000)
  assert.equal(roundDynamicPrice(1_002_499), 1_000_000)
  assert.equal(roundDynamicPrice(1_002_500), 1_005_000)
})

test("Summon costs reflect anti-snowball early tuning", () => {
  assert.deepEqual(SUMMON_COST_GEM, { single: 50, ten: 450 })
  assert.deepEqual(SUMMON_COST_GOLD, { single: 1000, ten: 9000 })
})

test("Base secondary stats depend strictly on role rather than hero rarity", () => {
  for (const h of HEROES) {
    const expected = ROLE_SECONDARY_BASE[h.role]
    for (const k of SECONDARY_STAT_KEYS) {
      assert.equal(
        h.baseStats[k],
        expected[k],
        `Hero ${h.id} (${h.rarity} ${h.role}) expected baseStats.${k}=${expected[k]}, got ${h.baseStats[k]}`,
      )
    }
  }

  // Exact clean role baselines (Stage 4: includes ASP & CDR)
  assert.deepEqual(ROLE_SECONDARY_BASE.tank,     { spd: 80,  asp: 100, cdr: 0,  crit: 0,  critDmg: 150, acc: 100, eva: 0, lifesteal: 0 })
  assert.deepEqual(ROLE_SECONDARY_BASE.support,  { spd: 80,  asp: 100, cdr: 15, crit: 0,  critDmg: 150, acc: 100, eva: 0, lifesteal: 0 })
  assert.deepEqual(ROLE_SECONDARY_BASE.mage,     { spd: 90,  asp: 100, cdr: 12, crit: 0,  critDmg: 150, acc: 100, eva: 0, lifesteal: 0 })
  assert.deepEqual(ROLE_SECONDARY_BASE.warrior,  { spd: 100, asp: 105, cdr: 5,  crit: 0,  critDmg: 150, acc: 100, eva: 0, lifesteal: 0 })
  assert.deepEqual(ROLE_SECONDARY_BASE.marksman, { spd: 110, asp: 120, cdr: 0,  crit: 15, critDmg: 150, acc: 100, eva: 0, lifesteal: 0 })
  assert.deepEqual(ROLE_SECONDARY_BASE.assassin, { spd: 130, asp: 110, cdr: 8,  crit: 10, critDmg: 200, acc: 100, eva: 0, lifesteal: 0 })

  // Roles remain ordered on speed: tank = support < mage < warrior < marksman < assassin
  assert.equal(ROLE_SECONDARY_BASE.tank.spd, ROLE_SECONDARY_BASE.support.spd)
  assert.ok(ROLE_SECONDARY_BASE.mage.spd > ROLE_SECONDARY_BASE.support.spd)
  assert.ok(ROLE_SECONDARY_BASE.warrior.spd > ROLE_SECONDARY_BASE.mage.spd)
  assert.ok(ROLE_SECONDARY_BASE.marksman.spd > ROLE_SECONDARY_BASE.warrior.spd)
  assert.ok(ROLE_SECONDARY_BASE.assassin.spd > ROLE_SECONDARY_BASE.marksman.spd)

  // ASP & CDR role specialization
  assert.ok(ROLE_SECONDARY_BASE.marksman.asp > ROLE_SECONDARY_BASE.assassin.asp)
  assert.ok(ROLE_SECONDARY_BASE.assassin.asp > ROLE_SECONDARY_BASE.warrior.asp)
  assert.ok(ROLE_SECONDARY_BASE.warrior.asp > ROLE_SECONDARY_BASE.tank.asp)
  assert.ok(ROLE_SECONDARY_BASE.support.cdr > ROLE_SECONDARY_BASE.mage.cdr)
  assert.ok(ROLE_SECONDARY_BASE.mage.cdr > ROLE_SECONDARY_BASE.assassin.cdr)
  assert.ok(ROLE_SECONDARY_BASE.assassin.cdr > ROLE_SECONDARY_BASE.warrior.cdr)
  assert.ok(ROLE_SECONDARY_BASE.warrior.cdr > ROLE_SECONDARY_BASE.tank.cdr)

  // Crit specializations: marksman 15%, assassin 10% (200% critDmg), others 0% (150% critDmg)
  assert.ok(ROLE_SECONDARY_BASE.marksman.crit > ROLE_SECONDARY_BASE.assassin.crit)
  assert.ok(ROLE_SECONDARY_BASE.assassin.crit > ROLE_SECONDARY_BASE.tank.crit)
  assert.ok(ROLE_SECONDARY_BASE.assassin.critDmg > ROLE_SECONDARY_BASE.marksman.critDmg)

  // Higher-rarity heroes still dominate core offensive/defensive stats, while sealed assassins keep assassin spd
  const zara = computeHeroStats(makeHero("h_zara", { level: 1 }), HEROES_BY_ID.h_zara)
  const morwenEarly = computeHeroStats(
    makeHero("h_morwen", { level: 1 }),
    HEROES_BY_ID.h_morwen,
    undefined,
    { clearedStage: 0, accountLevel: 1 },
  )
  const morwenLate = computeHeroStats(makeHero("h_morwen", { level: 50, skillLevels: [4, 4, 4] }), HEROES_BY_ID.h_morwen)
  assert.equal(morwenEarly.spd, ROLE_SECONDARY_BASE.assassin.spd)
  assert.equal(morwenLate.spd, ROLE_SECONDARY_BASE.assassin.spd)
  assert.equal(morwenLate.crit, ROLE_SECONDARY_BASE.assassin.crit)
  assert.equal(morwenLate.critDmg, ROLE_SECONDARY_BASE.assassin.critDmg)
  assert.equal(morwenLate.acc, 100)
  assert.equal(morwenLate.lifesteal, 20) // only from Morwen's eternalDarkness passive
  assert.ok(morwenLate.atk > zara.atk * 5, "Higher-rarity core ATK must remain far higher")

  // Passive specialty side stats remain active (Mirage eva/spd, Capitão ghost eva)
  const mirage = computeHeroStats(makeHero("h_mirage", { level: 50, skillLevels: [4, 4, 4] }), HEROES_BY_ID.h_mirage)
  assert.equal(mirage.eva, 45)
  assert.equal(mirage.spd, Math.round(ROLE_SECONDARY_BASE.assassin.spd * 1.35))
  assert.equal(mirage.crit, ROLE_SECONDARY_BASE.assassin.crit)
  assert.equal(mirage.critDmg, ROLE_SECONDARY_BASE.assassin.critDmg)

  const ghostCap = computeHeroStats(makeHero("h_ghostcaptain", { level: 20 }), HEROES_BY_ID.h_ghostcaptain)
  assert.equal(ghostCap.eva, 18)
})

test("MOBA-style level growth preserves role identity and controls rarity power gap", () => {
  const powerOf = (s: ReturnType<typeof computeHeroStats>) =>
    s.hp / 10 + (s.atk + s.mag) * 1.8 + (s.def + s.res) * 1.4

  // 1. Controlled rarity power gap at Lv.40 (no gear): Celestial must stay <= 4.0x Common (was ~44x)
  const commonLv40 = HEROES.filter((h) => h.rarity === "common").map((h) => powerOf(computeHeroStats(makeHero(h.id, { level: 40 }), h)))
  const celLv40 = HEROES.filter((h) => h.rarity === "celestial").map((h) => powerOf(computeHeroStats(makeHero(h.id, { level: 40 }), h)))
  const avgCommon = commonLv40.reduce((a, b) => a + b, 0) / commonLv40.length
  const avgCel = celLv40.reduce((a, b) => a + b, 0) / celLv40.length
  const gap = avgCel / avgCommon
  assert.ok(gap >= 2.5 && gap <= 4.0, `Expected Celestial/Common power ratio in [2.5, 4.0], got ${gap.toFixed(2)}`)

  // 2. Role identity preserved from Lv.1 -> Lv.100
  const avgRatioByRole = (role: string, key: "hp" | "atk" | "mag" | "def") => {
    const hs = HEROES.filter((h) => h.role === role)
    const vals = hs
      .map((h) => {
        const s1 = computeHeroStats(makeHero(h.id, { level: 1 }), h)[key]
        const s100 = computeHeroStats(makeHero(h.id, { level: 100 }), h)[key]
        return s1 > 0 ? s100 / s1 : null
      })
      .filter((v): v is number => v !== null)
    return vals.reduce((a, b) => a + b, 0) / vals.length
  }

  // Tank must grow HP and DEF faster than ATK (no more Tank ATK exceeding HP/DEF!)
  assert.ok(avgRatioByRole("tank", "hp") > avgRatioByRole("tank", "atk"))
  assert.ok(avgRatioByRole("tank", "def") > avgRatioByRole("tank", "atk"))
  assert.ok(avgRatioByRole("tank", "atk") < avgRatioByRole("tank", "hp") * 0.6)

  // Damage carries grow offense faster than HP
  assert.ok(avgRatioByRole("assassin", "atk") > avgRatioByRole("assassin", "hp"))
  assert.ok(avgRatioByRole("marksman", "atk") > avgRatioByRole("marksman", "hp"))
  assert.ok(avgRatioByRole("mage", "mag") > avgRatioByRole("mage", "hp"))

  // 3. Uniform rarity growth (no rarity double-dipping on level-up)
  const hpGrowthByRarity = (["common", "rare", "epic", "legendary", "mythic", "celestial"] as const).map((rarity) => {
    const hs = HEROES.filter((h) => h.rarity === rarity)
    return hs.reduce((s, h) => {
      const s1 = computeHeroStats(makeHero(h.id, { level: 1 }), h).hp
      const s100 = computeHeroStats(makeHero(h.id, { level: 100 }), h).hp
      return s + s100 / s1
    }, 0) / hs.length
  })
  const spread = Math.max(...hpGrowthByRarity) - Math.min(...hpGrowthByRarity)
  const avgHpGrowth = hpGrowthByRarity.reduce((a, b) => a + b, 0) / hpGrowthByRarity.length
  assert.ok(spread / avgHpGrowth < 0.15, `Expected uniform HP growth spread < 15% across rarities, got ${((spread / avgHpGrowth) * 100).toFixed(1)}%`)
})

test("Win streak blocks replay ping-pong, Lv.1 carry-filler exploit, watch mode, and caps gold/gem bonuses", () => {
  // 1. Replaying ANY cleared stage (e.g. ping-ponging Stage 99 <-> 100) is always rejected
  const replay100 = evaluateWinStreakEligibility({
    stage: 100,
    clearedStage: 100,
    enemyLevel: getEnemyLevel(100),
    teamHeroLevels: [65, 65, 65, 65, 65, 65],
  })
  assert.equal(replay100.eligible, false)
  assert.equal(replay100.reason, "replay")

  const replay99 = evaluateWinStreakEligibility({
    stage: 99,
    clearedStage: 100,
    enemyLevel: getEnemyLevel(99),
    teamHeroLevels: [65, 65, 65, 65, 65, 65],
  })
  assert.equal(replay99.eligible, false)
  assert.equal(replay99.reason, "replay")

  // 2. Watch mode is rejected even on a new stage
  const watchNew = evaluateWinStreakEligibility({
    stage: 101,
    clearedStage: 100,
    enemyLevel: getEnemyLevel(101),
    teamHeroLevels: [65, 65, 65],
    isWatchMode: true,
  })
  assert.equal(watchNew.eligible, false)
  assert.equal(watchNew.reason, "replay")

  // 3. Lv.1 filler averaging exploit (1 Lv.100 carry + 5 Lv.1 fillers on Stage 22) is blocked
  const fillerExploit = evaluateWinStreakEligibility({
    stage: 22,
    clearedStage: 21,
    enemyLevel: getEnemyLevel(22), // Lv.14
    teamHeroLevels: [100, 1, 1, 1, 1, 1],
  })
  assert.equal(fillerExploit.eligible, false)
  assert.equal(fillerExploit.reason, "too_easy")
  assert.ok(fillerExploit.playerEffectiveLevel >= 85)

  // 4. Legitimate brand-new stage progression passes
  const legit = evaluateWinStreakEligibility({
    stage: 101,
    clearedStage: 100,
    enemyLevel: getEnemyLevel(101), // Lv.66
    teamHeroLevels: [68, 66, 65, 65, 64, 64],
  })
  assert.equal(legit.eligible, true)
  assert.equal(legit.reason, null)

  // 5. Hard caps on gold and gem bonuses prevent economy/gem inflation
  assert.equal(streakGoldMultiplier(2), 1.00)
  assert.equal(streakGoldMultiplier(3), 1.08)
  assert.equal(streakGoldMultiplier(15), 1.35)
  assert.equal(streakGoldMultiplier(300), 1.35)
  assert.equal(streakGemBonus(9), 0)
  assert.equal(streakGemBonus(10), 1)
  assert.equal(streakGemBonus(15), 2)
  assert.equal(streakGemBonus(300), 2)
  assert.equal(perfectGemBonus(4), 0)
  assert.equal(perfectGemBonus(5), 1)
  assert.equal(perfectGemBonus(15), 2)
  assert.equal(perfectGemBonus(200), 2)
})

test("Premium Shop smooths across 5 tiers aligned to 300 stages and includes Celestial", async () => {
  const {
    getPremiumTier,
    pickPremiumShopItems,
    PREMIUM_SHOP_TIERS,
    PREMIUM_SHOP_STOCK_COUNT,
    ITEMS_BY_ID,
  } = await import("./data/items")

  assert.equal(PREMIUM_SHOP_TIERS.length, 5)

  // Stage gate prevents early unlock even if level is high
  assert.equal(getPremiumTier(60, 10, 40), null)
  assert.equal(getPremiumTier(45, 0, 55), 1)
  assert.equal(getPremiumTier(75, 25, 110), 2)
  assert.equal(getPremiumTier(110, 45, 165), 3)
  assert.equal(getPremiumTier(145, 65, 215), 4)
  assert.equal(getPremiumTier(175, 85, 260), 5)

  // Every tier's rarity weights sum to 100 and Celestial appears across Tiers 1..3
  for (const def of PREMIUM_SHOP_TIERS) {
    const sum = Object.values(def.weights).reduce((s, w) => s + (w ?? 0), 0)
    assert.equal(sum, 100)
  }
  assert.ok((PREMIUM_SHOP_TIERS[0].weights.celestial ?? 0) > 0)
  assert.ok((PREMIUM_SHOP_TIERS[1].weights.celestial ?? 0) >= 35)
  assert.ok((PREMIUM_SHOP_TIERS[2].weights.celestial ?? 0) >= 40)

  // Sampling Tier 2 & Tier 3 regularly produces distinct items including Celestial
  let celestialSeen = 0
  for (let i = 0; i < 60; i++) {
    const stock = pickPremiumShopItems(2)
    assert.equal(stock.length, PREMIUM_SHOP_STOCK_COUNT)
    const ids = new Set(stock.map(s => s.itemId))
    assert.equal(ids.size, PREMIUM_SHOP_STOCK_COUNT)
    for (const s of stock) {
      const tpl = ITEMS_BY_ID[s.itemId]
      assert.ok(tpl, `Item ${s.itemId} must exist`)
      if (tpl.rarity === "celestial") celestialSeen++
    }
  }
  assert.ok(celestialSeen > 40, `Expected frequent Celestial spawns in Tier 2, got ${celestialSeen}`)
})

test("Raid Boss scales across 300 stages with tough endgame stats and tight anti-inflation rewards", async () => {
  const {
    getRaidBossRarity,
    getRaidBossBaseStats,
    getRaidFloorGapMultiplier,
    calcRaidBossReward,
    RAID_SPEED_KILL_MAX_TURNS,
  } = await import("./raid-balance")
  const { computeRewards } = await import("./engine/combat")

  // 1. Rarity tiers stretch cleanly across 300 floors (not capped at floor 50)
  assert.equal(getRaidBossRarity(1), "Normal")
  assert.equal(getRaidBossRarity(59), "Normal")
  assert.equal(getRaidBossRarity(60), "Elite")
  assert.equal(getRaidBossRarity(130), "Legendary")
  assert.equal(getRaidBossRarity(210), "Mythic")
  assert.equal(getRaidBossRarity(300), "Mythic")

  // 2. Endgame Raid Boss is genuinely tough (matching/exceeding 300-stage campaign) and SPD stays sane
  const s1 = getRaidBossBaseStats(1)
  const s50 = getRaidBossBaseStats(50)
  const s200 = getRaidBossBaseStats(200)
  const s300 = getRaidBossBaseStats(300)
  assert.ok(s1.hp < s50.hp && s50.hp < s200.hp && s200.hp < s300.hp)
  assert.ok(s200.hp >= 40_000_000 && s300.hp >= 180_000_000)
  assert.ok(s300.atk >= 5_000_000 && s300.spd <= 175)

  // 3. Gold & XP stay tightly anchored to campaign; Gems act as the primary Gem engine
  //    scaled smoothly across 300 stages (no old F50 772-gem spike, no 4,282-gem cap blowup)
  const gemExpectations: [number, number, number][] = [
    [30,  60,  100],
    [50,  100, 160],
    [150, 450, 620],
    [300, 1400, 1850],
  ]
  for (const [stage, minGem, maxGem] of gemExpectations) {
    const r = calcRaidBossReward({
      floor: stage,
      rarity: getRaidBossRarity(stage),
      turnCount: RAID_SPEED_KILL_MAX_TURNS + 5,
      aliveHeroes: 3,
      totalHeroes: 4,
      clearedStage: stage,
    })
    const camp = computeRewards(stage)
    assert.ok(r.gold <= camp.gold * 3.0, `Stage ${stage} raid gold ${r.gold} too inflated vs campaign ${camp.gold}`)
    assert.ok(r.playerXp <= camp.xp * 2.2, `Stage ${stage} raid XP ${r.playerXp} too inflated vs campaign ${camp.xp}`)
    assert.ok(r.gems >= minGem && r.gems <= maxGem, `Stage ${stage} raid gems ${r.gems} outside [${minGem}, ${maxGem}]`)
  }

  // 4. Farming low floors far below clearedStage reduces rewards down to 25% floor
  assert.equal(getRaidFloorGapMultiplier(100, 105), 1)
  assert.ok(getRaidFloorGapMultiplier(75, 105) < 0.6)
  assert.equal(getRaidFloorGapMultiplier(50, 105), 0.25)
})

test("Balanced Skill Tree has 64 pts per main branch and fixes combat/gear parity", async () => {
  const { SKILL_TREE, computeSkillTreePassives } = await import("./data/skill-tree")
  const { applySkillTreeToPlayerUnit, ownedToUnit } = await import("./engine/combat")

  const mainBranches = [
    "berserker",
    "paladin",
    "elementalist",
    "chronomancer",
    "phantom",
    "druid",
    "warlock",
    "commander",
  ] as const
  for (const branch of mainBranches) {
    const pts = SKILL_TREE
      .filter((n) => n.branch === branch)
      .reduce((sum, n) => sum + n.maxRank * n.cost, 0)
    assert.equal(pts, 64, `Expected branch ${branch} to total 64 pts, got ${pts}`)
  }

  // Maxed tree keeps ultimateCdReduce sane and uses Math.max for allyDeathAtkMax
  const maxedNodes: Record<string, number> = {}
  for (const n of SKILL_TREE) maxedNodes[n.id] = n.maxRank
  const maxed = computeSkillTreePassives(maxedNodes)
  assert.ok(maxed.ultimateCdReduce > 0 && maxed.ultimateCdReduce <= 5)
  assert.ok(maxed.allyDeathAtkMax <= 10)
  assert.ok(maxed.itemSynergyBonus > 0 && maxed.itemSynergyBonus <= 0.30)

  // itemSynergyBonus scales equipment stats cleanly in computeHeroStats
  const sampleHero = HEROES.find((h) => h.role === "warrior") ?? HEROES[0]
  const weapon = ITEMS.find((i) => i.kind === "equip" && i.slot === "weapon" && (i.stats?.atk ?? 0) > 0)!
  const owned = makeHero(sampleHero.id, {
    level: 50,
    equipment: { weapon: weapon.id },
  })
  const baseStats = computeHeroStats(owned, sampleHero, undefined, undefined, 0)
  const synStats = computeHeroStats(owned, sampleHero, undefined, undefined, 0.2)
  assert.ok(synStats.atk > baseStats.atk, `Expected itemSynergyBonus to boost ATK (${synStats.atk} vs ${baseStats.atk})`)

  // applySkillTreeToPlayerUnit keeps stats.hp synchronized with hpMax and hp
  const unit = ownedToUnit(owned, "player", {}, undefined, undefined, 0.2)
  const buffed = applySkillTreeToPlayerUnit(unit, maxed)
  assert.equal(buffed.stats.hp, buffed.hpMax)
  assert.equal(buffed.hp, buffed.hpMax)
})
