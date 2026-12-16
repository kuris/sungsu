import * as T from 'three'
import { transit } from './transit'
import { timeAtmosphere } from './illumination'

export type WeatherMode = 'clear' | 'overcast' | 'rain' | 'snow'

const ORDER: WeatherMode[] = ['clear', 'overcast', 'rain', 'snow']
const META: Record<WeatherMode, { icon: string; label: string }> = {
  clear: { icon: '☀️', label: '맑음' },
  overcast: { icon: '☁️', label: '흐림' },
  rain: { icon: '🌧️', label: '비' },
  snow: { icon: '❄️', label: '눈' },
}

// Check if an outdoor particle position is sheltered under a canopy, concourse, or viaduct deck
function isSheltered(x: number, y: number, z: number): boolean {
  if (Math.abs(z) < 54 && Math.abs(x) < 4.25 && y < 4.15) return true
  if (Math.abs(z) < 54 && Math.abs(x + 12.075) < 3.85 && y < 3.95) return true
  if (x > -16.1 && x < 8.6 && y < -2.0) return true
  if (x > -18.5 && x < 10.9 && z > -29.3 && z < -18.7 && y < -2.1) return true
  return false
}

function makeSnowTex() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30)
  g.addColorStop(0, 'rgba(255,255,255,0.95)')
  g.addColorStop(.55, 'rgba(235,244,255,0.65)')
  g.addColorStop(1, 'rgba(220,236,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

class RainAudio {
  private ctx: AudioContext | null = null
  private gain: GainNode | null = null
  private muted = false

  private ensure() {
    if (this.ctx) return
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    const len = ctx.sampleRate * 3
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    // Pink-weighted rain noise with gentle drop modulation
    let b0 = 0, b1 = 0, b2 = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      b0 = .997 * b0 + w * .029
      b1 = .985 * b1 + w * .032
      b2 = .950 * b2 + w * .048
      data[i] = (b0 + b1 + b2 + w * .12) * .35
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1150
    filter.Q.value = .65
    const gain = ctx.createGain()
    gain.gain.value = 0
    src.connect(filter).connect(gain).connect(ctx.destination)
    src.start()
    this.ctx = ctx
    this.gain = gain
  }

  setLevel(level: number) {
    if (level > .01 && !this.ctx && transit.running) this.ensure()
    if (!this.ctx || !this.gain) return
    if (this.ctx.state === 'suspended' && level > .01 && !this.muted) void this.ctx.resume().catch(() => {})
    const target = this.muted ? 0 : level * .24
    this.gain.gain.setTargetAtTime(target, this.ctx.currentTime, .25)
  }

  setMuted(m: boolean) {
    this.muted = m
    if (this.gain && this.ctx) {
      this.gain.gain.setTargetAtTime(m ? 0 : this.gain.gain.value, this.ctx.currentTime, .1)
    }
  }
}

export function createWeatherSystem(
  present: { scene: T.Scene; sun: T.DirectionalLight },
  future: { scene: T.Scene; sun: T.DirectionalLight },
  camera: T.PerspectiveCamera,
  getNightFactor: () => number = () => 0
) {
  let mode: WeatherMode = 'clear'
  let autoCycle = false
  let autoTimer = 0
  const AUTO_INTERVAL = 45

  // Smoothly interpolated weights for each weather state
  const w = { overcast: 0, rain: 0, snow: 0 }

  // Hemisphere fill lights for overcast / rainy / snowy ambience
  const hemiPresent = new T.HemisphereLight(0xb8c8d8, 0x444c54, 0)
  const hemiFuture = new T.HemisphereLight(0xb8c8d8, 0x444c54, 0)
  present.scene.add(hemiPresent)
  future.scene.add(hemiFuture)

  // Collect 1F road/sidewalk materials for wet-pavement roughness modulation in Rain mode
  const wettable: { mat: T.MeshStandardMaterial; baseR: number; baseM: number }[] = []
  present.scene.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return
    const m = o.material
    if (m.roughness >= .78 && m.roughness <= .90 && o.position.y <= -10.8 && o.position.y >= -11.4) {
      if (!wettable.some(x => x.mat === m)) wettable.push({ mat: m, baseR: m.roughness, baseM: m.metalness })
    }
  })

  // Build Rain streaks (LineSegments) & Snowflakes (Points) & Ripples (InstancedMesh) & Snow accumulation caps
  function makeLayer(targetScene: T.Scene, isFuture: boolean) {
    const group = new T.Group()
    targetScene.add(group)

    // 1. Rain streaks (2,400 outdoor lines)
    const RAIN_COUNT = 2400
    const rainPos = new Float32Array(RAIN_COUNT * 6)
    const rainMeta = new Float32Array(RAIN_COUNT * 4) // x, y, z, speed
    for (let i = 0; i < RAIN_COUNT; i++) {
      rainMeta[i * 4] = (Math.random() - .5) * 62
      rainMeta[i * 4 + 1] = -11 + Math.random() * 24
      rainMeta[i * 4 + 2] = (Math.random() - .5) * 62
      rainMeta[i * 4 + 3] = 17 + Math.random() * 8
    }
    const rainGeo = new T.BufferGeometry()
    rainGeo.setAttribute('position', new T.BufferAttribute(rainPos, 3))
    const rainMat = new T.LineBasicMaterial({
      color: 0xcce2f5, transparent: true, opacity: 0, depthWrite: false,
    })
    const rainLines = new T.LineSegments(rainGeo, rainMat)
    rainLines.frustumCulled = false
    group.add(rainLines)

    // 2. Raindrop Ripples on 1F road / 2126 floodwater (80 expanding rings)
    const RIPPLE_COUNT = 80
    const ringGeo = new T.RingGeometry(.08, .12, 16)
    ringGeo.rotateX(-Math.PI / 2)
    const ringMat = new T.MeshBasicMaterial({
      color: 0xd8eeff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide,
    })
    const ripples = new T.InstancedMesh(ringGeo, ringMat, RIPPLE_COUNT)
    ripples.frustumCulled = false
    const ripMeta = Array.from({ length: RIPPLE_COUNT }, () => ({
      x: (Math.random() - .5) * 34,
      z: (Math.random() - .5) * 56,
      age: Math.random(),
    }))
    group.add(ripples)

    // 3. Snowflakes (2,000 drifting soft particles)
    const SNOW_COUNT = 2000
    const snowPos = new Float32Array(SNOW_COUNT * 3)
    const snowMeta = new Float32Array(SNOW_COUNT * 4) // x, y, z, phase
    for (let i = 0; i < SNOW_COUNT; i++) {
      snowMeta[i * 4] = (Math.random() - .5) * 60
      snowMeta[i * 4 + 1] = -11 + Math.random() * 22
      snowMeta[i * 4 + 2] = (Math.random() - .5) * 60
      snowMeta[i * 4 + 3] = Math.random() * Math.PI * 2
    }
    const snowGeo = new T.BufferGeometry()
    snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3))
    const snowMat = new T.PointsMaterial({
      map: makeSnowTex(), color: 0xf4f9ff, size: .18, transparent: true, opacity: 0, depthWrite: false,
    })
    const snowPts = new T.Points(snowGeo, snowMat)
    snowPts.frustumCulled = false
    group.add(snowPts)

    // 4. Snow accumulation caps on 1F planters, sidewalk edges & viaduct curbs
    const snowCapMat = new T.MeshStandardMaterial({
      color: 0xf2f7fc, roughness: .88, metalness: .02, transparent: true, opacity: 0, depthWrite: false,
    })
    const snowCaps = new T.Group()
    snowCaps.visible = false
    const addCap = (x: number, y: number, z: number, bw: number, bh: number, bd: number) => {
      const m = new T.Mesh(new T.BoxGeometry(bw, bh, bd), snowCapMat)
      m.position.set(x, y, z)
      snowCaps.add(m)
    }
    const gy = -11.12
    for (const pz of [7.5, 1.5, -5.0]) addCap(13.0, gy + .66, pz, 1.08, .08, 3.62)
    for (const pz of [-43.5, -31.0, -16.5, -3.5]) addCap(-20.8, gy + .62, pz, .98, .07, 3.22)
    addCap(12.2, gy + .02, 0, 1.8, .04, 140)
    addCap(-19.8, gy + .02, 0, 1.8, .04, 140)
    addCap(-12.1, gy + 2.48, -24.0, 1.58, .07, 4.65)
    group.add(snowCaps)

    const dummy = new T.Object3D()
    return (dt: number, t: number, rainAmt: number, snowAmt: number) => {
      const cx = camera.position.x
      const cz = camera.position.z

      // Update Rain
      rainLines.visible = rainAmt > .01
      ripples.visible = rainAmt > .01
      if (rainLines.visible) {
        rainMat.opacity = rainAmt * .46
        const arr = rainGeo.attributes.position.array as Float32Array
        for (let i = 0; i < RAIN_COUNT; i++) {
          let rx = rainMeta[i * 4]
          let ry = rainMeta[i * 4 + 1] - rainMeta[i * 4 + 3] * dt
          let rz = rainMeta[i * 4 + 2]
          if (ry < -11.1) {
            ry = 11 + Math.random() * 5
            rx = cx + (Math.random() - .5) * 56
            rz = cz + (Math.random() - .5) * 56
          }
          rainMeta[i * 4] = rx
          rainMeta[i * 4 + 1] = ry
          rainMeta[i * 4 + 2] = rz
          const base = i * 6
          if (isSheltered(rx, ry, rz)) {
            arr[base] = arr[base + 1] = arr[base + 2] = arr[base + 3] = arr[base + 4] = arr[base + 5] = 9999
          } else {
            arr[base] = rx
            arr[base + 1] = ry
            arr[base + 2] = rz
            arr[base + 3] = rx - .12
            arr[base + 4] = ry + .78
            arr[base + 5] = rz - .08
          }
        }
        rainGeo.attributes.position.needsUpdate = true

        // Update Ripples
        ringMat.opacity = rainAmt * .42
        const ripY = isFuture ? -9.92 : -11.11
        for (let i = 0; i < RIPPLE_COUNT; i++) {
          const r = ripMeta[i]
          r.age += dt * 1.45
          if (r.age >= 1) {
            r.age = 0
            r.x = cx + (Math.random() - .5) * 32
            r.z = cz + (Math.random() - .5) * 38
          }
          const sc = .35 + r.age * 2.4
          dummy.position.set(r.x, ripY, r.z)
          dummy.scale.set(sc, 1, sc)
          dummy.updateMatrix()
          ripples.setMatrixAt(i, dummy.matrix)
        }
        ripples.instanceMatrix.needsUpdate = true
      }

      // Update Snow
      snowPts.visible = snowAmt > .01
      snowCaps.visible = snowAmt > .02
      if (snowPts.visible) {
        snowMat.opacity = snowAmt * .88
        snowCapMat.opacity = snowAmt * .86
        const arr = snowGeo.attributes.position.array as Float32Array
        for (let i = 0; i < SNOW_COUNT; i++) {
          const ph = snowMeta[i * 4 + 3]
          let sx = snowMeta[i * 4] + Math.sin(t * .9 + ph) * .75 * dt
          let sy = snowMeta[i * 4 + 1] - (1.45 + (ph % .8)) * dt
          let sz = snowMeta[i * 4 + 2] + Math.cos(t * .7 + ph) * .55 * dt
          if (sy < -11.1) {
            sy = 10 + Math.random() * 5
            sx = cx + (Math.random() - .5) * 56
            sz = cz + (Math.random() - .5) * 56
          }
          snowMeta[i * 4] = sx
          snowMeta[i * 4 + 1] = sy
          snowMeta[i * 4 + 2] = sz
          const b = i * 3
          if (isSheltered(sx, sy, sz)) {
            arr[b] = arr[b + 1] = arr[b + 2] = 9999
          } else {
            arr[b] = sx
            arr[b + 1] = sy
            arr[b + 2] = sz
          }
        }
        snowGeo.attributes.position.needsUpdate = true
      }
    }
  }

  const updatePresentParticles = makeLayer(present.scene, false)
  const updateFutureParticles = makeLayer(future.scene, true)
  const rainAudio = new RainAudio()

  // HUD element
  const hud = document.getElementById('weatherHud')
  const hudYear = document.getElementById('weatherYear')
  const hudState = document.getElementById('weatherState')
  const hudAuto = document.getElementById('weatherAuto')

  function renderHud() {
    const m = META[mode]
    if (hudYear) hudYear.textContent = transit.age.value > .5 ? '2126' : '2026'
    if (hudState) hudState.textContent = `${m.icon} ${m.label}`
    if (hudAuto) {
      hudAuto.textContent = autoCycle ? '자동순환 ON' : ''
      hudAuto.hidden = !autoCycle
    }
  }

  function setMode(next: WeatherMode) {
    mode = next
    autoTimer = 0
    renderHud()
  }

  function cycleMode() {
    const idx = (ORDER.indexOf(mode) + 1) % ORDER.length
    setMode(ORDER[idx])
  }

  function toggleAuto() {
    autoCycle = !autoCycle
    autoTimer = 0
    renderHud()
  }

  hud?.addEventListener('click', e => {
    if (e.shiftKey) toggleAuto()
    else cycleMode()
  })

  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !document.body.classList.contains('ready')) return
    if (e.code === 'KeyG') {
      e.preventDefault()
      if (e.shiftKey) toggleAuto()
      else cycleMode()
    }
  })

  ;(window as unknown as {
    __setWeather?: (m: WeatherMode) => void
    __toggleAutoWeather?: () => void
  }).__setWeather = setMode
  ;(window as unknown as {
    __toggleAutoWeather?: () => void
  }).__toggleAutoWeather = toggleAuto

  renderHud()

  const coolMist = new T.Color(.42, .48, .54)
  const rainMist = new T.Color(.24, .30, .37)
  const snowMist = new T.Color(.58, .69, .84)

  return {
    setMuted: (muted: boolean) => rainAudio.setMuted(muted),
    update: (dt: number, t: number) => {
      if (autoCycle) {
        autoTimer += dt
        if (autoTimer >= AUTO_INTERVAL) cycleMode()
      }
      const k = 1 - Math.exp(-dt * 2.4)
      w.overcast += ((mode === 'overcast' ? 1 : 0) - w.overcast) * k
      w.rain += ((mode === 'rain' ? 1 : 0) - w.rain) * k
      w.snow += ((mode === 'snow' ? 1 : 0) - w.snow) * k

      // Keep HUD year synced during 2026 <-> 2126 transition
      if (hudYear) hudYear.textContent = transit.age.value > .5 ? '2126' : '2026'

      // Lighting & Fog modulation (composes multiplicatively with timeOfDay)
      const nightFactor = getNightFactor()
      const dim = Math.min(1, w.overcast * .55 + w.rain * .72 + w.snow * .50)
      present.sun.intensity *= (1 - dim * (1 - nightFactor * .45))
      future.sun.intensity *= (1 - dim * .85 * (1 - nightFactor * .45))

      const fillAmt = (w.overcast * .65 + w.rain * .55 + w.snow * .95) * (1 - nightFactor * .68)
      hemiPresent.intensity = fillAmt
      hemiFuture.intensity = fillAmt * .88
      if (w.snow > .2) {
        hemiPresent.color.setHex(0xbcd6f5)
        hemiPresent.groundColor.setHex(0x6c7c90)
      } else {
        hemiPresent.color.setHex(0x98a8b8)
        hemiPresent.groundColor.setHex(0x424a52)
      }
      hemiFuture.color.copy(hemiPresent.color)
      hemiFuture.groundColor.copy(hemiPresent.groundColor)

      // Coordinate weather fog with illumination.ts onBeforeRender
      const weatherWeight = Math.min(1, w.overcast * .75 + w.rain * .82 + w.snow * .72)
      timeAtmosphere.weatherFogBlend = weatherWeight
      timeAtmosphere.weatherFogDensity = Math.max(
        w.overcast > .02 ? .0078 + w.overcast * .0068 : 0,
        w.rain > .02 ? .0078 + w.rain * .0075 : 0,
        w.snow > .02 ? .0078 + w.snow * .0062 : 0
      )
      if (weatherWeight > .01) {
        const total = w.overcast + w.rain + w.snow + 1e-5
        timeAtmosphere.weatherFogColor.r = (coolMist.r * w.overcast + rainMist.r * w.rain + snowMist.r * w.snow) / total
        timeAtmosphere.weatherFogColor.g = (coolMist.g * w.overcast + rainMist.g * w.rain + snowMist.g * w.snow) / total
        timeAtmosphere.weatherFogColor.b = (coolMist.b * w.overcast + rainMist.b * w.rain + snowMist.b * w.snow) / total
        // Keep night rain/mist dark and atmospheric
        const nightScale = T.MathUtils.lerp(1.0, 0.24, nightFactor)
        timeAtmosphere.weatherFogColor.multiplyScalar(nightScale)
      }

      // Wet pavement specular reflection in Rain mode (extra glossy at night for neon/streetlight reflections)
      const wetRough = T.MathUtils.lerp(.16, .11, nightFactor)
      const wetMetal = T.MathUtils.lerp(.34, .46, nightFactor)
      for (const item of wettable) {
        item.mat.roughness = T.MathUtils.lerp(item.baseR, wetRough, w.rain)
        item.mat.metalness = T.MathUtils.lerp(item.baseM, wetMetal, w.rain)
      }
      if (nightFactor > .2 && w.rain > .1) {
        present.scene.environmentIntensity = Math.min(.52, present.scene.environmentIntensity + w.rain * nightFactor * .18)
      }

      rainAudio.setLevel(w.rain)
      if (transit.age.value < 1) updatePresentParticles(dt, t, w.rain, w.snow)
      if (transit.age.value > 0) updateFutureParticles(dt, t, w.rain, w.snow)
    },
  }
}
