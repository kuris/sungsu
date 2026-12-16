import { DoubleSide, Mesh, PlaneGeometry } from 'three'
import type { Material, Object3D } from 'three'
import { label, random } from './parts'

type Ink = CanvasRenderingContext2D

function print(ctx: Ink, str: string, px: number, x: number, y: number, color = '#202528') {
  ctx.font = 'bold ' + px + 'px "Apple SD Gothic Neo", "Malgun Gothic", Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(str, x, y)
}

// Rain runs down the door seals. Abrasion and oil accumulate near the floor.
function weather(ctx: Ink, w: number, h: number, seed: number) {
  const dice = random(seed)
  const grime = ctx.createLinearGradient(0, 0, 0, h)
  grime.addColorStop(0, 'rgba(48,34,16,0.38)')
  grime.addColorStop(.04, 'rgba(70,57,19,.04)')
  grime.addColorStop(.64, 'rgba(70,57,19,0)')
  grime.addColorStop(.94, 'rgba(50,36,19,.12)')
  grime.addColorStop(1, 'rgba(36,27,21,.45)')
  ctx.fillStyle = grime
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 280; i++) {
    const x = dice() * w, d = .5 + dice() ** 3 * 12
    const stain = ctx.createLinearGradient(0, 0, 0, h * (.06 + dice() ** 2))
    stain.addColorStop(0, 'rgba(76,46,21,' + (.02 + dice() ** 2 * .17) + ')')
    stain.addColorStop(1, 'rgba(120,65,28,0)')
    ctx.fillStyle = stain
    ctx.fillRect(x, 0, d, h)
  }
  for (let i = 0; i < 8000; i++) {
    ctx.fillStyle = i % 4 ? '#26170e22' : '#dad5bd24'
    ctx.fillRect(dice() * w, h * (1 - dice() ** 2), dice() * 1.8, dice() * 2)
  }
  for (let i = 0; i < 80; i++) {
    const x = dice() * w, y = h * (1 - dice() ** 3)
    ctx.strokeStyle = i % 3 ? '#150e0c29' : '#faf4da65'
    ctx.lineWidth = dice() * 2
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (dice() - .5) * 150, y + (dice() - .5) * 30)
    ctx.stroke()
  }
}

export function doorArt() {
  const glass = label(768, 1024, ctx => {
    ctx.fillStyle = 'rgba(92,158,150,.15)'
    ctx.fillRect(0, 0, 768, 1024)
    // Korean PSD horizontal safety band & Line 2 green stripe at eye/waist height
    ctx.fillStyle = 'rgba(0,168,77,.82)'
    ctx.fillRect(0, 498, 768, 30)
    ctx.fillStyle = 'rgba(255,255,255,.85)'
    ctx.fillRect(0, 528, 768, 10)
    // Clean translucent glass + iconic Seoul Metro "발빠짐 주의! Watch your step!" oval decal
    // (No red '안전문' center box — matches real Seongsu PSD 1:1)
    ctx.fillStyle = '#3c3a37'
    ctx.beginPath()
    ctx.roundRect(108, 495, 552, 224, 108)
    ctx.fill()
    ctx.strokeStyle = '#d4d6d2'
    ctx.lineWidth = 6
    ctx.stroke()
    // Warning triangle icon on left
    ctx.fillStyle = '#ffcf10'
    ctx.beginPath()
    ctx.moveTo(214, 548)
    ctx.lineTo(270, 658)
    ctx.lineTo(158, 658)
    ctx.closePath()
    ctx.fill()
    print(ctx, '!', 64, 214, 622, '#1c2022')
    print(ctx, '발빠짐 주의!', 50, 444, 570, '#ffcf10')
    print(ctx, 'Watch your step!', 26, 444, 618, '#e6ece8')
    print(ctx, '열차와 승강장 사이가 넓습니다.', 22, 444, 662, '#ffffff')
    // Lower translucent grey guidance strip with door number "5-4"
    ctx.fillStyle = 'rgba(42,46,50,0.68)'
    ctx.fillRect(0, 886, 768, 92)
    print(ctx, '5-4', 44, 108, 932, '#e4e8e6')
    print(ctx, '기대거나 밀지 마세요 · Do not lean on the doors', 24, 464, 932, '#d8dedc')
    print(ctx, 'TEMPERED   KS L 2002   SEOUL METRO', 12, 168, 1004, '#9daba9cf')
    weather(ctx, 768, 1024, 56)
  })
  glass.transparent = true
  glass.depthWrite = false
  glass.side = DoubleSide
  glass.forceSinglePass = true
  glass.roughness = .16
  glass.metalness = .25

  const fixedGlass = label(512, 1024, ctx => {
    ctx.fillStyle = 'rgba(84,142,140,.13)'
    ctx.fillRect(0, 0, 512, 1024)
    ctx.fillStyle = 'rgba(0,168,77,.78)'
    ctx.fillRect(0, 498, 512, 30)
    ctx.fillStyle = 'rgba(255,255,255,.78)'
    ctx.fillRect(0, 528, 512, 10)
    weather(ctx, 512, 1024, 91)
  })
  fixedGlass.transparent = true
  fixedGlass.depthWrite = false
  fixedGlass.side = DoubleSide
  fixedGlass.forceSinglePass = true
  fixedGlass.roughness = .17
  fixedGlass.metalness = .24

  const topBar = label(1536, 192, ctx => {
    // Authentic modern Seongsu Station PSD dark-grey (#2B2E33) header + centered red LED bar
    ctx.fillStyle = '#d2d6d4'
    ctx.fillRect(0, 0, 1536, 192)
    ctx.fillStyle = '#2b2e33'
    ctx.fillRect(14, 12, 1508, 132)
    const badge = (cx: number, cy: number, r: number, num: string) => {
      ctx.fillStyle = '#00a84d'
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
      print(ctx, num, Math.round(r * .82), cx, cy + 2, '#ffffff')
    }
    // Left: 212 건대입구 ←
    badge(128, 76, 30, '212')
    print(ctx, '건대입구', 36, 242, 64, '#eef2ef')
    print(ctx, 'Konkuk Univ.', 20, 242, 100, '#aeb6b2')
    print(ctx, '←', 54, 424, 76, '#c6ceca')
    // Center: 211 성수 Seongsu (무신사)
    badge(556, 76, 36, '211')
    print(ctx, '성수', 56, 668, 60, '#ffffff')
    print(ctx, 'Seongsu (MUSINSA)', 30, 892, 58, '#ffffff')
    print(ctx, '(무신사)   圣水   ソンス', 24, 774, 108, '#cfd6d2')
    // Right: 210 뚝섬
    badge(1210, 76, 30, '210')
    print(ctx, '뚝섬', 36, 1304, 64, '#eef2ef')
    print(ctx, 'Ttukseom', 20, 1304, 100, '#aeb6b2')
    // Centered glowing red horizontal LED door-status bar right below dark header
    ctx.fillStyle = '#1e2024'
    ctx.fillRect(674, 152, 188, 30)
    ctx.fillStyle = '#ff2820'
    ctx.beginPath()
    ctx.roundRect(682, 156, 172, 22, 11)
    ctx.fill()
    weather(ctx, 1536, 192, 311)
  })
  topBar.roughness = .42
  topBar.metalness = .18

  const boards = label(1536, 1344, ctx => {
    for (let i = 0; i < 21; i++) {
      const x = i % 3 * 512, y = Math.floor(i / 3) * 192
      ctx.save()
      ctx.translate(x, y)
      ctx.fillStyle = '#242b27'
      ctx.fillRect(0, 0, 512, 192)
      ctx.fillStyle = '#f6f7f5'
      ctx.fillRect(4, 4, 504, 184)
      ctx.fillStyle = '#00a84d'
      ctx.fillRect(4, 4, 504, 24)
      print(ctx, `${3 + Math.floor(i / 4)}-${i % 4 + 1}`, 114, 140, 102, '#007a38')
      print(ctx, '승차위치', 46, 376, 86, '#1d2320')
      print(ctx, 'Car - Door', 28, 376, 146, '#4a524d')
      ctx.fillStyle = '#00a84d'
      ctx.fillRect(262, 40, 4, 126)
      ctx.restore()
    }
  })
  const notice = label(768, 200, ctx => {
    ctx.fillStyle = '#f4f4ee'
    ctx.fillRect(0, 0, 768, 200)
    ctx.fillStyle = '#cc1f1a'
    ctx.fillRect(3, 3, 762, 72)
    ctx.fillStyle = '#ffcf10'
    ctx.beginPath()
    ctx.moveTo(94, 14)
    ctx.lineTo(177, 159)
    ctx.lineTo(11, 159)
    ctx.fill()
    print(ctx, '!', 100, 94, 114, '#1a1d1f')
    print(ctx, '안 전 문  주 의', 44, 470, 41, '#ffffff')
    print(ctx, '안전문에 기대거나 충격을 주지 마세요', 32, 469, 114, '#1e2224')
    print(ctx, 'Do not lean on the platform screen doors.', 23, 466, 166, '#424846')
    weather(ctx, 768, 200, 82)
  })
  const red = label(384, 432, ctx => {
    ctx.fillStyle = '#c81e1e'
    ctx.fillRect(0, 0, 384, 432)
    ctx.fillStyle = '#fffefa'
    ctx.fillRect(7, 7, 370, 321)
    ctx.fillStyle = '#1c1c1a'
    ctx.fillRect(82, 104, 33, 149)
    ctx.fillRect(116, 143, 42, 77)
    ctx.fillRect(153, 147, 116, 24)
    for (let i = 0; i < 4; i++) ctx.fillRect(118 + i * 20, 170, 15, 49 - i * 3)
    ctx.strokeStyle = '#c81e1e'
    ctx.lineWidth = 24
    ctx.beginPath()
    ctx.arc(192, 168, 132, 0, Math.PI * 2)
    ctx.moveTo(92, 75)
    ctx.lineTo(280, 264)
    ctx.stroke()
    print(ctx, '손대지 마세요', 46, 192, 366, '#fffcf5')
    print(ctx, 'Keep hands clear', 24, 192, 409, '#fffcf5')
  })

  const panels = [24, 573, 4612].map(seed => {
    const art = label(320, 640, ctx => {
      ctx.fillStyle = '#e0e2dc'
      ctx.fillRect(0, 0, 320, 640)
      ctx.fillStyle = '#00a84d'
      ctx.fillRect(0, 62, 320, 56)
      ctx.fillStyle = '#007a38'
      ctx.fillRect(0, 122, 320, 10)
      ctx.fillStyle = '#232426'
      ctx.fillRect(19, 510, 74, 31)
      print(ctx, '안전문 설비', 8, 56, 518, '#bdbdb1')
      print(ctx, 'SM-211-' + (100 + seed % 900), 8, 56, 530, '#bdbdb1')
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = '#a3a29a'
        ctx.fillRect(168, 481 + i * 9, 120, 5)
        ctx.fillStyle = '#35342e'
        ctx.fillRect(170, 482 + i * 9, 116, 2)
      }
      weather(ctx, 320, 640, seed)
    })
    art.roughness = .5
    art.metalness = .18
    return art
  })

  const stop = label(320, 304, ctx => {
    ctx.fillStyle = '#b61a12'
    ctx.fillRect(0, 0, 320, 304)
    print(ctx, '비 상 개 방', 44, 160, 44, '#fffaec')
    print(ctx, 'EMERGENCY', 24, 160, 272, '#fffaec')
  })

  const brushed = label(768, 384, ctx => {
    const dice = random(48792)
    ctx.fillStyle = '#c5c8c4'
    ctx.fillRect(0, 0, 768, 384)
    for (let i = 0; i < 5400; i++) {
      ctx.fillStyle = i % 3 ? '#eae5d831' : '#3830292a'
      ctx.fillRect(dice() * 900 - 132, dice() * 384, 15 + dice() * 117, .65)
    }
    weather(ctx, 768, 384, 17)
    for (const x of [33, 735]) {
      for (const y of [35, 349]) {
        ctx.fillStyle = '#3d3c37'
        ctx.beginPath()
        ctx.arc(x, y, 10, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#bab9b2'
        ctx.beginPath()
        ctx.arc(x, y, 8.4, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#342e27'
        ctx.fillRect(x - 6, y - 1.5, 12, 3)
        ctx.fillRect(x - 1.5, y - 6, 3, 12)
      }
    }
  })
  brushed.metalness = .73
  brushed.roughness = .35
  brushed.bumpMap = brushed.map
  brushed.bumpScale = .00035
  return { glass, fixedGlass, topBar, boards, notice, red, panels, stop, brushed }
}

// Each panel on the front of the equipment faces local +z.
export function face(g: Object3D, material: Material, x: number, y: number, z: number,
  w: number, h: number, cell?: number, cols = 3, rows = 7) {
  const geo = new PlaneGeometry(w, h)
  if (cell !== undefined) {
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const u = (cell % cols + .003 + uv.getX(i) * .994) / cols
      const v = (rows - 1 - Math.floor(cell / cols) + .006 + uv.getY(i) * .988) / rows
      uv.setXY(i, u, v)
    }
  }
  const m = new Mesh(geo, material)
  m.position.set(x, y, z)
  g.add(m)
  return m
}
