"use client"

import { useCallback, useEffect, useState } from "react"

export type GraphicsQuality = "high" | "medium" | "low"

export type GameFontId =
  | "handjet"
  | "tiny5"
  | "vt323"
  | "chakra-petch"
  | "tektur"
  | "saira-semi-condensed"
  | "goldman"
  | "philosopher"
  | "spectral"
  | "pangolin"

export interface GameFontOption {
  id: GameFontId
  label: string
  family: string
  group: "Pixel" | "Chiến thuật" | "Storybook"
  desc: string
  googleParam: string
}

export const GAME_FONT_OPTIONS: GameFontOption[] = [
  { id: "saira-semi-condensed", label: "Saira Semi Condensed", family: "Saira Semi Condensed", group: "Chiến thuật", desc: "Gọn gàng kiểu thẻ bài (mặc định)", googleParam: "Saira+Semi+Condensed:wght@400;500;600;700;800" },
  { id: "handjet",              label: "Handjet",              family: "Handjet",              group: "Pixel",       desc: "Pixel sắc nét",                    googleParam: "Handjet:wght@400;500;600;700;800" },
  { id: "tiny5",                label: "Tiny5",                family: "Tiny5",                group: "Pixel",       desc: "Pixel 8-bit cổ điển",              googleParam: "Tiny5" },
  { id: "vt323",                label: "VT323",                family: "VT323",                group: "Pixel",       desc: "Retro RPG hoài cổ",                googleParam: "VT323" },
  { id: "chakra-petch",         label: "Chakra Petch",         family: "Chakra Petch",         group: "Chiến thuật", desc: "Góc cạnh game, rất rõ",            googleParam: "Chakra+Petch:wght@400;500;600;700" },
  { id: "tektur",               label: "Tektur",               family: "Tektur",               group: "Chiến thuật", desc: "Vuông khối indie",                 googleParam: "Tektur:wght@400;500;600;700;800" },
  { id: "goldman",              label: "Goldman",              family: "Goldman",              group: "Chiến thuật", desc: "Đậm khỏe kiểu huy hiệu",           googleParam: "Goldman:wght@400;700" },
  { id: "philosopher",          label: "Philosopher",          family: "Philosopher",          group: "Storybook",   desc: "Huyền ảo nhẹ, dễ đọc",             googleParam: "Philosopher:wght@400;700" },
  { id: "spectral",             label: "Spectral",             family: "Spectral",             group: "Storybook",   desc: "Có chân kiểu cổ tích",             googleParam: "Spectral:wght@400;500;600;700" },
  { id: "pangolin",             label: "Pangolin",             family: "Pangolin",             group: "Storybook",   desc: "Nét vẽ tay mộc mạc",               googleParam: "Pangolin" },
]

const FONT_IDS = new Set<string>(GAME_FONT_OPTIONS.map((f) => f.id))
const FONT_PREVIEW_LINK_ID = "aetheria-font-preview-link"

export function ensureGameFontLoaded(fontId?: GameFontId | "all") {
  if (typeof document === "undefined") return
  if (fontId === "all") {
    if (document.getElementById(FONT_PREVIEW_LINK_ID)) return
    const link = document.createElement("link")
    link.id = FONT_PREVIEW_LINK_ID
    link.rel = "stylesheet"
    link.href = `https://fonts.googleapis.com/css2?${GAME_FONT_OPTIONS.map((f) => `family=${f.googleParam}`).join("&")}&display=swap`
    document.head.appendChild(link)
    return
  }
  const opt = GAME_FONT_OPTIONS.find((f) => f.id === fontId)
  if (!opt || opt.id === "saira-semi-condensed") return
  const linkId = `aetheria-font-${opt.id}`
  if (document.getElementById(linkId)) return
  const link = document.createElement("link")
  link.id = linkId
  link.rel = "stylesheet"
  link.href = `https://fonts.googleapis.com/css2?family=${opt.googleParam}&display=swap`
  document.head.appendChild(link)
}

export interface GameSettings {
  graphicsQuality: GraphicsQuality
  vfxParticles: boolean
  screenShake: boolean
  animations: boolean
  combatSpeed: 1 | 2
  showFps: boolean
  fontFamily: GameFontId
}

const SETTINGS_KEY = "aetheria-settings-v1"
const SETTINGS_EVENT = "aetheria-settings-changed"

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  graphicsQuality: "high",
  vfxParticles: true,
  screenShake: true,
  animations: true,
  combatSpeed: 1,
  showFps: true,
  fontFamily: "saira-semi-condensed",
}

let _cachedSettings: GameSettings | null = null

function readFromStorage(): GameSettings {
  if (typeof window === "undefined") return { ...DEFAULT_GAME_SETTINGS }
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    const legacyPerf = window.localStorage.getItem("aetheria-perf-mode") === "1"
    const legacySpeed = window.localStorage.getItem("aetheria-combat-speed") === "2" ? 2 : 1
    if (!raw) {
      return {
        ...DEFAULT_GAME_SETTINGS,
        graphicsQuality: legacyPerf ? "low" : "high",
        combatSpeed: legacySpeed,
        showFps: true,
      }
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>
    const quality: GraphicsQuality =
      parsed.graphicsQuality === "high" ||
      parsed.graphicsQuality === "medium" ||
      parsed.graphicsQuality === "low"
        ? parsed.graphicsQuality
        : legacyPerf
          ? "low"
          : "high"
    const fontFamily: GameFontId =
      parsed.fontFamily && FONT_IDS.has(parsed.fontFamily)
        ? parsed.fontFamily
        : "saira-semi-condensed"
    return {
      graphicsQuality: quality,
      vfxParticles: parsed.vfxParticles ?? true,
      screenShake: parsed.screenShake ?? true,
      animations: parsed.animations ?? true,
      combatSpeed: parsed.combatSpeed === 2 ? 2 : legacySpeed,
      showFps: parsed.showFps ?? true,
      fontFamily,
    }
  } catch {
    return { ...DEFAULT_GAME_SETTINGS }
  }
}

export function applyGraphicsClasses(s: GameSettings) {
  if (typeof document === "undefined") return
  const root = document.documentElement
  root.classList.toggle("perf-mode", s.graphicsQuality === "low")
  root.classList.toggle("gfx-medium", s.graphicsQuality === "medium")
  root.classList.toggle("reduced-motion", !s.animations)
  root.classList.toggle("no-vfx", !s.vfxParticles)

  const fontOpt = GAME_FONT_OPTIONS.find((f) => f.id === s.fontFamily) ?? GAME_FONT_OPTIONS[0]
  ensureGameFontLoaded(fontOpt.id)
  const cssVal = `'${fontOpt.family}'`
  root.style.setProperty("--font-sans-app", cssVal)
  root.style.setProperty("--font-display-app", cssVal)
  root.style.setProperty("--font-brand-app", cssVal)
  root.style.setProperty("--font-mono-app", cssVal)
  root.dataset.font = fontOpt.id
}

export function getGameSettings(): GameSettings {
  if (typeof window === "undefined") return DEFAULT_GAME_SETTINGS
  if (!_cachedSettings) {
    _cachedSettings = readFromStorage()
    applyGraphicsClasses(_cachedSettings)
  }
  return _cachedSettings
}

export function updateGameSettings(patch: Partial<GameSettings>): GameSettings {
  const current = getGameSettings()
  const next: GameSettings = { ...current, ...patch }
  _cachedSettings = next
  applyGraphicsClasses(next)
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
      window.localStorage.setItem("aetheria-perf-mode", next.graphicsQuality === "low" ? "1" : "0")
      window.localStorage.setItem("aetheria-combat-speed", String(next.combatSpeed))
    } catch { /* ignore */ }
    window.dispatchEvent(new CustomEvent(SETTINGS_EVENT, { detail: next }))
  }
  return next
}

export function useGameSettings() {
  const [settings, setSettings] = useState<GameSettings>(() => getGameSettings())

  useEffect(() => {
    const sync = () => setSettings(getGameSettings())
    sync()
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<GameSettings>).detail
      if (detail) setSettings(detail)
      else sync()
    }
    window.addEventListener(SETTINGS_EVENT, onCustom)
    return () => window.removeEventListener(SETTINGS_EVENT, onCustom)
  }, [])

  const update = useCallback((patch: Partial<GameSettings>) => {
    const next = updateGameSettings(patch)
    setSettings(next)
    return next
  }, [])

  const resetDefaults = useCallback(() => {
    const next = updateGameSettings({ ...DEFAULT_GAME_SETTINGS })
    setSettings(next)
    return next
  }, [])

  return { settings, updateSettings: update, resetSettings: resetDefaults }
}
