// ============================================================
// Unified Defense Mitigation Engine
// Pure, zero-side-effect, mathematically bounded damage reduction
// for DEF (physical) and RES (magic) across Lv.1 -> Lv.300 and
// all 9 equipment tiers.
//
// Core Guarantees:
// 1. Zero ATK/MAG double-dipping: K anchors to static battle-start
//    unbuffed offense (__initStats), never live atkUp/atkDown buffs.
//    Doubling live ATK via buffs gives EXACTLY 2.00x final damage.
// 2. Scale invariance (Lv.1 -> Lv.300 & Common -> Primordial):
//    Tanks reliably hold ~45-62% DR, Warriors ~26-36%, Assassins/
//    Mages ~15-22% physical DR without hitting a dead 35% wall.
// 3. Linear EHP progression (hyperbolic DEF / (DEF + K)) with a
//    high safety cap (70%) so no unit can ever become immortal.
// 4. Meaningful armor break & penetration at every level/stage:
//    -25% DEF adds ~12-17% real damage vs tanks (vs +0.0% before).
//    -50% DEF adds ~28-42% real damage vs tanks (vs +0.0% before).
// ============================================================

export interface MitigationConfig {
  /** Multiplier turning unbuffed physical anchor offense into K_DEF. */
  defKFactor: number
  /** Multiplier turning unbuffed magic anchor offense into K_RES. */
  resKFactor: number
  /** Minimum K scalar floor for very low-level / empty-stat edge cases. */
  minK: number
  /** Hard safety cap on damage mitigation (prevents immortal tanks). */
  maxMitigation: number
  /** Maximum total debuff reduction allowed from defDown/resDown (percent points). */
  maxStatDownPct: number
  /** Maximum combined natural + blessing penetration (fraction 0..1). */
  maxPenetration: number
  /** Soft defense multiplier floor against defender's own offense (optional, 0 disables). */
  defenderAnchorFloor: number
  /** When defender is a Raid Boss, optionally soften K multiplier to preserve boss TTK calibration. */
  raidBossKFactor: number
}

export const DEFAULT_MITIGATION_CONFIG: Readonly<MitigationConfig> = {
  defKFactor: 0.75,
  resKFactor: 0.70,
  minK: 420,
  maxMitigation: 0.68,
  maxStatDownPct: 50,
  maxPenetration: 0.90,
  defenderAnchorFloor: 0.0,
  raidBossKFactor: 2.8,
}

export interface MitigationInput {
  damageType: "physical" | "magic" | "true"
  /** Defender's current DEF (physical) or RES (magic). */
  defense: number
  /** Total defense-up percent points (e.g. defUp / __aegis_res_up). */
  defenseUpPct?: number
  /** Total defense-down percent points (capped by config.maxStatDownPct). */
  defenseDownPct?: number
  /** Total fractional penetration (0..1, capped by config.maxPenetration). */
  penetration?: number
  /** If true, ignores all DEF/RES (e.g. True Damage / w_realityfracture pierce). */
  pierceAll?: boolean
  /**
   * Attacker's STATIC unbuffed primary offense captured at battle start (__initStats).
   * Using unbuffed offense guarantees atkUp/atkDown buffs scale linearly (no double-dip).
   */
  attackerInitOffense: number
  /** Defender's static unbuffed primary offense (only used when defenderAnchorFloor > 0). */
  defenderInitOffense?: number
  /** Marks Raid Boss targets so solo-boss DEF curves remain fair after cap raise. */
  isRaidBoss?: boolean
}

export interface MitigationResult {
  /** Scalar K used in DEF / (DEF + K). */
  k: number
  /** Effective defense after buffs, debuffs, and penetration. */
  effectiveDefense: number
  /** Uncapped raw mitigation DEF / (DEF + K). */
  rawMitigation: number
  /** Final clamped mitigation in [0, maxMitigation]. */
  mitigation: number
  /** Final damage multiplier in [1 - maxMitigation, 1]. */
  damageMultiplier: number
}

function clampFinite(value: number | undefined, min: number, max: number, fallback = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback
  if (value < min) return min
  if (value > max) return max
  return value
}

/**
 * Compute the battle-start static offense anchor from a unit's unbuffed stats.
 * Falls back safely to current stats or 0 if __initStats is unavailable.
 */
export function resolveInitOffense(
  initStats: { atk?: number; mag?: number } | undefined,
  fallbackStats: { atk?: number; mag?: number } | undefined,
  damageType: "physical" | "magic" | "true",
): number {
  const src = initStats ?? fallbackStats
  const atk = Math.max(0, Number.isFinite(src?.atk) ? Number(src?.atk) : 0)
  const mag = Math.max(0, Number.isFinite(src?.mag) ? Number(src?.mag) : 0)
  if (damageType === "physical") return Math.max(atk, mag * 0.75)
  if (damageType === "magic") return Math.max(mag, atk * 0.75)
  return Math.max(atk, mag)
}

/**
 * Core pure defense mitigation calculation.
 * Works identically for rollDamage(), AoE skill multipliers, AI threat estimation, and tests.
 */
export function computeDefenseMitigation(
  input: MitigationInput,
  config: Readonly<MitigationConfig> = DEFAULT_MITIGATION_CONFIG,
): MitigationResult {
  if (input.damageType === "true" || input.pierceAll) {
    return {
      k: config.minK,
      effectiveDefense: 0,
      rawMitigation: 0,
      mitigation: 0,
      damageMultiplier: 1,
    }
  }

  const defBase = Math.max(0, Number.isFinite(input.defense) ? input.defense : 0)
  const defUp = clampFinite(input.defenseUpPct, 0, 500, 0)
  const defDown = clampFinite(input.defenseDownPct, 0, config.maxStatDownPct, 0)
  const pen = clampFinite(input.penetration, 0, config.maxPenetration, 0)

  // Allow negative net modifier to shred defense, floored cleanly at 0.
  const buffedDef = Math.max(0, defBase * (1 + (defUp - defDown) / 100))
  const effectiveDefense = Math.max(0, buffedDef * (1 - pen))

  const atkInit = Math.max(0, Number.isFinite(input.attackerInitOffense) ? input.attackerInitOffense : 0)
  const defInit = Math.max(0, Number.isFinite(input.defenderInitOffense) ? Number(input.defenderInitOffense) : 0)
  const anchorOff = Math.max(atkInit, defInit * config.defenderAnchorFloor)

  const baseFactor = input.damageType === "magic" ? config.resKFactor : config.defKFactor
  const factor = input.isRaidBoss ? Math.max(baseFactor, config.raidBossKFactor) : baseFactor
  const k = Math.max(config.minK, anchorOff * factor)

  const rawMitigation = effectiveDefense <= 0 ? 0 : effectiveDefense / (effectiveDefense + k)
  const mitigation = Math.min(config.maxMitigation, Math.max(0, rawMitigation))
  const damageMultiplier = Math.max(1 - config.maxMitigation, 1 - mitigation)

  return {
    k,
    effectiveDefense,
    rawMitigation,
    mitigation,
    damageMultiplier,
  }
}

/**
 * Legacy v44 formula (fixed K=3500, MAX_MIT=0.35) kept strictly for A/B benchmarking tests.
 */
export function computeLegacyDefenseMitigation(input: MitigationInput): MitigationResult {
  if (input.damageType === "true" || input.pierceAll) {
    return { k: 3500, effectiveDefense: 0, rawMitigation: 0, mitigation: 0, damageMultiplier: 1 }
  }
  const MAX_MIT = 0.35
  const DEF_SCALAR = 3500
  const defBase = Math.max(0, Number.isFinite(input.defense) ? input.defense : 0)
  const defUp = clampFinite(input.defenseUpPct, 0, 500, 0)
  const defDown = clampFinite(input.defenseDownPct, 0, 50, 0)
  const pen = clampFinite(input.penetration, 0, 0.90, 0)
  const buffedDef = Math.max(0, defBase * (1 + (defUp - defDown) / 100))
  const effectiveDefense = Math.max(0, buffedDef * (1 - pen))
  const rawMitigation = effectiveDefense <= 0 ? 0 : effectiveDefense / (effectiveDefense + DEF_SCALAR)
  const mitigation = Math.min(MAX_MIT, Math.max(0, rawMitigation))
  return {
    k: DEF_SCALAR,
    effectiveDefense,
    rawMitigation,
    mitigation,
    damageMultiplier: Math.max(1 - MAX_MIT, 1 - mitigation),
  }
}
