import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three'
import { box, label, paint, rod } from './parts'

const ko = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'

// 1980 Inaugural Seoul Subway Line 2 plain white enamel iron plate station sign ('성 수' only)
function make1980EnamelSign() {
  return label(1024, 320, c => {
    c.fillStyle = '#f0eee4'
    c.fillRect(0, 0, 1024, 320)
    // Thin classic enamel rim & slight corner weathering
    c.strokeStyle = '#1c2420'
    c.lineWidth = 14
    c.strokeRect(10, 10, 1004, 300)
    c.strokeStyle = '#006837'
    c.lineWidth = 5
    c.strokeRect(24, 24, 976, 272)
    c.fillStyle = '#141816'
    c.textAlign = 'center'
    c.font = '900 156px ' + ko
    c.fillText('성   수', 512, 186)
    c.fillStyle = '#36403c'
    c.font = '700 40px Arial,sans-serif'
    c.fillText('SEONGSU', 512, 256)
  }, .72)
}

// 1980 hand-painted industrial / neighborhood signboard
function make1980Sign(name: string, sub: string, bg: string, fg: string) {
  return label(512, 160, c => {
    c.fillStyle = bg
    c.fillRect(0, 0, 512, 160)
    c.strokeStyle = '#2a2620'
    c.lineWidth = 8
    c.strokeRect(4, 4, 504, 152)
    c.fillStyle = fg
    c.textAlign = 'center'
    c.font = '900 66px ' + ko
    c.fillText(name, 256, 86)
    c.font = '700 28px ' + ko
    c.fillText(sub, 256, 134)
  }, .08)
}

// 1980 Line 2 Inaugural 4-Car Dark-Green Resistance Train (짙은 녹색 + 흰 가로줄 1줄, 4량 편성)
function buildInaugural1980Train(root: Group) {
  const tg = new Group()
  tg.name = '1980・2호선초창기4량열차'
  root.add(tg)

  const greenBody = paint(0x164c30, .42, .38)
  const whiteStripe = paint(0xf0f2ec, .36, .18)
  const roofGrey = paint(0x6c7274, .68, .28)
  const underDark = paint(0x1e2224, .78, .35)
  const glassDark = new MeshStandardMaterial({
    color: 0x20302e, roughness: .16, metalness: .35, transparent: true, opacity: .78,
  })
  const headlight = paint(0xfff4c8, .15, .05, 3.2)
  const tailRed = paint(0xd82018, .2, .1, 2.2)
  const steel = paint(0xa8b0b4, .34, .75)

  const destSign = label(256, 96, c => {
    c.fillStyle = '#121814'; c.fillRect(0, 0, 256, 96)
    c.fillStyle = '#f8f6e8'; c.textAlign = 'center'
    c.font = '900 44px ' + ko; c.fillText('성수 · 신설동', 128, 64)
  }, .85)

  // Parked cleanly on Track 2 (+X = 5.99) right alongside the open 3F platform (4 cars × 18.8m = 75m!)
  const tx = 5.99
  const trackY = -1.04
  const carLen = 18.6
  const carW = 2.98
  const carH = 3.22

  for (let c = 0; c < 4; c++) {
    const cz = -24.0 + c * (carLen + .55)
    const car = new Group()
    car.position.set(tx, trackY, cz)
    tg.add(car)

    // Underframe & twin bogies
    box(car, underDark, 0, .58, 0, carW - .24, .48, carLen - .6)
    for (const bz of [-6.0, 6.0]) {
      box(car, underDark, 0, .42, bz, carW - .4, .52, 2.4)
      for (const wz of [-.8, .8]) {
        for (const wx of [-.75, .75]) {
          rod(car, steel, wx - .08, .38, bz + wz, wx + .08, .38, bz + wz, .38, 12)
        }
      }
    }

    // Main dark forest-green steel body shell
    box(car, greenBody, 0, 2.38, 0, carW, carH, carLen)
    // Iconic single crisp white horizontal belt stripe along both sides & ends
    box(car, whiteStripe, 0, 1.98, 0, carW + .025, .24, carLen + .02)
    // Arched grey roof + vintage cylindrical roof ventilators & AC pods
    box(car, roofGrey, 0, 4.04, 0, carW - .18, .22, carLen - .2)
    for (let vz = -7.0; vz <= 7.0; vz += 3.5) {
      box(car, roofGrey, 0, 4.22, vz, 1.55, .22, 1.4)
    }

    // Side passenger doors (4 per side) & classic rectangular windows
    for (const sx of [-1, 1]) {
      const fx = sx * (carW * .5 + .012)
      for (const dz of [-6.6, -2.2, 2.2, 6.6]) {
        box(car, steel, fx, 2.32, dz, .02, 1.92, 1.28)
        box(car, glassDark, fx + sx * .006, 2.68, dz - .28, .016, .82, .44)
        box(car, glassDark, fx + sx * .006, 2.68, dz + .28, .016, .82, .44)
      }
      for (const wz of [-4.4, 0, 4.4]) {
        box(car, glassDark, fx, 2.74, wz, .02, .94, 2.25)
        box(car, steel, fx + sx * .005, 2.74, wz, .015, .94, .06)
      }
    }

    // Front cab (car 0 at -Z, car 3 at +Z): twin round headlights, destination rollsign & twin cab windshields
    if (c === 0 || c === 3) {
      const endZ = c === 0 ? -carLen * .5 - .02 : carLen * .5 + .02
      const dir = c === 0 ? -1 : 1
      box(car, glassDark, -.68, 2.86, endZ, 1.05, .92, .04)
      box(car, glassDark, .68, 2.86, endZ, 1.05, .92, .04)
      box(car, destSign, 0, 3.56, endZ + dir * .01, 1.15, .36, .03)
      for (const hx of [-.98, .98]) {
        rod(car, c === 0 ? headlight : tailRed, hx, 1.48, endZ, hx, 1.48, endZ + dir * .06, .13, 12)
      }
      // Classic iron cowcatcher / coupler skirt
      box(car, underDark, 0, .92, endZ + dir * .15, 2.4, .42, .32)
    }
  }
}

export function buildEra1980(raw: Group) {
  const g = new Group()
  g.name = '성수역・1980개통초기'
  g.userData.eraTag = '1980'
  raw.add(g)

  const gy = -11.12
  const concourseY = -4.85
  const retroYellow = paint(0xe8b414, .58, .04)
  const ironPipe = paint(0x3a4844, .52, .58)
  const oldConcrete = paint(0x9a988e, .88, .04)
  const oldBrick = paint(0x884232, .86, .04)
  const slateRoof = paint(0x4a5e56, .78, .12)
  const rustRoof = paint(0x6a4434, .84, .18)
  const darkWindow = paint(0x283236, .32, .25)
  const woodBooth = paint(0x6e543c, .82, .05)
  const enamel1980 = make1980EnamelSign()

  // 1. 3F Platform: Bold yellow open safety line + 1980 simple white enamel '성 수' signs + 4-car dark-green train
  for (const sx of [-3.96, 3.96]) {
    box(g, retroYellow, sx, .008, 0, .24, .012, 102)
  }
  for (const sx of [-12.075 - 3.62, -12.075 + 3.62]) {
    box(g, retroYellow, sx, .008, 0, .22, .012, 102)
  }
  for (const pz of [-22, -4, 14, 32]) {
    for (const px of [0, -12.075]) {
      box(g, ironPipe, px, 2.86, pz, 2.15, .64, .10)
      box(g, enamel1980, px, 2.86, pz + .06, 2.08, .58, .02)
      box(g, enamel1980, px, 2.86, pz - .06, 2.08, .58, .02)
      rod(g, ironPipe, px - .85, 3.18, pz, px - .85, 3.95, pz, .018, 6)
      rod(g, ironPipe, px + .85, 3.18, pz, px + .85, 3.95, pz, .018, 6)
    }
  }
  buildInaugural1980Train(g)

  // 2. 2F Concourse: Manned Iron-Railing Paper Ticket Checkpoints (철제 난간형 유인 개집표구) & East safety rail
  const ticketPlaque = label(256, 96, c => {
    c.fillStyle = '#f0eee4'; c.fillRect(0, 0, 256, 96)
    c.strokeStyle = '#006837'; c.lineWidth = 8; c.strokeRect(4, 4, 248, 88)
    c.fillStyle = '#141816'; c.textAlign = 'center'
    c.font = '900 38px ' + ko; c.fillText('개 표 구', 128, 48)
    c.font = '700 20px ' + ko; c.fillText('승차권을 제시하세요', 128, 80)
  }, .35)
  for (const bz of [-20.4, -26.2]) {
    // Manned wooden/steel ticket collector booth
    box(g, woodBooth, 3.6, concourseY + .55, bz, .88, 1.10, .82)
    box(g, ironPipe, 3.6, concourseY + 1.14, bz, .94, .06, .88)
    box(g, ticketPlaque, 3.15, concourseY + 1.32, bz, .03, .28, .72)
  }
  // Iron pipe guide rails forming manned paper-ticket lanes
  for (const lz of [-21.6, -24.8, -27.4]) {
    for (const ry of [.42, .86]) {
      rod(g, ironPipe, 2.8, concourseY + ry, lz, 4.4, concourseY + ry, lz, .022, 8)
    }
    for (const rx of [2.8, 3.6, 4.4]) {
      rod(g, ironPipe, rx, concourseY, lz, rx, concourseY + .90, lz, .024, 8)
    }
  }
  // Open East Landing guardrail (no Musinsa Skybridge in 1980)
  for (const ry of [.35, .72, 1.08]) box(g, ironPipe, 10.75, concourseY + ry, -24.5, .05, .045, 3.4)
  for (const rz of [-26.0, -25.0, -24.0, -23.0]) rod(g, ironPipe, 10.75, concourseY, rz, 10.75, concourseY + 1.12, rz, .028, 8)

  // 3. 1F Achasan-ro 1980 Low-Rise Slab Factories & Brick Houses (1~2층 저층 공장·주택만 배치 -> 탁 트인 하늘!)
  const s1 = make1980Sign('성수직물공장', '메리야스 · 면직물 제조', '#ece8d8', '#1a3a5c')
  const s2 = make1980Sign('뚝 섬 제 화', '수제화 · 피혁가공', '#224834', '#f4f0dc')
  const s3 = make1980Sign('삼보목공소', '건축목재 · 합판', '#e8dec8', '#682418')
  const s4 = make1980Sign('동아인쇄소', '활판 · 경인쇄', '#1e3248', '#f2e498')
  const s5 = make1980Sign('영진공업사', '철공 · 용접 · 선반', '#682820', '#f6f2e4')
  const signs1980 = [s1, s2, s3, s4, s5]

  const addLowFactory = (x: number, z: number, w: number, d: number, h: number, side: number, idx: number) => {
    const wallMat = idx % 3 === 0 ? oldBrick : oldConcrete
    const roofMat = idx % 2 === 0 ? slateRoof : rustRoof
    box(g, wallMat, x, gy + h * .5, z, d, h, w)
    // Low flat concrete slab parapet or gentle corrugated shed roof
    box(g, roofMat, x, gy + h + .14, z, d + .28, .26, w + .28)
    // Simple 1980s factory windows facing the street
    const faceX = x - side * (d * .5 + .03)
    const cols = Math.max(2, Math.floor(w / 2.8))
    for (let i = 0; i < cols; i++) {
      const wz = z - w * .38 + (i / Math.max(1, cols - 1)) * w * .76
      box(g, darkWindow, faceX, gy + 1.85, wz, .06, 1.15, 1.35)
      if (h > 4.6) box(g, darkWindow, faceX, gy + 4.25, wz, .06, 1.05, 1.35)
    }
    // Hand-painted 1980s signboard on front parapet
    if (Math.abs(z) < 55) {
      box(g, signs1980[idx % signs1980.length], faceX - side * .06, gy + h - .45, z, .08, .92, Math.min(w * .75, 4.8))
    }
  }

  // East & West rows of sparse 1~2 story slab factories & brick houses (heights strictly 3.4m ~ 5.8m!)
  let idx = 0
  for (let z = -95; z <= 95; z += 14.5) {
    const w = 9.2 + (idx % 3) * 1.4
    const h = idx % 2 === 0 ? 3.8 : 5.6
    addLowFactory(23.5, z, w, 9.5, h, 1, idx++)
    addLowFactory(-29.5, z + 3.5, w, 9.5, idx % 3 === 0 ? 5.4 : 3.6, -1, idx++)
    // Scattered second-row 1-story brick houses further back (still low so horizon stays wide open!)
    if (idx % 2 === 0) {
      addLowFactory(42.0, z + 5.0, 8.5, 8.0, 3.6, 1, idx)
      addLowFactory(-48.0, z - 4.0, 8.5, 8.0, 3.8, -1, idx)
    }
  }

  // 4. Distant Achasan Mountain Ridge Silhouette (아차산 능선 & 먼 산 배경) visible cleanly from 3F platform!
  const ridgeFar = paint(0x526472, .94, .02)
  const ridgeMid = paint(0x465a52, .92, .02)
  const ridgeGeo = new CylinderGeometry(.1, 1, 1, 7)
  const peaks: [number, number, number, number, boolean][] = [
    // East / Northeast Achasan & Yongmasan ridge
    [185, -95, 78, 34, true], [195, -25, 92, 46, true], [188, 55, 84, 38, true], [175, 135, 72, 30, true],
    [145, -60, 58, 22, false], [150, 15, 66, 26, false], [148, 90, 56, 20, false],
    // West / Northwest distant Seoul hills (Namsan / Eungbongsan)
    [-195, -80, 86, 36, true], [-200, 10, 96, 42, true], [-188, 95, 80, 32, true],
    [-152, -35, 62, 22, false], [-156, 55, 58, 20, false],
    // North / South far horizon hills
    [25, -210, 110, 34, true], [-65, -215, 95, 28, true],
    [35, 210, 105, 32, true], [-55, 215, 90, 26, true],
  ]
  for (const [px, pz, rad, h, far] of peaks) {
    const m = new Mesh(ridgeGeo, far ? ridgeFar : ridgeMid)
    m.position.set(px, gy + h * .45, pz)
    m.scale.set(rad, h, rad * .85)
    g.add(m)
  }

  // 5. Quiet 1980s Achasan-ro: narrow-feel shoulder curbs & small young 3m street saplings (어린 가로수)
  const trunkMat = paint(0x5a4636, .88, .02)
  const leafMat = paint(0x4a7238, .86, .02)
  const crownGeo = new SphereGeometry(.72, 10, 8)
  for (let z = -64; z <= 64; z += 16) {
    for (const sx of [12.4, -19.8]) {
      rod(g, trunkMat, sx, gy, z, sx, gy + 2.2, z, .055, 6)
      const cr = new Mesh(crownGeo, leafMat)
      cr.position.set(sx, gy + 2.55, z)
      cr.scale.set(.85, 1.05, .85)
      g.add(cr)
    }
  }
  // Quiet 1980s concrete shoulder strips visually narrowing the wide modern 4-lane avenue
  box(g, oldConcrete, 7.6, gy + .04, 0, 2.2, .08, 170)
  box(g, oldConcrete, -14.8, gy + .04, 0, 2.2, .08, 170)
}
