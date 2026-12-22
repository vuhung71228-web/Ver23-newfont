import test from "node:test"
import assert from "node:assert/strict"
import { HEROES } from "./data/heroes"
import {
  ITEMS,
  ITEMS_BY_ID,
  generateEnemyTeamEquipment,
  getUniqueItemPassiveKey,
} from "./data/items"
import {
  buildPvpCombatState,
  performBasicAttack,
  syncUnitDeaths,
} from "./engine/combat"
import type { BattleUnit, OwnedHero } from "./types"

function makeOwned(templateId: string, level = 20, equipment: OwnedHero["equipment"] = {}): OwnedHero {
  return {
    uid: `owned_${templateId}_${Math.random().toString(36).slice(2, 7)}`,
    templateId,
    level,
    xp: 0,
    skillLevels: [1, 1, 1],
    equipment,
    stars: 1,
    battlesWon: 0,
  }
}

function makeSimpleState(
  leftHero: OwnedHero,
  rightHero: OwnedHero,
  opts?: { leftRow?: "front" | "back"; rightRow?: "front" | "back" },
) {
  const rightTpl = HEROES.find((h) => h.id === rightHero.templateId)!
  const st = buildPvpCombatState(
    {
      heroes: [leftHero],
      team: [leftHero.uid],
      teamRows: [opts?.leftRow ?? "front"],
      inventory: [],
      clearedStage: 120,
      level: 50,
      playerStats: { attackBonus: 0, magicBonus: 0, defenseBonus: 0, hpBonus: 0, speedBonus: 0, critBonus: 0 },
    } as any,
    [rightHero],
    { attackBonus: 0, magicBonus: 0, defenseBonus: 0, hpBonus: 0, speedBonus: 0, critBonus: 0 },
    [opts?.rightRow ?? "front"],
  )
  return st
}

test("Stage 3: slot-independent items trigger identically in non-matching slots", () => {
  const tplA = HEROES.find((h) => h.role === "assassin")!
  const tplB = HEROES.find((h) => h.role === "tank")!

  // Equip weapon w_duskblade in ARMOR slot, armor a_nightcloak in TRINKET slot, trinket t_giant_slayer in WEAPON slot
  const eq = {
    weapon: "t_giant_slayer",
    armor: "w_duskblade",
    trinket: "a_nightcloak",
  }
  const st = makeSimpleState(makeOwned(tplA.id, 30, eq), makeOwned(tplB.id, 30))
  const hero = st.units.find((u) => u.side === "player")!

  assert.ok(hero.itemPassives.some((p) => p.kind === "percentHpBurn"), "percentHpBurn should apply in weapon slot")
  assert.ok(hero.itemPassives.some((p) => p.kind === "stealthOnKill"), "stealthOnKill should apply in armor slot")
  assert.ok(hero.itemPassives.some((p) => p.kind === "edgeOfNight"), "edgeOfNight should apply in trinket slot")

  // Equip w_heartseeker (weapon ID check: ignoreEva) inside TRINKET slot and confirm evasion is ignored
  const st2 = makeSimpleState(
    makeOwned(tplA.id, 30, { trinket: "w_heartseeker" }),
    makeOwned(tplB.id, 30),
  )
  const atk = st2.units.find((u) => u.side === "player")!
  const def = st2.units.find((u) => u.side === "enemy")!
  def.stats.eva = 70
  atk.stats.acc = 0
  let hits = 0
  for (let i = 0; i < 20; i++) {
    def.hp = def.hpMax
    def.statuses = []
    performBasicAttack(st2, atk, def)
    if (def.hp < def.hpMax) hits++
  }
  assert.equal(hits, 20, "w_heartseeker in trinket slot must bypass 70% evasion on every hit")
})

test("Stage 3: Unique item passives deduplicate to strongest instance across 3 free slots", () => {
  const tplA = HEROES.find((h) => h.role === "assassin")!
  const tplB = HEROES.find((h) => h.role === "warrior")!
  // Equip 2 execute items (w_irondagger 25% + w_godreaver 32%) and 2 edgeOfNight items (t_shadowveil + a_nightcloak)
  const st = makeSimpleState(
    makeOwned(tplA.id, 30, {
      weapon: "w_irondagger",
      armor: "w_godreaver",
      trinket: "t_shadowveil",
    }),
    makeOwned(tplB.id, 30),
  )
  const hero = st.units.find((u) => u.side === "player")!
  const executes = hero.itemPassives.filter((p) => p.kind === "execute")
  assert.equal(executes.length, 1, "Two execute items across free slots must keep only one")
  if (executes[0]?.kind === "execute") {
    assert.equal(executes[0].bonus, 0.32, "Must keep the strongest execute bonus (w_godreaver 0.32)")
  }

  const stEon = makeSimpleState(
    makeOwned(tplA.id, 30, {
      weapon: "t_shadowveil",
      armor: "a_nightcloak",
    }),
    makeOwned(tplB.id, 30),
  )
  const heroEon = stEon.units.find((u) => u.side === "player")!
  const eons = heroEon.itemPassives.filter((p) => p.kind === "edgeOfNight")
  assert.equal(eons.length, 1, "Two edgeOfNight items must deduplicate to one")
  if (eons[0]?.kind === "edgeOfNight") {
    assert.equal(eons[0].stealthTurns, 2, "Must keep stronger edgeOfNight (a_nightcloak)")
  }
})

test("Stage 3: edgeOfNight grants stealth, cleanses 1 debuff, drops duel & enemy pins once per battle", () => {
  const tplA = HEROES.find((h) => h.role === "assassin")!
  const tplAlly = HEROES.find((h) => h.role === "tank")!
  const tplB = HEROES.find((h) => h.role === "warrior")!
  const hA = makeOwned(tplA.id, 30, { armor: "a_nightcloak" })
  const hAlly = makeOwned(tplAlly.id, 30)
  const hB = makeOwned(tplB.id, 30)
  const st = buildPvpCombatState(
    {
      heroes: [hA, hAlly],
      team: [hA.uid, hAlly.uid],
      teamRows: ["front", "front"],
      inventory: [],
      clearedStage: 120,
      level: 50,
      playerStats: { attackBonus: 0, magicBonus: 0, defenseBonus: 0, hpBonus: 0, speedBonus: 0, critBonus: 0 },
    } as any,
    [hB],
    { attackBonus: 0, magicBonus: 0, defenseBonus: 0, hpBonus: 0, speedBonus: 0, critBonus: 0 },
    ["front"],
  )
  const target = st.units.find((u) => u.side === "player" && u.templateId === tplA.id)!
  const ally = st.units.find((u) => u.side === "player" && u.templateId === tplAlly.id)!
  const attacker = st.units.find((u) => u.side === "enemy")!
  target.hpMax = 10000
  target.hp = 4500
  target.duelOpponentUid = attacker.uid
  attacker.duelOpponentUid = target.uid
  attacker.pinnedTargetUid = target.uid
  target.statuses.push({ id: "d1", kind: "defDown", value: 20, turns: 2, name: "Phá Giáp" })
  // Make damage drop target below 40% without killing
  attacker.stats.atk = 1500
  attacker.stats.crit = 0
  attacker.stats.asp = 100
  target.stats.def = 0
  target.stats.eva = 0
  performBasicAttack(st, attacker, target)

  assert.ok(target.hp > 0 && target.hp <= target.hpMax * 0.40, "target should survive below 40% HP")
  assert.ok(target.statuses.some((s) => s.name === "__stealth"), "edgeOfNight must grant __stealth")
  assert.equal(target.duelOpponentUid ?? null, null, "edgeOfNight must clear target duelOpponentUid")
  assert.equal(attacker.duelOpponentUid ?? null, null, "edgeOfNight must clear enemy duelOpponentUid")
  assert.notEqual(attacker.pinnedTargetUid, target.uid, "edgeOfNight must drop enemy pin from stealthed unit")
  assert.equal(attacker.pinnedTargetUid, ally.uid, "enemy pin must switch to visible ally")
  assert.ok(!target.statuses.some((s) => s.kind === "defDown"), "edgeOfNight must cleanse 1 debuff")
  assert.ok(target.statuses.some((s) => s.name === "Màn Đêm Hộ Thể" && s.kind === "shield"), "a_nightcloak must apply shield")

  // Triggering again after clearing stealth must NOT re-trigger (once per battle)
  target.statuses = target.statuses.filter((s) => s.name !== "__stealth")
  attacker.stats.atk = 200
  performBasicAttack(st, attacker, target)
  assert.ok(!target.statuses.some((s) => s.name === "__stealth"), "edgeOfNight must only trigger once per battle")
})

test("Stage 3: stealthOnKill grants stealth, drops pins/duel, and cuts cooldowns on kill", () => {
  const tplA = HEROES.find((h) => h.role === "assassin")!
  const tplB = HEROES.find((h) => h.role === "mage")!
  const st = makeSimpleState(
    makeOwned(tplA.id, 30, { weapon: "w_reaperdusk" }),
    makeOwned(tplB.id, 30),
  )
  const killer = st.units.find((u) => u.side === "player")!
  const victim = st.units.find((u) => u.side === "enemy")!
  killer.cooldowns = [2, 3, 4]
  killer.duelOpponentUid = victim.uid
  victim.pinnedTargetUid = killer.uid
  victim.hp = 0
  ;(victim as any).__lastDamagedByUid = killer.uid
  syncUnitDeaths(st, killer)

  assert.ok(killer.statuses.some((s) => s.name === "__stealth"), "stealthOnKill must grant __stealth")
  assert.equal(killer.duelOpponentUid ?? null, null, "stealthOnKill must clear killer duelOpponentUid")
  assert.deepEqual(killer.cooldowns, [1, 2, 3], "stealthOnKill must reduce all cooldowns by cdResetTurns (1)")
})

test("Stage 3: frenzySword uses aspPerHit and raises ASP (not SPD)", () => {
  const tplA = HEROES.find((h) => h.role === "marksman")!
  const tplB = HEROES.find((h) => h.role === "tank")!
  const st = makeSimpleState(
    makeOwned(tplA.id, 30, { weapon: "w_frenzyblade" }),
    makeOwned(tplB.id, 30),
  )
  const atk = st.units.find((u) => u.side === "player")!
  const def = st.units.find((u) => u.side === "enemy")!
  def.hpMax = 999999
  def.hp = 999999
  const spdBefore = atk.stats.spd
  const aspBefore = atk.stats.asp
  performBasicAttack(st, atk, def)
  assert.equal(atk.stats.spd, spdBefore, "frenzySword must NOT increase SPD")
  assert.equal(atk.stats.asp, Math.min(300, aspBefore + 12), "frenzySword (w_frenzyblade) must add +12 ASP")
})

test("Stage 3: armor 3-axis product (HP × DEF × RES) is flattened cleanly <= 7.0× even at primordial", () => {
  const armors = ITEMS.filter((i) => i.kind === "equip" && i.slot === "armor")
  assert.ok(armors.length >= 20)
  for (const a of armors) {
    const m = a.statMult ?? {}
    const prod = (1 + (m.hp ?? 0)) * (1 + (m.def ?? 0)) * (1 + (m.res ?? 0))
    assert.ok(prod <= 7.0, `${a.id} (${a.rarity}) 3-axis product ${prod.toFixed(2)}× exceeds 7.0×`)
  }
  const nullplate = ITEMS_BY_ID["a_nullplate"]
  const m = nullplate.statMult!
  const prod = (1 + (m.hp ?? 0)) * (1 + (m.def ?? 0)) * (1 + (m.res ?? 0))
  assert.ok(prod >= 5.5 && prod <= 7.0, `a_nullplate product should be ~6.4×, got ${prod.toFixed(2)}×`)
})

test("Stage 3: generateEnemyTeamEquipment equips Tanks with armor first, never duplicates Unique passives, and avoids shieldBreaker on heavy true-dmg", () => {
  // Low stage with partial fill (only 1 slot per hero on average)
  let tankGotArmor = 0
  for (let i = 0; i < 30; i++) {
    const eq = generateEnemyTeamEquipment(25, ["tank", "mage", "assassin", "support", "marksman"])
    const tankItemId = eq[0]?.weapon || eq[0]?.armor || eq[0]?.trinket
    if (tankItemId && ITEMS_BY_ID[tankItemId]?.slot === "armor") tankGotArmor++
  }
  assert.equal(tankGotArmor, 30, "Tank first slot must come from armor category")

  // Late stage full 3-slot squads: no duplicate item IDs or duplicate Unique keys per enemy
  for (let i = 0; i < 40; i++) {
    const eq = generateEnemyTeamEquipment(
      210,
      ["tank", "warrior", "assassin", "mage", "support"],
      { hasHeavyTrueDmg: [false, false, false, true, false] },
    )
    for (let h = 0; h < eq.length; h++) {
      const ids = Object.values(eq[h]).filter(Boolean) as string[]
      assert.equal(new Set(ids).size, ids.length, `Enemy ${h} has duplicate item IDs: ${ids.join(",")}`)
      const uKeys = ids
        .map((id) => getUniqueItemPassiveKey(ITEMS_BY_ID[id]?.passive))
        .filter(Boolean) as string[]
      assert.equal(new Set(uKeys).size, uKeys.length, `Enemy ${h} has duplicate Unique passives: ${uKeys.join(",")}`)
      if (h === 3) {
        // Heavy true-dmg unit should rarely/never get shieldBreaker
        assert.ok(
          !ids.some((id) => ITEMS_BY_ID[id]?.passive?.kind === "shieldBreaker"),
          `Heavy true-dmg enemy picked shieldBreaker: ${ids.join(",")}`,
        )
      }
    }
  }
})
