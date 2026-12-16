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

// Soft radial snowflake texture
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

// Realistic motion-blurred tapered raindrop streak texture (bright droplet head at bottom, soft feathered tail upward)
function makeRainStreakTex() {
  const c = document.createElement('canvas')
  c.width = 16
  c.height = 128
  const ctx = c.getContext('2d')!
  const vGrad = ctx.createLinearGradient(0, 0, 0, 128)
  vGrad.addColorStop(0.0, 'rgba(205,228,248,0.0)')
  vGrad.addColorStop(0.35, 'rgba(218,236,252,0.32)')
  vGrad.addColorStop(0.82, 'rgba(236,246,255,0.78)')
  vGrad.addColorStop(0.95, 'rgba(255,255,255,0.95)')
  vGrad.addColorStop(1.0, 'rgba(220,238,255,0.0)')
  ctx.fillStyle = vGrad
  ctx.fillRect(0, 0, 16, 128)
  // Soft horizontal feathering so edges are never harsh
  ctx.globalCompositeOperation = 'destination-in'
  const hGrad = ctx.createLinearGradient(0, 0, 16, 0)
  hGrad.addColorStop(0.0, 'rgba(255,255,255,0)')
  hGrad.addColorStop(0.32, 'rgba(255,255,255,0.85)')
  hGrad.addColorStop(0.5, 'rgba(255,255,255,1)')
  hGrad.addColorStop(0.68, 'rgba(255,255,255,0.85)')
  hGrad.addColorStop(1.0, 'rgba(255,255,255,0)')
  ctx.fillStyle = hGrad
  ctx.fillRect(0, 0, 16, 128)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Delicate concentric water ripple texture (thin soft double-ring, no thick cartoon donut!)
function makeRippleTex() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0.0, 'rgba(225,240,255,0.0)')
  g.addColorStop(0.46, 'rgba(225,240,255,0.0)')
  g.addColorStop(0.52, 'rgba(225,240,255,0.22)')
  g.addColorStop(0.57, 'rgba(225,240,255,0.0)')
  g.addColorStop(0.76, 'rgba(235,245,255,0.0)')
  g.addColorStop(0.84, 'rgba(240,248,255,0.52)')
  g.addColorStop(0.89, 'rgba(240,248,255,0.22)')
  g.addColorStop(0.95, 'rgba(230,242,255,0.0)')
  g.addColorStop(1.0, 'rgba(230,242,255,0.0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Organic wet puddle alpha mask for 1F asphalt & sidewalk puddles
function makePuddleTex() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60)
  g.addColorStop(0.0, 'rgba(180,205,228,0.85)')
  g.addColorStop(0.55, 'rgba(155,180,205,0.62)')
  g.addColorStop(0.82, 'rgba(130,155,180,0.18)')
  g.addColorStop(1.0, 'rgba(120,145,170,0.0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Soft rain-splash micro-spray texture
function makeSplashTex() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(32, 48, 2, 32, 36, 28)
  g.addColorStop(0, 'rgba(245,252,255,0.85)')
  g.addColorStop(0.45, 'rgba(215,234,250,0.35)')
  g.addColorStop(1, 'rgba(200,225,245,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

// Crossed-quad geometry for WebGPU InstancedMesh snowflakes & rain streaks
function makeCrossedQuadGeometry(halfW: number, halfH: number) {
  const geo = new T.BufferGeometry()
  const positions = new Float32Array([
    -halfW, -halfH, 0,  halfW, -halfH, 0,  halfW, halfH, 0,
    -halfW, -halfH, 0,  halfW, halfH, 0,  -halfW, halfH, 0,
    0, -halfH, -halfW,  0, -halfH, halfW,  0, halfH, halfW,
    0, -halfH, -halfW,  0, halfH, halfW,  0, halfH, -halfW,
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
    let b0 = 0, b1 = 0, b2 = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      b0 = .997 * b0 + w * .029
      b1 = .985 * b1 + w * .032
      b2 = .950 * b2 + w * .048
      data[i] = (b0 + b1 + b2 + w * .12) * .35
    }
    this.noiseBuf = buf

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
    if (this.rainGain && this.windGain && this.ctx && m) {
      this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, .08)
      this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, .08)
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

  const w = { overcast: 0, rain: 0, storm: 0, snow: 0 }

  const hemiPresent = new T.HemisphereLight(0xb8c8d8, 0x444c54, 0)
  const hemiFuture = new T.HemisphereLight(0xb8c8d8, 0x444c54, 0)
  present.scene.add(hemiPresent)
  future.scene.add(hemiFuture)

  const flashPresent = new T.DirectionalLight(0xd8eeff, 0)
  flashPresent.position.set(40, 85, -35)
  const flashFuture = new T.DirectionalLight(0xd8eeff, 0)
  flashFuture.position.set(40, 85, -35)
  present.scene.add(flashPresent)
  future.scene.add(flashFuture)

  let nextBoltTimer = 2.0
  let flashTime = -1
  let flashDuration = .45
  let flashIntensity = 0

  const wettable: { mat: T.MeshStandardMaterial; baseR: number; baseM: number }[] = []
  present.scene.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return
    const m = o.material
    if (m.roughness >= .78 && m.roughness <= .90 && o.position.y <= -10.8 && o.position.y >= -11.4) {
      if (!wettable.some(x => x.mat === m)) wettable.push({ mat: m, baseR: m.roughness, baseM: m.metalness })
    }
  })

  const snowTex = makeSnowTex()
  const rainStreakTex = makeRainStreakTex()
  const rippleTex = makeRippleTex()
  const puddleTex = makePuddleTex()
  const splashTex = makeSplashTex()

  const flakeGeo = makeCrossedQuadGeometry(.078, .078)
  const rainDropGeo = makeCrossedQuadGeometry(.014, .46)
  const rippleGeo = new T.PlaneGeometry(1, 1)
  rippleGeo.rotateX(-Math.PI / 2)
  const splashGeo = makeCrossedQuadGeometry(.075, .065)
  const puddleGeo = new T.PlaneGeometry(1, 1)
  puddleGeo.rotateX(-Math.PI / 2)

  function makeLayer(targetScene: T.Scene, isFuture: boolean) {
    const group = new T.Group()
    targetScene.add(group)

    // 1. Realistic 3D Tapered Raindrop Streaks (3,200 soft-gradient crossed-quad droplets)
    const RAIN_COUNT = 3200
    const rainMeta = new Float32Array(RAIN_COUNT * 5) // x, y, z, speed, scale
    for (let i = 0; i < RAIN_COUNT; i++) {
      rainMeta[i * 5] = (Math.random() - .5) * 48
      rainMeta[i * 5 + 1] = -11 + Math.random() * 25
      rainMeta[i * 5 + 2] = (Math.random() - .5) * 48
      rainMeta[i * 5 + 3] = 16 + Math.random() * 9
      rainMeta[i * 5 + 4] = .70 + Math.random() * .75
    }
    const rainMat = new T.MeshBasicMaterial({
      map: rainStreakTex,
      color: 0xd8ecff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    })
    const rainMesh = new T.InstancedMesh(rainDropGeo, rainMat, RAIN_COUNT)
    rainMesh.frustumCulled = false
    rainMesh.visible = false
    group.add(rainMesh)

    // 2. Delicate Realistic Water Ripples (160 small soft concentric ripples with per-instance fade!)
    const RIPPLE_COUNT = 160
    const ripMat = new T.MeshBasicMaterial({
      map: rippleTex,
      color: 0xd8eeff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const ripples = new T.InstancedMesh(rippleGeo, ripMat, RIPPLE_COUNT)
    ripples.frustumCulled = false
    ripples.visible = false
    const ripMeta = Array.from({ length: RIPPLE_COUNT }, () => ({
      x: (Math.random() - .5) * 32,
      z: (Math.random() - .5) * 52,
      age: Math.random(),
      maxScale: .18 + Math.random() * .20, // realistic 18cm~38cm diameter (no giant cartoon donuts!)
    }))
    group.add(ripples)

    // 3. Rain Impact Micro-Splashes (140 tiny upward water spray puffs on road/sidewalk)
    const SPLASH_COUNT = 140
    const splashMat = new T.MeshBasicMaterial({
      map: splashTex,
      color: 0xe4f2ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    })
    const splashes = new T.InstancedMesh(splashGeo, splashMat, SPLASH_COUNT)
    splashes.frustumCulled = false
    splashes.visible = false
    const splashMeta = Array.from({ length: SPLASH_COUNT }, () => ({
      x: (Math.random() - .5) * 30,
      z: (Math.random() - .5) * 48,
      age: Math.random(),
    }))
    group.add(splashes)

    // 4. Shimmering Rain Puddles on 1F Achasan-ro road & open sidewalks (present 2026 only)
    const puddles = new T.Group()
    puddles.visible = false
    const puddleMat = new T.MeshStandardMaterial({
      map: puddleTex,
      alphaMap: puddleTex,
      color: 0x3b4e62,
      roughness: .04,
      metalness: .55,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    if (!isFuture) {
      const puddleCoords: [number, number, number, number][] = [
        [10.2, -16.5, 3.6, 5.2], [11.8, -6.2, 2.8, 4.4], [10.8, 6.8, 3.2, 5.0],
        [12.2, 16.5, 2.6, 4.2], [-18.2, -20.5, 3.4, 5.4], [-19.4, -7.5, 3.0, 4.6],
        [-18.8, 8.2, 3.5, 5.2], [-17.5, 19.0, 2.8, 4.4], [3.5, 16.0, 4.2, 6.0],
        [-9.5, 14.5, 3.8, 5.5], [2.8, -28.0, 4.0, 5.8], [-8.8, -32.0, 3.6, 5.2],
      ]
      for (const [px, pz, sx, sz] of puddleCoords) {
        const pm = new T.Mesh(puddleGeo, puddleMat)
        pm.position.set(px, -11.105, pz)
        pm.scale.set(sx, 1, sz)
        pm.rotation.y = (px * 1.7 + pz * .9) % Math.PI
        puddles.add(pm)
      }
    }
    group.add(puddles)

    // 5. WebGPU-safe 3D Snowflakes (2,400 InstancedMesh crossed-quad flakes)
    const SNOW_COUNT = 2400
    const snowMeta = new Float32Array(SNOW_COUNT * 5)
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

    // 6. Snow accumulation caps on 1F planters, sidewalk edges & viaduct curbs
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

    // 7. 3D Forked Lightning Bolt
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
    const tmpCol = new T.Color()
    return {
      spawnBolt: (ox: number, oz: number) => {
        buildLightningBolt(boltPos, MAX_BOLT_SEGS, ox, oz)
        boltGeo.attributes.position.needsUpdate = true
      },
      update: (dt: number, t: number, rainAmt: number, stormAmt: number, snowAmt: number, boltGlow: number) => {
        const cx = camera.position.x
        const cy = camera.position.y
        const cz = camera.position.z

        // Update 3D Tapered Rain Streaks, Soft Ripples, Micro-Splashes & Puddles
        const wetRain = Math.min(1, rainAmt + stormAmt)
        rainMesh.visible = wetRain > .01
        ripples.visible = wetRain > .01
        splashes.visible = wetRain > .01
        puddles.visible = !isFuture && wetRain > .02
        if (rainMesh.visible) {
          rainMat.opacity = Math.min(.52, rainAmt * .32 + stormAmt * .48)
          puddleMat.opacity = wetRain * .58
          const speedMul = 1 + stormAmt * .72
          const windX = .08 + stormAmt * .32 + Math.sin(t * 2.0) * stormAmt * .10
          const windZ = .05 + stormAmt * .18
          const tiltZ = Math.atan2(windX, 1.0)
          const tiltX = -Math.atan2(windZ, 1.0)
          const lenScale = 1 + stormAmt * .55

          for (let i = 0; i < RAIN_COUNT; i++) {
            const bi = i * 5
            let rx = rainMeta[bi] - windX * dt * 10
            let ry = rainMeta[bi + 1] - rainMeta[bi + 3] * speedMul * dt
            let rz = rainMeta[bi + 2] - windZ * dt * 10
            const sc = rainMeta[bi + 4]
            if (ry < -11.1 || Math.abs(rx - cx) > 26 || Math.abs(rz - cz) > 26) {
              ry = Math.max(9, cy + 11) + Math.random() * 8
              rx = cx + (Math.random() - .5) * 44
              rz = cz + (Math.random() - .5) * 44
            }
            rainMeta[bi] = rx
            rainMeta[bi + 1] = ry
            rainMeta[bi + 2] = rz
            if (isSheltered(rx, ry, rz)) {
              dummy.position.set(9999, 9999, 9999)
              dummy.scale.set(0, 0, 0)
            } else {
              dummy.position.set(rx, ry, rz)
              dummy.rotation.set(tiltX, 0, tiltZ)
              dummy.scale.set(sc * (1 + stormAmt * .25), sc * lenScale, sc * (1 + stormAmt * .25))
            }
            dummy.updateMatrix()
            rainMesh.setMatrixAt(i, dummy.matrix)
          }
          rainMesh.instanceMatrix.needsUpdate = true

          // Update Delicate Soft Water Ripples (fading cleanly to 0 at end of life via instance color!)
          ripMat.opacity = Math.min(.42, rainAmt * .28 + stormAmt * .38)
          const ripY = isFuture ? -9.915 : -11.095
          for (let i = 0; i < RIPPLE_COUNT; i++) {
            const r = ripMeta[i]
            r.age += dt * (1.85 + stormAmt * .95)
            if (r.age >= 1) {
              r.age = 0
              // Spawn on open outdoor ground/sidewalks (avoid inside buildings x > 14.5 or x < -22.5)
              const rx = Math.max(-22.2, Math.min(14.2, cx + (Math.random() - .5) * 32))
              const rz = cz + (Math.random() - .5) * 38
              r.x = rx
              r.z = rz
            }
            if (isSheltered(r.x, ripY + .2, r.z)) {
              dummy.position.set(9999, 9999, 9999)
              dummy.scale.set(0, 0, 0)
            } else {
              // Smooth ease-out expansion & smooth fade-in/fade-out brightness (AdditiveBlending -> black = invisible!)
              const ease = 1 - Math.pow(1 - r.age, 2)
              const sc = .06 + ease * r.maxScale
              const fade = Math.sin(r.age * Math.PI) * (1 - r.age * .35)
              dummy.position.set(r.x, ripY, r.z)
              dummy.rotation.set(0, 0, 0)
              dummy.scale.set(sc, 1, sc)
              tmpCol.setRGB(fade, fade, fade)
              ripples.setColorAt(i, tmpCol)
            }
            dummy.updateMatrix()
            ripples.setMatrixAt(i, dummy.matrix)
          }
          ripples.instanceMatrix.needsUpdate = true
          if (ripples.instanceColor) ripples.instanceColor.needsUpdate = true

          // Update Rain Impact Micro-Splashes
          splashMat.opacity = Math.min(.45, rainAmt * .28 + stormAmt * .42)
          for (let i = 0; i < SPLASH_COUNT; i++) {
            const sp = splashMeta[i]
            sp.age += dt * (3.6 + stormAmt * 1.4)
            if (sp.age >= 1) {
              sp.age = 0
              sp.x = Math.max(-22.2, Math.min(14.2, cx + (Math.random() - .5) * 28))
              sp.z = cz + (Math.random() - .5) * 34
            }
            if (isSheltered(sp.x, ripY + .2, sp.z)) {
              dummy.position.set(9999, 9999, 9999)
              dummy.scale.set(0, 0, 0)
            } else {
              const arc = Math.sin(sp.age * Math.PI)
              dummy.position.set(sp.x, ripY + .03 + arc * .09, sp.z)
              dummy.rotation.set(0, sp.x * 3.1, 0)
              dummy.scale.set(.7 + sp.age * .9, .5 + arc * 1.1, .7 + sp.age * .9)
              tmpCol.setRGB(arc, arc, arc)
              splashes.setColorAt(i, tmpCol)
            }
            dummy.updateMatrix()
            splashes.setMatrixAt(i, dummy.matrix)
          }
          splashes.instanceMatrix.needsUpdate = true
          if (splashes.instanceColor) splashes.instanceColor.needsUpdate = true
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

  const hud = document.getElementById('weatherHud')
  const hudYear = document.getElementById('weatherYear')
  const hudState = document.getElementById('weatherState')
  const hudAuto = document.getElementById('weatherAuto')

  function renderHud() {
    const m = META[mode]
    if (hudYear) hudYear.textContent = (!transit.cross2000To2026 && transit.age.value > .5) ? '2126' : String(transit.era)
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

      if (hudYear) hudYear.textContent = (!transit.cross2000To2026 && transit.age.value > .5) ? '2126' : String(transit.era)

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
          const peak1 = Math.exp(-Math.pow((p - .08) / .08, 2))
          const peak2 = Math.exp(-Math.pow((p - .34) / .11, 2)) * .78
          flashIntensity = Math.min(1, peak1 + peak2)
        }
      }
      flashPresent.intensity = flashIntensity * 14.5
      flashFuture.intensity = flashIntensity * 14.5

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
