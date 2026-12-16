import { Group } from 'three'
import { box, label, paint, rod } from './parts'

const ko = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'

// 1990s-2000 Seoul Subway Corp. (서울지하철공사) classic white-and-thick-green station sign (NO '무신사')
function makeRetroStationSign() {
  return label(1024, 320, c => {
    c.fillStyle = '#f2f0e6'
    c.fillRect(0, 0, 1024, 320)
    // Classic bold Seoul Subway Line 2 green bottom bar
    c.fillStyle = '#008c44'
    c.fillRect(0, 212, 1024, 108)
    // Subtle aged enamel border
    c.strokeStyle = '#222826'
    c.lineWidth = 8
    c.strokeRect(4, 4, 1016, 312)
    // Station number badge (old square/oval 211)
    c.fillStyle = '#008c44'
    c.beginPath(); c.arc(178, 108, 62, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#ffffff'
    c.textAlign = 'center'
    c.font = '900 54px Arial,sans-serif'
    c.fillText('211', 178, 126)
    // Bold retro Korean station name (no sub-name)
    c.fillStyle = '#181c1a'
    c.font = '900 124px ' + ko
    c.fillText('성   수', 550, 146)
    c.fillStyle = '#2b322e'
    c.font = '700 36px Arial,sans-serif'
    c.fillText('SEONGSU', 550, 194)
    // Bottom green band: Seoul Subway Corp. + adjacent stations
    c.fillStyle = '#ffffff'
    c.font = '800 40px ' + ko
    c.fillText('← 뚝 섬 (210)', 180, 278)
    c.fillText('건대입구 (212) →', 840, 278)
    c.font = '700 28px ' + ko
    c.fillStyle = '#d4f5df'
    c.fillText('서울지하철공사 · 2호선', 512, 276)
  }, .85)
}

// 2000 Millennium / Seoul Subway Lines 1-8 retro map & poster
function makeRetroPoster(title: string, sub: string, bg: string, accent: string) {
  return label(512, 768, c => {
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
    // Stylized retro 2000 subway lines 1~8 schematic graphic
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
}

// Industrial 2000 Korean Gothic signboard (투박한 공업단지 간판)
function makeIndustrialSign(name: string, sub: string, bg: string, fg: string, border = '#1a1e20') {
  return label(768, 224, c => {
    c.fillStyle = bg
    c.fillRect(0, 0, 768, 224)
    // Faded weather patina gradient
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

// Corrugated galvanized steel roll-up factory shutter (철제 셔터)
function makeShutterTex() {
  return label(512, 512, c => {
    c.fillStyle = '#7c8286'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 16) {
      c.fillStyle = '#62686c'
      c.fillRect(0, y, 512, 4)
      c.fillStyle = '#92989c'
      c.fillRect(0, y + 4, 512, 3)
    }
    // Slight lower rust/grime fade
    const gr = c.createLinearGradient(0, 320, 0, 512)
    gr.addColorStop(0, 'rgba(0,0,0,0)')
    gr.addColorStop(1, 'rgba(62,42,26,0.38)')
    c.fillStyle = gr
    c.fillRect(0, 320, 512, 192)
  }, .05)
}

export function buildEra2000(raw: Group) {
  const g = new Group()
  g.name = '성수역・2000공단시대'
  g.userData.eraTag = '2000'
  raw.add(g)

  const retroYellow = paint(0xf2b818, .55, .05)
  const retroSteel = paint(0x889094, .46, .62)
  const darkIron = paint(0x282d30, .58, .52)
  const shutterMat = makeShutterTex()
  const retroStationSign = makeRetroStationSign()
  const retroPoster1 = makeRetroPoster('2000 새천년', '서울지하철 1~8호선 개통', '#eceae0', '#007a3d')
  const retroPoster2 = makeRetroPoster('성수 공업단지', '안전제일 · 쾌적한 승차문화', '#e8e4d8', '#1c4c8c')

  // 1. 3F Platform: Bold yellow open-platform safety edge lines (now fully exposed with PSD removed!)
  for (const sx of [-3.96, 3.96]) {
    box(g, retroYellow, sx, .008, 0, .24, .012, 102)
  }
  for (const sx of [-12.075 - 3.62, -12.075 + 3.62]) {
    box(g, retroYellow, sx, .008, 0, .22, .012, 102)
  }

  // 3F Platform: Classic 1990s-2000 Seoul Subway Corp. hanging station signs ('211 성수', no '무신사')
  for (const pz of [-22, -4, 14, 32]) {
    for (const px of [0, -12.075]) {
      box(g, darkIron, px, 2.86, pz, 2.38, .66, .14)
      box(g, retroStationSign, px, 2.86, pz + .08, 2.32, .62, .02)
      box(g, retroStationSign, px, 2.86, pz - .08, 2.32, .62, .02)
      rod(g, retroSteel, px - .95, 3.19, pz, px - .95, 3.95, pz, .018, 6)
      rod(g, retroSteel, px + .95, 3.19, pz, px + .95, 3.95, pz, .018, 6)
    }
  }

  // 3F Platform: Retro 2000 Millennium posters over modern ad frames
  box(g, retroPoster1, .98, 1.55, 6.2, .04, 1.32, .92)
  box(g, retroPoster2, -.98, 1.55, 6.2, .04, 1.32, .92)

  // 2. 2F Concourse: Open East Landing safety guardrail where 2026 Musinsa Skybridge was removed
  const concourseY = -4.85
  for (const ry of [.35, .72, 1.08]) {
    box(g, retroSteel, 10.75, concourseY + ry, -24.5, .05, .045, 3.4)
  }
  for (const rz of [-26.0, -25.0, -24.0, -23.0]) {
    rod(g, retroSteel, 10.75, concourseY, rz, 10.75, concourseY + 1.12, rz, .028, 8)
  }

  // 2F Concourse: Retro 2000 exit hanging sign (no '무신사 테라스') & 1-8호선 노선도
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
  // Retro 1~8호선 노선도 mounted on south concourse wall
  box(g, darkIron, 4.8, concourseY + 1.45, -29.02, 2.1, 1.35, .06)
  box(g, retroPoster1, 4.8, concourseY + 1.45, -28.98, 1.98, 1.24, .02)
  // Retro metallic tripod-gate housings (구형 삼발이 개찰구 색감)
  const retroGateGreen = paint(0x166e46, .48, .55)
  for (const gz of [-19.8, -20.8, -21.8, -25.4, -26.4, -27.4]) {
    box(g, retroGateGreen, 3.6, concourseY + .92, gz, .98, .12, .26)
  }

  // 3. 1F Achasan-ro 2000 Semi-Industrial District (준공업단지 간판, 철제 셔터, 공단 자재)
  const gy = -11.12
  const sign1 = makeIndustrialSign('대 성 인 쇄', '옵셋인쇄 · 경인쇄 · 제본  ☎ 462-8812', '#1c4278', '#f6f2e4')
  const sign2 = makeIndustrialSign('성 수 피 혁', '천연가죽 · 제화원단 도소매  ☎ 468-3310', '#7a221c', '#fff4d8')
  const sign3 = makeIndustrialSign('삼 원 철 공 소', '선반 · 밀링 · 정밀용접 · 금형', '#243c32', '#f2e8a0')
  const sign4 = makeIndustrialSign('동 양 수 제 화', '구두부자재 · 창갈이 · 주문생산', '#e8e2cc', '#1a2844', '#1a2844')
  const sign5 = makeIndustrialSign('성 수 공 업 사', '기계부품 · 프레스 · 철구조물', '#2b3238', '#f0c028')
  const sign6 = makeIndustrialSign('한 일 정 밀 금 형', '사출금형 · 절곡 · 레이저가공', '#1e5236', '#ffffff')

  // East-side industrial signboards & roll-up factory shutters (covering modern cafes & Musinsa brick wall)
  const eastSigns: [ReturnType<typeof label>, number, number, number, number][] = [
    [sign2, 17.55, gy + 4.8, -6.0, 7.6],   // Covering Musinsa Terrace brick facade
    [sign1, 17.55, gy + 3.4, 5.5, 5.8],    // Covering modern cafe / Pajeon shop
    [sign4, 17.55, gy + 3.5, 16.5, 5.6],
    [sign3, 17.55, gy + 3.5, -22.5, 6.0],
  ]
  for (const [mat, sx, sy, sz, sw] of eastSigns) {
    box(g, darkIron, sx + .08, sy, sz, .22, 1.48, sw + .18)
    box(g, mat, sx - .04, sy, sz, .04, 1.38, sw)
  }
  // West-side industrial signboards along Achasan-ro
  const westSigns: [ReturnType<typeof label>, number, number, number, number][] = [
    [sign5, -23.1, gy + 3.6, -10.5, 6.2],
    [sign6, -23.1, gy + 3.6, 4.5, 6.0],
    [sign3, -23.1, gy + 3.6, 18.0, 5.8],
    [sign1, -23.1, gy + 3.6, -26.0, 5.8],
  ]
  for (const [mat, sx, sy, sz, sw] of westSigns) {
    box(g, darkIron, sx - .08, sy, sz, .22, 1.48, sw + .18)
    box(g, mat, sx + .04, sy, sz, .04, 1.38, sw)
  }

  // Corrugated steel roll-up factory shutters (철제 셔터) on 1F east & west shopfronts
  for (const sz of [-14.0, -4.5, 5.5, 14.5]) {
    box(g, shutterMat, 17.52, gy + 1.35, sz, .10, 2.55, 3.6)
  }
  for (const sz of [-22.0, -10.5, 4.5, 16.0]) {
    box(g, shutterMat, -23.08, gy + 1.35, sz, .10, 2.55, 3.6)
  }

  // Stacked wooden factory pallets & rolled paper/leather drums outside workshops
  const palletWood = paint(0x7c5c3c, .88, .04)
  const drumBlue = paint(0x224c78, .55, .42)
  for (const pz of [-3.0, 7.2, 15.2]) {
    box(g, palletWood, 16.55, gy + .08, pz, 1.15, .14, 1.15)
    box(g, palletWood, 16.55, gy + .24, pz, 1.12, .14, 1.12, 0, .06, 0)
    rod(g, drumBlue, 16.5, gy + .31, pz + .85, 16.5, gy + 1.16, pz + .85, .28, 12)
  }
}
