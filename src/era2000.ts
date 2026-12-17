import { Group } from 'three'
import { box, label, paint, rod } from './parts'
import { bindEraTexture } from './eraAssets'

const ko = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'

function makeRetroStationSign() {
  return label(1024, 320, c => {
    c.fillStyle = '#f2f0e6'
    c.fillRect(0, 0, 1024, 320)
    c.fillStyle = '#008c44'
    c.fillRect(0, 212, 1024, 108)
    c.strokeStyle = '#222826'
    c.lineWidth = 8
    c.strokeRect(4, 4, 1016, 312)
    c.fillStyle = '#008c44'
    c.beginPath(); c.arc(178, 108, 62, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#ffffff'
    c.textAlign = 'center'
    c.font = '900 54px Arial,sans-serif'
    c.fillText('211', 178, 126)
    c.fillStyle = '#181c1a'
    c.font = '900 124px ' + ko
    c.fillText('성   수', 550, 146)
    c.fillStyle = '#2b322e'
    c.font = '700 36px Arial,sans-serif'
    c.fillText('SEONGSU', 550, 194)
    c.fillStyle = '#ffffff'
    c.font = '800 40px ' + ko
    c.fillText('← 뚝 섬 (210)', 180, 278)
    c.fillText('건대입구 (212) →', 840, 278)
    c.font = '700 28px ' + ko
    c.fillStyle = '#d4f5df'
    c.fillText('서울지하철공사 · 2호선', 512, 276)
  }, .85)
}

function makeDotMatrixBoard(outbound: boolean) {
  return label(1024, 256, c => {
    c.fillStyle = '#101414'; c.fillRect(0, 0, 1024, 256)
    c.strokeStyle = '#2c3434'; c.lineWidth = 10; c.strokeRect(5, 5, 1014, 246)
    c.fillStyle = '#007d3c'; c.fillRect(14, 14, 996, 52)
    c.fillStyle = '#f2f6f0'; c.textAlign = 'center'
    c.font = '800 32px ' + ko
    c.fillText(outbound ? '외선순환 · 건대입구/잠실 방면' : '내선순환 · 뚝섬/을지로 방면', 512, 50)
    c.fillStyle = '#7eff6a'; c.font = '800 48px Consolas,monospace'
    c.fillText(outbound ? '이번열차  잠실행  진입중' : '이번열차  시청행  3분후', 512, 142)
    c.fillStyle = '#ffc94a'; c.font = '700 34px Consolas,monospace'
    c.fillText(outbound ? '다음열차  신도림  6분후' : '다음열차  홍대입구  7분후', 512, 206)
    for (let x = 14; x < 1010; x += 8) {
      c.fillStyle = 'rgba(0,0,0,0.32)'
      c.fillRect(x, 70, 2, 176)
    }
  }, 1.35)
}

function makeRetroPoster(title: string, sub: string, bg: string, accent: string, key?: string) {
  const mat = label(512, 768, c => {
    c.fillStyle = bg
    c.fillRect(0, 0, 512, 768)
    c.fillStyle = accent
    c.fillRect(0, 0, 512, 140)
    c.fillStyle = '#ffffff'
    c.textAlign = 'center'
    c.font = '900 52px ' + ko
    c.fillText(title, 256, 88)
    c.fillStyle = '#1e2422'
    c.font = '800 34px ' + ko
    c.fillText(sub, 256, 220)
    const cols = ['#0052a4', '#00a84d', '#ef7c1c', '#00a5de', '#996cac', '#cd7c2f', '#747f00', '#e6186c']
    for (let i = 0; i < cols.length; i++) {
      c.strokeStyle = cols[i]
      c.lineWidth = 10
      c.beginPath()
      c.moveTo(48, 300 + i * 44)
      c.lineTo(200 + (i % 3) * 40, 300 + i * 44)
      c.lineTo(464, 340 + i * 38)
      c.stroke()
    }
    c.fillStyle = '#222826'
    c.font = '700 26px ' + ko
    c.fillText('2000년 서울지하철공사', 256, 718)
  }, .35)
  if (key) bindEraTexture('era2000', key, mat, false)
  return mat
}

function makeIndustrialSign(name: string, sub: string, bg: string, fg: string, border = '#1a1e20') {
  return label(768, 224, c => {
    c.fillStyle = bg
    c.fillRect(0, 0, 768, 224)
    const g = c.createLinearGradient(0, 0, 0, 224)
    g.addColorStop(0, 'rgba(255,255,255,0.08)')
    g.addColorStop(1, 'rgba(20,18,14,0.22)')
    c.fillStyle = g
    c.fillRect(0, 0, 768, 224)
    c.strokeStyle = border
    c.lineWidth = 14
    c.strokeRect(7, 7, 754, 210)
    c.fillStyle = fg
    c.textAlign = 'center'
    c.font = '900 94px ' + ko
    c.fillText(name, 384, 122)
    c.font = '800 36px ' + ko
    c.fillText(sub, 384, 184)
  }, .22)
}

function makeShutterTex() {
  const mat = label(512, 512, c => {
    c.fillStyle = '#7c8286'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 16) {
      c.fillStyle = '#62686c'
      c.fillRect(0, y, 512, 4)
      c.fillStyle = '#92989c'
      c.fillRect(0, y + 4, 512, 3)
    }
    const gr = c.createLinearGradient(0, 320, 0, 512)
    gr.addColorStop(0, 'rgba(0,0,0,0)')
    gr.addColorStop(1, 'rgba(62,42,26,0.38)')
    c.fillStyle = gr
    c.fillRect(0, 320, 512, 192)
  }, .05)
  bindEraTexture('era2000', 'shutter', mat, true)
  return mat
}

export function buildEra2000(raw: Group) {
  const g = new Group()
  g.name = '성수역・2000공단시대'
  g.userData.eraTag = '2000'
  raw.add(g)

  const retroYellow = paint(0xf2b818, .55, .05)
  const retroSteel = paint(0x889094, .46, .62)
  const brightSteel = paint(0xbac2c6, .34, .76)
  const darkIron = paint(0x282d30, .58, .52)
  const greenPaint = paint(0x166e46, .48, .55)
  const blueCrate = paint(0x1e5c9e, .55, .1)
  const shutterMat = makeShutterTex()
  const retroStationSign = makeRetroStationSign()
  const retroPoster1 = makeRetroPoster('2000 새천년', '서울지하철 1~8호선 개통', '#eceae0', '#007a3d', 'posterMillennium')
  const retroPoster2 = makeRetroPoster('성수 공업단지', '안전제일 · 쾌적한 승차문화', '#e8e4d8', '#1c4c8c')
  const dotOut = makeDotMatrixBoard(true)
  const dotIn = makeDotMatrixBoard(false)

  // Shared 2000s stainless perforated bench
  const addSteelBench = (x: number, y: number, z: number, yaw = 0, len = 2.0) => {
    const bg = new Group()
    bg.position.set(x, y, z)
    bg.rotation.y = yaw
    g.add(bg)
    box(bg, brightSteel, 0, .44, 0, len, .055, .44)
    box(bg, brightSteel, 0, .74, -.21, len, .32, .04, -.16, 0, 0)
    for (const sx of [-len * .4, 0, len * .4]) {
      box(bg, darkIron, sx, .22, 0, .06, .44, .36)
      box(bg, darkIron, sx, .56, -.02, .04, .22, .38)
    }
  }

  // Shared 2000s dual recycling bin (일반 / 재활용)
  const addDualBin = (x: number, y: number, z: number) => {
    box(g, brightSteel, x, y + .44, z, .76, .88, .38)
    box(g, paint(0x285a98, .5, .2), x - .19, y + .86, z, .34, .08, .36)
    box(g, paint(0x1d6a42, .5, .2), x + .19, y + .86, z, .34, .08, .36)
    box(g, darkIron, x - .19, y + .62, z + .19, .24, .18, .02)
    box(g, darkIron, x + .19, y + .62, z + .19, .24, .18, .02)
  }

  // =========================================================================
  // 1. 3F PLATFORM
  // =========================================================================
  for (const sx of [-3.96, 3.96]) {
    box(g, retroYellow, sx, .008, 0, .24, .012, 102)
  }
  for (const sx of [-12.075 - 3.62, -12.075 + 3.62]) {
    box(g, retroYellow, sx, .008, 0, .22, .012, 102)
  }

  for (const pz of [-22, -4, 14, 32]) {
    for (const px of [0, -12.075]) {
      box(g, darkIron, px, 2.86, pz, 2.38, .66, .14)
      box(g, retroStationSign, px, 2.86, pz + .08, 2.32, .62, .02)
      box(g, retroStationSign, px, 2.86, pz - .08, 2.32, .62, .02)
      rod(g, retroSteel, px - .95, 3.19, pz, px - .95, 3.95, pz, .018, 6)
      rod(g, retroSteel, px + .95, 3.19, pz, px + .95, 3.95, pz, .018, 6)
    }
  }

  // 2000s hanging dot-matrix next-train indicator boards
  for (const pz of [-2.5, 25.9]) {
    for (const sign of [-1, 1]) {
      const mat = sign > 0 ? dotOut : dotIn
      box(g, darkIron, sign * 1.66, 2.75, pz, 2.26, .58, .12)
      box(g, mat, sign * 1.66, 2.75, pz + .07, 2.16, .50, .02)
      box(g, mat, sign * 1.66, 2.75, pz - .07, 2.16, .50, .02)
      rod(g, retroSteel, sign * 1.66 - .88, 3.04, pz, sign * 1.66 - .88, 4.02, pz, .016, 6)
      rod(g, retroSteel, sign * 1.66 + .88, 3.04, pz, sign * 1.66 + .88, 4.02, pz, .016, 6)
    }
  }

  // Stainless benches & dual recycling bins on both platforms
  for (const bz of [-28.0, -2.0, 14.0, 30.0]) {
    addSteelBench(1.38, 0, bz, Math.PI / 2, 2.0)
    addSteelBench(-1.38, 0, bz, -Math.PI / 2, 2.0)
  }
  for (const bz of [-26.0, 6.0, 24.0]) {
    addSteelBench(-12.075 + 1.15, 0, bz, Math.PI / 2, 1.9)
  }
  for (const pz of [-20.0, 4.0, 24.0]) {
    addDualBin(.72, 0, pz + .6)
  }

  box(g, retroPoster1, .98, 1.55, 6.2, .04, 1.32, .92)
  box(g, retroPoster2, -.98, 1.55, 6.2, .04, 1.32, .92)

  // =========================================================================
  // 2. 2F CONCOURSE
  // =========================================================================
  const concourseY = -4.85
  for (const ry of [.35, .72, 1.08]) {
    box(g, retroSteel, 10.75, concourseY + ry, -24.5, .05, .045, 3.4)
  }
  for (const rz of [-26.0, -25.0, -24.0, -23.0]) {
    rod(g, retroSteel, 10.75, concourseY, rz, 10.75, concourseY + 1.12, rz, .028, 8)
  }

  const retroConcourseSign = label(1024, 240, c => {
    c.fillStyle = '#e8c41c'; c.fillRect(0, 0, 1024, 240)
    c.fillStyle = '#181e1c'; c.fillRect(0, 0, 1024, 18)
    c.fillStyle = '#008c44'; c.fillRect(0, 222, 1024, 18)
    c.fillStyle = '#181c1a'; c.textAlign = 'center'
    c.font = '900 56px ' + ko; c.fillText('← 3번 출구   |   개찰구 · 4번 출구 →', 512, 114)
    c.font = '800 32px ' + ko; c.fillText('성수공업단지 · 성수동 수제화거리 · 아차산로', 512, 184)
  }, .4)
  box(g, retroConcourseSign, 6.68, -2.03, -24.0, .03, .38, 2.30)
  box(g, retroConcourseSign, 6.92, -2.03, -24.0, .03, .38, 2.30)

  box(g, darkIron, 4.8, concourseY + 1.45, -29.02, 2.1, 1.35, .06)
  box(g, retroPoster1, 4.8, concourseY + 1.45, -28.98, 1.98, 1.24, .02)

  for (const gz of [-19.8, -20.8, -21.8, -25.4, -26.4, -27.4]) {
    box(g, greenPaint, 3.6, concourseY + .92, gz, .98, .12, .26)
  }

  // 2000s ticket vending machines (승차권 자동발매기) & waiting bench + dual bin
  const vendingFace = label(256, 384, c => {
    c.fillStyle = '#dce2e0'; c.fillRect(0, 0, 256, 384)
    c.fillStyle = '#007d3c'; c.fillRect(0, 0, 256, 68)
    c.fillStyle = '#fff'; c.textAlign = 'center'
    c.font = '900 28px ' + ko; c.fillText('승차권 발매기', 128, 44)
    c.fillStyle = '#1a282c'; c.fillRect(28, 92, 200, 120)
    c.fillStyle = '#6cf0a0'; c.font = '700 24px ' + ko; c.fillText('1구간 500원', 128, 158)
    c.fillStyle = '#f2b818'; c.fillRect(36, 240, 84, 34)
    c.fillStyle = '#243234'; c.fillRect(140, 240, 84, 34)
  }, .4)
  for (const vx of [6.4, 7.35]) {
    box(g, greenPaint, vx, concourseY + .95, -28.72, .82, 1.9, .62)
    box(g, vendingFace, vx, concourseY + 1.05, -28.40, .72, 1.15, .03)
  }
  addSteelBench(1.2, concourseY, -28.35, 0, 2.1)
  addDualBin(-.35, concourseY, -28.45)

  // Standing free-paper / metro newspaper rack (무료 신문 거치대)
  box(g, darkIron, 8.75, concourseY + .55, -28.45, .64, 1.1, .38)
  for (let i = 0; i < 3; i++) {
    box(g, paint(0xe8e4d8, .85), 8.75, concourseY + .35 + i * .28, -28.32, .52, .12, .24)
  }

  // =========================================================================
  // 3. 1F ACHASAN-RO STREET (signs, shutters, AC units, awnings, crates)
  // =========================================================================
  const gy = -11.12
  const sign1 = makeIndustrialSign('대 성 인 쇄', '옵셋인쇄 · 경인쇄 · 제본  ☎ 462-8812', '#1c4278', '#f6f2e4')
  const sign2 = makeIndustrialSign('성 수 피 혁', '천연가죽 · 제화원단 도소매  ☎ 468-3310', '#7a221c', '#fff4d8')
  const sign3 = makeIndustrialSign('삼 원 철 공 소', '선반 · 밀링 · 정밀용접 · 금형', '#243c32', '#f2e8a0')
  const sign4 = makeIndustrialSign('동 양 수 제 화', '구두부자재 · 창갈이 · 주문생산', '#e8e2cc', '#1a2844', '#1a2844')
  const sign5 = makeIndustrialSign('성 수 공 업 사', '기계부품 · 프레스 · 철구조물', '#2b3238', '#f0c028')
  const sign6 = makeIndustrialSign('한 일 정 밀 금 형', '사출금형 · 절곡 · 레이저가공', '#1e5236', '#ffffff')

  const eastSigns: [ReturnType<typeof label>, number, number, number, number][] = [
    [sign2, 17.55, gy + 4.8, -6.0, 7.6],
    [sign1, 17.55, gy + 3.4, 5.5, 5.8],
    [sign4, 17.55, gy + 3.5, 16.5, 5.6],
    [sign3, 17.55, gy + 3.5, -22.5, 6.0],
  ]
  for (const [mat, sx, sy, sz, sw] of eastSigns) {
    box(g, darkIron, sx + .08, sy, sz, .22, 1.48, sw + .18)
    box(g, mat, sx - .04, sy, sz, .04, 1.38, sw)
    // Industrial awning canopy below signboard
    box(g, paint(0x284e6c, .76), sx - .58, sy - 1.15, sz, 1.12, .08, sw * .88, 0, 0, .18)
  }

  const westSigns: [ReturnType<typeof label>, number, number, number, number][] = [
    [sign5, -23.1, gy + 3.6, -10.5, 6.2],
    [sign6, -23.1, gy + 3.6, 4.5, 6.0],
    [sign3, -23.1, gy + 3.6, 18.0, 5.8],
    [sign1, -23.1, gy + 3.6, -26.0, 5.8],
  ]
  for (const [mat, sx, sy, sz, sw] of westSigns) {
    box(g, darkIron, sx - .08, sy, sz, .22, 1.48, sw + .18)
    box(g, mat, sx + .04, sy, sz, .04, 1.38, sw)
    box(g, paint(0x2c483a, .76), sx + .58, sy - 1.15, sz, 1.12, .08, sw * .88, 0, 0, -.18)
  }

  // Roll-up steel shutters + AC outdoor units (실외기) mounted on facades
  const acWhite = paint(0xcaccc8, .55, .2)
  for (const sz of [-14.0, -4.5, 5.5, 14.5]) {
    box(g, shutterMat, 17.52, gy + 1.35, sz, .10, 2.55, 3.6)
    box(g, acWhite, 17.32, gy + 2.85, sz + 2.2, .36, .58, .82)
    rod(g, darkIron, 17.13, gy + 2.85, sz + 2.1, 17.13, gy + 2.85, sz + 2.3, .22, 10)
  }
  for (const sz of [-22.0, -10.5, 4.5, 16.0]) {
    box(g, shutterMat, -23.08, gy + 1.35, sz, .10, 2.55, 3.6)
    box(g, acWhite, -22.88, gy + 2.85, sz + 2.2, .36, .58, .82)
  }

  // Stacked wooden pallets, blue industrial crates, oil drums & print-shop boxes
  const palletWood = paint(0x7c5c3c, .88, .04)
  const drumBlue = paint(0x224c78, .55, .42)
  const boxKraft = paint(0xa6845a, .9)
  for (const pz of [-3.0, 7.2, 15.2]) {
    box(g, palletWood, 16.55, gy + .08, pz, 1.15, .14, 1.15)
    box(g, palletWood, 16.55, gy + .24, pz, 1.12, .14, 1.12, 0, .06, 0)
    box(g, blueCrate, 16.55, gy + .46, pz - .15, .64, .32, .48)
    box(g, boxKraft, 16.55, gy + .76, pz - .12, .56, .28, .44, 0, -.08, 0)
    rod(g, drumBlue, 16.5, gy + .31, pz + .85, 16.5, gy + 1.16, pz + .85, .28, 12)
  }
  addDualBin(15.35, gy + .04, -8.5)
  addDualBin(-20.9, gy + .04, -12.0)
}
