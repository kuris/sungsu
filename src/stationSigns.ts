import { type Group, type Material } from 'three'
import { box, rod, slab, paint, label, signFaceDepth } from './parts'
import { group, sheet, txt, rect, ink, orange, white, type Page } from './stationArt'

const silver = paint(0xa9aeab, .41, .65)
const trim = paint(0x494d4e, .49, .46)
const seal = paint(0x191e1e, .47)
const frame = paint(0xe0ddd2, .44, .28)
const line2 = '#00a84d'
const koFont = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'

function number(c: Page, no: string, x: number, y: number, s: number) {
  const r = s * .5
  c.fillStyle = line2
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = white
  c.beginPath()
  c.arc(x, y, r * .82, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = line2
  c.beginPath()
  c.arc(x, y, r * .72, 0, Math.PI * 2)
  c.fill()
  txt(c, no, x, y + s * .03, s * .38, white, 800, 'Arial,sans-serif')
}

function stationName(west: boolean) {
  const enamel = label(1840, 572, c => {
    rect(c, '#f4f6f4', 0, 0, 1840, 572)
    // Seoul Metro Line 2 green horizontal band with direction chevron
    c.save()
    if (!west) {
      c.translate(1840, 0)
      c.scale(-1, 1)
    }
    c.fillStyle = line2
    c.beginPath()
    c.moveTo(0, 306)
    c.lineTo(1717, 306)
    c.lineTo(1835, 350)
    c.lineTo(1717, 394)
    c.lineTo(0, 394)
    c.fill()
    c.restore()
    // Central white-bordered green pill for current station 211 Seongsu
    rect(c, line2, 576, 36, 688, 250, 44)
    rect(c, white, 590, 50, 660, 222, 34)
    number(c, '211', 694, 161, 146)
    txt(c, '성 수', 964, 134, 152, ink, 800, koFont)
    txt(c, 'Seongsu', 964, 228, 56, '#2e3532', 700, 'Arial,sans-serif')
    txt(c, '聖水', 1170, 128, 44, '#4c5450', 600, koFont)
    txt(c, '2호선 · 성수지선 환승', 920, 352, 42, white, 700, koFont)
    // Adjacent stations: Ttukseom (210) <-> Konkuk Univ. (212)
    for (const right of [false, true]) {
      const next = west === right
      const x = right ? 1455 : 385
      number(c, next ? '212' : '210', right ? 1712 : 128, 478, 110)
      txt(c, next ? '건대입구' : '뚝 섬', x, 452, 68, ink, 800, koFont)
      txt(c, next ? 'Konkuk Univ.' : 'Ttukseom', x, 520, 44, '#39403c', 600, 'Arial,sans-serif')
    }
    const shade = c.createLinearGradient(0, 0, 0, 572)
    shade.addColorStop(0, '#4c534f48')
    shade.addColorStop(.08, '#ffffff00')
    shade.addColorStop(.85, '#ffffff00')
    shade.addColorStop(1, '#52575238')
    c.fillStyle = shade
    c.fillRect(0, 0, 1840, 572)
  }, .9)
  enamel.userData.finish = 'enamel'
  return enamel
}

function destination(out: boolean) {
  return label(1536, 430, c => {
    rect(c, white, 0, 0, 1536, 430)
    rect(c, ink, 0, 0, 340, 430)
    rect(c, line2, 340, 0, 62, 430)
    txt(c, out ? '1' : '2', 170, 232, 360, white, 800, 'Arial,sans-serif')
    txt(c, out ? '2호선  외선순환 (본선)' : '2호선  내선순환 (본선)', 805, 97, 76, ink, 800, koFont)
    txt(c, out ? 'Line 2 Outer Loop · Main Track 1' : 'Line 2 Inner Loop · Main Track 2', 805, 174, 40, '#3a423e', 600, 'Arial,sans-serif')
    number(c, '211', 1384, 114, 148)
    rect(c, '#acb0b2', 452, 216, 1036, 3)
    txt(c, out ? '건대입구 · 잠실 · 강남 방면' : '뚝섬 · 왕십리 · 을지로입구 방면', 964, 294, 72, ink, 800, koFont)
    txt(c, out ? 'for Konkuk Univ., Jamsil & Gangnam' : 'for Ttukseom, Wangsimni & Euljiro 1-ga', 968, 378, 42, '#3a423e', 600, 'Arial,sans-serif')
  }, .65)
}

function departure(out: boolean) {
  return label(1536, 428, c => {
    rect(c, '#111618', 0, 0, 1536, 428)
    rect(c, line2, 4, 4, 1528, 12)
    txt(c, out ? '1번 승강장 · 건대입구·잠실 방면 (외선)' : '2번 승강장 · 뚝섬·을지로입구 방면 (내선)', 520, 62, 40, white, 800, koFont)
    txt(c, '지선(신설동·4량) → 4번 (4-1~7-4)', 1240, 63, 27, '#b8f5cf', 700, koFont)
    for (const i of [0, 1]) {
      const y = 178 + 152 * i
      const green = '#6dff9e'
      const amber = '#ffbe42'
      rect(c, '#050807', 12, y - 64, 1512, 141)
      rect(c, line2, 36, y - 50, 266, 111, 10)
      txt(c, out ? '외선순환' : '내선순환', 169, y + 6, 56, white, 800, koFont)
      txt(c, out ? ['잠실·강남', '신도림행'][i] : ['을지로·시청', '홍대입구'][i], 610, y + 8, 86, amber, 800, koFont)
      txt(c, i === 0 ? '2분 후' : '6분 후', 1055, y + 10, 84, green, 800, koFont)
      txt(c, '10량', 1365, y + 10, 74, '#d8f8e4', 700, koFont)
    }
    for (let x = 0; x < 1536; x += 6) rect(c, '#00000077', x, 103, 1.8, 325)
    for (let y = 104; y < 428; y += 6) rect(c, '#00000088', 0, y, 1536, 2)
  }, 2.1)
}

function exitSign() {
  return label(1280, 357, c => {
    rect(c, '#ffcf10', 0, 0, 1280, 357)
    rect(c, ink, 37, 37, 275, 275, 24)
    txt(c, '↓', 174, 152, 249, '#ffcf10')
    txt(c, '나가는 곳', 562, 120, 102, ink, 800, koFont)
    txt(c, 'Exit', 562, 250, 78, ink, 700, 'Arial,sans-serif')
    rect(c, ink, 786, 38, 5, 277)
    txt(c, '1 · 2 · 3 · 4번 출구', 1032, 116, 56, ink, 800, koFont)
    txt(c, '아차산로 · 연무장길', 1032, 212, 46, ink, 700, koFont)
    txt(c, 'Achasan-ro / Yeonmujang-gil', 1032, 286, 30, '#2a2e2c', 600, 'Arial,sans-serif')
  }, .81)
}

function suspend(parent: Group, x: number, z: number, w: number, h: number,
    front: Material, back = front, { casing = trim, y = 2.42, yaw = 0, roof = 4.03 } = {}) {
  const g = group(parent, x, y + h / 2, z, yaw)
  const roofHeight = (offset: number) => roof + .051*Math.abs(x + offset*Math.cos(yaw)) - g.position.y
  slab(g, casing, 0, 0, 0, w, h, .17, .015)
  for (const dir of [-1, 1]) {
    const offset = dir * w * .35
    const ceiling = roofHeight(offset)
    rod(g, silver, offset, h/2, 0, offset, ceiling, 0, .017)
    rod(g, trim, offset, h/2, 0, offset, h/2 + .074, 0, .03)
    box(g, casing, offset, ceiling - .046, 0, .17, .096, .21)
    box(g, seal, 0, 0, dir * .087, w - .043, h - .044, .008)
    const face = dir === 1 ? front : back
    face.setValues(signFaceDepth)
    sheet(g, face, 0, 0, dir * .092, w - .063, h - .062, dir === 1 ? 0 : Math.PI)
    for (const side of [-1, 1]) {
      for (const top of [-1, 1]) {
        const sx = side * (w/2 - .016)
        const sy = top * (h/2 - .016)
        rod(g, silver, sx, sy, dir*.082, sx, sy, dir*.089, .005)
      }
    }
    for (let i = 0; i < 5; i++) box(g, seal, dir * (w/2+.001), i*.021-h*.33, 0, .003, .008, .103)
  }
  // The power lead is strapped to the right hanger.
  const top = roofHeight(w * .35)
  rod(g, seal, w * .35 - .032, h / 2, 0, w * .35 - .032, top, 0, .008)
}

// Both islands have a local centre line at x = 0. Hang the two faces along
// the tracks, with Asagaya always toward -Z, regardless of the viewing side.
export function suspendName(g: Group, z: number, beam: number, west: Material, east = west) {
  suspend(g, 0, z, 2.32, .767, west, east, { casing: frame, y: 2.38, yaw: Math.PI / 2, roof: beam })
}

function clock(g: Group, z: number, dial: Material) {
  const body = group(g, 0, 2.78, z)
  rod(body, silver, 0, .24, 0, 0, 1.21, 0, .023)
  rod(body, trim, 0, 0, -.104, 0, 0, .104, .284, 48)
  for (const sign of [-1, 1]) {
    rod(body, frame, 0, 0, sign*.092, 0, 0, sign*.123, .27, 48)
    const face = group(body, 0, 0, sign*.124, sign > 0 ? 0 : Math.PI)
    sheet(face, dial, 0, 0, 0, .52, .52)
    for (const [frac, len, radius] of [[5.4/12,.152,.011],[24/60,.218,.008],[46/60,.23,.003]]) {
      const mat = radius < .005 ? paint(0xee512a) : seal
      rod(face,mat,0,0,.008,len*Math.sin(frac*2*Math.PI),len*Math.cos(frac*2*Math.PI),.008,radius)
    }
    rod(face, seal, 0, 0, .003, 0, 0, .024, .018)
  }
}

function columns(g: Group) {
  const plate = label(192, 1024, c => {
    rect(c, white, 0, 0, 192, 1024)
    rect(c, line2, 0, 0, 192, 84)
    number(c, '211', 96, 189, 146)
    ;[...'성수역'].forEach((char,i) => txt(c, char, 96, 400+155*i, 122, ink, 800, koFont))
    rect(c, line2, 0, 888, 192, 136)
    txt(c, '2호선', 96, 932, 42, white, 800, koFont)
    txt(c, 'Seongsu', 96, 984, 34, white, 700, 'Arial,sans-serif')
  }, .08)
  const warning = label(400, 257, c => {
    rect(c, white, 0, 0, 400, 257)
    rect(c, '#d4060b', 8, 8, 384, 156)
    txt(c, 'S T O P', 200, 86, 82, white)
    txt(c, '비상정지버튼', 200, 197, 44, ink, 800, koFont)
    txt(c, 'EMERGENCY STOP BUTTON', 200, 237, 22)
  })
  for (let i = -11; i <= 11; i++) {
    if (i === -2 || i === 8) continue
    for (const sign of [-1, 1]) {
      const side = group(g, .201 * sign, 0, i * 8, Math.PI*.5*sign)
      if (i % 3 !== 0 || sign < 0) {
        box(side, trim, 0, 1.745, 0, .218, 1.141, .032)
        sheet(side, plate, 0, 1.745, .017, .211, 1.127)
      } else {
        box(side, silver, 0, 2.12, .025, .027, 1.94, .039)
        slab(side, paint(0xd35013), 0, 1.29, .09, .247, .377, .21, .015)
        box(side, seal, 0, 1.29, .192, .202, .285, .014)
        rod(side, paint(0xf1ba22), 0, 1.31, .195, 0, 1.31, .219, .084, 24)
        rod(side, paint(0xdb1917,.25,.13,.27), 0, 1.31, .219, 0, 1.31, .253, .054, 20)
        box(side, silver, 0, 1.66, .042, .368, .248, .023)
        sheet(side, warning, 0, 1.66, .055, .36, .231)
      }
    }
  }
}

export function installSigns(g: Group) {
  const east = stationName(false), west = stationName(true)
  const exit = exitSign()
  const dial = label(512, 512, c => {
    c.beginPath()
    c.arc(256, 256, 255, 0, Math.PI * 2)
    c.fillStyle = '#ade8b3'
    c.fill()
    c.translate(256,256)
    for (let i = 0; i < 60; i++) {
      rect(c, ink,-3,-250, i%5 === 0 ? 11 : 5, i%5 === 0 ? 35 : 10)
      c.rotate(Math.PI/30)
    }
    for (let i = 1; i <= 12; i++) {
      txt(c,String(i), 175*Math.sin(i*Math.PI/6), -175*Math.cos(i*Math.PI/6), 54)
    }
    txt(c, 'SEOUL METRO', 0, -100, 18)
  }, .47)
  dial.alphaTest = .5
  // Space station name signs at least 9-17m away from stairwell exit sign (z = -11.79) to eliminate overlap
  // Tag modern station name signs & digital LED boards as 'post1980' so 1980 displays clean vintage enamel signs only!
  const modernSigns = group(g, 0, 0, 0)
  modernSigns.userData.eraTag = 'post1980'
  for (const z of [-77.7, -57.7, -37.7, -28.0, 5.7, 21.7, 37.7, 57.7, 77.7]) {
    suspendName(modernSigns, z, 3.96, west, east)
  }
  for (const sign of [-1,1]) {
    const destinationBoard = destination(sign > 0)
    const led = departure(sign > 0)
    for (const z of [-64.5, -32.5, 14.5, 45.7, 72.5]) suspend(modernSigns, sign*1.83, z, 2.19, .655, destinationBoard)
    for (const z of [-50.5, -2.5, 25.9, 75.5]) suspend(modernSigns, sign*1.66, z, 2.34, .70, led)
  }
  for (const z of [-50.5, -2.5, 25.9, 75.5]) clock(g, z, dial)
  columns(g)
}
