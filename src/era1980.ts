import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three'
import { box, label, paint, rod } from './parts'
import { suspendName } from './stationSigns'

const ko = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'

// Authentic 1980 Seoul Subway Line 2 backlit enamel station nameplate (mounted via real suspendName casing!)
function make1980EnamelPlate() {
  const mat = label(1840, 572, c => {
    c.fillStyle = '#edece2'
    c.fillRect(0, 0, 1840, 572)
    // Subtle aged enamel vertical shading
    const g = c.createLinearGradient(0, 0, 0, 572)
    g.addColorStop(0, 'rgba(55,60,55,0.16)')
    g.addColorStop(.12, 'rgba(0,0,0,0)')
    g.addColorStop(.86, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(45,48,44,0.20)')
    c.fillStyle = g
    c.fillRect(0, 0, 1840, 572)
    // Classic 1980 Line 2 dark forest-green slim horizontal line
    c.fillStyle = '#00723b'
    c.fillRect(0, 396, 1840, 48)
    // Crisp dark enamel outer frame line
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
    // Adjacent stations in modest 1980 Gothic below the green band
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
    // Running-bond brick courses with mortar joints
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
    // Concrete floor band & window lintels
    c.fillStyle = '#8c8a82'
    c.fillRect(0, 244, 512, 22)
    c.fillRect(0, 0, 512, 18)
    // 2 rows × 3 bays of 1980s steel-framed divided-pane windows with warm lit interiors
    for (const wy of [64, 304]) {
      for (const wx of [44, 200, 356]) {
        c.fillStyle = '#78766e'; c.fillRect(wx - 6, wy - 10, 124, 12) // concrete lintel
        c.fillStyle = '#242c30'; c.fillRect(wx, wy, 112, 118)
        // Warm interior window glow / curtain silhouette
        const wg = c.createLinearGradient(wx, wy, wx, wy + 118)
        wg.addColorStop(0, '#364246')
        wg.addColorStop(1, '#5a4e3c')
        c.fillStyle = wg
        c.fillRect(wx + 6, wy + 6, 100, 106)
        // Divided-pane iron mullions
        c.fillStyle = '#1e2426'
        c.fillRect(wx + 54, wy, 5, 118)
        c.fillRect(wx, wy + 56, 112, 5)
        c.fillStyle = '#8a8880'; c.fillRect(wx - 4, wy + 118, 120, 8) // sill
      }
    }
    // Weathering grime gradient near ground
    const gr = c.createLinearGradient(0, 360, 0, 512)
    gr.addColorStop(0, 'rgba(0,0,0,0)')
    gr.addColorStop(1, 'rgba(28,24,20,0.34)')
    c.fillStyle = gr; c.fillRect(0, 360, 512, 152)
  })
  mat.roughness = .84
  mat.metalness = .04
  mat.bumpMap = mat.map
  mat.bumpScale = .028
  return mat
}

// High-detail PBR 1980s pebble-dash concrete slab factory facade (미장 콘크리트 공단 건물)
function make1980ConcreteFacade() {
  const mat = label(512, 512, c => {
    c.fillStyle = '#9c9a90'
    c.fillRect(0, 0, 512, 512)
    // Subtle plaster texture & formwork seams
    for (let i = 0; i < 600; i++) {
      const x = (i * 73) % 512
      const y = (i * 137) % 512
      c.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(40,38,34,0.07)'
      c.fillRect(x, y, 6, 6)
    }
    c.fillStyle = '#7e7c74'
    c.fillRect(0, 0, 512, 20)
    c.fillRect(0, 240, 512, 18)
    // Wide industrial clerestory factory windows + corrugated iron door on ground floor
    for (const wx of [34, 194, 354]) {
      c.fillStyle = '#283236'; c.fillRect(wx, 56, 124, 112)
      c.fillStyle = '#3c4a4e'; c.fillRect(wx + 5, 61, 114, 102)
      c.fillStyle = '#202628'
      for (let m = 1; m < 4; m++) c.fillRect(wx + m * 31, 56, 4, 112)
      c.fillRect(wx, 110, 124, 4)
    }
    // Ground floor roll-up metal shutter & workshop window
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

// Smooth, continuous 360-degree FBM-sculpted distant Achasan / Yongmasan / Namsan mountain range ring
function buildDistantMountainRing(root: Group, baseY: number) {
  const RADIAL = 180
  const RINGS = 10
  const innerR = 175
  const outerR = 238
  const pos: number[] = []
  const col: number[] = []
  const idx: number[] = []

  // Multi-octave organic mountain ridge profile (no sharp cones!)
  const ridgeHeight = (theta: number): number => {
    const h1 = Math.sin(theta * 2 + .6) * 14 + Math.cos(theta * 3 - 1.1) * 11
    const h2 = Math.sin(theta * 5 + 2.2) * 6.5 + Math.cos(theta * 7 + .4) * 4.2
    const h3 = Math.sin(theta * 11 - .8) * 2.4 + Math.cos(theta * 17 + 1.5) * 1.1
    // Higher peaks to the East/Northeast (Achasan / Yongmasan) & gentle hills to the West
    const eastBoost = Math.max(0, Math.cos(theta - .35)) * 16
    return Math.max(8, 22 + h1 + h2 + h3 + eastBoost)
  }

  for (let r = 0; r <= RINGS; r++) {
    const v = r / RINGS // 0 = inner foot, 0.55 = ridge crest, 1.0 = outer backslope
    const radius = innerR + (outerR - innerR) * v
    // Smooth bell-shaped mountain cross-section peaking at v = 0.52
    const profile = Math.sin(v * Math.PI)
    const crestCurve = Math.pow(profile, 1.15)
    for (let s = 0; s <= RADIAL; s++) {
      const theta = (s / RADIAL) * Math.PI * 2
      const peakH = ridgeHeight(theta)
      // Subtle slope variation along radial cross-section
      const ripple = Math.sin(theta * 9 + v * 5) * 1.8 * profile
      const y = baseY - 2.5 + peakH * crestCurve + ripple
      const x = Math.cos(theta) * radius
      const z = Math.sin(theta) * radius
      pos.push(x, y, z)
      // Atmospheric haze vertex coloring: deep muted forest green foothills -> hazy blue-slate ridge crests
      const hNorm = Math.min(1, Math.max(0, (y - baseY) / 48))
      const cr = .24 + hNorm * .22
      const cg = .31 + hNorm * .21
      const cb = .32 + hNorm * .28
      col.push(cr, cg, cb)
    }
  }

  const stride = RADIAL + 1
  for (let r = 0; r < RINGS; r++) {
    for (let s = 0; s < RADIAL; s++) {
      const a = r * stride + s
      const b = a + 1
      const c = (r + 1) * stride + s
      const d = c + 1
      idx.push(a, c, b, b, c, d)
    }
  }

  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new Float32BufferAttribute(col, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()

  const mat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: .96,
    metalness: .0,
  })
  const mesh = new Mesh(geo, mat)
  mesh.receiveShadow = false
  mesh.castShadow = false
  root.add(mesh)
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
  const oldConcrete = paint(0x9a988e, .88, .04)
  const slateRoof = paint(0x485852, .78, .12)
  const rustRoof = paint(0x6c4636, .84, .18)
  const woodBooth = paint(0x6c523a, .78, .06)
  const blueTank = paint(0x1e6098, .42, .14)
  const boothGlass = new MeshStandardMaterial({
    color: 0x8aa8a4, roughness: .14, metalness: .25, transparent: true, opacity: .42,
  })

  const enamel1980 = make1980EnamelPlate()
  const brickFacade = make1980BrickFacade()
  const concFacade = make1980ConcreteFacade()

  // 1. 3F Platform: Bold yellow open-platform safety edge line + real 3D-housed 1980 enamel station signs (ZERO overlap!)
  for (const sx of [-3.96, 3.96]) box(g, retroYellow, sx, .008, 0, .24, .012, 102)
  for (const sx of [-12.075 - 3.62, -12.075 + 3.62]) box(g, retroYellow, sx, .008, 0, .22, .012, 102)

  // Mount 1980 backlit enamel station signs using the EXACT same architectural suspendName() frame & hanger system!
  for (const z of [-37.7, -28.0, 5.7, 21.7, 37.7]) {
    suspendName(g, z, 3.96, enamel1980, enamel1980)
  }
  const oppG = new Group()
  oppG.position.set(-12.075, 0, 0)
  g.add(oppG)
  for (const z of [-28.0, 5.7, 21.7]) {
    suspendName(oppG, z, 3.75, enamel1980, enamel1980)
  }

  // 2. 2F Concourse: Glass-Enclosed Manned Paper-Ticket Checkpoints (유인 개집표구 부스 + 철제 유도 난간)
  const ticketPlaque = label(256, 96, c => {
    c.fillStyle = '#edece2'; c.fillRect(0, 0, 256, 96)
    c.strokeStyle = '#006837'; c.lineWidth = 8; c.strokeRect(4, 4, 248, 88)
    c.fillStyle = '#141816'; c.textAlign = 'center'
    c.font = '900 38px ' + ko; c.fillText('개 표 구', 128, 48)
    c.font = '700 20px ' + ko; c.fillText('승차권을 제시하세요', 128, 80)
  }, .35)
  for (const bz of [-20.4, -26.2]) {
    // Detailed manned ticket booth with wood wainscot, stainless ledge, glass booth enclosure & roof cap
    box(g, woodBooth, 3.6, concourseY + .52, bz, .96, 1.04, .88)
    box(g, paint(0xc4cac8, .28, .75), 3.6, concourseY + 1.06, bz, 1.06, .06, .96)
    for (const sx of [-.44, .44]) for (const sz of [-.40, .40]) {
      box(g, ironPipe, 3.6 + sx, concourseY + 1.62, bz + sz, .06, 1.08, .06)
    }
    box(g, boothGlass, 3.6, concourseY + 1.62, bz - .40, .86, 1.0, .03)
    box(g, boothGlass, 3.6, concourseY + 1.62, bz + .40, .86, 1.0, .03)
    box(g, ironPipe, 3.6, concourseY + 2.18, bz, 1.08, .10, 1.0)
    box(g, ticketPlaque, 3.06, concourseY + 2.18, bz, .03, .30, .76)
  }
  for (const lz of [-21.6, -24.8, -27.4]) {
    for (const ry of [.42, .86]) rod(g, ironPipe, 2.8, concourseY + ry, lz, 4.4, concourseY + ry, lz, .022, 8)
    for (const rx of [2.8, 3.6, 4.4]) rod(g, ironPipe, rx, concourseY, lz, rx, concourseY + .90, lz, .024, 8)
  }
  // Open East Landing guardrail (no Musinsa Skybridge in 1980)
  for (const ry of [.35, .72, 1.08]) box(g, ironPipe, 10.75, concourseY + ry, -24.5, .05, .045, 3.4)
  for (const rz of [-26.0, -25.0, -24.0, -23.0]) rod(g, ironPipe, 10.75, concourseY, rz, 10.75, concourseY + 1.12, rz, .028, 8)

  // 3. 1F Achasan-ro: High-Detail 1980s 1~2F Brick & Concrete Slab Factories + Sloped Slate Roofs + Rooftop Details
  const s1 = make1980Sign('성수직물공장', '메리야스 · 면직물 제조', '#ece8d8', '#1a3a5c')
  const s2 = make1980Sign('뚝 섬 제 화', '수제화 · 피혁가공', '#224834', '#f4f0dc')
  const s3 = make1980Sign('삼보목공소', '건축목재 · 합판', '#e8dec8', '#682418')
  const s4 = make1980Sign('동아인쇄소', '활판 · 경인쇄', '#1e3248', '#f2e498')
  const s5 = make1980Sign('영진공업사', '철공 · 용접 · 선반', '#682820', '#f6f2e4')
  const signs1980 = [s1, s2, s3, s4, s5]

  const addLowFactory = (x: number, z: number, w: number, d: number, h: number, side: number, idx: number) => {
    const facadeMat = idx % 2 === 0 ? brickFacade : concFacade
    const roofMat = idx % 3 === 0 ? rustRoof : slateRoof
    box(g, facadeMat, x, gy + h * .5, z, d, h, w)
    // Concrete parapet cap + subtle sloped corrugated shed roof
    box(g, oldConcrete, x, gy + h + .14, z, d + .22, .28, w + .22)
    box(g, roofMat, x, gy + h + .42, z, d - .4, .34, w - .3, 0, 0, side * .08)
    // Rooftop brick chimney or classic Korean blue PE water tank
    if (idx % 3 === 0) {
      rod(g, blueTank, x, gy + h + .55, z + w * .22, x, gy + h + 1.55, z + w * .22, .52, 12)
    } else if (idx % 3 === 1) {
      box(g, paint(0x7c4030, .86), x + side * 1.8, gy + h + 1.05, z - w * .25, .65, 1.35, .65)
    }
    // Galvanized rainwater downspout along facade corner
    const faceX = x - side * (d * .5 + .04)
    rod(g, ironPipe, faceX, gy, z + w * .45, faceX, gy + h, z + w * .45, .042, 8)
    // Hand-painted 1980s signboard mounted cleanly with iron brackets
    if (Math.abs(z) < 55) {
      box(g, ironPipe, faceX - side * .04, gy + h - .48, z, .08, .98, Math.min(w * .74, 4.9))
      box(g, signs1980[idx % signs1980.length], faceX - side * .09, gy + h - .48, z, .04, .90, Math.min(w * .72, 4.78))
    }
  }

  let idx = 0
  for (let z = -95; z <= 95; z += 14.5) {
    const w = 9.2 + (idx % 3) * 1.4
    const h = idx % 2 === 0 ? 4.2 : 6.0
    addLowFactory(23.5, z, w, 9.5, h, 1, idx++)
    addLowFactory(-29.5, z + 3.5, w, 9.5, idx % 3 === 0 ? 5.8 : 4.0, -1, idx++)
    if (idx % 2 === 0) {
      addLowFactory(42.0, z + 5.0, 8.8, 8.0, 4.0, 1, idx)
      addLowFactory(-48.0, z - 4.0, 8.8, 8.0, 4.2, -1, idx)
    }
  }

  // 4. Smooth 360° FBM-Sculpted Distant Achasan / Yongmasan / Namsan Mountain Range Ring (ZERO cones!)
  buildDistantMountainRing(g, gy)

  // 5. Quiet 1980s Achasan-ro: narrow-feel shoulder curbs (no lollipop trees!)
  box(g, oldConcrete, 7.6, gy + .04, 0, 2.2, .08, 170)
  box(g, oldConcrete, -14.8, gy + .04, 0, 2.2, .08, 170)
}
