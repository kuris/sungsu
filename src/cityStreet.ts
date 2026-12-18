import { CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Shape, TorusGeometry } from 'three'
import { box, label, paint, rod } from './parts'
import { concrete, paving } from './surface'
import { texture } from './cityAtlas'
import { buildAchasanVehicles } from './vehicles'
import { buildStreetLife } from './streetLife'

type Random = () => number

// Branchlets drawn at several depths in each crown. Each twig forks into
// smaller clusters so the outlines remain irregular against a bright sky.
function leaves(rand: Random) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')!
  const colors = ['#72833a', '#51672d', '#44572a', '#687e38', '#8e9241', '#39472b']
  function fork(x: number, y: number, length: number, angle: number, level: number) {
    const endX = x + Math.sin(angle) * length
    const endY = y - Math.cos(angle) * length
    c.beginPath()
    c.strokeStyle = '#423927'
    c.lineWidth = level * 1.3
    c.moveTo(x, y)
    c.lineTo(endX, endY)
    c.stroke()
    if (level > 1) {
      for (const dir of [-1, 0, 1]) fork(endX, endY, length * .64, angle + (dir + rand() - .5) * .7, level - 1)
      return
    }
    for (let i = 0; i < 83; i++) {
      const radius = Math.sqrt(rand()) * 62
      const a = rand() * Math.PI * 2
      c.fillStyle = colors[Math.floor(rand() * colors.length)]
      c.beginPath()
      c.ellipse(endX + radius * Math.sin(a), endY + radius * Math.cos(a),
        1 + rand() * 4, 4 + rand() * 8, rand() * Math.PI, 0, Math.PI * 2)
      c.fill()
    }
  }
  for (const dir of [-1, 0, 1]) fork(256, 443, 118, dir * .55, 4)
  const map = texture(c)
  const m = new MeshStandardMaterial({
    map, alphaTest: .48, roughness: .82, side: DoubleSide,
  })
  m.userData = { organic: true, finish: 'crown' }
  return m
}

function avenue(scene: Group, rand: Random) {
  const branch = paint(0x45372a, .82)
  const crown = leaves(rand)
  const plane = new PlaneGeometry()
  return (x: number, y: number, z: number, h: number) => {
    rod(scene, branch, x, y, z, x, y + .81 * h, z, .18, 7)
    for (let i = 0; i < 12; i++) {
      const angle = 2.4 * i
      const reach = (1 - i / 15) * h * (.175+.107*rand())
      const px = x + reach * Math.cos(angle)
      const pz = z + reach * Math.sin(angle)
      const py = y + h * (.5 + .032 * i)
      rod(scene, branch, x, py - .17 * h, z, px, py, pz, .069, 5)
      for (let j = 0; j < 5; j++) {
        const mesh = new Mesh(plane, crown)
        const s = (.19 + rand() * .23) * h
        mesh.position.set(px, py + .074 * h, pz)
        mesh.rotation.set(rand() * 1.6 - .8, j * .79 + angle, rand() * 2 - 1)
        mesh.scale.set(s, s, 1)
        scene.add(mesh)
      }
    }
  }
}

const ground = -11.2

function weatheredConcrete() {
  const mat = label(512, 512, c => {
    const rnd = (s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 })(9021)
    c.fillStyle = '#b4b8ba'
    c.fillRect(0, 0, 512, 512)
    // Concrete formwork panel grid & tie-rod holes
    for (let y = 0; y < 512; y += 128) {
      c.fillStyle = '#8b909466'
      c.fillRect(0, y, 512, 3)
      c.fillStyle = '#d6dadc44'
      c.fillRect(0, y + 3, 512, 2)
      for (let x = 0; x < 512; x += 128) {
        c.fillStyle = '#8b909455'
        c.fillRect(x, y, 2, 128)
        for (const [dx, dy] of [[32, 32], [96, 32], [32, 96], [96, 96]]) {
          c.fillStyle = '#6f7478aa'
          c.beginPath()
          c.arc(x + dx, y + dy, 4, 0, Math.PI * 2)
          c.fill()
        }
      }
    }
    // Subtle vertical rain weathering streaks & concrete mottling
    for (let i = 0; i < 65; i++) {
      const x = rnd() * 512, w = 2 + rnd() * 14, h = 60 + rnd() * 340
      const g = c.createLinearGradient(x, 0, x, h)
      g.addColorStop(0, 'rgba(85,90,92,0.16)')
      g.addColorStop(1, 'rgba(85,90,92,0)')
      c.fillStyle = g
      c.fillRect(x, rnd() * 140, w, h)
    }
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(60,64,66,0.06)'
      c.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 6, 2 + rnd() * 6)
    }
  }, .04)
  mat.roughness = .76
  mat.metalness = .04
  return mat
}

function hazardStripe() {
  return label(256, 256, c => {
    c.fillStyle = '#f2c200'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#1b1d1c'
    c.transform(1, 0, -.75, 1, 0, 0)
    for (let x = -256; x < 512; x += 64) c.fillRect(x, 0, 32, 256)
  })
}

function distribution(scene: Group, x: number, rand: Random) {
  const pole = paint(0x958f81, .89)
  const insulator = paint(0xc1c2af, .4)
  const arm = paint(0x767775, .45, .45)
  const line = paint(0x222425, .55)
  const transformer = paint(0x848888, .56, .5)
  const stripe = hazardStripe()
  const roadSign = label(384, 112, c => {
    c.fillStyle = '#144c8c'
    c.fillRect(0, 0, 384, 112)
    c.strokeStyle = '#ffffff'
    c.lineWidth = 6
    c.strokeRect(5, 5, 374, 102)
    c.fillStyle = '#ffffff'
    c.textAlign = 'center'
    c.font = '800 44px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('아차산로 · 연무장길', 192, 54)
    c.font = '600 22px Arial,sans-serif'
    c.fillText('Achasan-ro / Yeonmujang-gil', 192, 92)
  })
  const rungs = [.1, -.1]
  const circuits = [
    [-1.24, .19, .014], [.12, .19, .013], [1.24, .19, .014],
    [-.82, -2.49, .035], [-.54, -2.5, .019], [.92, -2.53, .025],
    [.52, -3.58, .029], [.32, -4.18, .031], [.48, -4.46, .017],
    [-.35, -3.85, .024], [.05, -4.02, .022],
  ]
  let last: { z: number, h: number } | undefined
  for (let z = -108; z < 130; z += 22 + rand() * 6) {
    const h = 5.4 + rand() * 1.7
    const near = Math.abs(z) < 82
    rod(scene, pole, x, -7.5, z, x, h + .4, z, .148, 9)
    // Korean black-and-yellow diagonal safety wrap at lower pole base
    rod(scene, stripe, x, -7.2, z, x, -5.55, z, .156, 9)
    if (near && Math.abs(z) < 42) {
      box(scene, roadSign, x, -3.4, z + .18, 1.05, .31, .03)
    }
    box(scene, arm, x, h, z + .16, 2.84, .12, .09)
    box(scene, arm, x, h - 2.69, z + .17, 2.17, .1, .1)
    box(scene, arm, x + .29, h - 4.18, z + .19, 1.15, .1, .09)
    for (const s of [-1, 1]) {
      rod(scene, arm, x, h - 1, z + .16, x + s * 1.16, h, z + .16, .035, 5)
      if (!near || rand() < .27) continue
      const tx = x + s * .63
      rod(scene, transformer, tx, h - 2.61, z, tx, h - 1.54, z, .36, 10)
      rod(scene, arm, tx, h - 1.55, z, tx, h - 1.45, z, .39, 10)
      for (const a of [-1, 1]) {
        const dx = a * .16
        rod(scene, insulator, tx + dx, h - 1.5, z, tx + dx, h - 1.27, z, .061, 6)
        rod(scene, line, tx + dx, h - 1.27, z, tx + dx * 2, h, z + .16, .017, 5)
      }
    }
    if (near) {
      box(scene, transformer, x, h - 3.48, z + .27, .57, .53, .29)
      for (let i = 0; i < 13; i++) {
        box(scene, arm, x + rungs[i % 2] * 2, h - 5.2 + .36 * i, z, .29, .033, .034)
      }
      for (let i = 0; i < 8; i++) {
        rod(scene, arm, x, h - i * .76, z, x, h - i * .76 + .07, z, .17)
      }
    }
    for (const [offset, dy, radius] of circuits) {
      const cx = x + offset
      if (dy > -3) rod(scene, insulator, cx, h + dy - .23, z + .16, cx, h + dy, z + .16, .062)
      if (!last) continue
      const sag = .28 + radius * 11 + rand() * .18
      const steps = near ? 7 : 4
      const height = (t: number) => last!.h + (h - last!.h) * t + dy - sag * 4 * t * (1 - t)
      const span = z - last.z
      for (let j = 0; j < steps; j++) {
        const a = j / steps
        const b = (j + 1) / steps
        rod(scene, line, cx, height(a), last.z + a * span + .16,
          cx, height(b), last.z + b * span + .16, radius, 4)
      }
    }
    last = { z, h }
  }
}

function viaduct(scene: Group, x: number) {
  const cast = concrete('concrete_floor_worn_001', 0xa6a3a0, .84, .4)
  const iron = paint(0x63635e, .55, .32)
  const dark = paint(0x47433d, .88)
  const cap = paint(0xaca9a1, .82)
  const signal = label(256, 128, c => {
    c.fillStyle = '#d7d4c0'
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#292624'
    c.font = '800 101px sans-serif'
    c.fillText('1 5', 81, 96)
    c.fillRect(14, 22, 17, 81)
    c.fillRect(41, 22, 11, 81)
  })
  const edge = Math.sign(x)
  const inner = x - edge * .18
  box(scene, dark, x, -1.14, 0, .24, 2.2, 360)
  box(scene, cast, x - edge * .28, -1.965, 0, .39, .57, 360)
  for (let z = -178.5; z < 180; z += 3) {
    box(scene, cast, x, -1.13, z, .3, 2.24, 2.983)
    box(scene, cap, x, 0, z, .346, .099, 2.985)
    if (Math.abs(z) > 84) continue
    for (const y of [-.8, -.98]) rod(scene, dark, inner, y, z - 1.5, inner, y, z + 1.5, .04)
    box(scene, iron, x - edge * .22, -.88, z, .09, .42, .088)
    if ((z - 1.5) % 24 === 0) {
      box(scene, iron, x - edge * .2, -.49, z, .09, .38, .55)
      box(scene, signal, x - edge * .252, -.49, z, .51, .31, .01, 0, -edge * Math.PI / 2)
    }
  }
}

// The pointed orange entrance of the Junjo shopping street, beyond the
// north exit. The lettering, backboard and the arch have separate depths.
function shoppingStreet(scene: Group) {
  const g = new Group()
  scene.add(g)
  g.position.set(29, ground + 7.62, -3.18)
  g.rotation.y = -Math.PI / 2
  const rust = paint(0xb54b28, .63, .23)
  const steel = paint(0x563a32, .61, .45)
  const ivory = paint(0xe7daba, .73)
  const glow = paint(0xffebc1, .46, .06, .88)
  const ribbon = new Shape()
  ribbon.moveTo(-3.46, .01)
  ribbon.quadraticCurveTo(-2.84, 1.93, 0, 3.05)
  ribbon.quadraticCurveTo(2.84, 1.93, 3.46, .01)
  ribbon.lineTo(3, .01)
  ribbon.quadraticCurveTo(2.26, 1.73, 0, 2.67)
  ribbon.quadraticCurveTo(-2.26, 1.73, -3, .01)
  ribbon.closePath()
  const arch = new Mesh(new ExtrudeGeometry(ribbon, {
    bevelSize: .033, bevelThickness: .03, bevelSegments: 1, depth: .75,
  }), rust)
  g.add(arch)
  const panel = new Shape()
  panel.moveTo(-3.1, .29)
  panel.lineTo(-2.91, .6)
  panel.quadraticCurveTo(-1.17, 2.24, 0, 2.58)
  panel.quadraticCurveTo(1.17, 2.24, 2.91, .6)
  panel.lineTo(3.1, .29)
  panel.closePath()
  const board = new Mesh(new ExtrudeGeometry(panel, { depth: .42, bevelEnabled: false }), ivory)
  board.position.z = .15
  g.add(board)
  for (const side of [-1, 1]) {
    rod(g, steel, side * 3.92, -7.62, .29, side * 3.92, .72, .29, .158, 12)
    box(g, rust, side * 3.92, .71, .33, .72, 2.15, .82)
    box(g, rust, side * 3.44, .82, .29, .64, .88, .57)
    for (const x of [side * .57, side * 1.77]) {
      box(g, steel, x, .252, .34, .42, .09, .39)
      box(g, glow, x, .146, .34, .31, .22, .31)
    }
  }
  rod(g, steel, -3.92, -.74, .28, 3.92, -.74, .28, .041)
  function letters(text: string, color: string, width: number, height: number, y: number) {
    const material = label(1024, 224, c => {
      c.font = '900 184px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      const dx = 1024 / text.length
      for (let i = 0; i < text.length; i++) {
        c.fillStyle = '#564739'
        c.fillText(text[i], dx * (i + .5) + 6, 135, dx * .9)
        c.fillStyle = color
        c.fillText(text[i], dx * (i + .5), 119, dx * .9)
      }
    }, .13)
    material.alphaTest = .42
    const mesh = new Mesh(new PlaneGeometry(width, height), material)
    mesh.position.set(0, y, .62)
    g.add(mesh)
  }
  letters('성수동', '#a63f2c', 2.24, .76, 1.67)
  letters('연무장 카페거리', '#00a84d', 4.65, .78, .82)
}

export async function streets(scene: Group, rand: Random) {
  const asphalt = concrete('asphalt_02', 0x7e7d7a, .86, .38)
  const curb = paint(0xc4c6c4, .78)
  const ivory = paint(0xe8e6dc, .76)
  const yellowLine = paint(0xf4c400, .68)
  const chrome = paint(0x9c9e9d, .45, .52)
  const lamp = paint(0xffecd5, .47, 0, 1.21)
  const greenRail = paint(0x1f6b43, .46, .48)
  const bollardGrey = paint(0x8c9194, .42, .52)
  const orangePost = paint(0xff6210, .42, .12)
  const ledLight = paint(0xf0fff8, .18, .08, 4.4)
  const tree = avenue(scene, rand)
  const roadSign = label(512, 128, c => {
    c.fillStyle = '#144c8c'
    c.fillRect(0, 0, 512, 128)
    c.strokeStyle = '#ffffff'
    c.lineWidth = 6
    c.strokeRect(6, 6, 500, 116)
    c.fillStyle = '#ffffff'
    c.textAlign = 'center'
    c.font = '800 46px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('← 24  연무장7길', 256, 62)
    c.font = '600 26px Arial,sans-serif'
    c.fillText('Yeonmujang 7-gil', 256, 102)
  })
  const seongsuBeamSign = label(512, 160, c => {
    c.fillStyle = '#ffcf10'
    c.fillRect(0, 0, 512, 160)
    c.fillStyle = '#182420'
    c.fillRect(10, 10, 492, 140)
    c.fillStyle = '#00a84d'
    c.fillRect(10, 118, 492, 32)
    c.fillStyle = '#ffffff'
    c.textAlign = 'center'
    c.font = '900 72px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('성 수 역', 256, 86)
    c.font = '700 24px Arial,sans-serif'
    c.fillText('211  SEONGSU STATION', 256, 142)
  }, .35)
  const heightLimit = label(256, 256, c => {
    c.clearRect(0, 0, 256, 256)
    c.fillStyle = '#ffffff'
    c.beginPath()
    c.arc(128, 128, 120, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = '#d41b1b'
    c.lineWidth = 22
    c.beginPath()
    c.arc(128, 128, 106, 0, Math.PI * 2)
    c.stroke()
    c.fillStyle = '#1a1d1f'
    c.textAlign = 'center'
    c.font = '900 72px Arial,sans-serif'
    c.fillText('4.5m', 128, 152)
    c.beginPath()
    c.moveTo(128, 32); c.lineTo(108, 62); c.lineTo(148, 62); c.closePath(); c.fill()
    c.beginPath()
    c.moveTo(128, 224); c.lineTo(108, 194); c.lineTo(148, 194); c.closePath(); c.fill()
  }, .12)
  heightLimit.transparent = true

  const roadStencil = label(512, 512, c => {
    c.clearRect(0, 0, 512, 512)
    c.fillStyle = 'rgba(242,240,232,0.88)'
    c.textAlign = 'center'
    c.font = '900 112px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('아차산로', 256, 175)
    c.font = '900 184px Arial,sans-serif'
    c.fillText('50', 256, 405)
  })
  roadStencil.transparent = true
  roadStencil.depthWrite = false

  // Asphalt base at actual Seongsu ground elevation (Y = -11.2)
  paving(scene, asphalt, 0, 0, 516, 530, 5, ground)
  for (const side of [1, -1]) {
    const outer = side === 1 ? 8.5 : -16
    viaduct(scene, outer)
    // Streetlights, blue road signs & balanced street trees (avoiding blocking Exit 4 / shops)
    const walkX = outer + side * 2.15
    for (let z = -85; z < 96; z += 18) {
      rod(scene, chrome, walkX, ground, z, walkX, ground + 7.2, z, .081)
      rod(scene, chrome, walkX, ground + 7.05, z, walkX - side * 1.46, ground + 7.52, z, .055)
      box(scene, chrome, walkX - side * 1.49, ground + 7.48, z, .74, .16, .37)
      box(scene, lamp, walkX - side * 1.49, ground + 7.39, z, .625, .068, .33)
      if (Math.abs(z) < 36) {
        box(scene, roadSign, walkX + side * .64, ground + 4.35, z, 1.32, .34, .04)
      }
      // Keep Exit 3/4/Musinsa Skybridge sightline AND West Corridor/Exits 1-2 clear of clipping street trees
      const clearSight = (side === 1 && z > -38 && z < 16) || (side === -1 && z > -46 && z < -10)
      if (!clearSight) {
        const tg = new Group()
        tg.userData.eraTag = 'post1980'
        scene.add(tg)
        const prevLen = scene.children.length
        tree(walkX + side * 1.6, ground + .12, z + 6.0, 6.4 + rand() * 2.4)
        while (scene.children.length > prevLen) tg.add(scene.children[prevLen])
      }
    }
  }
  // Selective back-alley utility poles & thin overhead telecom wires along north shop edge (Spot 1 realism)
  const poleMat = paint(0x9a9c98, .85)
  const wireMat = paint(0x232527, .6)
  for (let z = -54; z <= 54; z += 27) {
    const px = 15.6
    rod(scene, poleMat, px, ground, z, px, ground + 9.6, z, .135, 8)
    box(scene, chrome, px, ground + 9.1, z, 1.6, .08, .08)
    if (z < 54) {
      for (const [dx, dy] of [[-.6, 9.15], [0, 9.15], [.6, 9.15], [.2, 8.7], [-.2, 8.5]]) {
        rod(scene, wireMat, px + dx, ground + dy, z, px + dx, ground + dy, z + 27, .016, 4)
      }
    }
  }

  // 4-lane Achasan-ro carriageway running directly underneath the elevated viaduct
  const roadCenter = -3.75
  // Korean standard square concrete sidewalk paving tiles (한국 표준 사각 보도블록: 컬러 + 범프/러프니스 디테일)
  const sidewalkBlock = label(512, 512, c => {
    const rnd = (s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 })(4421)
    c.fillStyle = '#484c4e'; c.fillRect(0, 0, 512, 512)
    const tile = 64
    for (let y = 0; y < 512; y += tile) {
      for (let x = 0; x < 512; x += tile) {
        const v = 136 + Math.floor(rnd() * 28)
        const warm = rnd() < .35 ? 6 : -3
        c.fillStyle = `rgb(${v + warm},${v},${v - 3})`
        c.fillRect(x + 3, y + 3, tile - 6, tile - 6)
        // Subtle bevel highlight & shadow on each square tile edge
        c.fillStyle = 'rgba(255,255,255,0.14)'
        c.fillRect(x + 3, y + 3, tile - 6, 3)
        c.fillRect(x + 3, y + 3, 3, tile - 6)
        c.fillStyle = 'rgba(20,24,26,0.18)'
        c.fillRect(x + 3, y + tile - 6, tile - 6, 3)
        c.fillRect(x + tile - 6, y + 3, 3, tile - 6)
      }
    }
    // Fine concrete aggregate speckles & urban foot-traffic wear
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(30,34,36,0.09)'
      c.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 3, 2 + rnd() * 3)
    }
  })
  sidewalkBlock.roughness = .84
  sidewalkBlock.metalness = .04
  if (sidewalkBlock.map) {
    sidewalkBlock.map.wrapS = sidewalkBlock.map.wrapT = 1000
    sidewalkBlock.map.anisotropy = 8
  }
  sidewalkBlock.bumpMap = sidewalkBlock.map
  sidewalkBlock.bumpScale = .042
  sidewalkBlock.roughnessMap = sidewalkBlock.map
  paving(scene, sidewalkBlock, 12.2, 0, 14.5, 220, 2.4, ground + .06)
  paving(scene, sidewalkBlock, -19.8, 0, 14.5, 220, 2.4, ground + .06)

  for (const s of [-1, 1]) {
    box(scene, curb, roadCenter + s * 8.4, ground + .08, 0, 2.2, .16, 278)
    box(scene, ivory, roadCenter + s * 7.05, ground + .018, 0, .14, .02, 278)
    box(scene, yellowLine, roadCenter + s * .14, ground + .02, 0, .12, .02, 278)
    for (let z = -117; z < 120; z += 9) {
      box(scene, ivory, roadCenter + s * 3.55, ground + .02, z, .14, .025, 4.43)
    }
    // Korean dark-green steel pedestrian guardrails & grey bollards along road/sidewalk border
    const railX = roadCenter + s * 7.42
    for (const ry of [.42, .84]) {
      box(scene, greenRail, railX, ground + ry, 0, .06, .055, 220)
    }
    for (let z = -108; z <= 108; z += 2.4) {
      box(scene, greenRail, railX, ground + .48, z, .065, .92, .065)
      if (Math.abs(z) % 7.2 < 2.4) {
        const bx = roadCenter + s * 7.88
        rod(scene, bollardGrey, bx, ground + .08, z, bx, ground + .86, z, .075, 10)
        rod(scene, ivory, bx, ground + .72, z, bx, ground + .80, z, .078, 10)
      }
      // Road curb storm-drain steel grates (우수 배수로 그레이팅) every 12 m
      if (Math.abs(z) % 12 < 2.4) {
        box(scene, paint(0x363a3c, .58, .62), roadCenter + s * 6.82, ground + .018, z, .48, .02, .95)
      }
    }
    // White painted road stencils ("아차산로" + "50") & crosswalk-ahead diamonds (◇) on all lanes
    const lane50 = label(256, 256, c => {
      c.clearRect(0, 0, 256, 256)
      c.fillStyle = 'rgba(242,240,232,0.88)'
      c.textAlign = 'center'
      c.font = '900 164px Arial,sans-serif'
      c.fillText('50', 128, 184)
    })
    lane50.transparent = true
    lane50.depthWrite = false
    const diamond = label(256, 512, c => {
      c.clearRect(0, 0, 256, 512)
      c.strokeStyle = 'rgba(242,240,232,0.88)'
      c.lineWidth = 22
      c.beginPath()
      c.moveTo(128, 28); c.lineTo(222, 256); c.lineTo(128, 484); c.lineTo(34, 256); c.closePath()
      c.stroke()
    })
    diamond.transparent = true
    diamond.depthWrite = false
    for (const z of [-26, 8, 42]) {
      const m = new Mesh(new PlaneGeometry(3.2, 5.4), roadStencil)
      m.position.set(roadCenter + s * 1.9, ground + .028, z)
      m.rotation.set(-Math.PI / 2, 0, s > 0 ? 0 : Math.PI)
      scene.add(m)
      const m2 = new Mesh(new PlaneGeometry(2.1, 2.5), lane50)
      m2.position.set(roadCenter + s * 5.2, ground + .028, z)
      m2.rotation.set(-Math.PI / 2, 0, s > 0 ? 0 : Math.PI)
      scene.add(m2)
    }
    for (const dz of [-18, -3]) {
      for (const lx of [1.9, 5.2]) {
        const dm = new Mesh(new PlaneGeometry(1.15, 2.3), diamond)
        dm.position.set(roadCenter + s * lx, ground + .028, dz)
        dm.rotation.set(-Math.PI / 2, 0, 0)
        scene.add(dm)
      }
    }
  }
  // Korean overhead traffic signal gantry (신호등) at Achasan-ro crosswalk (z = -11)
  const sigPole = paint(0x3a4042, .45, .58)
  const sigGreen = paint(0x1cff74, .15, .1, 4.5)
  const sigRed = paint(0xff2820, .15, .1, 4.2)
  rod(scene, sigPole, 3.6, ground, -11, 3.6, ground + 6.4, -11, .13, 10)
  rod(scene, sigPole, 3.6, ground + 6.1, -11, -7.8, ground + 6.1, -11, .09, 10)
  for (const sx of [-1.8, -5.6]) {
    box(scene, paint(0x1a1e20, .55, .3), sx, ground + 5.75, -11, 1.38, .42, .32)
    rod(scene, sigRed, sx - .42, ground + 5.75, -10.83, sx - .42, ground + 5.75, -10.8, .12, 12)
    rod(scene, sigGreen, sx + .42, ground + 5.75, -10.83, sx + .42, ground + 5.75, -10.8, .12, 12)
  }

  // High-poly 3D Bicycle Builder (shared for Seoul Bike 따릉이 & commuter shelter bikes)
  const bikeGreen = paint(0x16ab56, .34, .32)
  const bikeWhite = paint(0xf4f6f4, .32, .22)
  const tireBlack = paint(0x1b1d1f, .84, .06)
  const rimChrome = paint(0xd4dadf, .22, .86)
  const darkMetal = paint(0x282c30, .42, .68)
  const saddleMat = paint(0x1c1e20, .62, .12)
  const headLightMat = new MeshStandardMaterial({ color: 0xfff8e0, emissive: 0xffe8a0, emissiveIntensity: 1.4, roughness: .2 })
  const tailRefMat = new MeshStandardMaterial({ color: 0xcc2020, emissive: 0xff2820, emissiveIntensity: 1.1, roughness: .25 })

  const wheelTireGeo = new TorusGeometry(.305, .032, 12, 32)
  const wheelRimGeo = new TorusGeometry(.278, .012, 8, 28)
  const fenderGeo = new TorusGeometry(.336, .015, 8, 18, Math.PI * .78)
  const hubGeo = new CylinderGeometry(.028, .028, .075, 14)
  hubGeo.rotateX(Math.PI / 2)
  const chainringGeo = new CylinderGeometry(.088, .088, .014, 20)
  chainringGeo.rotateX(Math.PI / 2)

  const addDetailedBike = (
    cx: number,
    baseY: number,
    cz: number,
    frameMat: MeshStandardMaterial,
    accentMat: MeshStandardMaterial,
    isTtareungi: boolean,
    facingDir = 1
  ) => {
    const g = new Group()
    g.position.set(cx, baseY, cz)
    if (facingDir < 0) g.rotation.y = Math.PI
    scene.add(g)

    const wy = .337 // wheel axle height above ground
    // Front (+0.52) and Rear (-0.50) high-poly spoked wheels with hollow tires, rims, hubs & fenders
    for (const wx of [-.50, .52]) {
      const tire = new Mesh(wheelTireGeo, tireBlack)
      tire.position.set(wx, wy, 0)
      tire.castShadow = true
      g.add(tire)

      const rim = new Mesh(wheelRimGeo, rimChrome)
      rim.position.set(wx, wy, 0)
      g.add(rim)

      const hub = new Mesh(hubGeo, rimChrome)
      hub.position.set(wx, wy, 0)
      g.add(hub)

      // 8 radial stainless steel spokes per wheel
      for (let s = 0; s < 8; s++) {
        const ang = (s / 8) * Math.PI
        const dx = Math.cos(ang) * .272
        const dy = Math.sin(ang) * .272
        rod(g, rimChrome, wx - dx, wy - dy, 0, wx + dx, wy + dy, 0, .0038, 6)
      }

      // Curved mudguard fender over wheel
      const fender = new Mesh(fenderGeo, isTtareungi ? accentMat : darkMetal)
      fender.position.set(wx, wy, 0)
      fender.rotation.z = wx < 0 ? .28 : .42
      g.add(fender)
    }

    // Step-through tubular frame (bottom bracket at -0.05, 0.30)
    const bbX = -.05, bbY = .30
    const headTopX = .36, headTopY = .78
    const headBotX = .41, headBotY = .60
    const seatTopX = -.18, seatTopY = .74
    // Head tube
    rod(g, frameMat, headBotX, headBotY, 0, headTopX, headTopY, 0, .022, 10)
    // Down tube (curved two-segment step-through)
    rod(g, frameMat, headBotX, headBotY, 0, .14, .41, 0, .021, 10)
    rod(g, frameMat, .14, .41, 0, bbX, bbY, 0, .021, 10)
    // Upper step-through brace (or top tube for commuter bike)
    if (isTtareungi) {
      rod(g, frameMat, headTopX + .02, headTopY - .08, 0, -.12, .50, 0, .016, 10)
    } else {
      rod(g, frameMat, headTopX + .01, headTopY - .04, 0, seatTopX, seatTopY - .03, 0, .017, 10)
    }
    // Seat tube
    rod(g, frameMat, bbX, bbY, 0, seatTopX, seatTopY, 0, .020, 10)
    // Twin rear chainstays & seatstays
    for (const side of [-.048, .048]) {
      rod(g, frameMat, bbX, bbY, side * .45, -.50, wy, side, .011, 8)
      rod(g, frameMat, seatTopX, seatTopY - .05, side * .45, -.50, wy, side, .010, 8)
      // Front fork twin blades
      rod(g, accentMat, headBotX, headBotY, side * .55, .52, wy, side, .012, 8)
    }

    // Crankset, chainring & pedals
    const cr = new Mesh(chainringGeo, darkMetal)
    cr.position.set(bbX, bbY, .048)
    g.add(cr)
    rod(g, rimChrome, bbX, bbY, .055, bbX + .11, bbY - .11, .065, .009, 6)
    rod(g, rimChrome, bbX, bbY, -.055, bbX - .11, bbY + .11, -.065, .009, 6)
    box(g, saddleMat, bbX + .11, bbY - .11, .11, .085, .022, .075)
    box(g, saddleMat, bbX - .11, bbY + .11, -.11, .085, .022, .075)

    // Seatpost & ergonomic contoured saddle
    rod(g, rimChrome, seatTopX, seatTopY, 0, seatTopX - .04, .91, 0, .014, 10)
    box(g, saddleMat, seatTopX - .06, .935, 0, .24, .048, .135, 0, 0, .05)
    box(g, saddleMat, seatTopX + .06, .942, 0, .10, .035, .075, 0, 0, -.04)

    // Stem, swept-back commuter handlebars & grips
    rod(g, rimChrome, headTopX, headTopY, 0, headTopX - .03, .97, 0, .014, 10)
    rod(g, rimChrome, headTopX - .03, .97, 0, headTopX - .05, .99, -.23, .012, 8)
    rod(g, rimChrome, headTopX - .03, .97, 0, headTopX - .05, .99, .23, .012, 8)
    rod(g, saddleMat, headTopX - .05, .99, -.20, headTopX - .09, .98, -.28, .018, 10)
    rod(g, saddleMat, headTopX - .05, .99, .20, headTopX - .09, .98, .28, .018, 10)

    // Front open-wire basket (hollow lattice, not a solid cube!) + LED headlight & rear reflector
    if (isTtareungi) {
      const bx = .53, by = .78, bw = .28, bh = .22, bd = .32
      // Basket support stay from fork crown
      rod(g, darkMetal, .43, .60, 0, bx, by - bh * .5, 0, .010, 6)
      // Bottom tray
      box(g, accentMat, bx, by - bh * .5, 0, bw, .016, bd)
      // 4 vertical corner posts
      for (const sx of [-bw * .5, bw * .5]) {
        for (const sz of [-bd * .5, bd * .5]) {
          rod(g, accentMat, bx + sx, by - bh * .5, sz, bx + sx * 1.06, by + bh * .5, sz * 1.06, .010, 8)
        }
      }
      // Horizontal wire rims (top, mid, lower) around all 4 sides
      for (const frac of [.0, .48, 1.0]) {
        const ry = by - bh * .5 + bh * frac
        const sc = 1 + frac * .06
        const x0 = bx - bw * .5 * sc, x1 = bx + bw * .5 * sc
        const z0 = -bd * .5 * sc, z1 = bd * .5 * sc
        const r = frac === 1.0 ? .012 : .007
        rod(g, accentMat, x0, ry, z0, x1, ry, z0, r, 8)
        rod(g, accentMat, x0, ry, z1, x1, ry, z1, r, 8)
        rod(g, accentMat, x0, ry, z0, x0, ry, z1, r, 8)
        rod(g, accentMat, x1, ry, z0, x1, ry, z1, r, 8)
      }
      // Front LED lamp & rear red reflector
      box(g, headLightMat, bx + bw * .56, by - bh * .42, 0, .035, .038, .055)
      box(g, tailRefMat, -.83, wy + .10, 0, .025, .045, .035)
    } else {
      // Rear luggage carrier rack on commuter bikes
      rod(g, darkMetal, -.22, .68, -.08, -.78, .68, -.08, .009, 6)
      rod(g, darkMetal, -.22, .68, .08, -.78, .68, .08, .009, 6)
      rod(g, darkMetal, -.78, .68, -.08, -.78, .68, .08, .009, 6)
      box(g, tailRefMat, -.79, .68, 0, .022, .035, .045)
    }
  }

  // Seoul Bike (따릉이) green-and-white public bicycle docking rack beside north viaduct pier (z = -2..+4)
  const dockBase = paint(0x3a3f44, .52, .48)
  const dockCap = new MeshStandardMaterial({ color: 0x162420, emissive: 0x10d868, emissiveIntensity: .6, roughness: .25 })
  box(scene, dockBase, 10.6, ground + .05, 1.0, .64, .10, 5.4)
  for (let i = 0; i < 5; i++) {
    const bz = -1.0 + i * 1.0
    // Sleek beveled Seoul Bike QR docking bollard
    box(scene, bikeGreen, 10.6, ground + .42, bz - .18, .11, .74, .13)
    box(scene, darkMetal, 10.6, ground + .79, bz - .18, .12, .05, .14)
    box(scene, dockCap, 10.64, ground + .68, bz - .18, .04, .10, .09)
    // High-poly parked Seoul Bike (따릉이)
    addDetailedBike(10.6, ground + .02, bz + .26, bikeWhite, bikeGreen, true, 1)
  }
  // Authentic Seongsu under-viaduct covered bicycle parking shelters (지붕형 자전거 거치대, matching Google Street View)
  const shelterCanopy = new MeshStandardMaterial({
    color: 0x3b8c7c, roughness: .18, metalness: .22, transparent: true, opacity: .58,
  })
  const shelterFrame = paint(0x3a4648, .44, .58)
  const bikeColors = [0xd8dde0, 0x265c96, 0x1a8a4c, 0xc83a2c, 0x363a3e, 0xe4b828]
  const buildBikeShelter = (sx: number, sz: number, sideDir: number) => {
    const len = 10.4
    const depth = 2.05
    // Dark steel frame posts, horizontal rails & wheel rack bar
    for (const dz of [-len * .46, -len * .15, len * .15, len * .46]) {
      rod(scene, shelterFrame, sx - depth * .42, ground + .06, sz + dz, sx - depth * .42, ground + 2.05, sz + dz, .045, 8)
      rod(scene, shelterFrame, sx + depth * .42, ground + .06, sz + dz, sx + depth * .42, ground + 1.88, sz + dz, .045, 8)
      // Arched transverse roof rib
      rod(scene, shelterFrame, sx - depth * .46, ground + 2.02, sz + dz, sx, ground + 2.34, sz + dz, .035, 6)
      rod(scene, shelterFrame, sx, ground + 2.34, sz + dz, sx + depth * .46, ground + 1.86, sz + dz, .035, 6)
    }
    box(scene, shelterFrame, sx - depth * .42, ground + 2.04, sz, .08, .08, len)
    box(scene, shelterFrame, sx + depth * .42, ground + 1.86, sz, .08, .08, len)
    box(scene, shelterFrame, sx, ground + 2.34, sz, .08, .08, len)
    // Lower perimeter guard rail & wheel-slot rack
    box(scene, shelterFrame, sx - sideDir * depth * .42, ground + .85, sz, .05, .05, len)
    box(scene, shelterFrame, sx, ground + .14, sz, .28, .12, len - .6)
    // Translucent teal-green arched polycarbonate roof panels (two sloped halves meeting at ridge)
    box(scene, shelterCanopy, sx - depth * .24, ground + 2.20, sz, depth * .54, .05, len + .25, 0, 0, .26)
    box(scene, shelterCanopy, sx + depth * .24, ground + 2.12, sz, depth * .54, .05, len + .25, 0, 0, -.36)
    // Row of 7 high-poly parked commuter bicycles neatly docked inside the shelter
    for (let i = 0; i < 7; i++) {
      const bz = sz - 4.0 + i * 1.32
      const fMat = paint(bikeColors[i % bikeColors.length], .32, .45)
      addDetailedBike(sx, ground + .02, bz, fMat, darkMetal, false, sideDir)
    }
  }
  // Place covered bicycle shelters cleanly inside viaduct pier bays (matching Street View)
  buildBikeShelter(8.2, 9.0, 1)
  buildBikeShelter(-15.6, 9.0, -1)
  buildBikeShelter(-15.6, -27.0, -1)

  // Seoul Bus Stop shelter ("성수역 · 2413") on south-side Achasan-ro curb (z = -24)
  const busGlass = new MeshStandardMaterial({
    color: 0x2a3c44, roughness: .14, metalness: .3, transparent: true, opacity: .42,
  })
  const busRoute = label(256, 384, c => {
    c.fillStyle = '#f4f6f4'; c.fillRect(0, 0, 256, 384)
    c.fillStyle = '#0052a4'; c.fillRect(0, 0, 256, 76)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '900 30px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('성수역', 128, 38)
    c.font = '700 18px Arial,sans-serif'; c.fillText('Seongsu Stn. · 04-122', 128, 64)
    const buses = [['2016', '#00a84d'], ['2224', '#00a84d'], ['2413', '#00a84d'], ['302', '#0052a4']]
    buses.forEach(([num, col], idx) => {
      c.fillStyle = col; c.fillRect(24, 102 + idx * 62, 92, 42)
      c.fillStyle = '#ffffff'; c.font = '900 26px Arial,sans-serif'
      c.fillText(num, 70, 132 + idx * 62)
      c.fillStyle = '#24282a'; c.font = '700 20px "Apple SD Gothic Neo",sans-serif'
      c.fillText('곧 도착', 182, 131 + idx * 62)
    })
  }, .72)
  box(scene, sigPole, -12.1, ground + 2.45, -24.0, 1.55, .14, 4.6)
  for (const bz of [-26.0, -22.0]) rod(scene, sigPole, -12.6, ground + .06, bz, -12.6, ground + 2.45, bz, .065, 8)
  box(scene, busGlass, -12.65, ground + 1.35, -24.0, .06, 2.15, 3.85)
  box(scene, sigPole, -12.1, ground + .48, -24.0, .48, .08, 2.2)
  box(scene, sigPole, -12.1, ground + 1.32, -21.95, .86, 1.85, .18)
  box(scene, busRoute, -12.1, ground + 1.32, -21.84, .74, 1.65, .02)

  // Detailed Korean urban vehicles (CC0 GLB cars + Seoul Blue/Green city buses)
  await buildAchasanVehicles(scene, ground)
  // Lived-in everyday Seongsu-dong street props (Poly Haven CC0 GLB benches/hydrants/bins/crates + scooters, kickboards, cafes)
  await buildStreetLife(scene, ground)

  // Orange flexible delineator posts (주황색 시선유도봉/탄력봉) along the double yellow centerline
  for (let z = -72; z <= 72; z += 4.5) {
    if (Math.abs(z + 11) < 3.5 || Math.abs(z - 39) < 3.5 || Math.abs(z + 50) < 3.5) continue
    rod(scene, orangePost, roadCenter, ground + .02, z, roadCenter, ground + .74, z, .042, 8)
    rod(scene, ivory, roadCenter, ground + .52, z, roadCenter, ground + .62, z, .045, 8)
  }
  for (const z of [-50, -11, 39]) {
    for (let i = -8; i <= 8; i++) {
      box(scene, ivory, roadCenter + i * .78, ground + .03, z, .42, .02, 3.1)
    }
  }

  // Bright weathered light-grey Seongsu Station viaduct underside deck, longitudinal girder ribs & portal piers
  const pierCast = weatheredConcrete()
  const pierStripe = hazardStripe()
  const pierDark = paint(0x464a4d, .78)
  const pierH = -2.45 - ground
  // Bright underside soffit deck split around BOTH stairwell pairs (Z=-21.2..-11.8 AND Z=+59.8..+75.0)
  box(scene, pierCast, -3.75, -2.02, -78.1, 24.8, .36, 113.8)    // Z = -135 .. -21.2
  box(scene, pierCast, -3.75, -2.02, 24.0, 24.8, .36, 71.6)      // Z = -11.8 .. +59.8
  box(scene, pierCast, -3.75, -2.02, 105.0, 24.8, .36, 60.0)     // Z = +75.0 .. +135
  for (const sz of [-16.5, 64.5]) {
    box(scene, pierCast, -14.75, -2.02, sz, 2.7, .36, 9.4)       // West of opposite stairwell (-16.1 .. -13.4)
    box(scene, pierCast, -6.05, -2.02, sz, 9.5, .36, 9.4)        // Between both stairwells (-10.8 .. -1.3)
    box(scene, pierCast, 4.95, -2.02, sz, 7.3, .36, 9.4)         // East of main stairwell (+1.3 .. +8.6)
  }
  for (let i = 0; i < 9; i++) {
    const rx = -15.1 + i * 2.84
    if (Math.abs(rx) < 1.5 || Math.abs(rx + 12.075) < 1.5) {
      box(scene, pierCast, rx, -2.36, -78.1, .5, .58, 113.8)     // Z = -135 .. -21.2
      box(scene, pierCast, rx, -2.36, 24.0, .5, .58, 71.6)       // Z = -11.8 .. +59.8
      box(scene, pierCast, rx, -2.36, 105.0, .5, .58, 60.0)      // Z = +75.0 .. +135
    } else {
      // Stop ALL longitudinal ribs cleanly outside the north 2F transfer concourse (Z = 69.0 .. 75.0)
      box(scene, pierCast, rx, -2.36, -33.0, .5, .58, 204.0)     // Z = -135 .. +69.0
      box(scene, pierCast, rx, -2.36, 105.0, .5, .58, 60.0)      // Z = +75.0 .. +135
    }
  }
  for (let z = -126; z <= 126; z += 18) {
    // Skip the portal pier/cross-beam at z=72 so it never cuts through the north 2F transfer concourse (Z=69..75)!
    if (z === 72) continue
    // Transverse cross-beam girder (split at z = -18 around BOTH stairwells!)
    if (z === -18) {
      box(scene, pierCast, -14.75, -2.55, z, 2.7, .96, 1.24)
      box(scene, pierCast, -6.05, -2.55, z, 9.5, .96, 1.24)
      box(scene, pierCast, 4.95, -2.55, z, 7.3, .96, 1.24)
    } else {
      box(scene, pierCast, -3.75, -2.55, z, 25.2, .96, 1.24)
    }
    // Yellow-bordered '성수역' beam sign & 4.5m height limit sign on main viaduct cross-beams
    if (z === 18 || z === 0) {
      box(scene, seongsuBeamSign, -1.6, -2.55, z + .66, 2.55, .8, .08)
      box(scene, heightLimit, 1.45, -2.55, z + .66, .78, .78, .06)
    }
    for (const px of [8.1, -3.75, -15.5]) {
      box(scene, pierCast, px, ground + pierH * .5, z, 1.12, pierH, 1.32)
      // Authentic Seongsu concrete haunched knee brackets where piers meet transverse cross-beam
      for (const hs of [-1, 1]) {
        if ((px === 8.1 && hs === 1) || (px === -15.5 && hs === -1)) continue
        box(scene, pierCast, px + hs * .92, -3.32, z, 1.18, .92, 1.18, 0, 0, hs * .52)
      }
      box(scene, pierDark, px, ground + .22, z, 1.38, .44, 1.54)
      // Iconic Seongsu lower pier black-and-yellow diagonal hazard wrap (like P7-2)
      box(scene, pierStripe, px, ground + 1.55, z, 1.16, 2.2, 1.36)
      // Vertical galvanized rainwater downspout pipe (우수관) strapped to concrete pier
      rod(scene, paint(0x6e7476, .48, .55), px + .62, ground + .15, z + .45, px + .62, -2.5, z + .45, .075, 8)
      // Rectangular emissive LED tunnel wall-pack lights mounted high on pier sides
      for (const ls of [-1, 1]) {
        box(scene, pierDark, px + ls * .59, -3.65, z, .08, .28, .66)
        box(scene, ledLight, px + ls * .63, -3.65, z, .03, .20, .56)
      }
    }
  }
  // Exit 4 & Exit 3 walkable staircases and ground canopies are now built seamlessly in concourse.ts

  // Exit 3 sidewalk everyday Seongsu details (Spot 1): low red-brick planter, shrubs, crates, round sign & awning
  const planterBrick = paint(0x9a3d2c, .84, .04)
  const bushGreen = paint(0x2e5c2e, .88, 0)
  const crateRed = paint(0xc62822, .52, .05)
  const crateYellow = paint(0xe8b618, .52, .05)
  const awningBlack = paint(0x1f2224, .75, .08)
  const noBike = label(256, 64, c => {
    c.fillStyle = '#f2c200'
    c.fillRect(0, 0, 256, 64)
    c.fillStyle = '#1b1d1c'
    c.textAlign = 'center'
    c.font = '800 30px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('자전거 주차금지', 128, 44)
  })
  const roundSign = label(256, 256, c => {
    c.clearRect(0, 0, 256, 256)
    c.fillStyle = '#f6f7f5'
    c.beginPath()
    c.arc(128, 128, 122, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = '#20262a'
    c.lineWidth = 10
    c.stroke()
    c.fillStyle = '#1a2024'
    c.textAlign = 'center'
    c.font = '900 54px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('파전', 128, 108)
    c.fillText('칼국수', 128, 174)
  }, .65)
  roundSign.transparent = false
  roundSign.alphaTest = .45
  // Low red-brick planter wall with organic foliage shrubs (using alpha-tested leaf crown planes)
  const shrubCrown = leaves(rand)
  const shrubPlane = new PlaneGeometry()
  for (const pz of [7.5, 1.5, -5.0]) {
    box(scene, planterBrick, 13.0, ground + .32, pz, 1.05, .64, 3.6)
    box(scene, curb, 13.0, ground + .66, pz, 1.12, .06, 3.66)
    box(scene, noBike, 13.54, ground + .38, pz, .02, .18, .72)
    for (const dz of [-1.15, -.35, .45, 1.2]) {
      for (let k = 0; k < 4; k++) {
        const m = new Mesh(shrubPlane, shrubCrown)
        const s = .95 + rand() * .45
        m.position.set(13.0 + (rand() - .5) * .35, ground + .96 + rand() * .28, pz + dz + (rand() - .5) * .25)
        m.rotation.set((rand() - .5) * .6, k * .82 + rand(), (rand() - .5) * .5)
        m.scale.set(s, s * .85, 1)
        scene.add(m)
      }
    }
  }
  // Shopfront awning, glowing round "파전 칼국수" sign (proper 2-sided drum so back text reads left-to-right!), AC unit & crates
  box(scene, awningBlack, 18.2, ground + 2.85, 5.2, 1.65, .14, 7.6, 0, 0, .24)
  rod(scene, chrome, 18.9, ground + 3.2, 8.2, 17.6, ground + 3.2, 8.2, .035, 6)
  rod(scene, paint(0x20262a, .45, .52), 17.55, ground + 3.2, 8.13, 17.55, ground + 3.2, 8.27, .42, 24)
  const signPlaneGeo = new PlaneGeometry(.80, .80)
  const signFront = new Mesh(signPlaneGeo, roundSign)
  signFront.position.set(17.55, ground + 3.2, 8.275)
  // Modern round '파전 칼국수' sign & back-alley modern props hidden in 1980
  const modernSignG = new Group()
  modernSignG.userData.eraTag = 'post1980'
  scene.add(modernSignG)
  modernSignG.add(signFront)
  const signBack = new Mesh(signPlaneGeo, roundSign)
  signBack.position.set(17.55, ground + 3.2, 8.125)
  signBack.rotation.y = Math.PI
  modernSignG.add(signBack)
  // Stacked red & yellow plastic beverage crates beside shop steps
  for (let r = 0; r < 3; r++) {
    box(scene, r % 2 === 0 ? crateRed : crateYellow, 17.6, ground + .22 + r * .34, 6.2, .48, .32, .42)
    if (r < 2) box(scene, r % 2 === 0 ? crateYellow : crateRed, 17.6, ground + .22 + r * .34, 5.65, .48, .32, .42)
  }
  // Sidewalk AC outdoor unit beside shopfront
  box(scene, paint(0xd6d4ca, .62, .18), 17.45, ground + .52, 8.8, .55, .96, .88)
  box(scene, pierDark, 17.16, ground + .52, 8.8, .04, .68, .68)

  shoppingStreet(scene)
  for (const [x, z] of [[21, 4.35], [22, -14.2], [25, -13.8], [26, 3.95]]) {
    tree(x, ground, z, 9.5 + rand() * 2.5)
  }
}
