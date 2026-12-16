import {
  Box3, BufferGeometry, Color, Float32BufferAttribute, Group, LatheGeometry,
  Mesh, MeshStandardMaterial, Vector2, Vector3,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { box, label, paint, rod } from './parts'

const ko = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'

function makePlate(text: string, style: 'white' | 'green' | 'yellow') {
  const bg = style === 'yellow' ? '#f2b818' : style === 'green' ? '#a6e39c' : '#f4f6f4'
  return label(256, 64, c => {
    c.fillStyle = bg
    c.fillRect(0, 0, 256, 64)
    if (style !== 'yellow') {
      c.fillStyle = '#1852a4'
      c.fillRect(0, 0, 32, 64)
      c.fillStyle = '#ffffff'
      c.textAlign = 'center'
      c.font = '800 12px Arial,sans-serif'
      c.fillText('KOR', 16, 48)
    }
    c.strokeStyle = '#222628'
    c.lineWidth = 4
    c.strokeRect(2, 2, 252, 60)
    c.fillStyle = '#161a1c'
    c.textAlign = 'center'
    c.font = '900 32px ' + ko
    c.fillText(text, style === 'yellow' ? 128 : 142, 44)
  }, .16)
}

function makeGrilleTex() {
  return label(256, 96, c => {
    c.fillStyle = '#111417'
    c.fillRect(0, 0, 256, 96)
    // Parametric diamond / honeycomb automotive radiator grille pattern
    c.strokeStyle = '#384048'
    c.lineWidth = 3
    for (let y = 0; y <= 96; y += 16) {
      for (let x = 0; x <= 256; x += 24) {
        const ox = ((y / 16) % 2) * 12
        c.beginPath()
        c.moveTo(x + ox, y - 7); c.lineTo(x + ox + 10, y)
        c.lineTo(x + ox, y + 7); c.lineTo(x + ox - 10, y)
        c.closePath(); c.stroke()
      }
    }
    // Center chrome emblem oval
    c.strokeStyle = '#dce2e8'
    c.lineWidth = 5
    c.beginPath(); c.ellipse(128, 48, 22, 12, 0, 0, Math.PI * 2); c.stroke()
    c.beginPath(); c.moveTo(116, 54); c.lineTo(128, 42); c.lineTo(140, 54); c.stroke()
  })
}

function makeBusSign(num: string, route: string) {
  return label(512, 112, c => {
    c.fillStyle = '#0e1214'
    c.fillRect(0, 0, 512, 112)
    c.fillStyle = '#ff9d18'
    c.textAlign = 'left'
    c.font = '900 72px Arial,sans-serif'
    c.fillText(num, 22, 82)
    c.fillStyle = '#6dff8c'
    c.font = '800 42px ' + ko
    c.fillText(route, 206, 74)
  }, 1.8)
}

function makeTaxiBadge() {
  return label(256, 96, c => {
    c.clearRect(0, 0, 256, 96)
    c.fillStyle = '#ffffff'
    c.fillRect(8, 12, 240, 72)
    c.fillStyle = '#1b1f22'
    c.textAlign = 'center'
    c.font = '900 38px ' + ko
    c.fillText('서울택시', 128, 62)
  })
}

/**
 * Lofted 3D automotive body shell with real plan-view taper, beltline shoulder,
 * inward greenhouse tumblehome, and crowned hood/roof — smooth normals throughout.
 */
interface Station {
  z: number
  yBot: number
  yMid: number
  yTop: number
  wBot: number
  wMid: number
  wTop: number
  crown?: number
}

function loftShell(stations: Station[]): BufferGeometry {
  // 16-point closed cross-section ring per longitudinal station (counter-clockwise looking from +Z)
  const ringPts = (s: Station): [number, number][] => {
    const cr = s.crown ?? .035
    const yLo = s.yBot + (s.yMid - s.yBot) * .35
    const yHi = s.yMid + (s.yTop - s.yMid) * .55
    const wLo = s.wBot + (s.wMid - s.wBot) * .72
    const wHi = s.wMid + (s.wTop - s.wMid) * .52
    return [
      [0, s.yBot],
      [s.wBot * .72, s.yBot],
      [s.wBot, s.yBot + .04],
      [wLo, yLo],
      [s.wMid, s.yMid],
      [wHi, yHi],
      [s.wTop, s.yTop - cr * .4],
      [s.wTop * .55, s.yTop + cr * .7],
      [0, s.yTop + cr],
      [-s.wTop * .55, s.yTop + cr * .7],
      [-s.wTop, s.yTop - cr * .4],
      [-wHi, yHi],
      [-s.wMid, s.yMid],
      [-wLo, yLo],
      [-s.wBot, s.yBot + .04],
      [-s.wBot * .72, s.yBot],
    ]
  }
  const N = 16
  const pos: number[] = []
  const idx: number[] = []

  // End-cap center vertices (rear cap at stations[0], front cap at stations[last])
  const addRing = (s: Station) => {
    const pts = ringPts(s)
    for (const [x, y] of pts) pos.push(x, y, s.z)
  }
  for (const s of stations) addRing(s)

  for (let i = 0; i < stations.length - 1; i++) {
    const a0 = i * N
    const b0 = (i + 1) * N
    for (let j = 0; j < N; j++) {
      const jn = (j + 1) % N
      idx.push(a0 + j, b0 + jn, b0 + j, a0 + j, a0 + jn, b0 + jn)
    }
  }
  // Close rear cap (i = 0) & front cap (i = last)
  const rearCenter = pos.length / 3
  const s0 = stations[0]
  pos.push(0, (s0.yBot + s0.yTop) * .5, s0.z)
  for (let j = 0; j < N; j++) {
    const jn = (j + 1) % N
    idx.push(rearCenter, j, jn)
  }
  const frontCenter = pos.length / 3
  const sL = stations[stations.length - 1]
  const lastBase = (stations.length - 1) * N
  pos.push(0, (sL.yBot + sL.yTop) * .5, sL.z)
  for (let j = 0; j < N; j++) {
    const jn = (j + 1) % N
    idx.push(frontCenter, lastBase + jn, lastBase + j)
  }

  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function makeTireGeo(r: number, w: number) {
  const hw = w * .5
  const rIn = r * .64
  const pts = [
    new Vector2(rIn, -hw * .82),
    new Vector2(r * .88, -hw),
    new Vector2(r * .98, -hw * .92),
    new Vector2(r, -hw * .55),
    new Vector2(r, hw * .55),
    new Vector2(r * .98, hw * .92),
    new Vector2(r * .88, hw),
    new Vector2(rIn, hw * .82),
  ]
  const geo = new LatheGeometry(pts, 24)
  geo.rotateZ(Math.PI / 2) // axle along X
  return geo
}

function addPrecisionWheel(
  g: Group, x: number, y: number, z: number, r: number, w: number, side: number,
  tireGeo: BufferGeometry, tireMat: MeshStandardMaterial, alloyMat: MeshStandardMaterial,
  darkRim: MeshStandardMaterial, discMat: MeshStandardMaterial, caliperMat: MeshStandardMaterial
) {
  const wg = new Group()
  wg.position.set(x, y, z)
  g.add(wg)
  // Rounded sidewall rubber tire
  wg.add(new Mesh(tireGeo, tireMat))
  // Inner dark barrel + outer brushed alloy lip
  rod(wg, darkRim, -w * .36, 0, 0, w * .36, 0, 0, r * .64, 20)
  rod(wg, alloyMat, side * w * .34, 0, 0, side * w * .43, 0, 0, r * .66, 20)
  // Brushed steel brake rotor & red/silver caliper visible behind spokes
  rod(wg, discMat, side * w * .08, 0, 0, side * w * .16, 0, 0, r * .48, 18)
  box(wg, caliperMat, side * w * .15, r * .12, -r * .28, .08, r * .28, r * .16)
  // 5 twin-spoke sculpted alloy rim + center hubcap
  const spokeX = side * w * .37
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    for (const da of [-.14, .14]) {
      const ang = a + da
      rod(wg, alloyMat, spokeX, Math.sin(ang) * r * .14, Math.cos(ang) * r * .14,
        spokeX, Math.sin(ang) * r * .60, Math.cos(ang) * r * .60, r * .042, 6)
    }
  }
  rod(wg, darkRim, spokeX - side * .02, 0, 0, spokeX + side * .04, 0, 0, r * .16, 12)
  rod(wg, alloyMat, spokeX + side * .03, 0, 0, spokeX + side * .05, 0, 0, r * .09, 10)
}

export async function buildAchasanVehicles(scene: Group, ground: number) {
  const root = new Group()
  root.name = '성수역・도로차량'
  root.userData.eraTag = 'post1980'
  scene.add(root)

  const tireMat = paint(0x16181a, .86, .05)
  const alloyMat = paint(0xd6dce0, .18, .90)
  const darkRim = paint(0x1c2024, .42, .65)
  const discMat = paint(0x9ca2a6, .34, .82)
  const caliperMat = paint(0xb82420, .35, .45)
  const trimBlack = paint(0x1a1e20, .52, .32)
  const chrome = paint(0xe2e8ec, .12, .95)
  const grilleMat = makeGrilleTex()
  grilleMat.roughness = .38
  grilleMat.metalness = .55
  const glass = new MeshStandardMaterial({
    color: 0x0f1820, roughness: .05, metalness: .94,
  })
  const headLed = paint(0xfff8e6, .08, .12, 4.8)
  const drlLed = paint(0xf4fcff, .08, .1, 3.6)
  const tailLed = paint(0xff1a14, .12, .1, 4.2)
  const amberLed = paint(0xff9414, .16, .1, 2.6)
  const taxiCap = paint(0xffcf20, .18, .05, 2.4)
  const taxiBadge = makeTaxiBadge()
  taxiBadge.transparent = true

  // --- Shared high-precision lofted shells ---
  // 1. Modern Korean Fastback Sedan (Hyundai Grandeur / Sonata / Kia K5 proportions: L=4.78m, W=1.86m, H=1.45m)
  const sedanLowerGeo = loftShell([
    { z: -2.38, yBot: .30, yMid: .60, yTop: .88, wBot: .68, wMid: .82, wTop: .74, crown: .02 },
    { z: -2.26, yBot: .24, yMid: .64, yTop: .96, wBot: .82, wMid: .91, wTop: .84, crown: .03 },
    { z: -1.80, yBot: .22, yMid: .66, yTop: .99, wBot: .87, wMid: .94, wTop: .86, crown: .03 },
    { z: -1.35, yBot: .22, yMid: .66, yTop: 1.00, wBot: .89, wMid: .96, wTop: .88, crown: .03 }, // Rear fender flare
    { z: -.70,  yBot: .21, yMid: .64, yTop: .98, wBot: .86, wMid: .93, wTop: .86, crown: .025 },
    { z: .65,   yBot: .21, yMid: .63, yTop: .97, wBot: .86, wMid: .93, wTop: .86, crown: .025 },
    { z: 1.40,  yBot: .22, yMid: .64, yTop: .96, wBot: .88, wMid: .95, wTop: .87, crown: .035 }, // Front fender flare
    { z: 1.98,  yBot: .24, yMid: .60, yTop: .88, wBot: .83, wMid: .90, wTop: .80, crown: .04 },
    { z: 2.28,  yBot: .28, yMid: .54, yTop: .76, wBot: .74, wMid: .82, wTop: .70, crown: .03 },
    { z: 2.39,  yBot: .32, yMid: .50, yTop: .64, wBot: .58, wMid: .68, wTop: .58, crown: .02 },
  ])
  const sedanGlassGeo = loftShell([
    { z: -1.62, yBot: .95, yMid: 1.00, yTop: 1.04, wBot: .74, wMid: .72, wTop: .68, crown: .02 },
    { z: -1.04, yBot: .97, yMid: 1.24, yTop: 1.40, wBot: .79, wMid: .72, wTop: .62, crown: .035 },
    { z: -.18,  yBot: .96, yMid: 1.26, yTop: 1.43, wBot: .80, wMid: .73, wTop: .63, crown: .04 },
    { z: .42,   yBot: .95, yMid: 1.24, yTop: 1.40, wBot: .79, wMid: .72, wTop: .62, crown: .035 },
    { z: 1.12,  yBot: .94, yMid: 1.00, yTop: 1.04, wBot: .75, wMid: .73, wTop: .69, crown: .02 },
  ])
  const sedanRoofGeo = loftShell([
    { z: -1.06, yBot: 1.37, yMid: 1.40, yTop: 1.42, wBot: .64, wMid: .63, wTop: .58, crown: .035 },
    { z: -.18,  yBot: 1.39, yMid: 1.42, yTop: 1.45, wBot: .65, wMid: .64, wTop: .60, crown: .04 },
    { z: .44,   yBot: 1.37, yMid: 1.40, yTop: 1.42, wBot: .64, wMid: .63, wTop: .58, crown: .035 },
  ])

  // 2. Modern Korean Midsize SUV (Hyundai Palisade / Kia Sorento proportions: L=4.90m, W=1.96m, H=1.74m)
  const suvLowerGeo = loftShell([
    { z: -2.44, yBot: .36, yMid: .76, yTop: 1.16, wBot: .78, wMid: .90, wTop: .82, crown: .02 },
    { z: -2.30, yBot: .30, yMid: .78, yTop: 1.20, wBot: .88, wMid: .97, wTop: .89, crown: .03 },
    { z: -1.45, yBot: .28, yMid: .78, yTop: 1.20, wBot: .93, wMid: 1.00, wTop: .91, crown: .03 },
    { z: .65,   yBot: .28, yMid: .76, yTop: 1.18, wBot: .90, wMid: .97, wTop: .89, crown: .025 },
    { z: 1.48,  yBot: .29, yMid: .77, yTop: 1.17, wBot: .93, wMid: 1.00, wTop: .91, crown: .035 },
    { z: 2.15,  yBot: .32, yMid: .74, yTop: 1.10, wBot: .86, wMid: .94, wTop: .84, crown: .04 },
    { z: 2.40,  yBot: .36, yMid: .68, yTop: .98, wBot: .74, wMid: .84, wTop: .74, crown: .03 },
    { z: 2.48,  yBot: .40, yMid: .64, yTop: .86, wBot: .60, wMid: .72, wTop: .62, crown: .02 },
  ])
  const suvGlassGeo = loftShell([
    { z: -2.26, yBot: 1.16, yMid: 1.46, yTop: 1.66, wBot: .84, wMid: .79, wTop: .71, crown: .025 },
    { z: -1.96, yBot: 1.16, yMid: 1.48, yTop: 1.70, wBot: .85, wMid: .80, wTop: .72, crown: .03 },
    { z: .58,   yBot: 1.15, yMid: 1.47, yTop: 1.70, wBot: .85, wMid: .80, wTop: .72, crown: .03 },
    { z: 1.24,  yBot: 1.14, yMid: 1.22, yTop: 1.26, wBot: .82, wMid: .80, wTop: .75, crown: .02 },
  ])
  const suvRoofGeo = loftShell([
    { z: -2.24, yBot: 1.64, yMid: 1.69, yTop: 1.72, wBot: .73, wMid: .72, wTop: .68, crown: .03 },
    { z: .60,   yBot: 1.66, yMid: 1.70, yTop: 1.73, wBot: .74, wMid: .73, wTop: .69, crown: .03 },
  ])

  // 3. Seoul City Bus (Hyundai Elec City / New Super Aerocity proportions: L=10.6m, W=2.48m, H=2.96m)
  const busShellGeo = loftShell([
    { z: -5.30, yBot: .48, yMid: 1.55, yTop: 2.86, wBot: 1.12, wMid: 1.20, wTop: 1.12, crown: .04 },
    { z: -5.05, yBot: .40, yMid: 1.55, yTop: 2.90, wBot: 1.21, wMid: 1.25, wTop: 1.19, crown: .05 },
    { z: 4.85,  yBot: .40, yMid: 1.55, yTop: 2.90, wBot: 1.21, wMid: 1.25, wTop: 1.19, crown: .05 },
    { z: 5.22,  yBot: .44, yMid: 1.50, yTop: 2.74, wBot: 1.14, wMid: 1.20, wTop: 1.10, crown: .04 },
    { z: 5.36,  yBot: .50, yMid: 1.38, yTop: 2.52, wBot: .98, wMid: 1.08, wTop: .96, crown: .03 },
  ])

  const sedanTireGeo = makeTireGeo(.335, .24)
  const suvTireGeo = makeTireGeo(.385, .27)
  const busTireGeo = makeTireGeo(.485, .34)

  function buildCar(
    cx: number, cz: number, dir: 1 | -1, kind: 'sedan' | 'taxi' | 'suv',
    colorHex: number, plateText: string, plateStyle: 'white' | 'green' | 'yellow'
  ) {
    const g = new Group()
    g.position.set(cx, ground, cz)
    g.rotation.y = dir === 1 ? 0 : Math.PI
    g.userData.vehicleKind = kind
    root.add(g)

    const bodyMat = paint(colorHex, .16, .72)
    bodyMat.userData.vehiclePaint = true
    const isSuv = kind === 'suv'
    g.add(new Mesh(isSuv ? suvLowerGeo : sedanLowerGeo, bodyMat))
    g.add(new Mesh(isSuv ? suvGlassGeo : sedanGlassGeo, glass))
    g.add(new Mesh(isSuv ? suvRoofGeo : sedanRoofGeo, bodyMat))

    const frontZ = isSuv ? 2.46 : 2.38
    const rearZ = isSuv ? -2.44 : -2.37
    const wheelR = isSuv ? .385 : .335
    const wheelX = isSuv ? .88 : .83
    const wheelZs = isSuv ? [-1.46, 1.48] : [-1.36, 1.40]
    const tireGeo = isSuv ? suvTireGeo : sedanTireGeo

    // Recessed wheel wells, precision 5-twin-spoke alloy wheels + brake rotors, and sculpted A/B/C pillars
    for (const side of [-1, 1]) {
      for (const wz of wheelZs) {
        box(g, trimBlack, side * (wheelX - .14), wheelR + .06, wz, .18, wheelR * 1.35, wheelR * 2.15)
        addPrecisionWheel(g, side * wheelX, wheelR, wz, wheelR, isSuv ? .27 : .24, side,
          tireGeo, tireMat, alloyMat, darkRim, discMat, caliperMat)
      }
      // Sculpted painted A-pillar, dark B-pillar & painted C-pillar framing the glass
      if (!isSuv) {
        rod(g, bodyMat, side * .78, .98, 1.06, side * .64, 1.40, .42, .042, 8)
        rod(g, trimBlack, side * .79, .98, -.16, side * .65, 1.42, -.16, .036, 6)
        rod(g, bodyMat, side * .78, .98, -1.56, side * .64, 1.40, -1.02, .052, 8)
        // Chrome window beltline trim & flush door handles
        box(g, chrome, side * .84, .97, -.22, .02, .025, 2.25)
        box(g, bodyMat, side * .93, .86, .12, .04, .04, .18)
        box(g, bodyMat, side * .93, .86, -.74, .04, .04, .18)
        // Subtle door panel seam line
        box(g, trimBlack, side * .925, .60, -.16, .012, .68, .015)
      } else {
        rod(g, bodyMat, side * .84, 1.18, 1.18, side * .72, 1.68, .58, .048, 8)
        rod(g, trimBlack, side * .85, 1.18, -.28, side * .73, 1.69, -.28, .042, 6)
        rod(g, trimBlack, side * .85, 1.18, -1.22, side * .73, 1.69, -1.22, .042, 6)
        rod(g, bodyMat, side * .84, 1.18, -2.22, side * .72, 1.68, -2.02, .062, 8)
        box(g, chrome, side * .89, 1.16, -.45, .022, .028, 3.0)
        box(g, bodyMat, side * .97, 1.02, .16, .045, .045, .20)
        box(g, bodyMat, side * .97, 1.02, -.82, .045, .045, .20)
        // SUV roof rails & matte rocker cladding
        box(g, chrome, side * .68, 1.76, -.78, .045, .065, 2.55)
        box(g, trimBlack, side * .96, .34, 0, .06, .16, 2.25)
      }
      // Aerodynamic two-tone side wing mirrors with LED turn-signal strip
      const my = isSuv ? 1.22 : 1.02
      const mz = isSuv ? .86 : .78
      rod(g, trimBlack, side * (wheelX + .02), my - .04, mz, side * (wheelX + .14), my, mz - .04, .026, 6)
      box(g, bodyMat, side * (wheelX + .19), my + .01, mz - .05, .22, .12, .13)
      box(g, drlLed, side * (wheelX + .21), my + .01, mz + .018, .15, .018, .012)
    }

    // Shark-fin roof antenna & windshield wiper blades
    box(g, bodyMat, 0, isSuv ? 1.77 : 1.48, isSuv ? -1.85 : -.92, .04, .08, .16)
    rod(g, trimBlack, -.45, isSuv ? 1.18 : .97, isSuv ? 1.22 : 1.08, .12, isSuv ? 1.20 : .99, isSuv ? 1.20 : 1.06, .012, 4)
    rod(g, trimBlack, .08, isSuv ? 1.18 : .97, isSuv ? 1.22 : 1.08, .56, isSuv ? 1.20 : .99, isSuv ? 1.20 : 1.06, .012, 4)

    // Front recessed parametric radiator grille, chrome surround & lower chin splitter
    const gy = isSuv ? .74 : .56
    box(g, chrome, 0, gy, frontZ - .02, 1.18, isSuv ? .42 : .32, .06)
    box(g, grilleMat, 0, gy, frontZ + .012, 1.10, isSuv ? .36 : .26, .03)
    box(g, trimBlack, 0, isSuv ? .42 : .34, frontZ - .06, 1.54, .14, .18)

    // Multi-element LED headlights (dark housing + signature white DRL bar + dual projector lenses + amber turn)
    for (const sx of [-1, 1]) {
      const hx = sx * (isSuv ? .69 : .64)
      const hy = isSuv ? .88 : .68
      box(g, trimBlack, hx, hy, frontZ - .05, .42, .16, .10)
      box(g, drlLed, hx, hy + .055, frontZ + .005, .40, .032, .03)
      box(g, headLed, hx - sx * .06, hy - .015, frontZ + .004, .16, .075, .03)
      box(g, amberLed, hx + sx * .15, hy - .015, frontZ - .01, .08, .065, .03)
    }

    // Rear sculpted trunk lip spoiler, full-width 3D LED taillight bar, diffuser & twin chrome exhaust tips
    const ty = isSuv ? 1.04 : .86
    box(g, trimBlack, 0, ty, rearZ + .04, 1.62, .16, .08)
    box(g, tailLed, 0, ty + .02, rearZ - .008, 1.56, .052, .03)
    for (const sx of [-1, 1]) {
      box(g, tailLed, sx * .64, ty - .01, rearZ - .012, .36, .12, .04)
      box(g, drlLed, sx * .58, ty - .055, rearZ - .01, .14, .028, .03)
      // Twin chrome exhaust outlets inside matte-black lower diffuser
      rod(g, chrome, sx * .54, isSuv ? .38 : .30, rearZ + .08, sx * .54, isSuv ? .38 : .30, rearZ - .04, .048, 10)
      rod(g, trimBlack, sx * .54, isSuv ? .38 : .30, rearZ - .02, sx * .54, isSuv ? .38 : .30, rearZ - .045, .036, 10)
    }
    box(g, trimBlack, 0, isSuv ? .40 : .32, rearZ + .05, 1.56, .16, .14)

    // Korean license plates (front & rear)
    const plateMat = makePlate(plateText, plateStyle)
    box(g, plateMat, 0, isSuv ? .50 : .42, frontZ + .02, .52, .12, .02)
    box(g, plateMat, 0, isSuv ? .64 : .56, rearZ - .015, .52, .12, .02)

    if (kind === 'taxi') {
      // Seoul taxi glowing amber roof dome cap & door badges
      box(g, trimBlack, 0, 1.46, -.12, .48, .04, .24)
      box(g, taxiCap, 0, 1.55, -.12, .42, .15, .20)
      for (const sx of [-.94, .94]) {
        box(g, taxiBadge, sx, .72, .08, .015, .22, .62)
      }
    }
  }

  function buildBus(
    cx: number, cz: number, dir: 1 | -1, livery: 'blue' | 'green',
    routeNum: string, routeText: string, plateText: string
  ) {
    const g = new Group()
    g.position.set(cx, ground, cz)
    g.rotation.y = dir === 1 ? 0 : Math.PI
    g.userData.vehicleKind = 'bus'
    root.add(g)

    const mainCol = livery === 'blue' ? 0x1b5ca8 : 0x009944
    const bodyMat = paint(mainCol, .24, .54)
    bodyMat.userData.vehiclePaint = true
    const whiteTrim = paint(0xeef1ee, .30, .28)
    g.add(new Mesh(busShellGeo, bodyMat))

    // Seoul bus crisp white horizontal stripe & lower dark bumper fascia
    box(g, whiteTrim, 0, .94, -.04, 2.52, .34, 10.22)
    box(g, trimBlack, 0, .54, 5.26, 2.22, .26, .24)
    // Large curved wraparound front windshield & rear glass
    box(g, glass, 0, 1.88, 5.32, 2.18, 1.18, .08)
    box(g, glass, 0, 1.98, -5.29, 2.12, .92, .06)
    // Side panoramic passenger window bands + folding entry doors + black mullions
    for (const sx of [-1.255, 1.255]) {
      box(g, glass, sx, 1.92, -.18, .04, 1.08, 9.25)
      for (let wz = -4.2; wz <= 4.2; wz += 1.65) {
        box(g, trimBlack, sx * 1.004, 1.92, wz, .05, 1.12, .08)
      }
    }
    // Glowing amber/green Seoul bus LED route board (front & curb side)
    const busSign = makeBusSign(routeNum, routeText)
    box(g, trimBlack, 0, 2.56, 5.28, 1.62, .34, .08)
    box(g, busSign, 0, 2.56, 5.33, 1.54, .28, .02)
    box(g, busSign, -1.275, 2.48, 2.8, .02, .24, 1.18)

    // Sculpted rooftop battery/HVAC aerodynamic fairing pod
    box(g, whiteTrim, 0, 3.04, -.35, 1.78, .28, 3.85)
    box(g, trimBlack, 0, 3.05, -.35, 1.52, .30, 3.10)

    // Twin cantilevered bus wing mirrors, LED headlights, rear vertical LED lamps & precision bus wheels
    for (const side of [-1, 1]) {
      rod(g, trimBlack, side * 1.22, 2.28, 5.10, side * 1.48, 2.16, 5.44, .026, 6)
      box(g, trimBlack, side * 1.48, 2.00, 5.46, .12, .34, .08)
      box(g, headLed, side * .88, .76, 5.34, .38, .16, .05)
      box(g, amberLed, side * 1.06, .76, 5.32, .10, .14, .05)
      box(g, tailLed, side * .96, .92, -5.31, .28, .38, .05)
      for (const wz of [-3.15, 2.95]) {
        box(g, trimBlack, side * 1.16, .56, wz, .22, .86, 1.24)
        addPrecisionWheel(g, side * 1.14, .485, wz, .485, .34, side,
          busTireGeo, tireMat, alloyMat, darkRim, discMat, trimBlack)
      }
    }
    const plateMat = makePlate(plateText, 'yellow')
    box(g, plateMat, 0, .56, 5.38, .58, .14, .02)
    box(g, plateMat, 0, .58, -5.32, .58, .14, .02)
  }

  // Load HIGH-POLY PBR GLB vehicle prototypes once (Khronos CarConcept.glb + Poly Haven CC0 car_hq.glb)
  const gltfLoader = new GLTFLoader()
  const loadProto = async (file: string, targetLen: number) => {
    try {
      const gltf = await gltfLoader.loadAsync(`models/${file}`)
      const model = gltf.scene
      const b0 = new Box3().setFromObject(model)
      const sz0 = b0.getSize(new Vector3())
      const scale = targetLen / Math.max(sz0.z, sz0.x, .01)
      model.scale.setScalar(scale)
      if (sz0.x > sz0.z * 1.1) model.rotation.y = Math.PI / 2
      model.updateMatrixWorld(true)
      const b1 = new Box3().setFromObject(model)
      const c1 = b1.getCenter(new Vector3())
      model.position.set(-c1.x, -b1.min.y, -c1.z)
      model.traverse(o => {
        if (!(o instanceof Mesh)) return
        o.castShadow = true
        o.receiveShadow = true
      })
      return { model, halfZ: (b1.max.z - b1.min.z) * .5 }
    } catch {
      return null
    }
  }
  const [protoConcept, protoHq, protoBus] = await Promise.all([
    loadProto('car_concept.glb', 4.78),
    loadProto('car_hq.glb', 4.72),
    loadProto('bus_hq.glb', 10.8),
  ])
  const placeGlbCar = (
    proto: { model: Group, halfZ: number } | null,
    cx: number, cz: number, dir: 1 | -1, plateText: string, plateStyle: 'white' | 'green' | 'yellow',
    fallback: () => void
  ) => {
    if (!proto) { fallback(); return }
    const wrap = new Group()
    wrap.position.set(cx, ground, cz)
    wrap.rotation.y = dir === 1 ? 0 : Math.PI
    wrap.userData.vehicleKind = 'glb'
    wrap.add(proto.model.clone(true))
    const plateMat = makePlate(plateText, plateStyle)
    box(wrap, plateMat, 0, .44, proto.halfZ + .02, .50, .12, .02)
    box(wrap, plateMat, 0, .48, -proto.halfZ - .02, .50, .12, .02)
    root.add(wrap)
  }

  const placeGlbBus = (
    proto: { model: Group, halfZ: number } | null,
    cx: number, cz: number, dir: 1 | -1, scheme: 'blue' | 'green',
    plateText: string, fallback: () => void
  ) => {
    if (!proto) { fallback(); return }
    const wrap = new Group()
    wrap.position.set(cx, ground, cz)
    wrap.rotation.y = dir === 1 ? 0 : Math.PI
    wrap.userData.vehicleKind = 'bus'
    const busClone = proto.model.clone(true)
    const liveryHex = scheme === 'blue' ? 0x1852a4 : 0x1b8a48
    busClone.traverse(o => {
      if (!(o instanceof Mesh) || !(o.material instanceof MeshStandardMaterial)) return
      const name = (o.material.name || '').toLowerCase()
      // Tint main bus body panels into Seoul Blue (간선) or Seoul Green (지선) livery
      if (name.includes('putih') || name.includes('krem') || name.includes('coklat') || name.includes('abu') || name.includes('material.002')) {
        const m = o.material.clone()
        m.color.setHex(liveryHex)
        m.roughness = .30
        m.metalness = .32
        m.userData.vehiclePaint = true
        o.material = m
      } else if (name.includes('lampu nyala') || name.includes('lampu kuning')) {
        const m = o.material.clone()
        m.emissive.setHex(0xfff4d0)
        m.emissiveIntensity = 2.4
        o.material = m
      } else if (name.includes('lampu merah')) {
        const m = o.material.clone()
        m.emissive.setHex(0xff1e1e)
        m.emissiveIntensity = 2.4
        o.material = m
      }
    })
    wrap.add(busClone)
    const plateMat = makePlate(plateText, 'yellow')
    box(wrap, plateMat, 0, .52, proto.halfZ + .02, .56, .14, .02)
    box(wrap, plateMat, 0, .54, -proto.halfZ - .02, .56, .14, .02)
    root.add(wrap)
  }

  // Place HIGH-POLY PBR GLB cars + HIGH-POLY GLB Seoul Blue/Green City Buses + sculpted Seoul Taxi along Achasan-ro
  placeGlbCar(protoConcept, -5.55, 16.0, -1, '128가 4920', 'white',
    () => buildCar(-5.55, 16.0, -1, 'sedan', 0x262c32, '128가 4920', 'white'))
  buildCar(-1.85, 8.5, 1, 'taxi', 0xe85a1c, '서울 31바 4821', 'yellow')       // Sculpted Seoul Orange Taxi (+Z)
  placeGlbCar(protoHq, -1.95, -23.0, 1, '842다 1905', 'green',
    () => buildCar(-1.95, -23.0, 1, 'suv', 0xeaece8, '842다 1905', 'green'))
  placeGlbCar(protoConcept, -2.05, 34.0, 1, '304나 7712', 'white',
    () => buildCar(-2.05, 34.0, 1, 'sedan', 0x24364c, '304나 7712', 'white'))
  placeGlbCar(protoHq, -5.55, 29.0, -1, '72노 3180', 'white',
    () => buildCar(-5.55, 29.0, -1, 'sedan', 0xd8dce0, '72노 3180', 'white'))
  placeGlbBus(protoBus, -5.65, -2.5, -1, 'blue', '서울 74사 2016',
    () => buildBus(-5.65, -2.5, -1, 'blue', '302', '성수역 · 강남', '서울 74사 2016'))
  placeGlbBus(protoBus, -5.65, -39.0, -1, 'green', '서울 74사 8104',
    () => buildBus(-5.65, -39.0, -1, 'green', '2016', '성수 · 왕십리', '서울 74사 8104'))
}

export function ruinAchasanVehicles(root: Group) {
  const fleet = root.getObjectByName('성수역・도로차량')
  if (!(fleet instanceof Group)) return
  const rustTint = new Color(0x523420)
  const deadGlass = paint(0x1f2826, .68, .22)
  const moss = paint(0x2e5c26, .88, .02)
  const rustChunk = paint(0x5e341e, .86, .34)

  fleet.children.forEach((veh, idx) => {
    if (!(veh instanceof Group)) return
    const isBus = veh.userData.vehicleKind === 'bus'
    veh.position.y -= isBus ? .18 : .14
    veh.rotation.z = (idx % 2 === 0 ? 1 : -1) * (isBus ? .04 : .065)
    veh.rotation.x = (idx % 3 === 0 ? .025 : -.02)
    veh.traverse(o => {
      if (!(o instanceof Mesh)) return
      const mat = o.material as MeshStandardMaterial
      if (!mat) return
      if (mat.emissiveIntensity && mat.emissiveIntensity > 0) {
        const dead = mat.clone()
        dead.emissiveIntensity = 0
        dead.color.multiplyScalar(.22)
        dead.roughness = .88
        o.material = dead
      } else if (mat.userData?.vehiclePaint) {
        const rusted = mat.clone()
        rusted.color.lerp(rustTint, .62)
        rusted.roughness = .88
        rusted.metalness = .24
        o.material = rusted
      } else if (mat.metalness > .85 && mat.roughness < .12) {
        o.material = deadGlass
      }
    })
    if (isBus) {
      box(veh, moss, .2, 2.94, 1.4, 1.9, .14, 3.2, .02, .05, .03)
      box(veh, moss, -.3, 2.94, -2.2, 1.7, .12, 2.8)
      box(veh, rustChunk, 0, 1.25, 5.36, 1.8, .35, .04)
    } else {
      box(veh, moss, 0, 1.46, -.25, 1.18, .12, 1.35, .02, .1, 0)
      box(veh, moss, .15, .94, 1.55, 1.25, .10, .82, .12, 0, 0)
      box(veh, rustChunk, -.2, .68, 2.38, 1.05, .20, .04)
    }
  })
}
