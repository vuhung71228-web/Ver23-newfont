// ============================================================
// Raid Boss Balance — 300-Stage Progression Alignment
// Single Source of Truth for Raid Boss rarity tiers, stat scaling,
// phase thresholds, floor gating, primary-source Gem curve, and
// tight anti-inflation Gold/XP rewards.
// ============================================================

export type RaidBossRarity = "Normal" | "Elite" | "Legendary" | "Mythic"

export interface RaidBossBaseStats {
  hp: number
  atk: number
  def: number
  spd: number
  critRate: number
  critDmg: number
}

export interface RaidReward {
  gold: number
  gems: number
  playerXp: number
  heroXp: number
  bonusReason?: string
  gapPenaltyPct?: number
}

export const RAID_RARITY_FLOORS = {
  Elite: 60,
  Legendary: 130,
  Mythic: 210,
} as const

export const RAID_TWO_SLOT_FLOOR = 80
// Boss acts twice per round (6 turns/round vs 4 heroes) -> 30 turns = 5 full rounds
export const RAID_SPEED_KILL_MAX_TURNS = 30
// Second action speed ratio for solo Boss to counter 4-vs-1 action economy
export const RAID_BOSS_SECOND_ACTION_SPD_RATIO = 0.55

export function getRaidBossRarity(floor: number): RaidBossRarity {
  const f = Math.max(1, Math.floor(floor))
  if (f >= RAID_RARITY_FLOORS.Mythic) return "Mythic"
  if (f >= RAID_RARITY_FLOORS.Legendary) return "Legendary"
  if (f >= RAID_RARITY_FLOORS.Elite) return "Elite"
  return "Normal"
}

export function getRaidBossPhaseThresholds(floor: number): number[] {
  const f = Math.max(1, Math.floor(floor))
  if (f >= RAID_RARITY_FLOORS.Mythic) return [1.0, 0.65, 0.30]
  if (f >= RAID_RARITY_FLOORS.Legendary) return [1.0, 0.60, 0.30]
  if (f >= 25) return [1.0, 0.55]
  return [1.0]
}

export function getMaxUnlockedRaidFloor(clearedStage: number): number {
  return Math.max(1, Math.floor(clearedStage || 0))
}

/**
 * Combat-simulated Raid Boss stat knots anchored across all 300 stages.
 * Paired with 2 actions/round (RAID_BOSS_SECOND_ACTION_SPD_RATIO), calibrated
 * so an equal-stage 4-hero squad faces ~45%–60% winrate (matching or exceeding
 * 5v5 Campaign stage difficulty, requiring genuine comp/strategy rather than
 * 100% auto-win farming).
 */
interface RaidStatKnot {
  floor: number
  hp: number
  atk: number
  def: number
}

const RAID_STAT_KNOTS: readonly RaidStatKnot[] = [
  { floor: 1,   hp: 15_000,      atk: 540,       def: 210 },
  { floor: 15,  hp: 48_000,      atk: 1_250,     def: 420 },
  { floor: 30,  hp: 118_000,     atk: 2_650,     def: 680 },
  { floor: 50,  hp: 340_000,     atk: 7_600,     def: 1_350 },
  { floor: 80,  hp: 1_450_000,   atk: 23_500,    def: 5_800 },
  { floor: 110, hp: 4_800_000,   atk: 82_000,    def: 16_000 },
  { floor: 150, hp: 16_500_000,  atk: 340_000,   def: 46_000 },
  { floor: 200, hp: 46_000_000,  atk: 1_120_000, def: 155_000 },
  { floor: 250, hp: 98_000_000,  atk: 2_550_000, def: 285_000 },
  { floor: 300, hp: 195_000_000, atk: 5_400_000, def: 520_000 },
] as const

function interpLog(f: number, key: "hp" | "atk" | "def"): number {
  const first = RAID_STAT_KNOTS[0]
  const last = RAID_STAT_KNOTS[RAID_STAT_KNOTS.length - 1]
  if (f <= first.floor) return first[key]
  if (f >= last.floor) {
    return Math.round(last[key] * Math.pow(1.022, f - last.floor))
  }
  for (let i = 0; i < RAID_STAT_KNOTS.length - 1; i++) {
    const a = RAID_STAT_KNOTS[i]
    const b = RAID_STAT_KNOTS[i + 1]
    if (f >= a.floor && f <= b.floor) {
      const t = (f - a.floor) / (b.floor - a.floor)
      return Math.round(a[key] * Math.pow(b[key] / a[key], t))
    }
  }
  return last[key]
}

export function getRaidBossBaseStats(floor: number): RaidBossBaseStats {
  const f = Math.max(1, Math.floor(floor))
  const progress = Math.min(1, (f - 1) / 299)
  return {
    hp: interpLog(f, "hp"),
    atk: interpLog(f, "atk"),
    def: interpLog(f, "def"),
    spd: Math.round(95 + progress * 75 + Math.max(0, f - 300) * 0.25),
    critRate: Math.min(0.36, Math.round((0.12 + progress * 0.24) * 1000) / 1000),
    critDmg: Math.min(2.4, Math.round((1.65 + progress * 0.75) * 100) / 100),
  }
}

/**
 * Floor-gap penalty prevents farming weak low-floor bosses for effortless rewards
 * once the player has pushed far ahead in Campaign.
 * - Gap <= 10 floors: 100% reward
 * - Gap 11..40 floors: linearly drops from 100% -> 25%
 * - Gap > 40 floors: 25% floor
 */
export function getRaidFloorGapMultiplier(floor: number, clearedStage: number): number {
  const maxFloor = getMaxUnlockedRaidFloor(clearedStage)
  const gap = Math.max(0, maxFloor - Math.max(1, Math.floor(floor)))
  if (gap <= 10) return 1
  if (gap >= 40) return 0.25
  return Math.round((1 - ((gap - 10) / 30) * 0.75) * 100) / 100
}

const RAID_REWARD_RARITY_MULT: Record<RaidBossRarity, number> = {
  Normal: 1.00,
  Elite: 1.10,
  Legendary: 1.20,
  Mythic: 1.30,
}

/**
 * Raid Boss Reward Calculator (1 attempt per 10-minute in-game day):
 * - Gems: Primary Gem engine of the game, calibrated against real Gacha rates
 *   (450💎/10-pull, Legendary 0.5% = 9,000💎, Mythic 0.05% = 90,000💎, Celestial 0.005% = 900,000💎)
 *   so hunting Mythic/Celestial takes realistic weeks-to-months across 300 stages
 *   (29💎 at F1 -> 124💎 at F50 -> 539💎 at F150 -> 1,621💎 at F300),
 *   without the old F50 772💎 / F300 4,282💎 early-game collapse.
 * - Gold & XP: Kept tight (~1.85x–2.4x campaign gold, ~1.35x–1.75x XP) so Raid Boss
 *   supplements gear/level progression without bypassing normal campaign economy.
 */
export function calcRaidBossReward(params: {
  floor: number
  rarity: RaidBossRarity
  turnCount: number
  aliveHeroes: number
  totalHeroes: number
  clearedStage: number
}): RaidReward {
  const f = Math.max(1, Math.floor(params.floor))
  const rarityMult = RAID_REWARD_RARITY_MULT[params.rarity] ?? 1.0

  // Mirrors computeRewards(stage) baseline in combat.ts
  const campBaseGold = 70 + f * 22 + Math.pow(Math.max(0, f - 15), 2.18) * 0.65
  const campBaseXp = 80 + f * 35 + f * f * 0.25

  const baseGold = campBaseGold * 1.85 * rarityMult
  // Primary Gem source scaled smoothly across 300 stages
  const baseGems = (28 + f * 1.4 + Math.pow(f, 1.92) * 0.014) * rarityMult
  const basePlayerXp = campBaseXp * 1.35 * rarityMult
  const baseHeroXp = campBaseXp * 1.10 * rarityMult

  const isSpeedKill = params.turnCount <= RAID_SPEED_KILL_MAX_TURNS
  const speedMult = isSpeedKill ? 1.15 : 1.0

  const isFlawless = params.aliveHeroes >= params.totalHeroes && params.totalHeroes > 0
  const flawlessMult = isFlawless ? 1.15 : 1.0

  const gapMult = getRaidFloorGapMultiplier(f, params.clearedStage)
  const totalMult = speedMult * flawlessMult * gapMult

  const reasons: string[] = []
  if (isSpeedKill) reasons.push(`Tốc Chiến ×1.15 (≤${RAID_SPEED_KILL_MAX_TURNS} lượt)`)
  if (isFlawless) reasons.push(`Không Thương Vong ×1.15`)
  if (gapMult < 1) reasons.push(`Chênh lệch tầng ×${Math.round(gapMult * 100)}%`)

  return {
    gold: Math.max(1, Math.round(baseGold * totalMult)),
    gems: Math.max(1, Math.round(baseGems * totalMult)),
    playerXp: Math.max(1, Math.round(basePlayerXp * totalMult)),
    heroXp: Math.max(1, Math.round(baseHeroXp * totalMult)),
    bonusReason: reasons.length ? reasons.join(" · ") : undefined,
    gapPenaltyPct: gapMult < 1 ? Math.round((1 - gapMult) * 100) : undefined,
  }
}
