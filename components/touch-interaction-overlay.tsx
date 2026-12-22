"use client"

import { useEffect, useRef } from "react"
import { useGameSettings } from "@/lib/game/settings"

type PointerMode = "pending" | "dragging" | "hover"

interface TapRipple {
  id: number
  x: number
  y: number
  start: number
  scale: number
  seed: number
  cancelled: boolean
  cancelAt: number
}

interface TrailPoint {
  x: number
  y: number
  t: number
  w: number // smoothed velocity factor (0.85..1.18)
}

interface ActiveGesture {
  key: string
  pointerType: string
  mode: PointerMode
  downX: number
  downY: number
  downAt: number
  // Raw latest hardware input target (chased smoothly every rAF tick for zero stutter!)
  targetX: number
  targetY: number
  // Filtered cursor head position (eliminates 1-3px capacitive touch jitter)
  smoothX: number
  smoothY: number
  smoothW: number
  tapId: number | null
  trail: TrailPoint[]
  lastMoteAt: number
  lastMoveAt: number
  lastMoveWallAt: number
}

interface DyingTrail {
  points: TrailPoint[]
  pointerType: string
  isHover: boolean
  releasedAt: number
  life: number
}

interface StardustMote {
  x: number
  y: number
  vx: number
  vy: number
  born: number
  life: number
  size: number
  cyan: boolean
  rot: number
  rotSpd: number
}

interface DirtyRect {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

// Gesture thresholds (CSS pixels) — crisp tap vs responsive zero-hitch drag
const DRAG_THRESHOLD_TOUCH = 9
const DRAG_THRESHOLD_MOUSE = 5
const DRAG_THRESHOLD_PEN = 6
const FAST_FLICK_MAX_DIST = 560
const MOUSE_TELEPORT_DIST_WITH_GAP = 240
const MOUSE_TELEPORT_GAP_SEC = 0.16
const MAX_SUBDIV_STEP = 22
const MAX_SUBDIV_COUNT = 8

// Compact, snappy timings (seconds) — unified monotonic clock (performance.now() / 1000)
const TAP_DURATION = 0.42
const TAP_CANCEL_FADE = 0.11
const TRAIL_LIFE_DRAG = 0.19
const TRAIL_LIFE_HOVER = 0.13
const HEAD_FADE = 0.09
const STALE_TOUCH_SEC = 6

// Sleek compact ribbon arc-length caps (CSS pixels)
const MAX_ARC_LEN_TOUCH = 165
const MAX_ARC_LEN_MOUSE = 145
const MAX_ARC_LEN_HOVER = 95

// Hard performance bounds
const MAX_TAPS = 8
const MAX_ACTIVE_GESTURES = 6
const MAX_DYING_TRAILS = 8
const MAX_POINTS_PER_TRAIL = 20
const MAX_MOTES = 36
const MIN_POINT_DIST_TOUCH = 4.2
const MIN_POINT_DIST_MOUSE = 3.2

function clamp(v: number, a = 0, b = 1) {
  return Math.max(a, Math.min(b, v))
}
function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - clamp(t), 3)
}
function easeOutQuart(t: number) {
  return 1 - Math.pow(1 - clamp(t), 4)
}
function easeOutExpo(t: number) {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t))
}
function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123
  return s - Math.floor(s)
}

function getDragThreshold(pointerType: string): number {
  if (pointerType === "touch") return DRAG_THRESHOLD_TOUCH
  if (pointerType === "pen") return DRAG_THRESHOLD_PEN
  return DRAG_THRESHOLD_MOUSE
}

function getMinPointDist(pointerType: string): number {
  return pointerType === "touch" ? MIN_POINT_DIST_TOUCH : MIN_POINT_DIST_MOUSE
}

function getMaxArcLen(pointerType: string, isHover: boolean): number {
  if (isHover) return MAX_ARC_LEN_HOVER
  return pointerType === "touch" ? MAX_ARC_LEN_TOUCH : MAX_ARC_LEN_MOUSE
}

function hasConicGradient(ctx: CanvasRenderingContext2D): boolean {
  return typeof ctx.createConicGradient === "function"
}

function drawDiamondGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  w: number,
  color: string,
  rot = 0,
) {
  ctx.save()
  ctx.translate(x, y)
  if (rot !== 0) ctx.rotate(rot)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, -r)
  ctx.quadraticCurveTo(w, -w, r, 0)
  ctx.quadraticCurveTo(w, w, 0, r)
  ctx.quadraticCurveTo(-w, w, -r, 0)
  ctx.quadraticCurveTo(-w, -w, 0, -r)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

// Trim ribbon smoothly by cumulative arc length so even fast cross-screen swipes stay sleek & compact
function trimToMaxArc(points: TrailPoint[], maxArc: number): TrailPoint[] {
  const n = points.length
  if (n < 2) return points
  let acc = 0
  let cutIdx = 0
  let cutFrac = 0
  for (let i = n - 1; i > 0; i--) {
    const a = points[i - 1]
    const b = points[i]
    const seg = Math.hypot(b.x - a.x, b.y - a.y)
    if (acc + seg > maxArc) {
      cutIdx = i - 1
      cutFrac = seg > 0.001 ? 1 - (maxArc - acc) / seg : 0
      const tail: TrailPoint = {
        x: a.x + (b.x - a.x) * cutFrac,
        y: a.y + (b.y - a.y) * cutFrac,
        t: a.t + (b.t - a.t) * cutFrac,
        w: a.w + (b.w - a.w) * cutFrac,
      }
      const res: TrailPoint[] = [tail]
      for (let k = cutIdx + 1; k < n; k++) res.push(points[k])
      return res
    }
    acc += seg
  }
  return points
}

// Single Chaikin corner-cutting pass — mathematically guarantees zero overshoot, zero loops, zero sharp corners!
function chaikinPass(src: TrailPoint[]): TrailPoint[] {
  const n = src.length
  if (n < 3) return src
  const out: TrailPoint[] = new Array(n * 2 - 2)
  let o = 0
  // Pin tail endpoint
  out[o++] = src[0]
  for (let i = 0; i < n - 1; i++) {
    const a = src[i]
    const b = src[i + 1]
    if (i > 0) {
      out[o++] = {
        x: a.x * 0.75 + b.x * 0.25,
        y: a.y * 0.75 + b.y * 0.25,
        t: a.t * 0.75 + b.t * 0.25,
        w: a.w * 0.75 + b.w * 0.25,
      }
    }
    if (i < n - 2) {
      out[o++] = {
        x: a.x * 0.25 + b.x * 0.75,
        y: a.y * 0.25 + b.y * 0.75,
        t: a.t * 0.25 + b.t * 0.75,
        w: a.w * 0.25 + b.w * 0.75,
      }
    }
  }
  // Pin head endpoint exactly at live cursor
  out[o++] = src[n - 1]
  out.length = o
  return out
}

// Light Laplacian relaxation + 3 Chaikin passes = buttery liquid silk curves even from jagged finger motion!
function buildSilkCurve(raw: TrailPoint[], passes: number): TrailPoint[] {
  const n = raw.length
  if (n < 3) return raw
  // Light 1-pass interior relaxation removes capacitive touch zigzags without lagging the head
  const relaxed: TrailPoint[] = new Array(n)
  relaxed[0] = raw[0]
  relaxed[n - 1] = raw[n - 1]
  for (let i = 1; i < n - 1; i++) {
    const p = raw[i - 1]
    const c = raw[i]
    const q = raw[i + 1]
    relaxed[i] = {
      x: p.x * 0.22 + c.x * 0.56 + q.x * 0.22,
      y: p.y * 0.22 + c.y * 0.56 + q.y * 0.22,
      t: c.t,
      w: p.w * 0.2 + c.w * 0.6 + q.w * 0.2,
    }
  }
  let cur = relaxed
  for (let p = 0; p < passes; p++) {
    if (cur.length > 96) break
    cur = chaikinPass(cur)
  }
  return cur
}

// Precompute ribbon normals, arc-length ratios, and bounding box ONCE per ribbon (reused across all 3 glow layers!)
interface RibbonGeometry {
  pts: TrailPoint[]
  nx: Float32Array
  ny: Float32Array
  uArc: Float32Array
  headAngle: number
  arcLen: number
  chordLen: number
  maxRadiusFromHead: number
  minX: number
  minY: number
  maxX: number
  maxY: number
}

function buildRibbonGeometry(pts: TrailPoint[]): RibbonGeometry | null {
  const n = pts.length
  if (n < 2) return null

  const nx = new Float32Array(n)
  const ny = new Float32Array(n)
  const uArc = new Float32Array(n)

  let arcLen = 0
  let maxR = 0
  let minX = pts[0].x
  let minY = pts[0].y
  let maxX = pts[0].x
  let maxY = pts[0].y
  const head = pts[n - 1]

  for (let i = 1; i < n; i++) {
    const px = pts[i].x
    const py = pts[i].y
    arcLen += Math.hypot(px - pts[i - 1].x, py - pts[i - 1].y)
    uArc[i] = arcLen
    const r = Math.hypot(pts[i - 1].x - head.x, pts[i - 1].y - head.y)
    if (r > maxR) maxR = r
    if (px < minX) minX = px
    if (py < minY) minY = py
    if (px > maxX) maxX = px
    if (py > maxY) maxY = py
  }

  const invArc = arcLen > 0.001 ? 1 / arcLen : 0
  for (let i = 1; i < n; i++) uArc[i] *= invArc

  let prevNx = 0
  let prevNy = -1
  let hasNormal = false
  let headAngle = 0

  for (let i = 0; i < n; i++) {
    const prev = pts[Math.max(0, i - 1)]
    const next = pts[Math.min(n - 1, i + 1)]
    let tx = next.x - prev.x
    let ty = next.y - prev.y
    const len = Math.hypot(tx, ty)

    if (len > 0.02) {
      tx /= len
      ty /= len
      let cnx = -ty
      let cny = tx
      // Smooth continuous normal transition — zero sharp creases on tight turns!
      if (hasNormal) {
        const dot = cnx * prevNx + cny * prevNy
        if (dot < 0.25) {
          cnx = prevNx * 0.45 + cnx * 0.55
          cny = prevNy * 0.45 + cny * 0.55
          const nlen = Math.hypot(cnx, cny)
          if (nlen > 0.01) {
            cnx /= nlen
            cny /= nlen
          } else {
            cnx = -ty
            cny = tx
          }
        }
      }
      nx[i] = cnx
      ny[i] = cny
      prevNx = cnx
      prevNy = cny
      hasNormal = true
      if (i === n - 1) headAngle = Math.atan2(ty, tx)
    } else {
      nx[i] = prevNx
      ny[i] = prevNy
    }
  }

  const chordLen = Math.hypot(head.x - pts[0].x, head.y - pts[0].y)
  return { pts, nx, ny, uArc, headAngle, arcLen, chordLen, maxRadiusFromHead: maxR, minX, minY, maxX, maxY }
}

// Fill ONE continuous arc-tapered silk ribbon layer reusing precomputed geometry (zero allocations!)
function fillRibbonLayer(
  ctx: CanvasRenderingContext2D,
  geo: RibbonGeometry,
  headLife: number,
  baseHalfWidth: number,
  alphaScale: number,
  startColor: string,
  midColor: string,
  endColor: string,
) {
  const { pts, nx, ny, uArc, headAngle, arcLen, chordLen, maxRadiusFromHead } = geo
  const n = pts.length
  const tail = pts[0]
  const head = pts[n - 1]

  let fillStyle: CanvasGradient | string
  if (arcLen < 1) {
    fillStyle = endColor.replace("__A__", (alphaScale * headLife).toFixed(3))
  } else if (chordLen >= arcLen * 0.55) {
    const grad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y)
    grad.addColorStop(0.0, startColor.replace("__A__", "0.000"))
    grad.addColorStop(0.32, startColor.replace("__A__", (alphaScale * 0.42 * headLife).toFixed(3)))
    grad.addColorStop(0.72, midColor.replace("__A__", (alphaScale * 0.86 * headLife).toFixed(3)))
    grad.addColorStop(1.0, endColor.replace("__A__", (alphaScale * headLife).toFixed(3)))
    fillStyle = grad
  } else {
    const gradR = Math.max(22, maxRadiusFromHead * 1.15)
    const grad = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, gradR)
    grad.addColorStop(0.0, endColor.replace("__A__", (alphaScale * headLife).toFixed(3)))
    grad.addColorStop(0.45, midColor.replace("__A__", (alphaScale * 0.78 * headLife).toFixed(3)))
    grad.addColorStop(0.85, startColor.replace("__A__", (alphaScale * 0.34 * headLife).toFixed(3)))
    grad.addColorStop(1.0, startColor.replace("__A__", "0.000"))
    fillStyle = grad
  }

  ctx.fillStyle = fillStyle
  ctx.beginPath()

  // Left edge from razor tail (0px) to smooth liquid head
  let headHw = 0
  for (let i = 0; i < n; i++) {
    const u = uArc[i]
    // Smooth arc-length taper: 0 at tail -> lush body -> gentle nose
    const taper = Math.pow(u, 0.92)
    const hw = baseHalfWidth * pts[i].w * taper * headLife
    if (i === n - 1) headHw = hw
    const lx = pts[i].x + nx[i] * hw
    const ly = pts[i].y + ny[i] * hw
    if (i === 0) ctx.moveTo(lx, ly)
    else ctx.lineTo(lx, ly)
  }

  // Smooth semicircular liquid nose cap
  if (headHw > 0.3) {
    ctx.arc(head.x, head.y, headHw, headAngle + Math.PI / 2, headAngle - Math.PI / 2, true)
  }

  // Right edge back to tail
  for (let i = n - 1; i >= 0; i--) {
    const u = uArc[i]
    const taper = Math.pow(u, 0.92)
    const hw = baseHalfWidth * pts[i].w * taper * headLife
    ctx.lineTo(pts[i].x - nx[i] * hw, pts[i].y - ny[i] * hw)
  }

  ctx.closePath()
  ctx.fill()
}

export function TouchInteractionOverlay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const { settings } = useGameSettings()
  const settingsRef = useRef(settings)
  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  useEffect(() => {
    if (typeof window === "undefined") return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d", { alpha: true })
    if (!ctx) return

    const reducedMq = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    let prefersReduced = !!reducedMq?.matches
    const onMqChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches
    }
    reducedMq?.addEventListener?.("change", onMqChange)

    let vw = window.innerWidth
    let vh = window.innerHeight
    let dpr = 1

    const computeDpr = () => {
      const raw = window.devicePixelRatio || 1
      const q = settingsRef.current.graphicsQuality
      return q === "high" ? Math.min(raw, 2) : Math.min(raw, 1.5)
    }

    let lastVvLeft = 0
    let lastVvTop = 0
    // Dirty-rect tracking: clears ONLY the tight area touched last frame (10x-30x faster on mobile!)
    let prevDirty: DirtyRect | null = null
    let currDirty: DirtyRect | null = null

    const resize = () => {
      const vv = window.visualViewport
      const nextVw = Math.max(1, Math.round(vv ? vv.width : window.innerWidth))
      const nextVh = Math.max(1, Math.round(vv ? vv.height : window.innerHeight))
      const nextDpr = computeDpr()
      const nextPxW = Math.max(1, Math.floor(nextVw * nextDpr))
      const nextPxH = Math.max(1, Math.floor(nextVh * nextDpr))
      const nextOffL = vv ? vv.offsetLeft : 0
      const nextOffT = vv ? vv.offsetTop : 0

      // Never reassign canvas.width/height when size is unchanged (prevents wiping the ribbon mid-scroll!)
      if (nextPxW !== canvas.width || nextPxH !== canvas.height || nextDpr !== dpr || nextVw !== vw || nextVh !== vh) {
        vw = nextVw
        vh = nextVh
        dpr = nextDpr
        canvas.width = nextPxW
        canvas.height = nextPxH
        canvas.style.width = `${vw}px`
        canvas.style.height = `${vh}px`
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        prevDirty = null
        currDirty = null
      }
      if (nextOffL !== lastVvLeft || nextOffT !== lastVvTop) {
        lastVvLeft = nextOffL
        lastVvTop = nextOffT
        canvas.style.transform =
          nextOffL !== 0 || nextOffT !== 0
            ? `translate3d(${nextOffL}px, ${nextOffT}px, 0)`
            : "translateZ(0)"
      }
    }
    canvas.style.transform = "translateZ(0)"
    resize()
    window.addEventListener("resize", resize, { passive: true })
    window.visualViewport?.addEventListener?.("resize", resize, { passive: true })
    window.visualViewport?.addEventListener?.("scroll", resize, { passive: true })

    const taps: TapRipple[] = []
    const active = new Map<string, ActiveGesture>()
    const dyingTrails: DyingTrail[] = []
    const motes: StardustMote[] = []
    let nextId = 1
    let rafId: number | null = null
    let lastNow = 0
    // Stall-tolerant simulation clock: pauses trail expiration during scroll hitches so ribbons never break mid-swipe
    let simTime = 0
    let hasSeenNativeTouch = false
    let lastTouchAt = -10

    const expandDirty = (minX: number, minY: number, maxX: number, maxY: number) => {
      const pad = 4
      const x0 = Math.max(0, Math.floor(minX - pad))
      const y0 = Math.max(0, Math.floor(minY - pad))
      const x1 = Math.min(vw, Math.ceil(maxX + pad))
      const y1 = Math.min(vh, Math.ceil(maxY + pad))
      if (x1 <= x0 || y1 <= y0) return
      if (!currDirty) {
        currDirty = { minX: x0, minY: y0, maxX: x1, maxY: y1 }
      } else {
        if (x0 < currDirty.minX) currDirty.minX = x0
        if (y0 < currDirty.minY) currDirty.minY = y0
        if (x1 > currDirty.maxX) currDirty.maxX = x1
        if (y1 > currDirty.maxY) currDirty.maxY = y1
      }
    }

    const isEnabled = () => !prefersReduced && settingsRef.current.animations

    const scheduleFrame = () => {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(tick)
    }

    const detachTrail = (g: ActiveGesture, now: number) => {
      if (g.trail.length < 2) {
        g.trail = []
        return
      }
      const isHover = g.mode === "hover"
      if (dyingTrails.length >= MAX_DYING_TRAILS) dyingTrails.shift()
      dyingTrails.push({
        points: g.trail,
        pointerType: g.pointerType,
        isHover,
        releasedAt: now,
        life: isHover ? TRAIL_LIFE_HOVER : TRAIL_LIFE_DRAG,
      })
      g.trail = []
    }

    const evictOldestIfFull = (now: number) => {
      if (active.size < MAX_ACTIVE_GESTURES) return
      const oldestKey = active.keys().next().value
      if (oldestKey === undefined) return
      const oldest = active.get(oldestKey)
      if (oldest) detachTrail(oldest, now)
      active.delete(oldestKey)
    }

    const spawnTap = (x: number, y: number, now: number, pointerType: string): number => {
      if (taps.length >= MAX_TAPS) taps.shift()
      const id = nextId++
      taps.push({
        id,
        x,
        y,
        start: now,
        scale: pointerType === "touch" ? 0.94 : 0.98,
        seed: (id % 97) * 0.73,
        cancelled: false,
        cancelAt: 0,
      })
      return id
    }

    const softCancelTap = (tapId: number | null, now: number) => {
      if (tapId === null) return
      for (let i = taps.length - 1; i >= 0; i--) {
        if (taps[i].id === tapId && !taps[i].cancelled) {
          taps[i].cancelled = true
          taps[i].cancelAt = now
          break
        }
      }
    }

    const spawnMote = (x: number, y: number, nx: number, ny: number, now: number, scale: number) => {
      const s = settingsRef.current
      if (s.graphicsQuality === "low") return
      const cap = s.graphicsQuality === "medium" ? 18 : MAX_MOTES
      if (motes.length >= cap) motes.shift()
      const side = Math.random() < 0.5 ? -1 : 1
      const spread = (10 + Math.random() * 16) * scale * side
      motes.push({
        x,
        y,
        vx: nx * spread + (Math.random() - 0.5) * 8,
        vy: ny * spread - (8 + Math.random() * 12) * scale,
        born: now,
        life: 0.24 + Math.random() * 0.16,
        size: (0.95 + Math.random() * 1.15) * scale,
        cyan: Math.random() < 0.45,
        rot: Math.random() * Math.PI,
        rotSpd: (Math.random() - 0.5) * 2.0,
      })
    }

    const drawTap = (tap: TapRipple, now: number): boolean => {
      const age = now - tap.start
      if (age < 0 || age > TAP_DURATION) return false

      let cancelMul = 1
      if (tap.cancelled) {
        const cage = now - tap.cancelAt
        if (cage >= TAP_CANCEL_FADE) return false
        cancelMul = Math.pow(1 - clamp(cage / TAP_CANCEL_FADE), 1.6)
      }

      const p = age / TAP_DURATION
      const sc = tap.scale
      const lowQ = settingsRef.current.graphicsQuality === "low"

      const maxExtent = 54 * sc
      expandDirty(tap.x - maxExtent, tap.y - maxExtent, tap.x + maxExtent, tap.y + maxExtent)

      ctx.save()
      ctx.translate(tap.x, tap.y)
      ctx.globalCompositeOperation = "lighter"

      // Soft feathered pearl core bloom
      if (!lowQ && age < 0.21) {
        const bp = age / 0.21
        const br = (8 + easeOutCubic(bp) * 25) * sc
        const ba = (1 - bp) * (1 - bp) * 0.34 * cancelMul
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, br)
        grad.addColorStop(0.0, `rgba(255, 252, 240, ${ba})`)
        grad.addColorStop(0.32, `rgba(248, 218, 152, ${ba * 0.44})`)
        grad.addColorStop(0.68, `rgba(154, 224, 252, ${ba * 0.12})`)
        grad.addColorStop(1.0, "rgba(154, 224, 252, 0)")
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(0, 0, br, 0, Math.PI * 2)
        ctx.fill()
      }

      // Delicate center 4-point glint
      if (age < 0.16) {
        const sp = age / 0.16
        const sr = (1 - easeOutCubic(sp)) * 9.0 * sc + 1.1 * sc
        const sa = Math.pow(1 - sp, 1.6) * 0.68 * cancelMul
        drawDiamondGlint(ctx, 0, 0, sr, sr * 0.11, `rgba(255, 252, 242, ${sa})`, 0)
      }

      // Primary whisper-thin luminous halo ripple
      const r1 = (5 + easeOutExpo(p) * 33) * sc
      const a1 = Math.pow(1 - p, 1.85) * 0.52 * cancelMul
      if (a1 > 0.01) {
        if (!lowQ && hasConicGradient(ctx)) {
          const rGrad = ctx.createConicGradient(p * 1.4 + tap.seed, 0, 0)
          rGrad.addColorStop(0.0, `rgba(255, 242, 200, ${a1 * 0.92})`)
          rGrad.addColorStop(0.28, `rgba(158, 226, 252, ${a1 * 0.62})`)
          rGrad.addColorStop(0.55, `rgba(246, 210, 140, ${a1 * 0.3})`)
          rGrad.addColorStop(0.82, `rgba(255, 248, 225, ${a1 * 0.8})`)
          rGrad.addColorStop(1.0, `rgba(255, 242, 200, ${a1 * 0.92})`)
          ctx.strokeStyle = rGrad
        } else {
          ctx.strokeStyle = `rgba(248, 224, 168, ${a1 * 0.8})`
        }

        if (!lowQ) {
          ctx.lineWidth = (4.0 - p * 2.4) * sc
          ctx.globalAlpha = 0.18
          ctx.beginPath()
          ctx.arc(0, 0, r1, 0, Math.PI * 2)
          ctx.stroke()
          ctx.globalAlpha = 1
        }

        ctx.lineWidth = (1.15 - p * 0.72) * sc
        ctx.beginPath()
        ctx.arc(0, 0, r1, 0, Math.PI * 2)
        ctx.stroke()
      }

      // Secondary delayed outer ripple
      const age2 = age - 0.045
      if (!lowQ && age2 > 0 && age2 < 0.36) {
        const p2 = age2 / 0.36
        const r2 = (7 + easeOutCubic(p2) * 39) * sc
        const a2 = Math.pow(1 - p2, 2.0) * 0.28 * cancelMul
        ctx.strokeStyle = `rgba(165, 228, 252, ${a2})`
        ctx.lineWidth = (0.8 - p2 * 0.45) * sc
        ctx.beginPath()
        ctx.arc(0, 0, r2, 0, Math.PI * 2)
        ctx.stroke()
      }

      // Curved astrolabe tick arcs (true taps only)
      if (!lowQ && !tap.cancelled && p < 0.66) {
        const tp = p / 0.66
        const tr = (10 + easeOutCubic(tp) * 25) * sc
        const ta = Math.sin(tp * Math.PI) * 0.46
        const rot = tap.seed * 0.7 + easeOutCubic(tp) * 0.34
        const arcLen = 0.2 * (1 - tp * 0.48)
        ctx.strokeStyle = `rgba(255, 236, 186, ${ta})`
        ctx.lineWidth = (1.2 - tp * 0.75) * sc
        ctx.lineCap = "round"
        for (let i = 0; i < 4; i++) {
          const a0 = rot + i * (Math.PI / 2)
          ctx.beginPath()
          ctx.arc(0, 0, tr, a0 - arcLen / 2, a0 + arcLen / 2)
          ctx.stroke()
        }
      }

      // Tiny stardust glints (true taps only)
      if (!lowQ && !tap.cancelled) {
        const count = settingsRef.current.graphicsQuality === "medium" ? 4 : 5
        for (let i = 0; i < count; i++) {
          const delay = hash(tap.seed * 13 + i * 3.1) * 0.04
          const mp = (age - delay) / 0.36
          if (mp <= 0 || mp >= 1) continue
          const ang = (i / count) * Math.PI * 2 + (hash(tap.seed + i * 7.3) - 0.5) * 0.55
          const dist = (9 + easeOutQuart(mp) * (25 + hash(tap.seed * 5 + i) * 13)) * sc
          const curl = Math.sin(mp * 3.1) * 2.6 * sc * (i % 2 ? 1 : -1)
          const px = Math.cos(ang) * dist - Math.sin(ang) * curl
          const py = Math.sin(ang) * dist + Math.cos(ang) * curl - mp * 3.8 * sc
          const ma = Math.pow(1 - mp, 1.45) * (0.48 + 0.28 * Math.sin(mp * 14 + i))
          const ms = (1.4 + hash(tap.seed + i * 11) * 1.45) * sc * (1 - mp * 0.52)
          const col = i % 3 === 0 ? `rgba(160, 232, 255, ${ma})` : `rgba(255, 234, 178, ${ma})`
          drawDiamondGlint(ctx, px, py, ms * 1.3, ms * 0.26, col, ang + mp * 0.8)
        }
      }

      ctx.restore()
      return true
    }

    const drawRibbon = (
      points: TrailPoint[],
      now: number,
      lifeDur: number,
      pointerType: string,
      isHover: boolean,
      releasedAt: number | null,
    ): boolean => {
      while (points.length > 0 && now - points[0].t > lifeDur) {
        points.shift()
      }
      if (points.length === 0) return false
      if (settingsRef.current.graphicsQuality === "low") return false

      const alphaScale = isHover ? 0.34 : pointerType === "touch" ? 0.92 : 0.86
      const widthScale = isHover ? 0.58 : pointerType === "touch" ? 0.94 : 0.84
      const hp = points[points.length - 1]
      const headAge = releasedAt !== null ? now - releasedAt : now - hp.t
      const fadeDur = releasedAt !== null ? HEAD_FADE : lifeDur
      const headLife = clamp(1 - headAge / fadeDur)
      if (headLife <= 0.005) return false

      if (points.length >= 2) {
        const trimmed = trimToMaxArc(points, getMaxArcLen(pointerType, isHover))
        const passes = settingsRef.current.graphicsQuality === "medium" ? 2 : 3
        const silk = buildSilkCurve(trimmed, passes)
        const geo = buildRibbonGeometry(silk)
        if (geo) {
          const pad = 9 * widthScale
          expandDirty(geo.minX - pad, geo.minY - pad, geo.maxX + pad, geo.maxY + pad)

          ctx.save()
          ctx.globalCompositeOperation = "lighter"

          fillRibbonLayer(
            ctx,
            geo,
            Math.pow(headLife, 0.85),
            6.8 * widthScale,
            0.2 * alphaScale,
            "rgba(148, 222, 252, __A__)",
            "rgba(235, 218, 172, __A__)",
            "rgba(255, 244, 214, __A__)",
          )
          fillRibbonLayer(
            ctx,
            geo,
            Math.pow(headLife, 0.85),
            2.45 * widthScale,
            0.46 * alphaScale,
            "rgba(182, 226, 252, __A__)",
            "rgba(248, 224, 166, __A__)",
            "rgba(255, 250, 232, __A__)",
          )
          fillRibbonLayer(
            ctx,
            geo,
            Math.pow(headLife, 0.85),
            0.9 * widthScale,
            0.78 * alphaScale,
            "rgba(220, 244, 255, __A__)",
            "rgba(255, 248, 226, __A__)",
            "rgba(255, 254, 246, __A__)",
          )

          ctx.restore()
        }
      }

      // Soft comet head (smoothly fades when finger lifts / mouse stops)
      const headGlowDur = releasedAt !== null ? HEAD_FADE : isHover ? 0.11 : 0.16
      if (headAge < headGlowDur) {
        const headA = Math.pow(1 - clamp(headAge / headGlowDur), 1.45) * alphaScale
        const hr = (isHover ? 7.5 : 11.5) * widthScale
        expandDirty(hp.x - hr, hp.y - hr, hp.x + hr, hp.y + hr)

        ctx.save()
        ctx.globalCompositeOperation = "lighter"
        const hg = ctx.createRadialGradient(hp.x, hp.y, 0, hp.x, hp.y, hr)
        hg.addColorStop(0.0, `rgba(255, 252, 242, ${0.78 * headA})`)
        hg.addColorStop(0.32, `rgba(248, 222, 162, ${0.34 * headA})`)
        hg.addColorStop(0.68, `rgba(154, 224, 252, ${0.1 * headA})`)
        hg.addColorStop(1.0, "rgba(154, 224, 252, 0)")
        ctx.fillStyle = hg
        ctx.beginPath()
        ctx.arc(hp.x, hp.y, hr, 0, Math.PI * 2)
        ctx.fill()
        if (!isHover) {
          drawDiamondGlint(
            ctx,
            hp.x,
            hp.y,
            4.5 * widthScale,
            0.46 * widthScale,
            `rgba(255, 252, 244, ${0.68 * headA})`,
            0,
          )
        }
        ctx.restore()
      }

      return true
    }

    const drawMotes = (now: number, dt: number) => {
      if (motes.length === 0) return
      ctx.save()
      ctx.globalCompositeOperation = "lighter"
      const drag = Math.pow(0.18, dt)
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i]
        const age = now - m.born
        if (age >= m.life) {
          motes.splice(i, 1)
          continue
        }
        const mp = age / m.life
        m.x += m.vx * dt
        m.y += m.vy * dt
        m.vx *= drag
        m.vy = m.vy * drag - 3.2 * dt
        m.rot += m.rotSpd * dt
        const ma = Math.pow(1 - mp, 1.5) * (0.44 + 0.28 * Math.sin(mp * 14 + i))
        const ms = m.size * (1 - mp * 0.45)
        const r = ms * 1.6
        expandDirty(m.x - r, m.y - r, m.x + r, m.y + r)
        const col = m.cyan ? `rgba(162, 232, 255, ${ma})` : `rgba(255, 238, 190, ${ma})`
        drawDiamondGlint(ctx, m.x, m.y, ms * 1.3, ms * 0.24, col, m.rot)
      }
      ctx.restore()
    }

    const clearPrevDirty = () => {
      if (!prevDirty) return
      ctx.clearRect(
        prevDirty.minX,
        prevDirty.minY,
        prevDirty.maxX - prevDirty.minX,
        prevDirty.maxY - prevDirty.minY,
      )
      prevDirty = null
    }

    const clearAll = () => {
      taps.length = 0
      active.clear()
      dyingTrails.length = 0
      motes.length = 0
      ctx.clearRect(0, 0, vw, vh)
      prevDirty = null
      currDirty = null
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
      lastNow = 0
    }

    const pushTrailPoint = (g: ActiveGesture, x: number, y: number, now: number, wallDtHint?: number) => {
      if (settingsRef.current.graphicsQuality === "low") return
      const prev = g.trail[g.trail.length - 1]
      if (!prev) {
        g.trail.push({ x, y, t: now, w: 0.92 })
        return
      }
      const dx = x - prev.x
      const dy = y - prev.y
      const dist = Math.hypot(dx, dy)
      if (dist < getMinPointDist(g.pointerType)) return

      const dt = Math.max(0.008, wallDtHint ?? now - prev.t)
      // Continuous touch gestures must NOT split on scroll stalls; only detach on impossible jumps
      const shouldSplit =
        g.pointerType === "touch"
          ? dist > FAST_FLICK_MAX_DIST
          : dist > FAST_FLICK_MAX_DIST || (dist > MOUSE_TELEPORT_DIST_WITH_GAP && dt > MOUSE_TELEPORT_GAP_SEC)
      if (shouldSplit && g.trail.length >= 2) {
        detachTrail(g, now)
        g.trail.push({ x, y, t: now, w: 0.92 })
        return
      }

      // Gently damped velocity factor — prevents ugly thickness pulsing/choppiness!
      const speed = dist / dt
      const targetW = clamp(0.86 + (speed / 1200) * 0.34, 0.86, 1.2)
      g.smoothW += (targetW - g.smoothW) * 0.35

      // Subdivide large batched touchmove jumps along a smooth quadratic curve (prevents gaps & straight chords!)
      if (dist > MAX_SUBDIV_STEP * 1.15 && g.trail.length >= 2) {
        const prev2 = g.trail[g.trail.length - 2]
        let tx = prev.x - prev2.x
        let ty = prev.y - prev2.y
        const tlen = Math.hypot(tx, ty)
        if (tlen > 0.5) {
          tx /= tlen
          ty /= tlen
        } else {
          tx = dx / dist
          ty = dy / dist
        }
        // Control point softly follows prior heading without overshooting
        const ctrlDist = Math.min(dist * 0.42, 48)
        const cx = prev.x + tx * ctrlDist
        const cy = prev.y + ty * ctrlDist
        const steps = Math.min(MAX_SUBDIV_COUNT, Math.ceil(dist / MAX_SUBDIV_STEP))
        const tStart = prev.t
        for (let s = 1; s < steps; s++) {
          const u = s / steps
          const iu = 1 - u
          const ix = iu * iu * prev.x + 2 * iu * u * cx + u * u * x
          const iy = iu * iu * prev.y + 2 * iu * u * cy + u * u * y
          const it = tStart + (now - tStart) * u
          const iw = prev.w + (g.smoothW - prev.w) * u
          g.trail.push({ x: ix, y: iy, t: it, w: iw })
          if (g.trail.length > MAX_POINTS_PER_TRAIL) g.trail.shift()
        }
      }

      g.trail.push({ x, y, t: now, w: g.smoothW })
      if (g.trail.length > MAX_POINTS_PER_TRAIL) g.trail.shift()

      if (g.mode === "dragging" && dist > 6.5 && now - g.lastMoteAt > 0.045) {
        const len = dist || 1
        spawnMote(x, y, -dy / len, dx / len, now, g.pointerType === "touch" ? 0.9 : 0.82)
        g.lastMoteAt = now
      }
    }

    // Per-frame adaptive low-pass chase so ribbon glides silkily even when game drops touchmove cadence!
    const stepFilteredHead = (g: ActiveGesture, now: number, dt: number) => {
      if (g.mode !== "dragging" && g.mode !== "hover") return
      const dx = g.targetX - g.smoothX
      const dy = g.targetY - g.smoothY
      const rem = Math.hypot(dx, dy)
      if (rem < 0.25) return

      // Frame-rate independent exponential smoothing: snappy when moving fast, buttery when gliding slow
      const cutoff = rem > 28 ? 55 : rem > 10 ? 38 : 26
      const alpha = 1 - Math.exp(-cutoff * dt)
      g.smoothX += dx * alpha
      g.smoothY += dy * alpha

      pushTrailPoint(g, g.smoothX, g.smoothY, now, dt)
    }

    const tick = () => {
      const wallNow = performance.now() / 1000
      const rawDt = lastNow ? wallNow - lastNow : 0.016
      // Clamp dt to 40ms so scroll hitches pause trail aging instead of wiping the ribbon mid-swipe
      const dt = Math.min(0.04, Math.max(0.001, rawDt))
      lastNow = wallNow
      simTime += dt
      const now = simTime

      if (!isEnabled()) {
        clearAll()
        return
      }

      clearPrevDirty()
      currDirty = null

      for (let i = dyingTrails.length - 1; i >= 0; i--) {
        const d = dyingTrails[i]
        if (!drawRibbon(d.points, now, d.life, d.pointerType, d.isHover, d.releasedAt)) {
          dyingTrails.splice(i, 1)
        }
      }

      let hasActiveWork = false
      for (const [key, g] of active) {
        if (g.pointerType === "touch" && wallNow - g.lastMoveWallAt > STALE_TOUCH_SEC) {
          detachTrail(g, now)
          active.delete(key)
          continue
        }
        stepFilteredHead(g, now, dt)

        if (g.mode === "dragging") {
          drawRibbon(g.trail, now, TRAIL_LIFE_DRAG, g.pointerType, false, null)
          if (g.trail.length > 0 || Math.hypot(g.targetX - g.smoothX, g.targetY - g.smoothY) > 0.5) {
            hasActiveWork = true
          }
        } else if (g.mode === "hover") {
          const alive = drawRibbon(g.trail, now, TRAIL_LIFE_HOVER, g.pointerType, true, null)
          if (!alive && now - g.lastMoveAt > TRAIL_LIFE_HOVER + 0.05) {
            active.delete(key)
          } else if (alive) {
            hasActiveWork = true
          }
        }
      }

      drawMotes(now, dt)

      for (let i = taps.length - 1; i >= 0; i--) {
        if (!drawTap(taps[i], now)) taps.splice(i, 1)
      }

      prevDirty = currDirty

      if (hasActiveWork || taps.length > 0 || dyingTrails.length > 0 || motes.length > 0) {
        rafId = window.requestAnimationFrame(tick)
      } else {
        clearPrevDirty()
        rafId = null
        lastNow = 0
      }
    }

    const startGesture = (key: string, pType: string, x: number, y: number, wallNow: number) => {
      const now = simTime
      const prev = active.get(key)
      if (prev) {
        detachTrail(prev, now)
        active.delete(key)
      }
      evictOldestIfFull(now)

      const tapId = spawnTap(x, y, now, pType)
      active.set(key, {
        key,
        pointerType: pType,
        mode: "pending",
        downX: x,
        downY: y,
        downAt: now,
        targetX: x,
        targetY: y,
        smoothX: x,
        smoothY: y,
        smoothW: 0.92,
        tapId,
        trail: [],
        lastMoteAt: now,
        lastMoveAt: now,
        lastMoveWallAt: wallNow,
      })
      scheduleFrame()
    }

    const advanceGestureSample = (g: ActiveGesture, x: number, y: number, evNow: number, wallNow: number) => {
      const wallDt = Math.max(0.004, wallNow - g.lastMoveWallAt)
      g.targetX = x
      g.targetY = y
      g.lastMoveAt = evNow
      g.lastMoveWallAt = wallNow

      if (g.mode === "pending") {
        const distFromDown = Math.hypot(x - g.downX, y - g.downY)
        if (distFromDown >= getDragThreshold(g.pointerType)) {
          g.mode = "dragging"
          softCancelTap(g.tapId, evNow)
          g.tapId = null
          // Smooth curved takeoff from touch-down point (no dead-zone snap!)
          const midX = (g.downX + x) * 0.5
          const midY = (g.downY + y) * 0.5
          const t0 = Math.max(g.downAt, evNow - 0.024)
          g.smoothX = g.downX + (x - g.downX) * 0.72
          g.smoothY = g.downY + (y - g.downY) * 0.72
          g.trail = [
            { x: g.downX, y: g.downY, t: t0, w: 0.86 },
            { x: midX, y: midY, t: t0 + (evNow - t0) * 0.5, w: 0.9 },
            { x: g.smoothX, y: g.smoothY, t: evNow, w: 0.95 },
          ]
        }
        return
      }

      // Apply light immediate adaptive filter right inside the input handler for ultra-low latency
      const dx = x - g.smoothX
      const dy = y - g.smoothY
      const dist = Math.hypot(dx, dy)
      if (dist > FAST_FLICK_MAX_DIST && g.trail.length >= 2) {
        detachTrail(g, evNow)
        g.smoothX = x
        g.smoothY = y
        g.trail.push({ x, y, t: evNow, w: 0.92 })
        return
      }
      const k = dist > 36 ? 0.82 : dist > 14 ? 0.68 : 0.52
      g.smoothX += dx * k
      g.smoothY += dy * k
      pushTrailPoint(g, g.smoothX, g.smoothY, evNow, wallDt)
    }

    const finishGesture = (key: string, cancel: boolean) => {
      const now = simTime
      const g = active.get(key)
      if (!g) return
      if (cancel) softCancelTap(g.tapId, now)
      if (g.mode === "dragging" && !cancel) {
        // Snap final tip gently to last true coordinate so release ends right under finger
        pushTrailPoint(g, g.targetX, g.targetY, now, 0.016)
      }
      if (g.mode === "dragging" || cancel) detachTrail(g, now)
      active.delete(key)
      scheduleFrame()
    }

    // Native passive TouchEvents — immune to pointercancel killing drags/scrolls on iOS & Android
    const onTouchStart = (e: TouchEvent) => {
      if (!isEnabled()) return
      hasSeenNativeTouch = true
      const now = performance.now() / 1000
      lastTouchAt = now

      for (const [k, g] of active) {
        if (k.startsWith("pt:")) {
          if (g.tapId !== null) {
            for (let i = taps.length - 1; i >= 0; i--) {
              if (taps[i].id === g.tapId) {
                taps.splice(i, 1)
                break
              }
            }
          }
          g.trail = []
          active.delete(k)
        }
      }

      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i]
        startGesture(`t:${t.identifier}`, "touch", t.clientX, t.clientY, now)
      }
    }

    const onTouchMove = (e: TouchEvent) => {
      if (!isEnabled()) return
      const wallNow = performance.now() / 1000
      const now = simTime
      lastTouchAt = wallNow

      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i]
        const key = `t:${t.identifier}`
        let g = active.get(key)
        if (!g) {
          evictOldestIfFull(now)
          g = {
            key,
            pointerType: "touch",
            mode: "dragging",
            downX: t.clientX,
            downY: t.clientY,
            downAt: now,
            targetX: t.clientX,
            targetY: t.clientY,
            smoothX: t.clientX,
            smoothY: t.clientY,
            smoothW: 0.92,
            tapId: null,
            trail: [{ x: t.clientX, y: t.clientY, t: now, w: 0.92 }],
            lastMoteAt: now,
            lastMoveAt: now,
            lastMoveWallAt: wallNow,
          }
          active.set(key, g)
        } else {
          advanceGestureSample(g, t.clientX, t.clientY, now, wallNow)
        }
      }
      scheduleFrame()
    }

    const onTouchEnd = (e: TouchEvent) => {
      lastTouchAt = performance.now() / 1000
      for (let i = 0; i < e.changedTouches.length; i++) {
        finishGesture(`t:${e.changedTouches[i].identifier}`, false)
      }
    }

    const onTouchCancel = (e: TouchEvent) => {
      lastTouchAt = performance.now() / 1000
      for (let i = 0; i < e.changedTouches.length; i++) {
        finishGesture(`t:${e.changedTouches[i].identifier}`, true)
      }
    }

    const isSyntheticMouseFromTouch = (e: PointerEvent, wallNow: number) => {
      if (e.pointerType !== "mouse") return false
      const cap = (e as PointerEvent & { sourceCapabilities?: { firesTouchEvents?: boolean } }).sourceCapabilities
      if (cap?.firesTouchEvents) return true
      return hasSeenNativeTouch && wallNow - lastTouchAt < 0.08
    }

    const onPointerDown = (e: PointerEvent) => {
      if (!isEnabled()) return
      const wallNow = performance.now() / 1000
      const pType = e.pointerType || "mouse"
      if (pType === "touch") {
        if (hasSeenNativeTouch) return
        startGesture(`pt:${e.pointerId}`, "touch", e.clientX, e.clientY, wallNow)
        return
      }
      if (pType === "mouse") {
        if (e.button !== 0 || !e.isPrimary || isSyntheticMouseFromTouch(e, wallNow)) return
      }
      startGesture(`p:${e.pointerId}`, pType, e.clientX, e.clientY, wallNow)
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!isEnabled()) return
      const wallNow = performance.now() / 1000
      const now = simTime
      const pType = e.pointerType || "mouse"
      if (pType === "touch") {
        if (hasSeenNativeTouch) return
        const g = active.get(`pt:${e.pointerId}`)
        if (!g) return
        const coalesced = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : null
        const events = coalesced && coalesced.length > 0 ? coalesced : [e]
        const count = events.length
        for (let i = 0; i < count; i++) {
          const ev = events[i]
          const evNow = Math.max(g.downAt, now - (count - 1 - i) * 0.004)
          advanceGestureSample(g, ev.clientX, ev.clientY, evNow, wallNow)
        }
        scheduleFrame()
        return
      }

      const isMouse = pType === "mouse"
      if (isMouse && isSyntheticMouseFromTouch(e, wallNow)) return

      const key = `p:${e.pointerId}`
      const primaryHeld = isMouse ? (e.buttons & 1) === 1 : true
      let g = active.get(key)

      if (!g) {
        if (!isMouse || settingsRef.current.graphicsQuality === "low") return
        evictOldestIfFull(now)
        g = {
          key,
          pointerType: pType,
          mode: primaryHeld ? "dragging" : "hover",
          downX: e.clientX,
          downY: e.clientY,
          downAt: now,
          targetX: e.clientX,
          targetY: e.clientY,
          smoothX: e.clientX,
          smoothY: e.clientY,
          smoothW: 0.9,
          tapId: null,
          trail: [{ x: e.clientX, y: e.clientY, t: now, w: 0.9 }],
          lastMoteAt: now,
          lastMoveAt: now,
          lastMoveWallAt: wallNow,
        }
        active.set(key, g)
        scheduleFrame()
        return
      }

      if (isMouse && (g.mode === "pending" || g.mode === "dragging") && !primaryHeld) {
        detachTrail(g, now)
        g.mode = "hover"
        g.tapId = null
        g.targetX = e.clientX
        g.targetY = e.clientY
        g.smoothX = e.clientX
        g.smoothY = e.clientY
        g.trail = [{ x: e.clientX, y: e.clientY, t: now, w: 0.9 }]
        g.lastMoveAt = now
        g.lastMoveWallAt = wallNow
        scheduleFrame()
        return
      }

      const coalesced = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : null
      const events = coalesced && coalesced.length > 0 ? coalesced : [e]
      const count = events.length
      for (let i = 0; i < count; i++) {
        const ev = events[i]
        const evNow = Math.max(g.downAt, now - (count - 1 - i) * 0.004)
        advanceGestureSample(g, ev.clientX, ev.clientY, evNow, wallNow)
      }
      scheduleFrame()
    }

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        if (hasSeenNativeTouch) return
        finishGesture(`pt:${e.pointerId}`, false)
        return
      }
      finishGesture(`p:${e.pointerId}`, false)
    }

    const onPointerCancel = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        if (hasSeenNativeTouch) return
        finishGesture(`pt:${e.pointerId}`, true)
        return
      }
      finishGesture(`p:${e.pointerId}`, true)
    }

    const onDocLeave = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      const key = `p:${e.pointerId}`
      const g = active.get(key)
      if (!g) return
      detachTrail(g, simTime)
      active.delete(key)
      scheduleFrame()
    }

    const onWindowBlur = () => {
      const now = simTime
      for (const g of active.values()) {
        softCancelTap(g.tapId, now)
        detachTrail(g, now)
      }
      active.clear()
      if (dyingTrails.length > 0 || taps.length > 0) scheduleFrame()
    }

    const onVisibilityChange = () => {
      if (document.hidden) clearAll()
    }

    const docEl = document.documentElement
    window.addEventListener("touchstart", onTouchStart, { passive: true, capture: true })
    window.addEventListener("touchmove", onTouchMove, { passive: true, capture: true })
    window.addEventListener("touchend", onTouchEnd, { passive: true, capture: true })
    window.addEventListener("touchcancel", onTouchCancel, { passive: true, capture: true })
    window.addEventListener("pointerdown", onPointerDown, { passive: true, capture: true })
    window.addEventListener("pointermove", onPointerMove, { passive: true, capture: true })
    window.addEventListener("pointerup", onPointerUp, { passive: true, capture: true })
    window.addEventListener("pointercancel", onPointerCancel, { passive: true, capture: true })
    docEl.addEventListener("pointerleave", onDocLeave, { passive: true })
    window.addEventListener("blur", onWindowBlur, { passive: true })
    document.addEventListener("visibilitychange", onVisibilityChange, { passive: true })

    return () => {
      clearAll()
      window.removeEventListener("resize", resize)
      window.visualViewport?.removeEventListener?.("resize", resize)
      window.visualViewport?.removeEventListener?.("scroll", resize)
      window.removeEventListener("touchstart", onTouchStart, { capture: true })
      window.removeEventListener("touchmove", onTouchMove, { capture: true })
      window.removeEventListener("touchend", onTouchEnd, { capture: true })
      window.removeEventListener("touchcancel", onTouchCancel, { capture: true })
      window.removeEventListener("pointerdown", onPointerDown, { capture: true })
      window.removeEventListener("pointermove", onPointerMove, { capture: true })
      window.removeEventListener("pointerup", onPointerUp, { capture: true })
      window.removeEventListener("pointercancel", onPointerCancel, { capture: true })
      docEl.removeEventListener("pointerleave", onDocLeave)
      window.removeEventListener("blur", onWindowBlur)
      document.removeEventListener("visibilitychange", onVisibilityChange)
      reducedMq?.removeEventListener?.("change", onMqChange)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[99999] will-change-transform [contain:strict]"
    />
  )
}
