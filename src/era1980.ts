import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, RepeatWrapping, TorusGeometry } from 'three'
import { addSeamlessPanoramaRing } from './panorama'
import { box, label, paint, rod } from './parts'
import { suspendName } from './stationSigns'
import { buildVintage1980Train } from './train'
import { bindEraTexture } from './eraAssets'

const ko = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'

// Authentic 1980 Seoul Subway Line 2 backlit enamel station nameplate (mounted via real suspendName casing!)
function make1980EnamelPlate() {
  const mat = label(1840, 572, c => {
    c.fillStyle = '#edece2'
    c.fillRect(0, 0, 1840, 572)
    const g = c.createLinearGradient(0, 0, 0, 572)
    g.addColorStop(0, 'rgba(55,60,55,0.16)')
    g.addColorStop(.12, 'rgba(0,0,0,0)')
    g.addColorStop(.86, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(45,48,44,0.20)')
    c.fillStyle = g
    c.fillRect(0, 0, 1840, 572)
    c.fillStyle = '#00723b'
    c.fillRect(0, 396, 1840, 48)
    c.strokeStyle = '#222824'
    c.lineWidth = 10
    c.strokeRect(14, 14, 1812, 544)
    c.fillStyle = '#181c1a'
    c.textAlign = 'center'
    c.font = '900 205px ' + ko
    c.fillText('성   수', 920, 260)
    c.fillStyle = '#2e3632'
    c.font = '700 62px Arial,sans-serif'
    c.fillText('SEONGSU', 920, 350)
    c.fillStyle = '#28302c'
    c.font = '800 58px ' + ko
    c.fillText('← 뚝 섬', 260, 520)
    c.fillText('건대입구 →', 1560, 520)
    c.font = '700 40px ' + ko
    c.fillStyle = '#3a4640'
    c.fillText('서울지하철 2호선', 920, 518)
  }, .85)
  mat.userData.finish = 'enamel'
  return mat
}

// High-detail PBR 1980s Korean weathered red-brick & divided-pane workshop facade texture
function make1980BrickFacade() {
  const mat = label(512, 512, c => {
    c.fillStyle = '#8b4636'
    c.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 32; row++) {
      const y = row * 16
      const off = (row % 2) * 20
      c.fillStyle = '#6c6860'
      c.fillRect(0, y, 512, 2)
      for (let col = -1; col < 14; col++) {
        const x = col * 40 + off
        const shade = ((row * 7 + col * 13) & 7) * 4 - 14
        c.fillStyle = `rgb(${138 + shade},${68 + Math.floor(shade * .5)},${52 + Math.floor(shade * .4)})`
        c.fillRect(x + 2, y + 2, 37, 13)
      }
    }
    c.fillStyle = '#8c8a82'
    c.fillRect(0, 244, 512, 22)
    c.fillRect(0, 0, 512, 18)
    for (const wy of [64, 304]) {
      for (const wx of [44, 200, 356]) {
        c.fillStyle = '#78766e'; c.fillRect(wx - 6, wy - 10, 124, 12)
        c.fillStyle = '#242c30'; c.fillRect(wx, wy, 112, 118)
        const wg = c.createLinearGradient(wx, wy, wx, wy + 118)
        wg.addColorStop(0, '#364246')
        wg.addColorStop(1, '#5a4e3c')
        c.fillStyle = wg
        c.fillRect(wx + 6, wy + 6, 100, 106)
        c.fillStyle = '#1e2426'
        c.fillRect(wx + 54, wy, 5, 118)
        c.fillRect(wx, wy + 56, 112, 5)
        c.fillStyle = '#8a8880'; c.fillRect(wx - 4, wy + 118, 120, 8)
      }
    }
    const gr = c.createLinearGradient(0, 360, 0, 512)
    gr.addColorStop(0, 'rgba(0,0,0,0)')
    gr.addColorStop(1, 'rgba(28,24,20,0.34)')
    c.fillStyle = gr; c.fillRect(0, 360, 512, 152)
  })
  mat.roughness = .84
  mat.metalness = .04
  mat.bumpMap = mat.map
  mat.bumpScale = .028
  bindEraTexture('era1980', 'brickFacade', mat, true)
  return mat
}

// High-detail PBR 1980s pebble-dash concrete slab factory facade (미장 콘크리트 공단 건물)
function make1980ConcreteFacade() {
  const mat = label(512, 512, c => {
    c.fillStyle = '#9c9a90'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 600; i++) {
      const x = (i * 73) % 512
      const y = (i * 137) % 512
      c.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(40,38,34,0.07)'
      c.fillRect(x, y, 6, 6)
    }
    c.fillStyle = '#7e7c74'
    c.fillRect(0, 0, 512, 20)
    c.fillRect(0, 240, 512, 18)
    for (const wx of [34, 194, 354]) {
      c.fillStyle = '#283236'; c.fillRect(wx, 56, 124, 112)
      c.fillStyle = '#3c4a4e'; c.fillRect(wx + 5, 61, 114, 102)
      c.fillStyle = '#202628'
      for (let m = 1; m < 4; m++) c.fillRect(wx + m * 31, 56, 4, 112)
      c.fillRect(wx, 110, 124, 4)
    }
    c.fillStyle = '#6c7276'; c.fillRect(36, 290, 188, 222)
    for (let sy = 296; sy < 512; sy += 12) {
      c.fillStyle = '#52585c'; c.fillRect(36, sy, 188, 3)
    }
    c.fillStyle = '#263034'; c.fillRect(264, 300, 210, 124)
    c.fillStyle = '#4e4638'; c.fillRect(270, 306, 198, 112)
    c.fillStyle = '#202628'
    for (let m = 1; m < 4; m++) c.fillRect(264 + m * 52, 300, 4, 124)
    c.fillRect(264, 360, 210, 4)
    const gr = c.createLinearGradient(0, 380, 0, 512)
    gr.addColorStop(0, 'rgba(0,0,0,0)')
    gr.addColorStop(1, 'rgba(24,22,18,0.32)')
    c.fillStyle = gr; c.fillRect(0, 380, 512, 132)
  })
  mat.roughness = .88
  mat.metalness = .05
  mat.bumpMap = mat.map
  mat.bumpScale = .024
  bindEraTexture('era1980', 'concreteFacade', mat, true)
  return mat
}

function make1980Poster(key: string, title: string, line1: string, line2: string, bg: string, accent: string) {
  const mat = label(512, 768, c => {
    c.fillStyle = bg; c.fillRect(0, 0, 512, 768)
    c.fillStyle = accent; c.fillRect(0, 0, 512, 168)
    c.strokeStyle = '#2a241e'; c.lineWidth = 10; c.strokeRect(18, 18, 476, 732)
    c.fillStyle = '#f6f2e6'; c.textAlign = 'center'
    c.font = '900 54px ' + ko; c.fillText(title, 256, 108)
    c.fillStyle = '#1e2420'
    c.font = '800 38px ' + ko; c.fillText(line1, 256, 360)
    c.font = '700 30px ' + ko; c.fillText(line2, 256, 430)
    // Retro decorative band
    c.fillStyle = accent; c.fillRect(68, 520, 376, 12)
    c.fillStyle = '#38322a'; c.font = '700 24px ' + ko
    c.fillText('1980 서울지하철공사', 256, 686)
  }, .18)
  bindEraTexture('era1980', key, mat, false)
  return mat
}

function make1980Sign(name: string, sub: string, bg: string, fg: string) {
  return label(512, 160, c => {
    c.fillStyle = bg; c.fillRect(0, 0, 512, 160)
    const g = c.createLinearGradient(0, 0, 0, 160)
    g.addColorStop(0, 'rgba(255,255,255,0.06)')
    g.addColorStop(1, 'rgba(20,18,14,0.24)')
    c.fillStyle = g; c.fillRect(0, 0, 512, 160)
    c.strokeStyle = '#262420'; c.lineWidth = 10; c.strokeRect(5, 5, 502, 150)
    c.fillStyle = fg; c.textAlign = 'center'
    c.font = '900 66px ' + ko; c.fillText(name, 256, 86)
    c.font = '700 28px ' + ko; c.fillText(sub, 256, 134)
  }, .08)
}

function make1980DirectionBoard(outbound: boolean) {
  return label(1024, 288, c => {
    c.fillStyle = '#edece2'; c.fillRect(0, 0, 1024, 288)
    c.fillStyle = '#006e38'; c.fillRect(0, 0, 1024, 72)
    c.strokeStyle = '#222824'; c.lineWidth = 8; c.strokeRect(4, 4, 1016, 280)
    c.fillStyle = '#f6f4ea'; c.textAlign = 'center'
    c.font = '900 38px ' + ko
    c.fillText(outbound ? '2호선  건대입구 · 잠실 방면' : '2호선  뚝섬 · 신설동 방면', 512, 48)
    c.fillStyle = '#181e1a'
    c.font = '800 50px ' + ko
    c.fillText(outbound ? '성 수  →  건대입구  →  구의' : '신설동  ←  뚝 섬  ←  성 수', 512, 162)
    c.fillStyle = '#3b4640'; c.font = '700 28px ' + ko
    c.fillText('첫차 05:30   ·   막차 23:42   ·   배차간격 6~8분', 512, 236)
  }, .65)
}

function make1980Timetable() {
  return label(512, 640, c => {
    c.fillStyle = '#efeadd'; c.fillRect(0, 0, 512, 640)
    c.fillStyle = '#006e38'; c.fillRect(0, 0, 512, 86)
    c.strokeStyle = '#262420'; c.lineWidth = 8; c.strokeRect(6, 6, 500, 628)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '900 36px ' + ko; c.fillText('열 차 시 간 표 (1980)', 256, 56)
    c.fillStyle = '#1b201d'; c.font = '700 22px ' + ko; c.textAlign = 'left'
    for (let i = 0; i < 12; i++) {
      const y = 136 + i * 38
      c.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0)'
      c.fillRect(24, y - 24, 464, 34)
      c.fillStyle = '#1e2420'
      const h = String(5 + i * 1.5 | 0).padStart(2, '0')
      c.fillText(`${h}시   04   12   20   28   36   44   52`, 42, y)
    }
    c.textAlign = 'center'; c.fillStyle = '#5a221c'; c.font = '800 22px ' + ko
    c.fillText('※ 노란선 안쪽에서 대기하십시오', 256, 606)
  }, .22)
}

function buildDistantMountainRing(root: Group, baseY: number) {
  const buildLayer = (
    innerR: number,
    outerR: number,
    radial: number,
    rings: number,
    heightFn: (theta: number) => number,
    tintLow: [number, number, number],
    tintHigh: [number, number, number],
    fogAmt: number
  ) => {
    const pos: number[] = []
    const uvs: number[] = []
    const col: number[] = []
    const idx: number[] = []

    for (let r = 0; r <= rings; r++) {
      const v = r / rings
      const radius = innerR + (outerR - innerR) * v
      const profile = Math.sin(v * Math.PI)
      const crestCurve = Math.pow(profile, 0.92)
      for (let s = 0; s <= radial; s++) {
        const theta = (s / radial) * Math.PI * 2
        const peakH = heightFn(theta)
        const ridge = 1 - Math.abs(Math.sin(theta * 11 + v * 4.2))
        const spur = Math.pow(ridge, 1.8) * 6.5 * profile
        const y = baseY - 3.5 + peakH * crestCurve + spur
        pos.push(Math.cos(theta) * radius, y, Math.sin(theta) * radius)
        uvs.push((s / radial) * 10, v)
        const hNorm = Math.min(1, Math.max(0, (y - baseY) / 68))
        const rim = Math.max(0, Math.cos(theta - .6)) * hNorm * .18
        const cr = tintLow[0] + (tintHigh[0] - tintLow[0]) * hNorm + rim + fogAmt * .14
        const cg = tintLow[1] + (tintHigh[1] - tintLow[1]) * hNorm + rim * .65 + fogAmt * .13
        const cb = tintLow[2] + (tintHigh[2] - tintLow[2]) * hNorm - rim * .12 + fogAmt * .17
        col.push(Math.min(1, cr), Math.min(1, cg), Math.min(1, cb))
      }
    }

    const stride = radial + 1
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < radial; s++) {
        const a = r * stride + s
        const b = a + 1
        const c = (r + 1) * stride + s
        const d = c + 1
        idx.push(a, c, b, b, c, d)
      }
    }

    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
    geo.setAttribute('color', new Float32BufferAttribute(col, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    return geo
  }

  const mtnTex = label(1024, 256, c => {
    const g = c.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, '#495a50')
    g.addColorStop(.45, '#596b64')
    g.addColorStop(1, '#3d4c42')
    c.fillStyle = g
    c.fillRect(0, 0, 1024, 256)
    for (let i = 0; i < 6500; i++) {
      const x = (i * 197 + (i % 13) * 7) % 1024
      const y = (i * 89 + Math.floor(i / 17) * 13) % 256
      const isRock = y < 120 && i % 4 === 0
      c.fillStyle = isRock
        ? 'rgba(164,158,148,0.28)'
        : i % 3 === 0
        ? 'rgba(24,36,28,0.38)'
        : 'rgba(62,88,68,0.30)'
      c.fillRect(x, y, 4 + (i % 8), 2 + (i % 6))
    }
    const mist = c.createLinearGradient(0, 165, 0, 256)
    mist.addColorStop(0, 'rgba(210,204,198,0)')
    mist.addColorStop(1, 'rgba(210,204,198,0.28)')
    c.fillStyle = mist
    c.fillRect(0, 165, 1024, 91)
  })
  if (mtnTex.map) {
    mtnTex.map.wrapS = RepeatWrapping
    mtnTex.map.wrapT = RepeatWrapping
  }

  const mtnMat = new MeshStandardMaterial({
    map: mtnTex.map,
    vertexColors: true,
    roughness: .96,
    metalness: 0,
  })

  // Layer 1: Closer forested foothills (parallax depth)
  const nearGeo = buildLayer(
    136, 188, 180, 9,
    theta => {
      const ridge = 1 - Math.abs(Math.sin(theta * 3 - .5))
      const sub = Math.sin(theta * 7 + 1.1) * 5.2 + Math.cos(theta * 13 - .4) * 3.1
      return Math.max(7, 13 + ridge * 13 + sub)
    },
    [.24, .31, .25], [.42, .47, .38], .08
  )
  const nearMesh = new Mesh(nearGeo, mtnMat)
  nearMesh.receiveShadow = false
  nearMesh.castShadow = false
  root.add(nearMesh)

  // Layer 2: Tall craggy Achasan / Yongmasan / Bukhansan granite ridge ring (fallback if panorama PNGs aren't generated yet)
  const farGeo = buildLayer(
    176, 258, 220, 12,
    theta => {
      const r1 = (1 - Math.abs(Math.sin(theta * 2.5 + .4))) * 28
      const r2 = (1 - Math.abs(Math.sin(theta * 6 - 1.2))) * 14
      const r3 = Math.sin(theta * 11 + .7) * 5.5 + Math.cos(theta * 19 + 2.1) * 2.8
      const achasan = Math.max(0, Math.cos(theta - .28)) * 22
      const namsan = Math.exp(-Math.pow(((theta + 2.15 + Math.PI) % (Math.PI * 2)) - Math.PI, 2) * 14) * 26
      return Math.max(16, 22 + r1 + r2 + r3 + achasan + namsan)
    },
    [.28, .33, .36], [.64, .58, .54], .34
  )
  const farMesh = new Mesh(farGeo, mtnMat)
  farMesh.receiveShadow = false
  farMesh.castShadow = false
  root.add(farMesh)

  // Photorealistic Draw Things panoramic backdrop rings (outside ground slab so no hard horizon clip + soft mist fade)
  addSeamlessPanoramaRing(root, 'achasan_panorama.png', 282, 118, baseY + 42, 4, 0.98, -2, () => {
    farMesh.visible = false
    nearMesh.visible = false
  }, 0.72)
  addSeamlessPanoramaRing(root, 'seoul_1980_skyline.png', 215, 58, baseY + 18, 4, 0.98, -1, undefined, 0.80)

  // Iconic 1980 Seoul landmark: Namsan Seoul Tower (opened to public Oct 1980)
  const towerTheta = -2.15
  const towerR = 206
  const tx = Math.cos(towerTheta) * towerR
  const tz = Math.sin(towerTheta) * towerR
  const towerBaseY = baseY + 56
  const towerConcrete = paint(0xcac6bc, .75, .08)
  const towerBeacon = paint(0xff4433, .2, .1, 2.8)
  rod(root, towerConcrete, tx, towerBaseY, tz, tx, towerBaseY + 28, tz, 1.35, 10)
  rod(root, towerConcrete, tx, towerBaseY + 26, tz, tx, towerBaseY + 31, tz, 3.6, 14)
  rod(root, towerConcrete, tx, towerBaseY + 31, tz, tx, towerBaseY + 52, tz, .48, 8)
  box(root, towerBeacon, tx, towerBaseY + 52.8, tz, 1.2, 1.2, 1.2)
}

export function buildEra1980(raw: Group) {
  const g = new Group()
  g.name = '성수역・1980개통초기'
  g.userData.eraTag = '1980'
  raw.add(g)

  const gy = -11.12
  const concourseY = -4.85
  const retroYellow = paint(0xe8b414, .58, .04)
  const ironPipe = paint(0x364440, .48, .62)
  const darkIron = paint(0x232928, .55, .6)
  const oldConcrete = paint(0x9a988e, .88, .04)
  const slateRoof = paint(0x485852, .78, .12)
  const rustRoof = paint(0x6c4636, .84, .18)
  const woodBooth = paint(0x6c523a, .78, .06)
  const benchWood = paint(0x8a643c, .76, .04)
  const blueTank = paint(0x1e6098, .42, .14)
  const binGreen = paint(0x1d5f42, .48, .42)
  const lampGlow = paint(0xffdfa0, .25, .1, 2.2)
  const boothGlass = new MeshStandardMaterial({
    color: 0x8aa8a4, roughness: .14, metalness: .25, transparent: true, opacity: .42,
  })

  const enamel1980 = make1980EnamelPlate()
  const brickFacade = make1980BrickFacade()
  const concFacade = make1980ConcreteFacade()
  const posterOpening = make1980Poster('posterOpening', '2호선 개통', '성수역 영업 개시', '1980년 10월 31일', '#eee9dc', '#006e38')
  const posterSafety = make1980Poster('posterSafety', '안전 제일', '노란선 안쪽 대기', '질서있는 승차문화', '#f0e8ce', '#b56e12')
  const posterFilm = make1980Poster('posterFilm', '성수 문화극장', '가을 명화 특별상영', '성수역 4번출구 앞', '#ece2d4', '#7a2c24')
  const timetableMat = make1980Timetable()
  const dirOut = make1980DirectionBoard(true)
  const dirIn = make1980DirectionBoard(false)

  // Shared 1980s slatted wooden bench helper
  const addWoodBench = (x: number, y: number, z: number, yaw = 0, len = 2.0) => {
    const bg = new Group()
    bg.position.set(x, y, z)
    bg.rotation.y = yaw
    g.add(bg)
    // Seat slats
    for (let i = 0; i < 4; i++) {
      box(bg, benchWood, 0, .44, -.16 + i * .11, len, .04, .085)
    }
    // Backrest slats
    for (let i = 0; i < 3; i++) {
      box(bg, benchWood, 0, .64 + i * .12, -.24 - i * .02, len, .09, .035, -.14, 0, 0)
    }
    // Cast-iron legs & armrests
    for (const sx of [-len * .42, 0, len * .42]) {
      box(bg, darkIron, sx, .22, -.16, .06, .44, .06)
      box(bg, darkIron, sx, .22, .16, .06, .44, .06)
      box(bg, darkIron, sx, .44, 0, .06, .05, .42)
      box(bg, darkIron, sx, .60, -.23, .05, .42, .05, -.14, 0, 0)
      box(bg, darkIron, sx, .58, .02, .05, .04, .34)
    }
  }

  // Shared 1980s cylindrical green steel trash bin with ashtray lid
  const addVintageBin = (x: number, y: number, z: number) => {
    rod(g, binGreen, x, y, z, x, y + .78, z, .19, 14)
    rod(g, paint(0xbac2c0, .34, .75), x, y + .78, z, x, y + .83, z, .20, 14)
    rod(g, darkIron, x, y + .82, z, x, y + .86, z, .12, 12)
    box(g, paint(0xd6d2c4, .65), x + .18, y + .52, z, .02, .22, .18)
  }

  // =========================================================================
  // 1. 3F PLATFORM (main island & opposite platform)
  // =========================================================================
  for (const sx of [-3.96, 3.96]) box(g, retroYellow, sx, .008, 0, .24, .012, 102)
  for (const sx of [-12.075 - 3.62, -12.075 + 3.62]) box(g, retroYellow, sx, .008, 0, .22, .012, 102)

  for (const z of [-37.7, -28.0, 5.7, 21.7, 37.7]) {
    suspendName(g, z, 3.96, enamel1980, enamel1980)
  }
  const oppG = new Group()
  oppG.position.set(-12.075, 0, 0)
  g.add(oppG)
  for (const z of [-28.0, 5.7, 21.7, 37.7]) {
    suspendName(oppG, z, 3.75, enamel1980, enamel1980)
  }

  // Suspended 1980s route/direction enamel boards (replacing modern LED boards)
  for (const z of [-32.5, 14.5, 45.7]) {
    for (const sign of [-1, 1]) {
      const mat = sign > 0 ? dirOut : dirIn
      box(g, ironPipe, sign * 1.66, 2.75, z, 2.15, .58, .12)
      box(g, mat, sign * 1.66, 2.75, z + .07, 2.06, .52, .02)
      box(g, mat, sign * 1.66, 2.75, z - .07, 2.06, .52, .02)
      rod(g, ironPipe, sign * 1.66 - .82, 3.04, z, sign * 1.66 - .82, 4.02, z, .016, 6)
      rod(g, ironPipe, sign * 1.66 + .82, 3.04, z, sign * 1.66 + .82, 4.02, z, .016, 6)
    }
  }

  // Wooden slatted waiting benches on both platforms
  for (const bz of [-30.0, -2.0, 12.5, 29.0]) {
    addWoodBench(1.35, 0, bz, Math.PI / 2, 2.1)
    addWoodBench(-1.35, 0, bz, -Math.PI / 2, 2.1)
  }
  for (const bz of [-28.0, 6.0, 24.0]) {
    addWoodBench(-12.075 + 1.15, 0, bz, Math.PI / 2, 2.0)
  }

  // Vintage cylindrical trash bins beside pillars
  for (const pz of [-24.0, -8.0, 8.0, 24.0]) {
    addVintageBin(.55, 0, pz + .45)
    addVintageBin(-12.075 + .55, 0, pz + .45)
  }

  // Framed 1980 timetables & vintage posters on platform columns
  for (const pz of [-8.0, 16.0]) {
    box(g, woodBooth, .24, 1.56, pz, .05, .86, .66)
    box(g, timetableMat, .27, 1.56, pz, .02, .78, .58)
    box(g, woodBooth, -.24, 1.56, pz, .05, .92, .64)
    box(g, pz < 0 ? posterOpening : posterSafety, -.27, 1.56, pz, .02, .84, .56)
  }

  // Overhead horn PA speakers mounted on canopy truss line
  for (const sz of [-18.0, 0, 18.0, 36.0]) {
    for (const sx of [-1.2, 1.2]) {
      rod(g, ironPipe, sx, 3.6, sz, sx, 3.92, sz, .02, 6)
      rod(g, paint(0xbac0bc, .42, .55), sx, 3.55, sz - .12, sx, 3.55, sz + .16, .11, 10)
    }
  }

  // AAA high-poly 1980 inaugural 4-car dark-green Line 2 train
  buildVintage1980Train(g)

  // =========================================================================
  // 2. 2F CONCOURSE (ticket booths, waiting area, bulletin board, payphones)
  // =========================================================================
  const ticketPlaque = label(256, 96, c => {
    c.fillStyle = '#edece2'; c.fillRect(0, 0, 256, 96)
    c.strokeStyle = '#006837'; c.lineWidth = 8; c.strokeRect(4, 4, 248, 88)
    c.fillStyle = '#141816'; c.textAlign = 'center'
    c.font = '900 38px ' + ko; c.fillText('개 표 구', 128, 48)
    c.font = '700 20px ' + ko; c.fillText('승차권을 제시하세요', 128, 80)
  }, .35)
  for (const bz of [-20.4, -26.2]) {
    box(g, woodBooth, 3.6, concourseY + .52, bz, .96, 1.04, .88)
    box(g, paint(0xc4cac8, .28, .75), 3.6, concourseY + 1.06, bz, 1.06, .06, .96)
    for (const sx of [-.44, .44]) for (const sz of [-.40, .40]) {
      box(g, ironPipe, 3.6 + sx, concourseY + 1.62, bz + sz, .06, 1.08, .06)
    }
    box(g, boothGlass, 3.6, concourseY + 1.62, bz - .40, .86, 1.0, .03)
    box(g, boothGlass, 3.6, concourseY + 1.62, bz + .40, .86, 1.0, .03)
    box(g, ironPipe, 3.6, concourseY + 2.18, bz, 1.08, .10, 1.0)
    box(g, ticketPlaque, 3.06, concourseY + 2.18, bz, .03, .30, .76)
    // Punched paper-ticket stub bin beside booth
    addVintageBin(4.28, concourseY, bz + .52)
  }
  for (const lz of [-21.6, -24.8, -27.4]) {
    for (const ry of [.42, .86]) rod(g, ironPipe, 2.8, concourseY + ry, lz, 4.4, concourseY + ry, lz, .022, 8)
    for (const rx of [2.8, 3.6, 4.4]) rod(g, ironPipe, rx, concourseY, lz, rx, concourseY + .90, lz, .024, 8)
  }
  // Open East Landing guardrail (no Musinsa Skybridge in 1980)
  for (const ry of [.35, .72, 1.08]) box(g, ironPipe, 10.75, concourseY + ry, -24.5, .05, .045, 3.4)
  for (const rz of [-26.0, -25.0, -24.0, -23.0]) rod(g, ironPipe, 10.75, concourseY, rz, 10.75, concourseY + 1.12, rz, .028, 8)

  const sign1980Concourse = label(1024, 240, c => {
    c.fillStyle = '#e8c41c'; c.fillRect(0, 0, 1024, 240)
    c.fillStyle = '#181e1c'; c.fillRect(0, 0, 1024, 18)
    c.fillStyle = '#00723b'; c.fillRect(0, 222, 1024, 18)
    c.fillStyle = '#181c1a'; c.textAlign = 'center'
    c.font = '900 56px ' + ko; c.fillText('← 3번 출구   |   개표구 · 4번 출구 →', 512, 114)
    c.font = '800 32px ' + ko; c.fillText('성수동 공업단지 · 뚝섬 방면', 512, 184)
  }, .4)
  const ceilingY = -1.65
  for (const sx of [1.4, 6.8]) {
    for (const sz of [-24.9, -23.1]) rod(g, ironPipe, sx, ceilingY, sz, sx, ceilingY - .18, sz, .016, 6)
    box(g, ironPipe, sx, ceilingY - .38, -24.0, .14, .40, 2.35)
    box(g, sign1980Concourse, sx - .08, ceilingY - .38, -24.0, .02, .36, 2.28)
    box(g, sign1980Concourse, sx + .08, ceilingY - .38, -24.0, .02, .36, 2.28)
  }

  // Concourse ticket booth window & fare board
  const fareBoard = label(512, 256, c => {
    c.fillStyle = '#edece2'; c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#00723b'; c.fillRect(0, 0, 512, 74)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '900 44px ' + ko; c.fillText('매 표 소  ·  운 임 표', 256, 52)
    c.fillStyle = '#181c1a'; c.font = '800 34px ' + ko
    c.fillText('1구간 (기본)  80원', 256, 146)
    c.fillText('2구간 (연계) 110원', 256, 206)
  }, .3)
  box(g, woodBooth, 6.75, concourseY + 1.12, -28.88, 2.2, 2.24, .58)
  box(g, boothGlass, 6.75, concourseY + 1.48, -28.58, 1.85, .86, .04)
  box(g, fareBoard, 6.75, concourseY + 2.08, -28.56, 1.55, .44, .03)

  // Concourse wooden waiting bench, wall payphones & poster bulletin board
  addWoodBench(1.2, concourseY, -28.35, 0, 2.2)
  addVintageBin(-.25, concourseY, -28.35)
  // Wooden bulletin board with 3 vintage posters (Draw Things upgradable!)
  box(g, woodBooth, -2.5, concourseY + 1.48, -28.98, 2.65, 1.38, .08)
  box(g, posterOpening, -3.32, concourseY + 1.48, -28.93, .76, 1.12, .02)
  box(g, posterSafety, -2.50, concourseY + 1.48, -28.93, .76, 1.12, .02)
  box(g, posterFilm, -1.68, concourseY + 1.48, -28.93, .76, 1.12, .02)
  // Twin wall-mounted green coin payphones
  const phoneGreen = paint(0x166e42, .42, .48)
  for (const px of [8.25, 8.95]) {
    box(g, paint(0xbac2c0, .3, .7), px, concourseY + 1.24, -28.90, .42, .62, .22)
    box(g, phoneGreen, px, concourseY + 1.34, -28.78, .24, .34, .12)
  }

  // Twin-tube retro fluorescent ceiling fixtures for authentic 1980 concourse lighting depth
  const tubeMat = paint(0xeef6e8, .2, .1, 1.35)
  for (const fx of [-2.4, 2.4, 6.8]) {
    box(g, ironPipe, fx, ceilingY + .06, -24.2, 1.45, .06, .24)
    box(g, tubeMat, fx, ceilingY + .01, -24.14, 1.32, .035, .04)
    box(g, tubeMat, fx, ceilingY + .01, -24.26, 1.32, .035, .04)
  }

  // =========================================================================
  // 3. 1F ACHASAN-RO STREET (factories, awnings, poles/wires, lamps, bikes)
  // =========================================================================
  // 1980s Seongsu-dong streetfront: 12 authentic shop signs + 4 facade materials + 4 roof types + projecting signs + smokestacks
  const make1980PlasterFacade = () => {
    const mat = label(512, 512, c => {
      c.fillStyle = '#d4cbb0'
      c.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 420; i++) {
        c.fillStyle = i % 2 === 0 ? 'rgba(110,95,70,0.08)' : 'rgba(255,250,235,0.09)'
        c.fillRect((i * 89) % 512, (i * 151) % 512, 18, 12)
      }
      c.fillStyle = '#a89f86'; c.fillRect(0, 240, 512, 18); c.fillRect(0, 0, 512, 16)
      for (const wx of [48, 212, 368]) {
        c.fillStyle = '#2d3536'; c.fillRect(wx, 56, 102, 118)
        c.fillStyle = '#485454'; c.fillRect(wx + 6, 62, 90, 106)
        c.fillStyle = '#242a2a'; c.fillRect(wx + 49, 56, 4, 118); c.fillRect(wx, 112, 102, 4)
      }
      c.fillStyle = '#786e5c'; c.fillRect(28, 286, 208, 226)
      c.fillStyle = '#2e3838'; c.fillRect(268, 294, 208, 148)
      c.fillStyle = '#5a503e'; c.fillRect(274, 300, 196, 136)
      const gr = c.createLinearGradient(0, 380, 0, 512)
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(32,26,18,0.34)')
      c.fillStyle = gr; c.fillRect(0, 380, 512, 132)
    })
    mat.roughness = .88; mat.metalness = .03; mat.bumpMap = mat.map; mat.bumpScale = .02
    return mat
  }

  const make1980TileFacade = () => {
    const mat = label(512, 512, c => {
      c.fillStyle = '#5a7868'
      c.fillRect(0, 0, 512, 512)
      for (let y = 0; y < 512; y += 16) {
        c.fillStyle = 'rgba(22,32,26,0.28)'; c.fillRect(0, y, 512, 2)
        for (let x = 0; x < 512; x += 32) {
          c.fillStyle = ((x + y) % 64 === 0) ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'
          c.fillRect(x + 2, y + 2, 28, 13)
        }
      }
      c.fillStyle = '#40544a'; c.fillRect(0, 242, 512, 18)
      for (const wx of [44, 208, 368]) {
        c.fillStyle = '#222b28'; c.fillRect(wx, 54, 108, 120)
        c.fillStyle = '#384c46'; c.fillRect(wx + 6, 60, 96, 108)
        c.fillStyle = '#1b2220'; c.fillRect(wx + 52, 54, 4, 120); c.fillRect(wx, 114, 108, 4)
      }
      c.fillStyle = '#707674'; c.fillRect(36, 288, 192, 224)
      for (let sy = 294; sy < 512; sy += 12) { c.fillStyle = '#525856'; c.fillRect(36, sy, 192, 3) }
      c.fillStyle = '#24302c'; c.fillRect(262, 296, 214, 146)
      const gr = c.createLinearGradient(0, 380, 0, 512)
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(18,22,20,0.34)')
      c.fillStyle = gr; c.fillRect(0, 380, 512, 132)
    })
    mat.roughness = .62; mat.metalness = .06; mat.bumpMap = mat.map; mat.bumpScale = .022
    return mat
  }

  const plasterFacade = make1980PlasterFacade()
  bindEraTexture('era1980', 'plasterFacade', plasterFacade, true)
  const tileFacade = make1980TileFacade()
  bindEraTexture('era1980', 'tileFacade', tileFacade, true)
  const facades1980 = [brickFacade, concFacade, plasterFacade, tileFacade]

  const signs1980 = [
    make1980Sign('성수직물공장', '메리야스 · 면직물 제조', '#ece8d8', '#1a3a5c'),
    make1980Sign('뚝 섬 제 화', '수제화 · 피혁가공', '#224834', '#f4f0dc'),
    make1980Sign('삼보목공소', '건축목재 · 합판', '#e8dec8', '#682418'),
    make1980Sign('동아인쇄소', '활판 · 경인쇄', '#1e3248', '#f2e498'),
    make1980Sign('영진공업사', '철공 · 용접 · 선반', '#682820', '#f6f2e4'),
    make1980Sign('은하수 다방', '모닝커피 · 쌍화차', '#382026', '#f4d898'),
    make1980Sign('성수전파사', 'TV · 라디오 수리', '#1b3b64', '#f2f0d4'),
    make1980Sign('신성 이발관', '신사정발 · 면도', '#ebe7dc', '#184472'),
    make1980Sign('대성 쌀상회', '양곡 · 잡곡 도소매', '#4a5a26', '#f6f0dc'),
    make1980Sign('고향 중국집', '자장면 · 짬뽕 배달', '#8a1e18', '#f8e69a'),
    make1980Sign('한일 양복점', '맞춤정장 · 수선', '#2a3038', '#ece4cc'),
    make1980Sign('새마을 문구사', '학용품 · 복사', '#1e6642', '#fff8e2'),
  ]
  const awningMats = [paint(0x1f5b3f, .82), paint(0x8c3a2b, .82), paint(0x28496c, .82), paint(0x8c6824, .82)]
  const tileRoof = paint(0x3a4850, .74, .14)

  const hash = (n: number) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
    return s - Math.floor(s)
  }

  const addYagiAntenna = (x: number, y: number, z: number) => {
    rod(g, ironPipe, x, y, z, x, y + 2.2, z, .022, 6)
    rod(g, ironPipe, x - .45, y + 2.0, z, x + .45, y + 2.0, z, .016, 6)
    for (let k = -1; k <= 1; k++) {
      rod(g, ironPipe, x + k * .26, y + 2.0, z - .32, x + k * .26, y + 2.0, z + .32, .011, 4)
    }
  }

  const addLowFactory = (x: number, z: number, w: number, d: number, h: number, side: number, idx: number) => {
    const r1 = hash(idx * 3.1)
    const r2 = hash(idx * 7.3 + 2)
    const facadeMat = facades1980[idx % facades1980.length]
    const roofType = idx % 4
    const setbackX = x + side * (r1 * 1.4 - .5)

    box(g, facadeMat, setbackX, gy + h * .5, z, d, h, w)
    box(g, oldConcrete, setbackX, gy + h + .14, z, d + .22, .28, w + .22)

    if (roofType === 0) {
      // Pitched gable roof (슬레이트/기와 맞배지붕)
      const gableMat = r2 > .5 ? slateRoof : tileRoof
      box(g, gableMat, setbackX - d * .22, gy + h + .62, z, d * .58, .18, w + .1, 0, 0, .24)
      box(g, gableMat, setbackX + d * .22, gy + h + .62, z, d * .58, .18, w + .1, 0, 0, -.24)
    } else if (roofType === 1) {
      // Concrete parapet + blue PE water tank
      box(g, oldConcrete, setbackX, gy + h + .42, z, d + .14, .44, w + .14)
      rod(g, blueTank, setbackX, gy + h + .64, z + w * .22, setbackX, gy + h + 1.62, z + w * .22, .52, 12)
      rod(g, ironPipe, setbackX, gy + h + .64, z - w * .24, setbackX, gy + h + 1.95, z - w * .24, .18, 8)
    } else if (roofType === 2) {
      // Corrugated lean-to shed roof
      box(g, rustRoof, setbackX, gy + h + .46, z, d - .2, .26, w - .1, 0, 0, side * .12)
    } else {
      // Stairwell rooftop penthouse (옥탑방) + brick chimney
      box(g, plasterFacade, setbackX + side * 1.2, gy + h + 1.05, z - w * .18, 3.2, 2.0, 2.8)
      box(g, slateRoof, setbackX + side * 1.2, gy + h + 2.12, z - w * .18, 3.5, .18, 3.1)
    }

    if (r2 > .38) addYagiAntenna(setbackX - side * 1.8, gy + h + .55, z + w * .3)

    const faceX = setbackX - side * (d * .5 + .04)
    rod(g, ironPipe, faceX, gy, z + w * .45, faceX, gy + h, z + w * .45, .042, 8)

    if (Math.abs(z) < 62) {
      const awW = Math.min(w * .78, 5.2)
      box(g, awningMats[idx % awningMats.length], faceX - side * .62, gy + 2.58, z, 1.25, .08, awW, 0, 0, side * .22)
      rod(g, ironPipe, faceX - side * 1.15, gy, z - awW * .45, faceX - side * 1.15, gy + 2.42, z - awW * .45, .024, 6)
      rod(g, ironPipe, faceX - side * 1.15, gy, z + awW * .45, faceX - side * 1.15, gy + 2.42, z + awW * .45, .024, 6)
      box(g, ironPipe, faceX - side * .04, gy + h - .48, z, .08, .98, Math.min(w * .74, 4.9))
      box(g, signs1980[idx % signs1980.length], faceX - side * .09, gy + h - .48, z, .04, .90, Math.min(w * .72, 4.78))

      // Vertical projecting signboard (돌출 간판) on alternating shops
      if (idx % 2 === 1) {
        const projZ = z + w * .32
        const projMat = signs1980[(idx + 5) % signs1980.length]
        box(g, ironPipe, faceX - side * .52, gy + 3.4, projZ, .96, 1.65, .10)
        box(g, projMat, faceX - side * .52, gy + 3.4, projZ + .06, .88, 1.56, .02)
        box(g, projMat, faceX - side * .52, gy + 3.4, projZ - .06, .88, 1.56, .02)
      }
    }
  }

  let idx = 0
  for (let z = -95; z <= 95; z += 13.8) {
    const r = hash(idx * 5.7)
    const wE = 8.4 + hash(idx * 2.3) * 4.0
    const hE = idx % 7 === 0 ? 9.0 : 3.9 + r * 3.2
    addLowFactory(23.5, z, wE, 9.5 + hash(idx) * 1.4, hE, 1, idx++)

    const wW = 8.2 + hash(idx * 3.7) * 4.2
    const hW = idx % 6 === 0 ? 8.8 : 3.8 + hash(idx * 4.1) * 3.3
    addLowFactory(-29.5, z + 3.2, wW, 9.4 + hash(idx + 1) * 1.4, hW, -1, idx++)

    if (idx % 2 === 0) {
      addLowFactory(42.0, z + 5.0, 9.2, 8.2, 4.2 + (idx % 3) * 1.1, 1, idx)
      addLowFactory(-48.0, z - 4.0, 9.2, 8.2, 4.0 + (idx % 2) * 1.4, -1, idx)
    }
  }

  // Smooth 360° distant mountain ring
  buildDistantMountainRing(g, gy)

  // Narrow 1980s shoulder curbs
  box(g, oldConcrete, 7.6, gy + .04, 0, 2.2, .08, 170)
  box(g, oldConcrete, -14.8, gy + .04, 0, 2.2, .08, 170)

  // Concrete utility poles (전봇대), gooseneck streetlamps & overhead wires running down Achasan-ro
  const wireMat = paint(0x181a1c, .7, .4)
  for (const side of [-1, 1]) {
    const px = side > 0 ? 15.6 : -21.2
    const poleZs = [-60, -40, -20, 0, 20, 40, 60]
    for (let i = 0; i < poleZs.length; i++) {
      const pz = poleZs[i]
      rod(g, oldConcrete, px, gy, pz, px, gy + 8.6, pz, .16, 10)
      box(g, ironPipe, px, gy + 8.0, pz, 1.4, .09, .09)
      box(g, ironPipe, px, gy + 7.2, pz, 1.1, .08, .08)
      // Gooseneck streetlamp arm & glowing sodium fixture
      rod(g, ironPipe, px, gy + 5.8, pz, px - side * 1.45, gy + 6.15, pz, .045, 6)
      box(g, ironPipe, px - side * 1.55, gy + 6.12, pz, .42, .12, .22)
      box(g, lampGlow, px - side * 1.55, gy + 6.05, pz, .34, .04, .16)
      if (i < poleZs.length - 1) {
        const nz = poleZs[i + 1]
        for (const ox of [-.55, 0, .55]) {
          rod(g, wireMat, px + ox, gy + 8.02, pz, px + ox, gy + 8.02, nz, .012, 4)
        }
      }
    }
  }

  // 1980s Green Glass Public Payphone Booths
  const phoneSign = label(256, 80, c => {
    c.fillStyle = '#14683e'; c.fillRect(0, 0, 256, 80)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '900 44px ' + ko; c.fillText('공 중 전 화', 128, 56)
  }, 1.2)
  const addPayphone = (px: number, pz: number, yaw = 0) => {
    const pg = new Group()
    pg.position.set(px, gy + .04, pz); pg.rotation.y = yaw
    g.add(pg)
    box(pg, phoneGreen, 0, .06, 0, .98, .12, .98)
    for (const sx of [-.44, .44]) for (const sz of [-.44, .44]) box(pg, phoneGreen, sx, 1.16, sz, .07, 2.16, .07)
    box(pg, boothGlass, 0, 1.14, -.44, .82, 1.92, .03)
    box(pg, boothGlass, -.44, 1.14, 0, .03, 1.92, .82)
    box(pg, boothGlass, .44, 1.14, 0, .03, 1.92, .82)
    box(pg, phoneGreen, 0, 2.24, 0, 1.04, .22, 1.04)
    box(pg, phoneSign, 0, 2.24, .53, .88, .18, .02)
    box(pg, phoneSign, 0, 2.24, -.53, .88, .18, .02)
    box(pg, paint(0xb8c0c4, .32, .72), 0, 1.32, -.32, .32, .44, .20)
    box(pg, paint(0x181c1e, .55, .25), 0, 1.12, -.28, .44, .06, .26)
  }
  addPayphone(15.2, -9.2, -Math.PI / 2)
  addPayphone(-20.4, -36.5, Math.PI / 2)

  // Classic Red Korean Postboxes
  const postRed = paint(0xc4201c, .38, .28)
  const addPostbox = (px: number, pz: number) => {
    box(g, ironPipe, px, gy + .24, pz, .42, .48, .38)
    box(g, postRed, px, gy + .88, pz, .46, .88, .42)
    box(g, postRed, px, gy + 1.36, pz, .50, .10, .46)
    box(g, paint(0x14181a, .6), px - .235, gy + 1.12, pz, .02, .08, .28)
  }
  addPostbox(15.3, -7.8)
  addPostbox(-20.5, -35.0)

  // Vintage Yeontan (연탄) coal briquette stacks & wooden crates outside workshops
  const coalMat = paint(0x1b1d1f, .96, .04)
  const addCoalStack = (cx: number, cz: number) => {
    for (let layer = 0; layer < 4; layer++) {
      for (let i = 0; i < 3; i++) {
        rod(g, coalMat, cx, gy + .08 + layer * .11, cz + i * .19, cx, gy + .18 + layer * .11, cz + i * .19, .085, 10)
      }
    }
  }
  addCoalStack(17.9, 3.2)
  addCoalStack(17.9, -15.4)
  for (const cz of [11.5, -2.5, -19.0]) {
    box(g, benchWood, 17.6, gy + .22, cz, .56, .44, .42)
    box(g, paint(0x705030, .86), 17.6, gy + .62, cz + .05, .52, .36, .38, 0, .14, 0)
  }

  // High-Poly 1980s Korean Wooden Handcarts (리어카)
  const cartTireGeo = new TorusGeometry(.36, .035, 10, 28)
  const cartRim = paint(0xc8ced0, .3, .8)
  const addHandcart = (cx: number, cz: number, yaw: number) => {
    const cg = new Group()
    cg.position.set(cx, gy + .04, cz); cg.rotation.y = yaw
    g.add(cg)
    for (const sx of [-.54, .54]) {
      const tire = new Mesh(cartTireGeo, paint(0x1c1e20, .85, .05))
      tire.position.set(sx, .38, 0); tire.rotation.y = Math.PI / 2; cg.add(tire)
      for (let s = 0; s < 6; s++) {
        const a = (s / 6) * Math.PI
        rod(cg, cartRim, sx, .38 - Math.sin(a) * .33, -Math.cos(a) * .33, sx, .38 + Math.sin(a) * .33, Math.cos(a) * .33, .006, 6)
      }
    }
    rod(cg, ironPipe, -.56, .38, 0, .56, .38, 0, .022, 8)
    box(cg, woodBooth, 0, .52, 0, .96, .06, 1.55)
    for (const sx of [-.46, .46]) {
      box(cg, woodBooth, sx, .74, 0, .05, .42, 1.55)
      rod(cg, ironPipe, sx * .82, .52, .75, sx * .82, .76, 1.65, .02, 8)
    }
    box(cg, woodBooth, 0, .74, -.75, .96, .42, .05)
    rod(cg, ironPipe, -.38, .76, 1.65, .38, .76, 1.65, .02, 8)
  }
  addHandcart(16.6, 8.8, -1.2)
  addHandcart(16.4, -17.5, -1.7)

  // Classic 1980s commuter bicycle leaning against a workshop wall
  const bikeTireGeo = new TorusGeometry(.30, .024, 8, 24)
  const bikeFrame = paint(0x1e3f52, .38, .55)
  const addBicycle = (bx: number, bz: number, yaw: number) => {
    const bg = new Group()
    bg.position.set(bx, gy + .04, bz); bg.rotation.set(0, yaw, .10)
    g.add(bg)
    for (const wz of [-.48, .48]) {
      const wheel = new Mesh(bikeTireGeo, paint(0x181a1c, .85))
      wheel.position.set(0, .32, wz); wheel.rotation.y = Math.PI / 2; bg.add(wheel)
    }
    rod(bg, bikeFrame, 0, .32, -.48, 0, .74, -.08, .016, 6)
    rod(bg, bikeFrame, 0, .32, -.48, 0, .32, .04, .014, 6)
    rod(bg, bikeFrame, 0, .74, -.08, 0, .32, .04, .016, 6)
    rod(bg, bikeFrame, 0, .74, -.08, 0, .76, .34, .016, 6)
    rod(bg, bikeFrame, 0, .32, .04, 0, .76, .34, .016, 6)
    rod(bg, bikeFrame, 0, .32, .48, 0, .86, .36, .015, 6)
    rod(bg, cartRim, -.24, .88, .36, .24, .88, .36, .012, 6)
    box(bg, paint(0x281e18, .85), 0, .80, -.10, .14, .05, .24)
  }
  addBicycle(18.1, 12.8, .08)
  addBicycle(-24.0, -14.2, -.06)

  // Post-construction concrete culvert pipes & yellow-black sawhorses
  const hazardYellow = paint(0xe8b414, .58, .06)
  const hazardDark = paint(0x1e2224, .72, .12)
  const pipeConc = paint(0x8e908c, .90, .02)
  for (let i = 0; i < 3; i++) {
    rod(g, pipeConc, 14.8 + i * .72, gy + .38, -28.0, 14.8 + i * .72, gy + .38, -25.4, .34, 14)
  }
  rod(g, pipeConc, 15.16, gy + .96, -28.0, 15.16, gy + .96, -25.4, .34, 14)
  for (const bz of [-24.4, -29.0]) {
    box(g, hazardYellow, 15.5, gy + .74, bz, 2.2, .18, .06)
    for (const bx of [-.75, -.25, .25, .75]) box(g, hazardDark, 15.5 + bx, gy + .74, bz, .22, .19, .07)
    for (const bx of [-.95, .95]) {
      rod(g, woodBooth, 15.5 + bx, gy, bz - .28, 15.5 + bx, gy + .86, bz, .03, 6)
      rod(g, woodBooth, 15.5 + bx, gy, bz + .28, 15.5 + bx, gy + .86, bz, .03, 6)
    }
  }
}
