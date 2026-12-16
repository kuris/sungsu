import * as T from 'three'
import { solarPower, sunDir, summerPower, summerSun } from './daylight'
import { timeAtmosphere } from './illumination'
import { transit } from './transit'

export interface TimePreset {
  hours: number
  label: string
  icon: string
}

const PRESETS: TimePreset[] = [
  { hours: 8.5, label: '출근길 아침', icon: '🌅' },
  { hours: 13.0, label: '한낮', icon: '☀️' },
  { hours: 17.4, label: '성수 노을', icon: '🌇' },
  { hours: 21.5, label: '성수동 야경', icon: '🌙' },
]

function formatClock(hours: number): string {
  const hNorm = ((hours % 24) + 24) % 24
  const hh = Math.floor(hNorm)
  const mm = Math.floor((hNorm - hh) * 60)
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}

function getPeriodMeta(hours: number): { icon: string; label: string } {
  const h = ((hours % 24) + 24) % 24
  if (h >= 5.5 && h < 10.2) return { icon: '🌅', label: '출근길 아침' }
  if (h >= 10.2 && h < 15.8) return { icon: '☀️', label: '한낮' }
  if (h >= 15.8 && h < 19.0) return { icon: '🌇', label: '성수 노을' }
  return { icon: '🌙', label: '성수동 야경' }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function makeStarDome(): { points: T.Points; mat: T.PointsMaterial } {
  const COUNT = 950
  const pos = new Float32Array(COUNT * 3)
  const col = new Float32Array(COUNT * 3)
  const r = 245
  for (let i = 0; i < COUNT; i++) {
    const theta = Math.random() * Math.PI * 2
    const u = Math.random() * 0.92 + 0.08 // upper hemisphere above horizon
    const sinPhi = Math.sqrt(1 - u * u)
    pos[i * 3] = r * sinPhi * Math.cos(theta)
    pos[i * 3 + 1] = r * u
    pos[i * 3 + 2] = r * sinPhi * Math.sin(theta)
    const tint = Math.random()
    const br = 0.65 + Math.random() * 0.35
    col[i * 3] = br * (tint > 0.7 ? 1.0 : 0.85)
    col[i * 3 + 1] = br * 0.92
    col[i * 3 + 2] = br * (tint < 0.35 ? 1.0 : 0.88)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.BufferAttribute(col, 3))
  const mat = new T.PointsMaterial({
    size: 1.55,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
    sizeAttenuation: true,
  })
  const points = new T.Points(geo, mat)
  points.frustumCulled = false
  points.renderOrder = 999
  points.visible = false
  return { points, mat }
}

export function createTimeOfDay(
  present: { scene: T.Scene; sun: T.DirectionalLight },
  future: { scene: T.Scene; sun: T.DirectionalLight }
) {
  let targetHours = 17.4 // 17:24 default Seongsu golden sunset
  let hours = 17.4
  let timelapse = false

  // Star domes for night sky
  const presentStars = makeStarDome()
  const futureStars = makeStarDome()
  present.scene.add(presentStars.points)
  future.scene.add(futureStars.points)

  // Night ambient hemisphere fill (2026 warm urban bounce vs 2126 cold moonlight)
  const nightHemiPresent = new T.HemisphereLight(0x2d4268, 0x3a2a1e, 0)
  const nightHemiFuture = new T.HemisphereLight(0x284068, 0x0e1824, 0)
  present.scene.add(nightHemiPresent)
  future.scene.add(nightHemiFuture)

  // Daytime crisp sky hemisphere fill
  const dayHemiPresent = new T.HemisphereLight(0xaad0ff, 0x6c6860, 0)
  present.scene.add(dayHemiPresent)

  // 2026/2000 Night artificial lighting pools (intensity = base * nightFactor)
  const nightLights: { light: T.PointLight; base: number; street: boolean; baseColor: T.Color }[] = []
  const addNightLight = (color: number, intensity: number, dist: number, decay: number, x: number, y: number, z: number, street = false) => {
    const l = new T.PointLight(color, 0, dist, decay)
    l.position.set(x, y, z)
    present.scene.add(l)
    nightLights.push({ light: l, base: intensity, street, baseColor: new T.Color(color) })
  }

  // 3F Main & Opposite Platform fluorescent overhead pools
  for (const pz of [-26, -8, 10, 26]) {
    addNightLight(0xf0f7ff, 22, 22, 1.4, 0.0, 3.35, pz)
    addNightLight(0xeef5ff, 18, 20, 1.4, -12.075, 3.35, pz)
  }

  // 1F Achasan-ro streetlights (both sides + center viaduct underpass; shifts to warm orange sodium in 2000!)
  for (const sz of [-34, -18, -2, 14, 30]) {
    addNightLight(0xffcf84, 38, 26, 1.4, 11.4, -5.8, sz, true)
    addNightLight(0xffd290, 38, 26, 1.4, -18.8, -5.8, sz, true)
    addNightLight(0xfff0d6, 24, 24, 1.45, -3.5, -5.6, sz, true)
  }

  // 1F Musinsa Terrace, Exit 4 & Seongsu cafe/shopfront warm neon & window glow
  addNightLight(0xffb468, 28, 24, 1.38, 15.8, -7.8, -11.5)
  addNightLight(0xff8e74, 18, 20, 1.45, 16.5, -8.8, 3.5)
  addNightLight(0x88d4ff, 16, 18, 1.5, -21.2, -8.5, -14.0)
  addNightLight(0xffc078, 22, 20, 1.4, -21.2, -8.5, 2.5)

  // Cache emissive materials in 2026 scene for automatic night brightening
  const emissiveCache: { mat: T.MeshStandardMaterial; base: number }[] = []
  const seen = new Set<T.Material>()
  present.scene.traverse(obj => {
    if (!(obj instanceof T.Mesh)) return
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
    for (const m of mats) {
      if (!m || seen.has(m)) continue
      seen.add(m)
      if (m instanceof T.MeshStandardMaterial && m.emissiveIntensity > 0.01) {
        emissiveCache.push({ mat: m, base: m.emissiveIntensity })
      }
    }
  })

  // Colors for interpolation
  const colMorning = new T.Color(15.5, 11.6, 8.2)
  const colNoon = new T.Color(13.8, 13.4, 12.6)
  const colSunset = solarPower.clone()
  const colMoon = new T.Color(1.45, 1.95, 3.15)
  const colMoonFuture = new T.Color(1.85, 2.35, 3.65)
  const colFutureDay = summerPower.clone()

  const fogMorning = new T.Color(.68, .66, .64)
  const fogNoon = new T.Color(.58, .70, .86)
  const fogSunset = new T.Color(.72, .52, .39)
  const fogNight2026 = new T.Color(.048, .056, .088)
  const fogNight2126 = new T.Color(.022, .038, .062)
  const fogFutureDay = new T.Color(.255, .529, .83)

  const curDir = sunDir.clone()
  const lastShadowDir = sunDir.clone()
  const futureDir = summerSun.clone()
  const lastFutureShadowDir = summerSun.clone()

  // HUD elements
  const hudClock = document.getElementById('timeClock')
  const hudPreset = document.getElementById('timePreset')
  const hudSlider = document.getElementById('timeSlider') as HTMLInputElement | null
  const hudTimelapse = document.getElementById('timeTimelapse')
  const loadingClock = document.querySelector('#loading .sign small')

  function renderHud() {
    const str = formatClock(hours)
    const meta = getPeriodMeta(hours)
    if (hudClock) hudClock.textContent = str
    if (hudPreset) hudPreset.textContent = `${meta.icon} ${meta.label}`
    if (hudSlider && document.activeElement !== hudSlider) {
      hudSlider.value = hours.toFixed(2)
    }
    if (hudTimelapse) hudTimelapse.hidden = !timelapse
    if (loadingClock) loadingClock.textContent = str
    const yr = (!transit.crossPresent && transit.age.value > .5) ? 2126 : transit.era
    const nextTitle = `성수역 ${yr} · ${str} | Seongsu Station`
    if (document.title !== nextTitle) document.title = nextTitle
  }

  function setHours(h: number, instant = false) {
    targetHours = ((h % 24) + 24) % 24
    if (instant) hours = targetHours
    renderHud()
  }

  function cyclePreset() {
    // Find next preset strictly ahead of current targetHours (with small epsilon)
    let next = PRESETS[0]
    for (const p of PRESETS) {
      if (p.hours > targetHours + 0.15) {
        next = p
        break
      }
    }
    timelapse = false
    setHours(next.hours)
  }

  function stepHours(delta: number) {
    timelapse = false
    setHours(targetHours + delta)
  }

  function toggleTimelapse() {
    timelapse = !timelapse
    renderHud()
  }

  // Bind HUD interactions
  hudPreset?.addEventListener('click', e => {
    e.stopPropagation()
    if (e.shiftKey) toggleTimelapse()
    else cyclePreset()
  })
  hudClock?.addEventListener('click', e => {
    e.stopPropagation()
    cyclePreset()
  })
  hudSlider?.addEventListener('input', e => {
    e.stopPropagation()
    timelapse = false
    const v = parseFloat(hudSlider.value)
    if (!Number.isNaN(v)) setHours(v, true)
  })
  hudSlider?.addEventListener('pointerdown', e => e.stopPropagation())

  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || !document.body.classList.contains('ready')) return
    if (e.code === 'KeyH' && !e.repeat) {
      e.preventDefault()
      if (e.shiftKey) toggleTimelapse()
      else cyclePreset()
    } else if (e.code === 'BracketLeft') {
      e.preventDefault()
      stepHours(-0.5)
    } else if (e.code === 'BracketRight') {
      e.preventDefault()
      stepHours(0.5)
    }
  })

  ;(window as unknown as {
    __setTime?: (h: number) => void
    __toggleTimelapse?: () => void
  }).__setTime = (h: number) => setHours(h, true)
  ;(window as unknown as {
    __toggleTimelapse?: () => void
  }).__toggleTimelapse = toggleTimelapse

  renderHud()

  function computeSunDir(h: number, out: T.Vector3) {
    // Smooth solar arc: sunrise ~06:00 (+Z east), peak ~12:45 (high south +X), sunset ~18:15 (-Z west)
    // Tuned so at h = 17.4 (17:24), direction matches original sunDir = (0.32, 0.195, -0.927)
    const tDay = (h - 6.0) / 12.2 // 0 at 06:00, 0.5 at 12:06, 0.934 at 17:24, 1.0 at 18:12
    const elev = Math.sin(Math.max(0, Math.min(1, tDay)) * Math.PI)
    const sinElev = Math.max(0.06, elev * 0.90)
    const horiz = Math.sqrt(Math.max(0.01, 1 - sinElev * sinElev))
    // Azimuth sweeps from +Z (east) through +X (south) to -Z (west)
    const az = (tDay - 0.5) * Math.PI * 1.12
    const sx = Math.cos(az) * 0.65 * horiz + 0.12
    const sz = -Math.sin(az) * horiz
    out.set(sx, sinElev, sz).normalize()
    // Blend exactly to original sunDir around 17:24 for 100% fidelity on default view
    const nearDefault = Math.exp(-Math.pow((h - 17.4) / 0.45, 2))
    if (nearDefault > 0.01) {
      out.lerp(sunDir, nearDefault).normalize()
    }
  }

  let currentNightFactor = 0

  return {
    getNightFactor: () => currentNightFactor,
    getHours: () => hours,
    update: (dt: number) => {
      if (timelapse) {
        targetHours = (targetHours + dt * 0.65) % 24
        hours = targetHours
      } else {
        // Shortest-arc smooth transition across midnight
        let diff = targetHours - hours
        if (diff > 12) diff -= 24
        if (diff < -12) diff += 24
        if (Math.abs(diff) > 0.001) {
          hours = ((hours + diff * (1 - Math.exp(-dt * 5.0))) % 24 + 24) % 24
        } else {
          hours = targetHours
        }
      }

      // Period weights: day (09:00~16:00), sunset/sunrise golden hour, night (19:00~05:30)
      const nightEve = smoothstep(18.0, 19.6, hours)
      const nightMorn = 1 - smoothstep(4.8, 6.4, hours)
      const nightFactor = Math.max(nightEve, nightMorn)
      currentNightFactor = nightFactor

      const dayStart = smoothstep(6.8, 10.2, hours)
      const dayEnd = 1 - smoothstep(15.2, 17.35, hours)
      const dayFactor = Math.max(0, Math.min(1, dayStart * dayEnd)) * (1 - nightFactor)
      const morningFactor = Math.exp(-Math.pow((hours - 8.2) / 1.6, 2)) * (1 - nightFactor)

      // Compute directional light vector (Sun by day, high cool Moon by night)
      if (nightFactor > 0.65) {
        curDir.set(-0.42, 0.72, -0.55).normalize()
        futureDir.set(-0.42, 0.72, -0.55).normalize()
      } else {
        computeSunDir(hours, curDir)
        futureDir.copy(curDir).lerp(summerSun, dayFactor * 0.45).normalize()
      }

      // Update skyDome, GI tint & sun flare TSL uniforms
      timeAtmosphere.presentSunDir.value.copy(curDir)
      timeAtmosphere.futureSunDir.value.copy(futureDir)
      timeAtmosphere.skyMix.value.set(dayFactor, Math.max(0, 1 - dayFactor - nightFactor), nightFactor, curDir.y)
      timeAtmosphere.sunFlareScale.value = Math.max(0, 1 - nightFactor * 1.45)

      // Modulate baked GI probes so Night becomes genuinely dark & moody while Midday turns crisp blue-white
      let gr = 1.0, gg = 1.0, gb = 1.0
      if (morningFactor > 0.01) {
        gr = T.MathUtils.lerp(gr, 1.02, morningFactor * 0.7)
        gg = T.MathUtils.lerp(gg, 1.03, morningFactor * 0.7)
        gb = T.MathUtils.lerp(gb, 1.08, morningFactor * 0.7)
      }
      if (dayFactor > 0.01) {
        gr = T.MathUtils.lerp(gr, 0.96, dayFactor)
        gg = T.MathUtils.lerp(gg, 1.07, dayFactor)
        gb = T.MathUtils.lerp(gb, 1.24, dayFactor)
      }
      if (nightFactor > 0.01) {
        gr = T.MathUtils.lerp(gr, 0.11, nightFactor)
        gg = T.MathUtils.lerp(gg, 0.14, nightFactor)
        gb = T.MathUtils.lerp(gb, 0.24, nightFactor)
      }
      timeAtmosphere.giTint.value.set(gr, gg, gb)

      // Update DirectionalLight positions & shadows (throttled shadow re-render when sun moves)
      present.sun.position.copy(curDir).multiplyScalar(128)
      if (curDir.angleTo(lastShadowDir) > 0.012) {
        present.sun.shadow.needsUpdate = true
        lastShadowDir.copy(curDir)
      }
      future.sun.position.copy(futureDir).multiplyScalar(128)
      if (futureDir.angleTo(lastFutureShadowDir) > 0.012) {
        future.sun.shadow.needsUpdate = true
        lastFutureShadowDir.copy(futureDir)
      }

      // Sun / Moon color & base intensity
      present.sun.color.copy(colSunset)
      if (morningFactor > 0.01) present.sun.color.lerp(colMorning, morningFactor * 0.75)
      if (dayFactor > 0.01) present.sun.color.lerp(colNoon, dayFactor)
      if (nightFactor > 0.01) present.sun.color.lerp(colMoon, nightFactor)
      present.sun.intensity = T.MathUtils.lerp(1.0, 0.36, nightFactor)

      future.sun.color.copy(colFutureDay)
      if (nightFactor > 0.01) future.sun.color.lerp(colMoonFuture, nightFactor)
      future.sun.intensity = T.MathUtils.lerp(1.0, 0.42, nightFactor)

      // Scene environment reflection intensity (darker at night so artificial lights & signs pop)
      present.scene.environmentIntensity = T.MathUtils.lerp(0.88, 0.22, nightFactor)
      future.scene.environmentIntensity = T.MathUtils.lerp(0.88, 0.14, nightFactor)

      // Hemisphere fills
      dayHemiPresent.intensity = dayFactor * 0.42 + morningFactor * 0.22
      nightHemiPresent.intensity = nightFactor * 0.36
      nightHemiFuture.intensity = nightFactor * 0.30

      // Starfield visibility
      const starVis = nightFactor > 0.08
      presentStars.points.visible = starVis
      futureStars.points.visible = starVis
      if (starVis) {
        const op = smoothstep(0.08, 0.75, nightFactor) * 0.88
        presentStars.mat.opacity = op
        futureStars.mat.opacity = op
      }

      // 2026/2000/1980 Automatic Night Lighting (19:00 ~ 05:30): 1980/2000 shift 1F streetlights to retro orange sodium!
      const isRetro = transit.era === 2000 || transit.era === 1980
      for (const item of nightLights) {
        item.light.intensity = item.base * nightFactor * (transit.era === 1980 && item.street ? .78 : 1)
        if (item.street) {
          if (isRetro) item.light.color.setHex(0xff8e2c)
          else item.light.color.copy(item.baseColor)
        }
      }
      const emBoost = 1.0 + nightFactor * 2.15
      for (const item of emissiveCache) {
        item.mat.emissiveIntensity = item.base * emBoost
      }

      // Base Fog colors & density for illumination.ts onBeforeRender
      timeAtmosphere.presentFogColor.copy(fogSunset)
      if (morningFactor > 0.01) timeAtmosphere.presentFogColor.lerp(fogMorning, morningFactor * 0.65)
      if (dayFactor > 0.01) timeAtmosphere.presentFogColor.lerp(fogNoon, dayFactor)
      if (nightFactor > 0.01) timeAtmosphere.presentFogColor.lerp(fogNight2026, nightFactor)
      timeAtmosphere.presentFogDensity = T.MathUtils.lerp(0.0076, 0.0096, nightFactor)

      timeAtmosphere.futureFogColor.copy(fogFutureDay)
      if (nightFactor > 0.01) timeAtmosphere.futureFogColor.lerp(fogNight2126, nightFactor)
      timeAtmosphere.futureFogDensity = T.MathUtils.lerp(0.0079, 0.0102, nightFactor)

      renderHud()
    },
  }
}
