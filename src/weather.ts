import * as T from 'three'
import { transit } from './transit'
import { timeAtmosphere } from './illumination'

export type WeatherMode = 'clear' | 'overcast' | 'rain' | 'storm' | 'snow'

const ORDER: WeatherMode[] = ['clear', 'overcast', 'rain', 'storm', 'snow']
const META: Record<WeatherMode, { icon: string; label: string }> = {
  clear: { icon: '☀️', label: '맑음' },
  overcast: { icon: '☁️', label: '흐림' },
  rain: { icon: '🌧️', label: '비' },
  storm: { icon: '⛈️', label: '폭풍우' },
  snow: { icon: '❄️', label: '눈' },
}

// Check if an outdoor particle position is sheltered under a canopy, concourse, or viaduct deck
function isSheltered(x: number, y: number, z: number): boolean {
  if (Math.abs(z) < 54 && Math.abs(x) < 4.25 && y < 4.15) return true
  if (Math.abs(z) < 54 && Math.abs(x + 12.075) < 3.85 && y < 3.95) return true
  if (x > -14.2 && x < 6.8 && y < -2.0) return true
  if (x > -18.5 && x < 10.9 && z > -29.3 && z < -18.7 && y < -2.1) return true
  return false
}

function makeSnowTex() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 30)
  g.addColorStop(0, 'rgba(255,255,255,1.0)')
  g.addColorStop(.5, 'rgba(242,248,255,0.85)')
  g.addColorStop(1, 'rgba(225,240,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Build a crossed-quad snowflake geometry so InstancedMesh flakes are visible from any angle in WebGPU
function makeFlakeGeometry() {
  const geo = new T.BufferGeometry()
  const s = .078
  const positions = new Float32Array([
    // Quad 1 (XY)
    -s, -s, 0,  s, -s, 0,  s, s, 0,
    -s, -s, 0,  s, s, 0,  -s, s, 0,
    // Quad 2 (ZY)
    0, -s, -s,  0, -s, s,  0, s, s,
    0, -s, -s,  0, s, s,  0, s, -s,
  ])
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1,  0, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1,  0, 0, 1, 1, 0, 1,
  ])
  geo.setAttribute('position', new T.BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  return geo
}

// Generate a jagged forked 3D lightning bolt into a preallocated segment buffer
function buildLightningBolt(
  arr: Float32Array,
  maxSegs: number,
  originX: number,
  originZ: number
): number {
  let idx = 0
  const pushSeg = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
    if (idx >= maxSegs) return
    const b = idx * 6
    arr[b] = x0; arr[b + 1] = y0; arr[b + 2] = z0
    arr[b + 3] = x1; arr[b + 4] = y1; arr[b + 5] = z1
    idx++
  }

  let x = originX, y = 78, z = originZ
  const steps = 16
  for (let i = 0; i < steps; i++) {
    const nx = x + (Math.random() - .5) * 7.5
    const ny = y - (4.5 + Math.random() * 2.2)
    const nz = z + (Math.random() - .5) * 7.5
    pushSeg(x, y, z, nx, ny, nz)
    // Forked side branches
    if (i > 2 && i < steps - 3 && Math.random() < .42) {
      let bx = nx, by = ny, bz = nz
      const dirX = (Math.random() - .5) * 10
      const dirZ = (Math.random() - .5) * 10
      const bSteps = 3 + Math.floor(Math.random() * 4)
      for (let j = 0; j < bSteps; j++) {
        const bnx = bx + dirX * .45 + (Math.random() - .5) * 3.5
        const bny = by - (3.2 + Math.random() * 2.2)
        const bnz = bz + dirZ * .45 + (Math.random() - .5) * 3.5
        pushSeg(bx, by, bz, bnx, bny, bnz)
        bx = bnx; by = bny; bz = bnz
      }
    }
    x = nx; y = ny; z = nz
  }
  // Zero out unused segments
  for (let i = idx * 6; i < maxSegs * 6; i++) arr[i] = 9999
  return idx
}

class WeatherAudio {
  private ctx: AudioContext | null = null
  private rainGain: GainNode | null = null
  private windGain: GainNode | null = null
  private noiseBuf: AudioBuffer | null = null
  private muted = false

  private ensure() {
    if (this.ctx) return
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    const len = ctx.sampleRate * 3
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    // Pink-weighted noise for rain, wind & thunder synthesis
    let b0 = 0, b1 = 0, b2 = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      b0 = .997 * b0 + w * .029
      b1 = .985 * b1 + w * .032
      b2 = .950 * b2 + w * .048
      data[i] = (b0 + b1 + b2 + w * .12) * .35
    }
    this.noiseBuf = buf

    // Rain loop
    const rainSrc = ctx.createBufferSource()
    rainSrc.buffer = buf
    rainSrc.loop = true
    const rainFilter = ctx.createBiquadFilter()
    rainFilter.type = 'bandpass'
    rainFilter.frequency.value = 1150
    rainFilter.Q.value = .65
    const rainGain = ctx.createGain()
    rainGain.gain.value = 0
    rainSrc.connect(rainFilter).connect(rainGain).connect(ctx.destination)
    rainSrc.start()

    // Storm wind howl loop
    const windSrc = ctx.createBufferSource()
    windSrc.buffer = buf
    windSrc.loop = true
    const windFilter = ctx.createBiquadFilter()
    windFilter.type = 'lowpass'
    windFilter.frequency.value = 340
    windFilter.Q.value = 2.2
    const windGain = ctx.createGain()
    windGain.gain.value = 0
    windSrc.connect(windFilter).connect(windGain).connect(ctx.destination)
    windSrc.start()

    this.ctx = ctx
    this.rainGain = rainGain
    this.windGain = windGain
  }

  setLevels(rainLevel: number, stormLevel: number) {
    const active = rainLevel > .01 || stormLevel > .01
    if (active && !this.ctx && transit.running) this.ensure()
    if (!this.ctx || !this.rainGain || !this.windGain) return
    if (this.ctx.state === 'suspended' && active && !this.muted) void this.ctx.resume().catch(() => {})
    const rTarget = this.muted ? 0 : Math.min(1, rainLevel + stormLevel * 1.4) * .28
    const wTarget = this.muted ? 0 : stormLevel * .22
    this.rainGain.gain.setTargetAtTime(rTarget, this.ctx.currentTime, .25)
    this.windGain.gain.setTargetAtTime(wTarget, this.ctx.currentTime, .3)
  }

  playThunder(delaySec = .35) {
    if (this.muted) return
    if (!this.ctx && transit.running) this.ensure()
    if (!this.ctx || !this.noiseBuf) return
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
    const now = this.ctx.currentTime + delaySec
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuf
    src.loop = true
    const lp = this.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(240, now)
    lp.frequency.exponentialRampToValueAtTime(52, now + 2.8)
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(.55, now + .06)
    gain.gain.exponentialRampToValueAtTime(.18, now + .55)
    gain.gain.exponentialRampToValueAtTime(.001, now + 3.2)
    src.connect(lp).connect(gain).connect(this.ctx.destination)
    src.start(now)
    src.stop(now + 3.3)
  }

  setMuted(m: boolean) {
    this.muted = m
    if (this.rainGain && this.windGain && this.ctx) {
      if (m) {
        this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, .08)
        this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, .08)
      }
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
  const w = { overcast: 0, rain: 0, storm: 0, snow: 0 }

  // Hemisphere fill lights for overcast / rainy / stormy / snowy ambience
  const hemiPresent = new T.HemisphereLight(0xb8c8d8, 0x444c54, 0)
  const hemiFuture = new T.HemisphereLight(0xb8c8d8, 0x444c54, 0)
  present.scene.add(hemiPresent)
  future.scene.add(hemiFuture)

  // Dedicated Lightning Flash DirectionalLights (electric blue-white)
  const flashPresent = new T.DirectionalLight(0xd8eeff, 0)
  flashPresent.position.set(40, 85, -35)
  const flashFuture = new T.DirectionalLight(0xd8eeff, 0)
  flashFuture.position.set(40, 85, -35)
  present.scene.add(flashPresent)
  future.scene.add(flashFuture)

  // Lightning strike state
  let nextBoltTimer = 2.0
  let flashTime = -1
  let flashDuration = .45
  let flashIntensity = 0

  // Collect 1F road/sidewalk materials for wet-pavement roughness modulation in Rain / Storm mode
  const wettable: { mat: T.MeshStandardMaterial; baseR: number; baseM: number }[] = []
  present.scene.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return
    const m = o.material
    if (m.roughness >= .78 && m.roughness <= .90 && o.position.y <= -10.8 && o.position.y >= -11.4) {
      if (!wettable.some(x => x.mat === m)) wettable.push({ mat: m, baseR: m.roughness, baseM: m.metalness })
    }
  })

  const snowTex = makeSnowTex()
  const flakeGeo = makeFlakeGeometry()

  // Build Rain streaks (LineSegments) & Ripples (InstancedMesh) & WebGPU Snowflakes (InstancedMesh) & Lightning Bolts
  function makeLayer(targetScene: T.Scene, isFuture: boolean) {
    const group = new T.Group()
    targetScene.add(group)

    // 1. Rain streaks (2,800 outdoor lines — heavier & wind-slanted in storm mode)
    const RAIN_COUNT = 2800
    const rainPos = new Float32Array(RAIN_COUNT * 6)
    const rainMeta = new Float32Array(RAIN_COUNT * 4) // x, y, z, speed
    for (let i = 0; i < RAIN_COUNT; i++) {
      rainMeta[i * 4] = (Math.random() - .5) * 58
      rainMeta[i * 4 + 1] = -11 + Math.random() * 24
      rainMeta[i * 4 + 2] = (Math.random() - .5) * 58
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

    // 2. Raindrop Ripples on 1F road / 2126 floodwater (90 expanding rings)
    const RIPPLE_COUNT = 90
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

    // 3. WebGPU-safe 3D Snowflakes (2,400 InstancedMesh crossed-quad flakes, clearly visible at world scale!)
    const SNOW_COUNT = 2400
    const snowMeta = new Float32Array(SNOW_COUNT * 5) // x, y, z, phase, scale
    for (let i = 0; i < SNOW_COUNT; i++) {
      snowMeta[i * 5] = (Math.random() - .5) * 42
      snowMeta[i * 5 + 1] = -11 + Math.random() * 22
      snowMeta[i * 5 + 2] = (Math.random() - .5) * 42
      snowMeta[i * 5 + 3] = Math.random() * Math.PI * 2
      snowMeta[i * 5 + 4] = .75 + Math.random() * 1.15
    }
    const snowMat = new T.MeshBasicMaterial({
      map: snowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: T.DoubleSide,
      alphaTest: .05,
    })
    const snowMesh = new T.InstancedMesh(flakeGeo, snowMat, SNOW_COUNT)
    snowMesh.frustumCulled = false
    snowMesh.visible = false
    group.add(snowMesh)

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

    // 5. 3D Forked Lightning Bolt (LineSegments + glowing core)
    const MAX_BOLT_SEGS = 96
    const boltPos = new Float32Array(MAX_BOLT_SEGS * 6)
    boltPos.fill(9999)
    const boltGeo = new T.BufferGeometry()
    boltGeo.setAttribute('position', new T.BufferAttribute(boltPos, 3))
    const boltMat = new T.LineBasicMaterial({
      color: 0xeaf6ff, transparent: true, opacity: 0, depthWrite: false, fog: false,
    })
    const boltLines = new T.LineSegments(boltGeo, boltMat)
    boltLines.frustumCulled = false
    boltLines.visible = false
    group.add(boltLines)

    const dummy = new T.Object3D()
    return {
      spawnBolt: (ox: number, oz: number) => {
        buildLightningBolt(boltPos, MAX_BOLT_SEGS, ox, oz)
        boltGeo.attributes.position.needsUpdate = true
      },
      update: (dt: number, t: number, rainAmt: number, stormAmt: number, snowAmt: number, boltGlow: number) => {
        const cx = camera.position.x
        const cy = camera.position.y
        const cz = camera.position.z

        // Update Rain + Storm Rain
        const wetRain = Math.min(1, rainAmt + stormAmt)
        rainLines.visible = wetRain > .01
        ripples.visible = wetRain > .01
        if (rainLines.visible) {
          rainMat.opacity = Math.min(.72, rainAmt * .46 + stormAmt * .68)
          const speedMul = 1 + stormAmt * .75
          const slantX = .12 + stormAmt * .42 + Math.sin(t * 2.1) * stormAmt * .14
          const slantZ = .08 + stormAmt * .24
          const lenY = .78 + stormAmt * .45
          const arr = rainGeo.attributes.position.array as Float32Array
          for (let i = 0; i < RAIN_COUNT; i++) {
            let rx = rainMeta[i * 4] - slantX * dt * 6 * stormAmt
            let ry = rainMeta[i * 4 + 1] - rainMeta[i * 4 + 3] * speedMul * dt
            let rz = rainMeta[i * 4 + 2] - slantZ * dt * 6 * stormAmt
            if (ry < -11.1) {
              ry = Math.max(10, cy + 12) + Math.random() * 6
              rx = cx + (Math.random() - .5) * 54
              rz = cz + (Math.random() - .5) * 54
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
              arr[base + 3] = rx - slantX
              arr[base + 4] = ry + lenY
              arr[base + 5] = rz - slantZ
            }
          }
          rainGeo.attributes.position.needsUpdate = true

          // Update Ripples
          ringMat.opacity = Math.min(.62, rainAmt * .42 + stormAmt * .58)
          const ripY = isFuture ? -9.92 : -11.11
          for (let i = 0; i < RIPPLE_COUNT; i++) {
            const r = ripMeta[i]
            r.age += dt * (1.45 + stormAmt * .85)
            if (r.age >= 1) {
              r.age = 0
              r.x = cx + (Math.random() - .5) * 32
              r.z = cz + (Math.random() - .5) * 38
            }
            const sc = .35 + r.age * (2.4 + stormAmt * .9)
            dummy.position.set(r.x, ripY, r.z)
            dummy.rotation.set(0, 0, 0)
            dummy.scale.set(sc, 1, sc)
            dummy.updateMatrix()
            ripples.setMatrixAt(i, dummy.matrix)
          }
          ripples.instanceMatrix.needsUpdate = true
        }

        // Update WebGPU InstancedMesh Snowflakes
        snowMesh.visible = snowAmt > .01
        snowCaps.visible = snowAmt > .02
        if (snowMesh.visible) {
          snowMat.opacity = snowAmt * .94
          snowCapMat.opacity = snowAmt * .88
          for (let i = 0; i < SNOW_COUNT; i++) {
            const bi = i * 5
            const ph = snowMeta[bi + 3]
            const sc = snowMeta[bi + 4]
            let sx = snowMeta[bi] + Math.sin(t * 1.05 + ph) * .92 * dt
            let sy = snowMeta[bi + 1] - (1.35 + (ph % .75)) * dt
            let sz = snowMeta[bi + 2] + Math.cos(t * .82 + ph) * .68 * dt
            if (sy < -11.1 || Math.abs(sx - cx) > 26 || Math.abs(sz - cz) > 26) {
              sy = Math.max(8, cy + 12) + Math.random() * 8
              sx = cx + (Math.random() - .5) * 42
              sz = cz + (Math.random() - .5) * 42
            }
            snowMeta[bi] = sx
            snowMeta[bi + 1] = sy
            snowMeta[bi + 2] = sz
            if (isSheltered(sx, sy, sz)) {
              dummy.position.set(9999, 9999, 9999)
              dummy.scale.set(0, 0, 0)
            } else {
              dummy.position.set(sx, sy, sz)
              dummy.rotation.set(t * .8 + ph, t * 1.1 + ph, ph)
              dummy.scale.set(sc, sc, sc)
            }
            dummy.updateMatrix()
            snowMesh.setMatrixAt(i, dummy.matrix)
          }
          snowMesh.instanceMatrix.needsUpdate = true
        }

        // Update 3D Lightning Bolt
        boltLines.visible = boltGlow > .02
        if (boltLines.visible) {
          boltMat.opacity = Math.min(1, boltGlow * 1.35)
        }
      },
    }
  }

  const presentLayer = makeLayer(present.scene, false)
  const futureLayer = makeLayer(future.scene, true)
  const weatherAudio = new WeatherAudio()

  function triggerLightning(forceAhead = false) {
    const cx = camera.position.x
    const cz = camera.position.z
    let ox: number, oz: number
    if (forceAhead) {
      // Spawn bolt right in the forward sky corridor for dramatic visibility
      const fwd = new T.Vector3(0, 0, -1).applyQuaternion(camera.quaternion)
      ox = cx + fwd.x * 46 + (Math.random() - .5) * 16
      oz = cz + fwd.z * 46 + (Math.random() - .5) * 16
    } else {
      const ang = Math.random() * Math.PI * 2
      const dist = 36 + Math.random() * 34
      ox = cx + Math.cos(ang) * dist
      oz = cz + Math.sin(ang) * dist
    }
    presentLayer.spawnBolt(ox, oz)
    futureLayer.spawnBolt(ox, oz)
    flashPresent.position.set(ox, 85, oz)
    flashFuture.position.set(ox, 85, oz)
    flashTime = 0
    flashDuration = .48 + Math.random() * .22
    weatherAudio.playThunder(.25 + Math.random() * .65)
  }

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
    if (next === 'storm') nextBoltTimer = .8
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
    __triggerLightning?: () => void
  }).__setWeather = setMode
  ;(window as unknown as {
    __toggleAutoWeather?: () => void
  }).__toggleAutoWeather = toggleAuto
  ;(window as unknown as {
    __triggerLightning?: () => void
  }).__triggerLightning = () => triggerLightning(true)

  renderHud()

  const coolMist = new T.Color(.42, .48, .54)
  const rainMist = new T.Color(.24, .30, .37)
  const stormMist = new T.Color(.12, .16, .24)
  const snowMist = new T.Color(.58, .69, .84)
  const flashMist = new T.Color(.72, .84, 1.0)

  return {
    setMuted: (muted: boolean) => weatherAudio.setMuted(muted),
    update: (dt: number, t: number) => {
      if (autoCycle) {
        autoTimer += dt
        if (autoTimer >= AUTO_INTERVAL) cycleMode()
      }
      const k = 1 - Math.exp(-dt * 2.4)
      w.overcast += ((mode === 'overcast' ? 1 : 0) - w.overcast) * k
      w.rain += ((mode === 'rain' ? 1 : 0) - w.rain) * k
      w.storm += ((mode === 'storm' ? 1 : 0) - w.storm) * k
      w.snow += ((mode === 'snow' ? 1 : 0) - w.snow) * k

      // Keep HUD year synced during 2026 <-> 2126 transition
      if (hudYear) hudYear.textContent = transit.age.value > .5 ? '2126' : '2026'

      // Lightning bolt scheduling & double-flicker envelope during Storm mode
      if (w.storm > .35) {
        nextBoltTimer -= dt
        if (nextBoltTimer <= 0) {
          triggerLightning(false)
          nextBoltTimer = 3.5 + Math.random() * 5.0
        }
      }
      flashIntensity = 0
      if (flashTime >= 0) {
        flashTime += dt
        const p = flashTime / flashDuration
        if (p >= 1) {
          flashTime = -1
        } else {
          // Sharp primary strike + secondary flicker peak
          const peak1 = Math.exp(-Math.pow((p - .08) / .08, 2))
          const peak2 = Math.exp(-Math.pow((p - .34) / .11, 2)) * .78
          flashIntensity = Math.min(1, peak1 + peak2)
        }
      }
      flashPresent.intensity = flashIntensity * 14.5
      flashFuture.intensity = flashIntensity * 14.5

      // Lighting & Fog modulation (composes multiplicatively with timeOfDay)
      const nightFactor = getNightFactor()
      const dim = Math.min(1, w.overcast * .55 + w.rain * .72 + w.storm * .88 + w.snow * .48)
      present.sun.intensity *= (1 - dim * (1 - nightFactor * .45))
      future.sun.intensity *= (1 - dim * .85 * (1 - nightFactor * .45))

      const fillAmt = (w.overcast * .65 + w.rain * .55 + w.storm * .38 + w.snow * .95) * (1 - nightFactor * .68)
      hemiPresent.intensity = fillAmt + flashIntensity * 3.8
      hemiFuture.intensity = fillAmt * .88 + flashIntensity * 3.8
      if (flashIntensity > .05) {
        hemiPresent.color.setHex(0xd6ecff)
        hemiPresent.groundColor.setHex(0x647892)
      } else if (w.snow > .2) {
        hemiPresent.color.setHex(0xbcd6f5)
        hemiPresent.groundColor.setHex(0x6c7c90)
      } else if (w.storm > .2) {
        hemiPresent.color.setHex(0x5a6c84)
        hemiPresent.groundColor.setHex(0x242c36)
      } else {
        hemiPresent.color.setHex(0x98a8b8)
        hemiPresent.groundColor.setHex(0x424a52)
      }
      hemiFuture.color.copy(hemiPresent.color)
      hemiFuture.groundColor.copy(hemiPresent.groundColor)

      // Coordinate weather fog with illumination.ts onBeforeRender
      const weatherWeight = Math.min(1, w.overcast * .75 + w.rain * .82 + w.storm * .92 + w.snow * .72)
      timeAtmosphere.weatherFogBlend = weatherWeight
      timeAtmosphere.weatherFogDensity = Math.max(
        w.overcast > .02 ? .0078 + w.overcast * .0068 : 0,
        w.rain > .02 ? .0078 + w.rain * .0075 : 0,
        w.storm > .02 ? .0095 + w.storm * .0098 : 0,
        w.snow > .02 ? .0078 + w.snow * .0062 : 0
      )
      if (weatherWeight > .01) {
        const total = w.overcast + w.rain + w.storm + w.snow + 1e-5
        timeAtmosphere.weatherFogColor.r = (coolMist.r * w.overcast + rainMist.r * w.rain + stormMist.r * w.storm + snowMist.r * w.snow) / total
        timeAtmosphere.weatherFogColor.g = (coolMist.g * w.overcast + rainMist.g * w.rain + stormMist.g * w.storm + snowMist.g * w.snow) / total
        timeAtmosphere.weatherFogColor.b = (coolMist.b * w.overcast + rainMist.b * w.rain + stormMist.b * w.storm + snowMist.b * w.snow) / total
        const nightScale = T.MathUtils.lerp(1.0, 0.24, nightFactor)
        timeAtmosphere.weatherFogColor.multiplyScalar(nightScale)
        if (flashIntensity > .02) {
          timeAtmosphere.weatherFogColor.lerp(flashMist, flashIntensity * .75)
        }
      }

      // Wet pavement specular reflection in Rain & Storm modes
      const wetAmt = Math.min(1, w.rain + w.storm)
      const wetRough = T.MathUtils.lerp(.15, .10, Math.max(nightFactor, w.storm * .8))
      const wetMetal = T.MathUtils.lerp(.36, .48, Math.max(nightFactor, w.storm * .8))
      for (const item of wettable) {
        item.mat.roughness = T.MathUtils.lerp(item.baseR, wetRough, wetAmt)
        item.mat.metalness = T.MathUtils.lerp(item.baseM, wetMetal, wetAmt)
      }
      if ((nightFactor > .2 || w.storm > .2) && wetAmt > .1) {
        present.scene.environmentIntensity = Math.min(.55, present.scene.environmentIntensity + wetAmt * .16)
      }

      weatherAudio.setLevels(w.rain, w.storm)
      if (transit.age.value < 1) presentLayer.update(dt, t, w.rain, w.storm, w.snow, flashIntensity)
      if (transit.age.value > 0) futureLayer.update(dt, t, w.rain, w.storm, w.snow, flashIntensity)
    },
  }
}
