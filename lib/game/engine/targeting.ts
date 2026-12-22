import type { BattleSide, BattleUnit, CombatLogEntry, CombatState } from "@/lib/game/types"

function makeLogId(): string {
  return `tgt_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`
}

export function isUnitStealthed(u: BattleUnit): boolean {
  return u.statuses.some((s) => s.name === "__stealth")
}

export function isUnitTaunting(u: BattleUnit): boolean {
  return u.statuses.some((s) => s.kind === "taunt" && s.turns > 0)
}

export function isLivingCombatant(u: BattleUnit | undefined): u is BattleUnit {
  return Boolean(u && u.hp > 0)
}

function sortRowUnits(units: BattleUnit[]): BattleUnit[] {
  return [...units].sort((a, b) => {
    const sa = typeof a.slotIndex === "number" ? a.slotIndex : 0
    const sb = typeof b.slotIndex === "number" ? b.slotIndex : 0
    if (sa !== sb) return sa - sb
    return a.uid.localeCompare(b.uid)
  })
}

export function getCenteredInterval(index: number, count: number): [number, number] {
  const start = -count / 2 + index
  return [start, start + 1]
}

export function getCenteredCenter(index: number, count: number): number {
  return -count / 2 + index + 0.5
}

/**
 * Exact centered 3x2 avatar occlusion geometry:
 * - 3 front vs 3 back -> 0 exposed
 * - 2 front vs 3 back -> 0 exposed (outer backliners still keep 50% cover)
 * - 1 front vs 3 back -> outer 2 (b0, b2) fully exposed; middle (b1) stays covered
 * - 1 front vs 2 back -> 0 exposed (both keep 50% cover)
 * - 2 front vs 4 back -> outer 2 (b0, b3) fully exposed; inner 2 (b1, b2) covered
 */
export function getExposedBacklineUids(units: BattleUnit[], side: BattleSide): Set<string> {
  const living = units.filter((u) => u.side === side && u.hp > 0)
  const front = sortRowUnits(living.filter((u) => u.row === "front"))
  const back = sortRowUnits(living.filter((u) => u.row === "back"))
  const exposed = new Set<string>()
  if (back.length === 0) return exposed
  if (front.length === 0) {
    for (const b of back) exposed.add(b.uid)
    return exposed
  }

  const frontIntervals = front.map((_, i) => getCenteredInterval(i, front.length))
  for (let i = 0; i < back.length; i++) {
    const [bStart, bEnd] = getCenteredInterval(i, back.length)
    let covered = 0
    for (const [fStart, fEnd] of frontIntervals) {
      const overlap = Math.min(bEnd, fEnd) - Math.max(bStart, fStart)
      if (overlap > 0) covered += overlap
    }
    if (covered <= 1e-9) {
      exposed.add(back[i].uid)
    }
  }
  return exposed
}

export function refreshFlankExposureFlags(units: BattleUnit[]): {
  player: Set<string>
  enemy: Set<string>
} {
  const playerExposed = getExposedBacklineUids(units, "player")
  const enemyExposed = getExposedBacklineUids(units, "enemy")
  for (const u of units) {
    if (u.hp <= 0 || u.row !== "back") {
      u.flankExposed = false
      continue
    }
    u.flankExposed = u.side === "player" ? playerExposed.has(u.uid) : enemyExposed.has(u.uid)
  }
  return { player: playerExposed, enemy: enemyExposed }
}

function getRowCenterForUnit(unit: BattleUnit, allUnits: BattleUnit[]): number {
  const rowMates = sortRowUnits(
    allUnits.filter((u) => u.side === unit.side && u.row === unit.row && u.hp > 0),
  )
  const idx = rowMates.findIndex((u) => u.uid === unit.uid)
  if (idx < 0 || rowMates.length === 0) return 0
  return getCenteredCenter(idx, rowMates.length)
}

export function pickLaneMatchedUnit(
  attacker: BattleUnit,
  candidates: BattleUnit[],
  allUnits: BattleUnit[],
): BattleUnit | null {
  if (candidates.length === 0) return null
  const attackerCenter = getRowCenterForUnit(attacker, allUnits)
  const ordered = sortRowUnits(candidates)
  let best = ordered[0]
  let bestDist = Infinity
  for (const c of ordered) {
    const cCenter = getRowCenterForUnit(c, allUnits)
    const dist = Math.abs(cCenter - attackerCenter)
    if (dist < bestDist - 1e-9) {
      bestDist = dist
      best = c
    }
  }
  return best
}

function getVisibleEnemies(attacker: BattleUnit, units: BattleUnit[]): BattleUnit[] {
  const raw = units.filter((u) => u.side !== attacker.side && u.hp > 0)
  if (raw.length === 0) return []
  const visible = raw.filter((u) => !isUnitStealthed(u))
  return visible.length > 0 ? visible : raw
}

/**
 * Default target pin: EVERY role (including ranged and Assassins) starts pinned
 * onto an enemy FRONT-row unit (lane-matched). Falls back to back row only if
 * no visible front-row enemy exists.
 */
export function pickDefaultPinTarget(
  attacker: BattleUnit,
  units: BattleUnit[],
): BattleUnit | null {
  const visible = getVisibleEnemies(attacker, units)
  if (visible.length === 0) return null
  const front = visible.filter((u) => u.row === "front")
  const pool = front.length > 0 ? front : visible
  return pickLaneMatchedUnit(attacker, pool, units)
}

export function initializeTargetPins(state: CombatState): void {
  refreshFlankExposureFlags(state.units)
  for (const u of state.units) {
    u.overrideTargetUid = null
    u.overrideReason = null
    u.duelOpponentUid = null
    if (u.hp <= 0) {
      u.pinnedTargetUid = null
      continue
    }
    u.pinnedTargetUid = pickDefaultPinTarget(u, state.units)?.uid ?? null
  }
  syncTargetLocks(state)
}

export function engageAssassinDuel(
  state: CombatState,
  assassin: BattleUnit,
  victim: BattleUnit,
  log?: CombatLogEntry[],
): void {
  if (assassin.role !== "assassin") return
  if (victim.row !== "back" || victim.isDummy) return
  if (assassin.side === victim.side) return
  if (assassin.hp <= 0 || victim.hp <= 0) return
  if (isUnitStealthed(assassin)) return

  const alreadyDueling = victim.duelOpponentUid === assassin.uid
  assassin.pinnedTargetUid = victim.uid
  victim.duelOpponentUid = assassin.uid

  if (victim.overrideReason !== "taunt") {
    victim.overrideTargetUid = assassin.uid
    victim.overrideReason = "duel"
  }

  syncTargetLocks(state)

  if (!alreadyDueling) {
    // Brief 1v1 Duel survival veil (once per 3 rounds) so Assassins don't get instantly popped on leap
    const lastRound = (assassin as { __duelShieldRound?: number }).__duelShieldRound ?? -99
    if (state.round - lastRound >= 3) {
      ;(assassin as { __duelShieldRound?: number }).__duelShieldRound = state.round
      const existing = assassin.statuses.find((s) => s.name === "Khiên Ám Sát")
      if (!existing) {
        assassin.statuses.push({
          id: makeLogId(),
          kind: "shield",
          value: 0.15,
          turns: 2,
          name: "Khiên Ám Sát",
        })
      }
    }
  }

  if (!alreadyDueling && log) {
    log.push({
      id: makeLogId(),
      text: ` [Tay Đôi] ${assassin.name} áp sát tuyến sau — ép ${victim.name} đấu tay đôi!`,
      kind: "status",
      casterUid: assassin.uid,
      targetUid: victim.uid,
    })
  }
}

export function handleUnitDeathForLocks(
  state: CombatState,
  dead: BattleUnit,
  killer?: BattleUnit,
  log?: CombatLogEntry[],
): void {
  // Clear duel locks referencing the dead unit
  for (const u of state.units) {
    if (u.duelOpponentUid === dead.uid) {
      u.duelOpponentUid = null
      if (u.overrideReason === "duel" && u.overrideTargetUid === dead.uid) {
        u.overrideTargetUid = null
        u.overrideReason = null
      }
    }
    if (u.overrideTargetUid === dead.uid) {
      u.overrideTargetUid = null
      u.overrideReason = null
    }
  }

  // Flank Exposure retarget: when killer eliminates a front-row unit and exposes backline unit(s),
  // ONLY the killer switches its pin to the nearest fully exposed backliner.
  if (dead.row === "front") {
    const exposedAfter = getExposedBacklineUids(state.units, dead.side)
    if (
      killer &&
      killer.hp > 0 &&
      killer.side !== dead.side &&
      killer.pinnedTargetUid === dead.uid &&
      exposedAfter.size > 0
    ) {
      const exposedUnits = state.units.filter(
        (u) => u.side === dead.side && u.hp > 0 && exposedAfter.has(u.uid),
      )
      const visibleExposed = exposedUnits.filter((u) => !isUnitStealthed(u))
      const pool = visibleExposed.length > 0 ? visibleExposed : exposedUnits
      const flankTarget = pickLaneMatchedUnit(killer, pool, state.units)
      if (flankTarget) {
        killer.pinnedTargetUid = flankTarget.uid
        if (log) {
          log.push({
            id: makeLogId(),
            text: ` [Hở Cánh] ${dead.name} ngã xuống làm lộ ${flankTarget.name} — ${killer.name} đổi mục tiêu!`,
            kind: "status",
            casterUid: killer.uid,
            targetUid: flankTarget.uid,
          })
        }
      }
    }
  }

  syncTargetLocks(state)
}

export function syncTargetLocks(state: CombatState): void {
  refreshFlankExposureFlags(state.units)

  for (const u of state.units) {
    if (u.hp <= 0) {
      u.overrideTargetUid = null
      u.overrideReason = null
      u.duelOpponentUid = null
      continue
    }

    const visibleEnemies = getVisibleEnemies(u, state.units)
    if (visibleEnemies.length === 0) {
      u.pinnedTargetUid = null
      u.overrideTargetUid = null
      u.overrideReason = null
      u.duelOpponentUid = null
      continue
    }

    const visibleSet = new Set(visibleEnemies.map((e) => e.uid))

    // 1. Validate saved duel opponent (breaks on death or stealth)
    if (u.duelOpponentUid) {
      const duelUnit = state.units.find(
        (x) => x.uid === u.duelOpponentUid && x.hp > 0 && x.side !== u.side,
      )
      if (!duelUnit || isUnitStealthed(duelUnit)) {
        u.duelOpponentUid = null
      }
    }

    // 2. Compute override priority: Taunt > Duel > none
    const taunters = visibleEnemies.filter((e) => isUnitTaunting(e))
    if (taunters.length > 0) {
      const currentTaunt =
        u.overrideReason === "taunt" && u.overrideTargetUid
          ? taunters.find((t) => t.uid === u.overrideTargetUid)
          : undefined
      const chosenTaunt = currentTaunt ?? pickLaneMatchedUnit(u, taunters, state.units) ?? taunters[0]
      u.overrideTargetUid = chosenTaunt.uid
      u.overrideReason = "taunt"
    } else if (u.duelOpponentUid) {
      u.overrideTargetUid = u.duelOpponentUid
      u.overrideReason = "duel"
    } else {
      u.overrideTargetUid = null
      u.overrideReason = null
    }

    // 3. Validate base pin (keep intact through Taunt/Duel so it restores cleanly!)
    const pinnedValid = Boolean(u.pinnedTargetUid && visibleSet.has(u.pinnedTargetUid))
    if (!pinnedValid) {
      u.pinnedTargetUid = pickDefaultPinTarget(u, state.units)?.uid ?? null
    }
  }
}

export function getLockedTarget(attacker: BattleUnit, units: BattleUnit[]): BattleUnit | null {
  const visibleEnemies = getVisibleEnemies(attacker, units)
  if (visibleEnemies.length === 0) return null
  const visibleByUid = new Map(visibleEnemies.map((e) => [e.uid, e]))

  // 1. Live Taunt takes highest priority
  const taunters = visibleEnemies.filter((e) => isUnitTaunting(e))
  if (taunters.length > 0) {
    if (attacker.overrideReason === "taunt" && attacker.overrideTargetUid) {
      const t = taunters.find((x) => x.uid === attacker.overrideTargetUid)
      if (t) return t
    }
    return pickLaneMatchedUnit(attacker, taunters, units) ?? taunters[0]
  }

  // 2. Active Duel override
  if (attacker.overrideReason === "duel" && attacker.overrideTargetUid) {
    const d = visibleByUid.get(attacker.overrideTargetUid)
    if (d && !isUnitStealthed(d)) return d
  }
  if (attacker.duelOpponentUid) {
    const d = visibleByUid.get(attacker.duelOpponentUid)
    if (d && !isUnitStealthed(d)) return d
  }

  // 3. Base pinned target
  if (attacker.pinnedTargetUid) {
    const p = visibleByUid.get(attacker.pinnedTargetUid)
    if (p) return p
  }

  // 4. Fallback front-row pin
  return pickDefaultPinTarget(attacker, units)
}

export function getLockedTargetUid(attacker: BattleUnit, units: BattleUnit[]): string | null {
  return getLockedTarget(attacker, units)?.uid ?? null
}

/**
 * When an Assassin casts an offensive single-target enemy skill and is not taunted,
 * leap onto a living visible back-row enemy, re-pin the Assassin, and force a 1v1 Duel.
 */
export function tryAssassinBacklineLeap(
  state: CombatState,
  assassin: BattleUnit,
  log?: CombatLogEntry[],
): BattleUnit | null {
  if (assassin.role !== "assassin") return null
  const visibleEnemies = getVisibleEnemies(assassin, state.units)
  if (visibleEnemies.some((e) => isUnitTaunting(e))) return null

  const backEnemies = visibleEnemies.filter((e) => e.row === "back" && !isUnitStealthed(e))
  if (backEnemies.length === 0) return null

  // If already pinned to a living visible backliner, stay on that duel target
  const currentPinBack = backEnemies.find((e) => e.uid === assassin.pinnedTargetUid)
  const chosen = currentPinBack ?? pickLaneMatchedUnit(assassin, backEnemies, state.units) ?? backEnemies[0]
  assassin.pinnedTargetUid = chosen.uid
  engageAssassinDuel(state, assassin, chosen, log)
  return chosen
}

const POSITIVE_BUFF_KINDS = new Set([
  "atkUp",
  "defUp",
  "spdUp",
  "shield",
  "regen",
  "taunt",
])

/**
 * Resolves a data-driven targetRule ("lowestHp" | "highestThreat" | "buffed" | "backline")
 * for special single-target skills. Active Taunt still takes priority.
 */
export function pickSkillRuleTarget(
  state: CombatState,
  caster: BattleUnit,
  rule: "lowestHp" | "highestThreat" | "buffed" | "backline",
): BattleUnit | null {
  const visible = getVisibleEnemies(caster, state.units)
  if (visible.length === 0) return null
  if (visible.some((e) => isUnitTaunting(e))) return null

  switch (rule) {
    case "lowestHp": {
      return [...visible].sort((a, b) => {
        const pa = a.hp / Math.max(1, a.hpMax)
        const pb = b.hp / Math.max(1, b.hpMax)
        if (Math.abs(pa - pb) > 1e-6) return pa - pb
        return a.hp - b.hp
      })[0]
    }
    case "highestThreat": {
      return [...visible].sort((a, b) => {
        const ta = (a.stats.atk || 0) + (a.stats.mag || 0)
        const tb = (b.stats.atk || 0) + (b.stats.mag || 0)
        return tb - ta
      })[0]
    }
    case "buffed": {
      const buffed = visible.filter((e) =>
        e.statuses.some((s) => !s.name.startsWith("__") && POSITIVE_BUFF_KINDS.has(s.kind)),
      )
      if (buffed.length === 0) return null
      return pickLaneMatchedUnit(caster, buffed, state.units) ?? buffed[0]
    }
    case "backline": {
      const back = visible.filter((e) => e.row === "back")
      if (back.length === 0) return null
      return pickLaneMatchedUnit(caster, back, state.units) ?? back[0]
    }
  }
}
