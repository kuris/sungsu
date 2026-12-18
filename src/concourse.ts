import * as T from 'three'
import { box, label, paint, rod, slab } from './parts'
import { concrete, paving } from './surface'

const ko = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'
const concourseY = -4.85
const ceilingY = -2.25
const groundY = -11.2

const steel = paint(0xd8dedc, .22, .85)
const darkMetal = paint(0x2c3032, .52, .48)
const ductMetal = paint(0xb6bcbc, .38, .66)
const tileWall = paint(0xe2e4df, .65, .08)
const line2Green = paint(0x00a84d, .42, .22)
const yellow = paint(0xf5c400, .48, .06)
const led = paint(0xf6fffc, .12, .04, 7.6)
const caution = paint(0xe9b229, .61, .08)
const gateGlass = new T.MeshStandardMaterial({
  color: 0x6ac8b8, roughness: .14, metalness: .25, transparent: true, opacity: .45,
})
const exitGlass = new T.MeshStandardMaterial({
  color: 0x184b3d, roughness: .18, metalness: .35, transparent: true, opacity: .72,
})

function flapGate(root: T.Group, x: number, z: number, wideOpen: boolean, redEntry = false) {
  // Authentic Seongsu Station hollow U-frame brushed stainless steel tripod turnstile with Line 2 green arms
  const greenArrow = paint(0x28ff78, .18, .1, 3.2)
  const redCross = paint(0xff3830, .18, .1, 3.0)
  const reader = paint(0x1482c8, .28, .22, 1.5)
  const brushed = paint(0xcfd4d6, .24, .82)
  const darkTrim = paint(0x262a2c, .42, .52)
  const cardReader = label(128, 128, c => {
    c.fillStyle = '#18242c'; c.fillRect(0, 0, 128, 128)
    c.strokeStyle = '#38b6ff'; c.lineWidth = 10
    c.beginPath(); c.arc(64, 64, 46, 0, Math.PI * 2); c.stroke()
    c.fillStyle = '#0d5ea8'
    c.beginPath(); c.arc(64, 64, 34, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '900 22px Arial,sans-serif'; c.fillText('T', 64, 62)
    c.font = '700 13px ' + ko; c.fillText('카드대기', 64, 82)
  }, 1.65)
  const metroLogo = label(128, 128, c => {
    c.fillStyle = '#e8ecea'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#1b5896'
    c.beginPath(); c.arc(64, 52, 28, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#ffffff'
    c.textAlign = 'center'
    c.font = '900 30px Arial,sans-serif'
    c.fillText('S', 64, 63)
    c.fillStyle = '#1c2022'
    c.font = '800 17px ' + ko
    c.fillText('서울교통공사', 64, 108)
  })
  // Hollow stainless U-frame body: top housing, front/rear legs, and stainless floor plinth
  slab(root, brushed, x, concourseY + .84, z, 1.38, .36, .24, .016)
  box(root, brushed, x - .55, concourseY + .36, z, .28, .68, .23)
  box(root, brushed, x + .55, concourseY + .36, z, .28, .68, .23)
  box(root, darkTrim, x, concourseY + .035, z, 1.42, .07, .26)
  // Sloped front/rear T-money circular blue RFID card readers facing the passenger (auto-dark in 2126)
  box(root, darkTrim, x, concourseY + 1.03, z, 1.12, .025, .21)
  box(root, brushed, x - .62, concourseY + .99, z, .24, .09, .22, 0, 0, .44)
  box(root, cardReader, x - .63, concourseY + 1.035, z, .19, .02, .18, 0, 0, .44)
  box(root, brushed, x + .62, concourseY + .99, z, .24, .09, .22, 0, 0, -.44)
  box(root, cardReader, x + .63, concourseY + 1.035, z, .19, .02, .18, 0, 0, -.44)
  // Recessed black front/back LED indicator bezels with alternating green/red status lights
  box(root, darkTrim, x + .70, concourseY + .76, z, .02, .24, .17)
  box(root, darkTrim, x - .70, concourseY + .76, z, .02, .24, .17)
  box(root, wideOpen || !redEntry ? greenArrow : redCross, x + .715, concourseY + .78, z, .015, .12, .10)
  box(root, redEntry ? redCross : greenArrow, x - .715, concourseY + .78, z, .015, .12, .10)
  box(root, metroLogo, x - .705, concourseY + .34, z, .015, .20, .18)
  box(root, metroLogo, x + .705, concourseY + .34, z, .015, .20, .18)
  // Iconic Seongsu Line 2 green tripod turnstile arms (left open on wide accessible aisle)
  if (!wideOpen) {
    rod(root, line2Green, x, concourseY + .80, z + .12, x, concourseY + .80, z + .68, .028, 10)
    rod(root, line2Green, x, concourseY + .80, z + .12, x + .24, concourseY + .42, z + .38, .026, 10)
    rod(root, line2Green, x, concourseY + .80, z + .12, x - .24, concourseY + .42, z + .38, .026, 10)
  }
}

function ticketKiosk(root: T.Group, x: number, z: number) {
  const screen = label(384, 512, c => {
    c.fillStyle = '#0f2b46'
    c.fillRect(0, 0, 384, 512)
    c.fillStyle = '#00a84d'
    c.fillRect(0, 0, 384, 86)
    c.fillStyle = '#ffffff'
    c.textAlign = 'center'
    c.font = '800 32px ' + ko
    c.fillText('1회용 교통카드 · 충전기', 192, 54)
    c.fillStyle = '#1b5896'
    c.fillRect(28, 118, 328, 120)
    c.fillStyle = '#ffffff'
    c.font = '800 34px ' + ko
    c.fillText('교통카드 충전', 192, 174)
    c.font = '600 22px Arial,sans-serif'
    c.fillText('T-money Reload', 192, 214)
    c.fillStyle = '#008a42'
    c.fillRect(28, 266, 328, 120)
    c.fillStyle = '#ffffff'
    c.font = '800 34px ' + ko
    c.fillText('1회용 발매', 192, 322)
    c.font = '600 22px Arial,sans-serif'
    c.fillText('Single Journey Ticket', 192, 362)
    c.fillStyle = '#ffcf10'
    c.font = '700 24px ' + ko
    c.fillText('성수역 (211) · 서울교통공사', 192, 466)
  }, .85)
  slab(root, steel, x, concourseY + .92, z, .92, 1.84, .56, .02)
  box(root, darkMetal, x, concourseY + 1.12, z + .29, .76, .98, .03)
  box(root, screen, x, concourseY + 1.14, z + .31, .70, .92, .01)
}

function exitStair(root: T.Group, cx: number, zTop: number, zBot: number, exitLabel: string, exitSub: string) {
  const steps = 36
  const dz = (zBot - zTop) / steps
  const dy = (groundY - concourseY) / steps
  const width = 2.05
  const stepMat = paint(0x888c8a, .78)
  for (let i = 0; i < steps; i++) {
    const y = concourseY + dy * (i + 1)
    const z = zTop + dz * (i + .5)
    box(root, stepMat, cx, y - .09, z, width, .18, Math.abs(dz) + .04)
    box(root, caution, cx, y + .004, z - Math.sign(dz) * .11, width - .04, .008, .034)
  }
  // Smooth sloped underside concrete soffit
  const spanZ = Math.abs(zBot - zTop)
  const spanY = Math.abs(groundY - concourseY)
  const diag = Math.hypot(spanZ, spanY)
  const pitch = Math.atan2(spanY, spanZ) * (zBot > zTop ? 1 : -1)
  box(root, paint(0xa6aaa8, .8), cx, (concourseY + groundY) * .5 - .22, (zTop + zBot) * .5,
    width + .18, .26, diag, pitch)
  // Stainless handrails, solid sloped concrete stringer curbs & dark-green glass side walls (2.75m clear headroom!)
  const midY = (concourseY + groundY) * .5
  const midZ = (zTop + zBot) * .5
  const dir = Math.sign(zBot - zTop)
  for (const s of [-1, 1]) {
    const rx = cx + s * (width * .5 - .08)
    rod(root, steel, rx, concourseY + .92, zTop + dir * .08, rx, groundY + .92, zBot, .032, 10)
    const wx = cx + s * (width * .5 + .08)
    // Vertical architectural mullion framing the stair entry cleanly at zTop
    box(root, darkMetal, wx, concourseY + 1.32, zTop + dir * .08, .10, 2.68, .10)
    // Solid concrete side stringer curb & sloped green glass strictly inside the stair run (zero overhang into 2F landing!)
    box(root, paint(0x9a9e9c, .82), wx, midY - .14, midZ + dir * .28, .14, .46, diag - .45, pitch)
    box(root, exitGlass, wx, midY + 1.32, midZ + dir * .56, .06, 2.15, diag - 1.12, pitch)
    box(root, darkMetal, wx, midY + 2.66, midZ + dir * .35, .10, .12, diag - .65, pitch)
  }
  // Clean sloped canopy roof & smooth underside ceiling soffit with >= 2.75m clear headroom
  box(root, exitGlass, cx, midY + 2.74, midZ, width + .32, .08, diag + .5, pitch)
  box(root, paint(0xdce0de, .62, .18), cx, midY + 2.66, midZ, width + .14, .05, diag + .2, pitch)

  // Ground-level Seoul Metro Line 2 Exit Canopy Header ("성수역 3번 출구" / "성수역 4번 출구")
  const sign = label(512, 160, c => {
    c.fillStyle = '#182420'
    c.fillRect(0, 0, 512, 160)
    c.fillStyle = '#00a84d'
    c.fillRect(0, 0, 512, 18)
    c.beginPath(); c.arc(78, 86, 40, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#ffffff'
    c.textAlign = 'center'
    c.font = '900 32px Arial,sans-serif'
    c.fillText('211', 78, 98)
    c.font = '800 46px ' + ko
    c.fillText(exitLabel, 304, 82)
    c.fillStyle = '#b8f5cf'
    c.font = '600 22px ' + ko
    c.fillText(exitSub, 304, 128)
  }, .45)
  const portalZ = zBot + dir * .65
  for (const s of [-1, 1]) {
    box(root, darkMetal, cx + s * 1.08, groundY + 1.55, portalZ, .14, 3.1, .16)
  }
  box(root, darkMetal, cx, groundY + 3.05, portalZ, 2.34, .68, .28)
  box(root, sign, cx, groundY + 3.05, portalZ + dir * .15, 2.24, .64, .03)
  box(root, sign, cx, groundY + 3.05, portalZ - dir * .15, 2.24, .64, .03)
}

export function buildConcourse(root: T.Group) {
  const g = new T.Group()
  g.name = '성수역・2층대합실'
  root.add(g)

  // AAA Warm Granite Concourse Floor split cleanly around Exit 3 & Exit 4 stairwells (zero floor-slab clipping!)
  const granite = concrete('concrete_floor_worn_001', 0xcbc8be, .92, .54, 'floor')
  granite.metalness = .08
  paving(g, granite, 1.575, -24.0, 13.55, 10.4, 2.8, concourseY)
  paving(g, granite, 9.575, -24.5, 2.45, 4.0, 2.4, concourseY)
  const darkGranite = concrete('concrete_floor_worn_001', 0x6c7072, .92, .48, 'floor')
  darkGranite.metalness = .12
  box(g, darkGranite, 3.6, concourseY + .003, -24.0, 1.85, .006, 10.2)
  box(g, darkGranite, -2.2, concourseY + .003, -24.0, 1.35, .006, 10.2)
  box(g, darkGranite, 7.2, concourseY + .003, -24.0, 1.35, .006, 10.2)
  box(g, paint(0x787c7a, .85), 1.575, concourseY - .16, -24.0, 13.65, .3, 10.6)
  box(g, paint(0x787c7a, .85), 9.575, concourseY - .16, -24.5, 2.55, .3, 4.0)
  // Dark contact-shadow AO plinths & granite baseboards (걸레받이) along all concourse walls
  const baseboard = paint(0x2e3234, .42, .25)
  box(g, baseboard, -5.06, concourseY + .07, -27.55, .06, .14, 3.3)
  box(g, baseboard, -5.06, concourseY + .07, -20.45, .06, .14, 3.3)
  box(g, baseboard, 1.55, concourseY + .07, -29.06, 13.4, .14, .06)
  box(g, baseboard, -3.2, concourseY + .07, -18.94, 4.2, .14, .06)
  box(g, baseboard, 4.75, concourseY + .07, -18.94, 7.1, .14, .06)

  // Bright light-grey slatted aluminum louver ceiling + long continuous fluorescent LED lines (auto-dark in 2126)
  const louverCeiling = label(512, 512, c => {
    c.fillStyle = '#e8ecea'
    c.fillRect(0, 0, 512, 512)
    for (let x = 0; x < 512; x += 16) {
      c.fillStyle = '#687074'
      c.fillRect(x, 0, 3, 512)
      c.fillStyle = '#f4f7f5'
      c.fillRect(x + 3, 0, 13, 512)
    }
  }, .14)
  louverCeiling.roughness = .38
  louverCeiling.metalness = .34
  louverCeiling.bumpMap = louverCeiling.map
  louverCeiling.bumpScale = .018
  // Louver ceiling stopped cleanly at X = +8.35 over Exit 3/4 stairwells so stair canopies stay 100% clear
  box(g, louverCeiling, 1.575, ceilingY, -25.1, 13.6, .16, 8.2)
  box(g, louverCeiling, -3.2, ceilingY, -19.9, 4.2, .16, 2.2)
  box(g, louverCeiling, 4.75, ceilingY, -19.9, 7.2, .16, 2.2)
  box(g, louverCeiling, 9.575, ceilingY, -24.5, 2.5, .16, 4.0)
  const cctvG = new T.Group()
  cctvG.userData.eraTag = 'post1980'
  g.add(cctvG)
  for (const bx of [-3.6, .6, 4.8, 8.1]) {
    box(g, darkMetal, bx, ceilingY - .12, -25.1, .28, .18, 8.0)
    // Ceiling CCTV dome cameras (post1980 only; 1980 had none)
    rod(cctvG, darkMetal, bx, ceilingY - .22, -23.2, bx, ceilingY - .30, -23.2, .08, 12)
    rod(cctvG, paint(0x14181a, .12, .65), bx, ceilingY - .30, -23.2, bx, ceilingY - .36, -23.2, .065, 12)
  }
  // Exposed overhead silver HVAC ducts with flange joints & threaded hanger rods
  for (const dz of [-21.8, -24.6, -27.4]) {
    box(g, ductMetal, 1.7, ceilingY - .16, dz, 12.6, .18, .38)
    for (let dx = -3.6; dx <= 7.8; dx += 3.15) {
      box(g, darkMetal, dx, ceilingY - .16, dz, .04, .21, .42)
      rod(g, steel, dx, ceilingY, dz - .22, dx, ceilingY - .26, dz - .22, .012, 6)
      rod(g, steel, dx, ceilingY, dz + .22, dx, ceilingY - .26, dz + .22, .012, 6)
    }
    rod(g, steel, -4.4, ceilingY - .22, dz + .32, 8.0, ceilingY - .22, dz + .32, .032, 8)
  }
  // Long continuous twin-tube LED fluorescent light strips running between louver bays (both X and Z axes)
  for (const x of [-3.8, -1.6, .6, 2.8, 5.0, 7.2]) {
    box(g, darkMetal, x, ceilingY - .10, -25.1, .28, .06, 7.8)
    box(g, led, x - .06, ceilingY - .14, -25.1, .06, .028, 7.6)
    box(g, led, x + .06, ceilingY - .14, -25.1, .06, .028, 7.6)
  }
  for (const lz of [-20.4, -23.2, -26.0, -28.2]) {
    box(g, led, 1.7, ceilingY - .13, lz, 12.2, .028, .12)
  }

  // Yellow tactile guidance path with crisp T-junction branching in front of central pillar toward left/right gates
  box(g, yellow, 0, concourseY + .006, -22.5, .32, .01, 3.4)
  box(g, yellow, 1.35, concourseY + .006, -24.0, 2.9, .01, .32)
  // T-junction warning dot pad right in front of the central pillar (X = 2.65, Z = -24.0)
  box(g, yellow, 2.65, concourseY + .008, -24.0, .42, .012, .42)
  // Left/right T-branch tactile runs parallel to the turnstile row leading to north & south gates
  box(g, yellow, 2.65, concourseY + .006, -23.6, .32, .01, 7.8)
  // Post-gate continuation toward Exit 3 & Exit 4 (kept strictly within the 4.0m landing slab)
  box(g, yellow, 6.9, concourseY + .006, -25.4, 5.2, .01, .32)
  box(g, yellow, 9.4, concourseY + .006, -24.5, .32, .01, 3.85)
  for (const off of [-.09, 0, .09]) {
    box(g, paint(0xffd21c, .38, .1), 1.35, concourseY + .013, -24.0 + off, 2.5, .005, .024)
    box(g, paint(0xffd21c, .38, .1), 2.65 + off, concourseY + .013, -23.6, .024, .005, 7.6)
  }

  // Weathered ceramic grid tile concourse walls with bump depth & floor grime gradient
  const gridTile = label(512, 512, c => {
    c.fillStyle = '#dadcd6'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#7e848077'
    for (let y = 0; y < 512; y += 32) c.fillRect(0, y, 512, 2)
    for (let x = 0; x < 512; x += 48) c.fillRect(x, 0, 2, 512)
    const grime = c.createLinearGradient(0, 0, 0, 512)
    grime.addColorStop(0, 'rgba(30,34,32,0.12)')
    grime.addColorStop(.15, 'rgba(0,0,0,0)')
    grime.addColorStop(.82, 'rgba(0,0,0,0)')
    grime.addColorStop(1, 'rgba(36,34,28,0.22)')
    c.fillStyle = grime
    c.fillRect(0, 0, 512, 512)
  })
  gridTile.roughness = .52
  gridTile.metalness = .06
  gridTile.bumpMap = gridTile.map
  gridTile.bumpScale = .012
  const wallH = ceilingY - concourseY
  const wallMid = (concourseY + ceilingY) * .5
  // West wall split to create a 3.8m open portal into the 2F West Corridor (to Exits 1 & 2)
  box(g, gridTile, -5.2, wallMid, -27.55, .24, wallH, 3.3)
  box(g, gridTile, -5.2, wallMid, -20.45, .24, wallH, 3.3)
  box(g, gridTile, 1.55, wallMid, -29.2, 13.6, wallH, .24)
  box(g, gridTile, -3.2, wallMid, -18.8, 4.2, wallH, .24)
  box(g, gridTile, 4.75, wallMid, -18.8, 7.1, wallH, .24)
  // East glass walls frame the skybridge opening cleanly aligned with the vestibule side walls
  box(g, darkMetal, 10.8, wallMid, -26.18, .14, wallH, .16)
  box(g, darkMetal, 10.8, wallMid, -22.82, .14, wallH, .16)
  // Blue steel staff door ("역무실") with stainless handle & nameplate + Seoul Metro notice board
  box(g, paint(0x285680, .52, .35), 2.2, concourseY + 1.05, -29.04, 1.02, 2.1, .08)
  box(g, steel, 2.2, concourseY + 1.05, -29.06, 1.12, 2.18, .05)
  box(g, steel, 1.82, concourseY + 1.02, -28.98, .14, .03, .06)
  const officeTag = label(256, 64, c => {
    c.fillStyle = '#1e2428'; c.fillRect(0, 0, 256, 64)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '800 28px ' + ko; c.fillText('역무실 · 관계자외 출입금지', 128, 42)
  })
  box(g, officeTag, 2.2, concourseY + 2.22, -29.04, .76, .18, .02)

  // Seoul Metro Restroom Entrance ("화장실 · Restroom") & Glass Elevator Core ("엘리베이터 E/V 1F↔2F↔3F") per official Seongsu 211 floor plan
  const restroomSign = label(512, 160, c => {
    c.fillStyle = '#143866'; c.fillRect(0, 0, 256, 160)
    c.fillStyle = '#a62432'; c.fillRect(256, 0, 256, 160)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '900 44px ' + ko; c.fillText('화장실', 256, 72)
    c.font = '700 24px Arial,sans-serif'; c.fillText('Restroom · 남 / 여 / 장애인', 256, 126)
  }, .48)
  box(g, darkMetal, -1.8, concourseY + 1.08, -29.05, 1.85, 2.16, .14)
  box(g, paint(0x181c20, .85), -1.8, concourseY + 1.05, -29.02, 1.56, 2.04, .06)
  box(g, darkMetal, -1.8, concourseY + 2.32, -28.98, 1.52, .44, .10)
  box(g, restroomSign, -1.8, concourseY + 2.32, -28.92, 1.44, .38, .02)

  // Glass Elevator Core (E/V) connecting 1F <-> 2F Concourse <-> 3F Platform
  const evSign = label(384, 128, c => {
    c.fillStyle = '#182420'; c.fillRect(0, 0, 384, 128)
    c.fillStyle = '#00a84d'; c.fillRect(0, 0, 384, 14)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '900 38px ' + ko; c.fillText('엘리베이터 E/V', 192, 66)
    c.fillStyle = '#b8f5cf'; c.font = '700 22px Arial,sans-serif'; c.fillText('1F ↔ 2F ↔ 3F', 192, 106)
  }, .45)
  box(g, darkMetal, -4.3, concourseY + 1.15, -28.88, 1.62, 2.30, .24)
  box(g, steel, -4.68, concourseY + 1.04, -28.75, .64, 2.06, .04)
  box(g, steel, -3.92, concourseY + 1.04, -28.75, .64, 2.06, .04)
  box(g, darkMetal, -4.3, concourseY + 2.36, -28.74, 1.48, .38, .08)
  box(g, evSign, -4.3, concourseY + 2.36, -28.69, 1.40, .32, .02)
  // Glass elevator shaft descending beneath concourse to 1F ground level
  box(g, exitGlass, -4.3, (groundY + concourseY) * .5, -29.55, 1.85, concourseY - groundY, 1.55)
  for (const sx of [-.92, .92]) for (const sz of [-.76, .76]) {
    box(g, darkMetal, -4.3 + sx, (groundY + concourseY) * .5, -29.55 + sz, .12, concourseY - groundY, .12)
  }

  // Seoul Metro community notice board beside staff door (tagged post1980; 1980 has wooden poster bulletin board)
  const noticeG = new T.Group()
  noticeG.userData.eraTag = 'post1980'
  g.add(noticeG)
  const noticeBoard = label(512, 256, c => {
    c.fillStyle = '#f2f4f0'; c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#1b4f8c'; c.fillRect(0, 0, 512, 44)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '800 24px ' + ko; c.fillText('서울교통공사 게시판 · 성수역 안내', 256, 30)
    const cols = ['#e6eef8', '#f8efe2', '#e8f5ec', '#f6e8ec']
    for (let i = 0; i < 4; i++) {
      c.fillStyle = cols[i]; c.fillRect(16 + i * 122, 62, 108, 174)
      c.fillStyle = '#3a4248'; c.fillRect(26 + i * 122, 78, 88, 18)
      c.fillStyle = '#788086'; c.fillRect(26 + i * 122, 110, 88, 8); c.fillRect(26 + i * 122, 128, 72, 8)
    }
  }, .12)
  box(noticeG, darkMetal, .2, concourseY + 1.52, -29.06, 2.1, 1.08, .06)
  box(noticeG, noticeBoard, .2, concourseY + 1.52, -29.02, 2.02, 1.0, .02)

  // Large backlit Seoul Metro subway route map lightbox on West concourse wall
  const routeWall = label(768, 512, c => {
    c.fillStyle = '#f8faf8'; c.fillRect(0, 0, 768, 512)
    c.fillStyle = '#00a84d'; c.fillRect(0, 0, 768, 54)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '800 30px ' + ko; c.fillText('수도권 전철 노선도 · 2호선 성수역 (211)', 384, 38)
    c.strokeStyle = '#00a84d'; c.lineWidth = 12
    c.strokeRect(180, 130, 408, 250)
    c.strokeStyle = '#0052a4'; c.lineWidth = 8
    c.beginPath(); c.moveTo(40, 260); c.lineTo(728, 260); c.stroke()
    c.strokeStyle = '#ef7c1c'; c.lineWidth = 8
    c.beginPath(); c.moveTo(140, 90); c.lineTo(620, 460); c.stroke()
    c.fillStyle = '#00a84d'; c.fillRect(520, 210, 124, 48)
    c.fillStyle = '#ffffff'; c.font = '900 24px ' + ko; c.fillText('● 성수 211', 582, 242)
  }, .65)
  box(g, darkMetal, -3.2, concourseY + 1.48, -18.96, 2.22, 1.48, .08)
  box(g, routeWall, -3.2, concourseY + 1.48, -19.01, 2.12, 1.40, .02)

  // Red Korean fire hydrant cabinet (all eras) + AED defibrillator cabinet (2026 only) + stainless concourse bench
  box(g, paint(0xc62018, .38, .22), -4.96, concourseY + .76, -27.2, .26, 1.42, .56)
  const aedG = new T.Group()
  aedG.userData.eraTag = '2026'
  g.add(aedG)
  const aedSign = label(256, 320, c => {
    c.fillStyle = '#f4f6f4'; c.fillRect(0, 0, 256, 320)
    c.fillStyle = '#00a84d'; c.fillRect(0, 0, 256, 86)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '900 44px Arial,sans-serif'; c.fillText('AED', 128, 56)
    c.fillStyle = '#cc1f1a'; c.font = '800 24px ' + ko; c.fillText('자동심장충격기', 128, 136)
    c.fillStyle = '#24282a'; c.font = '700 20px ' + ko; c.fillText('응급 시 문을 여세요', 128, 280)
  }, .15)
  box(aedG, darkMetal, -4.98, concourseY + 1.38, -20.5, .22, .62, .48)
  box(aedG, aedSign, -4.86, concourseY + 1.38, -20.5, .02, .56, .42)
  // Brushed stainless steel concourse waiting bench along south-west wall
  box(g, steel, -3.4, concourseY + .44, -28.55, 2.4, .06, .52)
  for (const bx of [-4.4, -3.4, -2.4]) box(g, darkMetal, bx, concourseY + .22, -28.55, .06, .42, .46)

  // Bright light-grey/white aluminum composite pillar cladding + full-bleed vertical Korean LED graphic posters
  const alumTex = label(256, 512, c => {
    c.fillStyle = '#e6e9eb'; c.fillRect(0, 0, 256, 512)
    c.fillStyle = '#7c8286'
    for (let y = 0; y < 512; y += 85) c.fillRect(0, y, 256, 3)
    c.fillRect(127, 0, 3, 512)
    c.fillStyle = 'rgba(255,255,255,0.18)'
    for (let x = 0; x < 256; x += 6) c.fillRect(x, 0, 1, 512)
  })
  alumTex.roughness = .30
  alumTex.metalness = .48
  const adRed = label(512, 1024, c => {
    const grd = c.createLinearGradient(0, 0, 0, 1024)
    grd.addColorStop(0, '#f42442'); grd.addColorStop(.55, '#e21232'); grd.addColorStop(1, '#9e0a24')
    c.fillStyle = grd; c.fillRect(0, 0, 512, 1024)
    // Dynamic diagonal spotlight beam behind product
    c.fillStyle = 'rgba(255,140,165,0.22)'
    c.beginPath(); c.moveTo(0, 740); c.lineTo(512, 520); c.lineTo(512, 1024); c.lineTo(0, 1024); c.closePath(); c.fill()
    // Top Korean campaign headline
    c.fillStyle = '#ffe5ee'; c.textAlign = 'center'
    c.font = '800 54px ' + ko; c.fillText('감쪽테카 · 성수 에디션', 256, 125)
    c.fillStyle = '#ffffff'
    c.font = '900 84px ' + ko; c.fillText('마데카 크림', 256, 224)
    // White kinetic brush underline
    c.fillStyle = '#ffffff'
    c.fillRect(88, 252, 336, 14)
    // Stylized vertical cosmetic cream tube graphic filling center
    const tubeGrd = c.createLinearGradient(176, 310, 336, 310)
    tubeGrd.addColorStop(0, '#d8dde2'); tubeGrd.addColorStop(.45, '#ffffff'); tubeGrd.addColorStop(1, '#b8c0c8')
    c.fillStyle = tubeGrd
    c.beginPath(); c.moveTo(222, 318); c.lineTo(290, 318); c.lineTo(324, 780); c.lineTo(188, 780); c.closePath(); c.fill()
    c.fillStyle = '#e01b38'; c.fillRect(216, 480, 80, 14)
    c.fillStyle = '#1e2428'; c.font = '900 32px Arial,sans-serif'; c.fillText('MADECA', 256, 545)
    c.fillStyle = '#687078'; c.font = '700 22px ' + ko; c.fillText('성수 팝업스토어', 256, 588)
    // Cap at top of tube
    c.fillStyle = '#e8ecf0'; c.fillRect(234, 286, 44, 34)
    // Bottom badge & station info
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(48, 828, 416, 148)
    c.fillStyle = '#ffe588'; c.font = '900 42px ' + ko; c.fillText('211 성수역 팝업', 256, 892)
    c.fillStyle = '#ffffff'; c.font = '700 28px ' + ko; c.fillText('연무장길 · 3·4번 출구 도보 2분', 256, 944)
  }, .55)
  const adGreen = label(256, 512, c => {
    c.fillStyle = '#00a84d'; c.fillRect(0, 0, 256, 512)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '900 36px ' + ko; c.fillText('서울교통공사', 128, 120)
    c.font = '700 22px ' + ko; c.fillText('2호선 순환열차', 128, 175)
    c.fillStyle = '#ffffff'; c.fillRect(34, 230, 188, 170)
    c.fillStyle = '#007a38'; c.font = '900 30px ' + ko; c.fillText('안전 승차', 128, 308)
    c.font = '700 18px ' + ko; c.fillText('노란 안전선 안쪽 대기', 128, 355)
  }, .9)

  // Pillar base kickplates & stainless corner trim (modern cosmetic ads tagged post1980 so 1980 concourse stays clean)
  const modernConcourseAd = new T.Group()
  modernConcourseAd.userData.eraTag = 'post1980'
  g.add(modernConcourseAd)
  for (const [px, pz, ad] of [[3.6, -24.0, adRed], [-2.2, -26.8, adGreen]] as const) {
    box(g, alumTex, px, wallMid, pz, .96, wallH, .96)
    box(g, baseboard, px, concourseY + .07, pz, 1.0, .14, 1.0)
    for (const sx of [-.48, .48]) for (const sz of [-.48, .48]) {
      box(g, steel, px + sx, wallMid, pz + sz, .04, wallH, .04)
    }
    box(modernConcourseAd, darkMetal, px - .485, wallMid, pz, .02, wallH - .18, .88)
    box(modernConcourseAd, ad, px - .50, wallMid, pz, .02, wallH - .26, .82)
    box(modernConcourseAd, darkMetal, px + .485, wallMid, pz, .02, wallH - .18, .88)
    box(modernConcourseAd, ad, px + .50, wallMid, pz, .02, wallH - .26, .82)
  }

  // Row of 6 Seoul Metro Tripod Turnstile Gates along X = +3.6 (hidden in 1980 manned paper-ticket era)
  const turnstileG = new T.Group()
  turnstileG.userData.eraTag = 'post1980'
  g.add(turnstileG)
  for (const [gz, open, red] of [
    [-19.8, false, true], [-20.8, false, true], [-21.8, false, false],
    [-25.4, true, false], [-26.4, false, false], [-27.4, false, true],
  ] as const) {
    flapGate(turnstileG, 3.6, gz, open, red)
  }
  // Brushed stainless steel tubular guard fences (구획 펜스) closing gaps on BOTH ends of the turnstile row & pillar
  for (const [zA, zB] of [[-29.05, -27.75], [-19.45, -18.88], [-23.4, -22.2]] as const) {
    const zMid = (zA + zB) * .5
    const len = Math.abs(zB - zA)
    for (const ry of [.26, .58, .92]) box(g, steel, 3.6, concourseY + ry, zMid, .045, .04, len)
    rod(g, steel, 3.6, concourseY, zA + .05, 3.6, concourseY + .96, zA + .05, .026, 8)
    rod(g, steel, 3.6, concourseY, zB - .05, 3.6, concourseY + .96, zB - .05, .026, 8)
  }

  // Hanging yellow concourse exit signs ("1·2번 출구 / 3·4번 출구")
  const concourseSign = label(1024, 240, c => {
    c.fillStyle = '#ffcf10'
    c.fillRect(0, 0, 1024, 240)
    c.fillStyle = '#181d1a'
    c.fillRect(0, 0, 1024, 16)
    c.fillStyle = '#00a84d'
    c.fillRect(0, 224, 1024, 16)
    c.fillStyle = '#181d1a'
    c.textAlign = 'center'
    c.font = '900 58px ' + ko
    c.fillText('← 3번 출구   |   개찰구 · 4번 출구 →', 512, 112)
    c.font = '700 32px ' + ko
    c.fillText('아차산로 · 연무장길 · 무신사 테라스 방면', 512, 184)
  }, .42)
  // Hanging yellow concourse exit signs (tagged post1980 so 1980 displays '성수동 공업단지' sign instead of '무신사 테라스')
  const concourseSignG = new T.Group()
  concourseSignG.userData.eraTag = 'post1980'
  g.add(concourseSignG)
  for (const sx of [1.4, 6.8]) {
    for (const sz of [-24.9, -23.1]) rod(concourseSignG, steel, sx, ceilingY, sz, sx, ceilingY - .18, sz, .016, 6)
  }
  box(concourseSignG, darkMetal, 1.4, ceilingY - .38, -24.0, .14, .40, 2.35)
  box(concourseSignG, concourseSign, 1.32, ceilingY - .38, -24.0, .02, .36, 2.28)
  box(concourseSignG, concourseSign, 1.48, ceilingY - .38, -24.0, .02, .36, 2.28)
  box(concourseSignG, darkMetal, 6.8, ceilingY - .38, -24.0, .14, .40, 2.35)
  box(concourseSignG, concourseSign, 6.72, ceilingY - .38, -24.0, .02, .36, 2.28)
  box(concourseSignG, concourseSign, 6.88, ceilingY - .38, -24.0, .02, .36, 2.28)

  // Ticket vending / T-money reload kiosks against the south concourse wall (post1980 only; 1980 has manned paper-ticket window)
  const kioskG = new T.Group()
  kioskG.userData.eraTag = 'post1980'
  g.add(kioskG)
  ticketKiosk(kioskG, 6.2, -28.6)
  ticketKiosk(kioskG, 7.3, -28.6)

  // Four continuous walkable exit staircases descending from 2F Concourse (-4.85) to 1F Achasan-ro (-11.2)
  exitStair(g, 9.5, -22.5, -11.0, '성수역 4번 출구', '연무장길 · 무신사 테라스 · 근로복지공단')
  exitStair(g, 9.5, -26.5, -38.0, '성수역 3번 출구', '성수2가1동 주민센터 · 동부고용노동지청 · 카페거리')

  // 2F West Concourse Connecting Corridor spanning above Achasan-ro to walkable Exits 1 & 2 (x = -18.4 .. -5.2)
  paving(g, granite, -11.8, -24.0, 13.6, 4.4, 2.8, concourseY)
  box(g, paint(0x787c7a, .85), -11.8, concourseY - .16, -24.0, 13.8, .3, 4.6)
  box(g, louverCeiling, -11.8, ceilingY, -24.0, 13.8, .16, 4.6)
  // West end landing box strictly between Exit 1 (z > -22.5) and Exit 2 (z < -26.5) so stairs stay 100% clear!
  paving(g, granite, -17.0, -24.5, 3.0, 4.0, 2.4, concourseY)
  box(g, paint(0x787c7a, .85), -17.0, concourseY - .16, -24.5, 3.2, .3, 4.0)
  box(g, louverCeiling, -17.0, ceilingY, -24.5, 3.2, .16, 4.0)
  box(g, exitGlass, -18.4, wallMid, -24.5, .12, wallH, 4.0)
  // Glazed south bridge wall (z = -26.1) + north bridge wall split cleanly at x = -12.075 ± 1.05 for Opposite 3F Platform stairs!
  box(g, gridTile, -10.4, concourseY + .55, -26.1, 10.6, 1.1, .16)
  box(g, exitGlass, -10.4, concourseY + 1.85, -26.1, 10.6, 1.5, .08)
  for (let mx = -15.2; mx <= -5.6; mx += 2.4) box(g, darkMetal, mx, wallMid, -26.1, .12, wallH, .18)
  for (const [segX, segW] of [[-14.4, 2.55], [-8.05, 5.7]] as const) {
    box(g, gridTile, segX, concourseY + .55, -21.9, segW, 1.1, .16)
    box(g, exitGlass, segX, concourseY + 1.85, -21.9, segW, 1.5, .08)
  }
  // Open stairwell landing floor & Line 2 green sign leading up to Opposite 3F Platform (성수지선)
  paving(g, granite, -12.075, -21.45, 2.2, 1.1, 2.2, concourseY)
  box(g, yellow, -12.075, concourseY + .006, -22.5, .32, .01, 3.0)
  const oppPlatSign = label(768, 192, c => {
    c.fillStyle = '#00a84d'; c.fillRect(0, 0, 768, 192)
    c.fillStyle = '#182420'; c.fillRect(0, 0, 768, 16)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '900 46px ' + ko; c.fillText('↑ 3·4번 승강장 (반대편)', 384, 88)
    c.font = '700 25px ' + ko; c.fillText('성수지선(4량) · 용답 · 신답 · 용두 · 신설동 방면', 384, 148)
  }, .45)
  box(g, darkMetal, -12.075, ceilingY - .40, -22.25, 2.15, .44, .12)
  box(g, oppPlatSign, -12.075, ceilingY - .40, -22.32, 2.08, .38, .02)
  // Overhead LED strip & yellow tactile path leading straight to Exits 1 & 2
  box(g, led, -11.8, ceilingY - .13, -24.0, 12.6, .028, .14)
  box(g, yellow, -8.5, concourseY + .006, -24.0, 17.2, .01, .32)
  box(g, yellow, -17.2, concourseY + .006, -24.5, .32, .01, 3.85)
  // Hanging yellow sign for Exits 1 & 2
  const westExitSign = label(1024, 240, c => {
    c.fillStyle = '#ffcf10'; c.fillRect(0, 0, 1024, 240)
    c.fillStyle = '#181d1a'; c.fillRect(0, 0, 1024, 16)
    c.fillStyle = '#00a84d'; c.fillRect(0, 224, 1024, 16)
    c.fillStyle = '#181d1a'; c.textAlign = 'center'
    c.font = '900 58px ' + ko; c.fillText('← 1번 출구   |   2번 출구 →', 512, 112)
    c.font = '700 32px ' + ko; c.fillText('성수2가3동 · 수제화거리 · 성수초 방면', 512, 184)
  }, .42)
  for (const sz of [-24.9, -23.1]) rod(g, steel, -11.5, ceilingY, sz, -11.5, ceilingY - .18, sz, .016, 6)
  box(g, darkMetal, -11.5, ceilingY - .38, -24.0, .14, .40, 2.35)
  box(g, westExitSign, -11.42, ceilingY - .38, -24.0, .02, .36, 2.28)
  box(g, westExitSign, -11.58, ceilingY - .38, -24.0, .02, .36, 2.28)

  exitStair(g, -17.2, -22.5, -11.0, '성수역 1번 출구', '성수2가3동 주민센터 · 아차산로')
  exitStair(g, -17.2, -26.5, -38.0, '성수역 2번 출구', '성수동 수제화거리 · 성수초 · 성수이로')

  // Authentic Seongsu Exit 4 <-> Musinsa Terrace 2-segment stepped & kinked aluminum-clad skybridge
  const panelClad = label(512, 256, c => {
    c.fillStyle = '#3f454a'
    c.fillRect(0, 0, 512, 256)
    // Subtle metallic tonal variation per composite panel sheet
    for (let px = 0; px < 512; px += 64) {
      for (let py = 0; py < 256; py += 128) {
        const shade = ((px / 64 + py / 128) % 2 === 0) ? '#464d52' : '#3a4045'
        c.fillStyle = shade
        c.fillRect(px + 3, py + 3, 58, 122)
        c.fillStyle = 'rgba(255,255,255,0.06)'
        c.fillRect(px + 3, py + 3, 58, 4)
      }
    }
    // Crisp dark recessed aluminum composite panel joint lines (판넬 줄눈)
    c.fillStyle = '#1b1e21'
    for (let x = 0; x < 512; x += 64) c.fillRect(x, 0, 4, 256)
    c.fillRect(0, 126, 512, 4)
    c.fillRect(0, 0, 512, 4)
    c.fillRect(0, 252, 512, 4)
  })
  panelClad.roughness = .32
  panelClad.metalness = .66
  panelClad.bumpMap = panelClad.map
  panelClad.bumpScale = .022

  const bridgeFloor = concrete('concrete_floor_worn_001', 0x5c6064, .82, .34, 'floor')
  const bridgeInner = paint(0xd6dad8, .58, .18)
  const steelTruss = paint(0x222629, .42, .68)
  const warmDownlight = paint(0xfff1d6, .18, .05, 3.4)
  const bridgeGlass = new T.MeshStandardMaterial({
    color: 0x7cb8b0, roughness: .12, metalness: .32, transparent: true, opacity: .48,
  })

  const buildBridgeSpan = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, stepDrop: number) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az
    const len = Math.hypot(dx, dz)
    const yaw = Math.atan2(dx, dz)
    const pitch = -Math.atan2(dy, len)
    const spanG = new T.Group()
    spanG.position.set((ax + bx) * .5, (ay + by) * .5, (az + bz) * .5)
    spanG.rotation.set(pitch, yaw, 0, 'YXZ')
    g.add(spanG)

    // Walkable interior non-slip floor + structural steel deck & exposed underside I-beam girders
    box(spanG, bridgeFloor, 0, -.04, 0, 2.78, .08, len + .5)
    box(spanG, steelTruss, 0, -.36, 0, 3.12, .56, len + .6)
    for (const sx of [-1.22, 0, 1.22]) {
      box(spanG, steelTruss, sx, -.72, 0, .18, .28, len + .4)
    }
    const ribs = Math.max(3, Math.round(len / 2.2))
    for (let i = 0; i <= ribs; i++) {
      const lz = (i / ribs - .5) * len
      box(spanG, steelTruss, 0, -.76, lz, 3.05, .18, .16)
      // Vertical steel glass mullions & interior ceiling frames
      for (const s of [-1, 1]) {
        box(spanG, steelTruss, s * 1.44, 1.84, lz, .10, .86, .10)
      }
    }
    // Deep stepped aluminum-composite outer walls + light-grey interior wall lining + stainless handrails
    for (const s of [-1, 1]) {
      box(spanG, panelClad, s * 1.54, .52, 0, .22, 1.78, len - .04)
      box(spanG, bridgeInner, s * 1.38, .66, 0, .06, 1.32, len - .08)
      rod(spanG, steel, s * 1.26, .92, -len * .48, s * 1.26, .92, len * .48, .028, 10)
      // Stepped architectural metallic knee fascia beneath the deck
      box(spanG, panelClad, s * 1.55, -.58 - stepDrop * .5, 0, .24, .44 + stepDrop, len * .72)
      // Upper translucent clerestory glass strip
      box(spanG, bridgeGlass, s * 1.44, 1.84, 0, .05, .82, len - .06)
    }
    // Heavy cantilevered aluminum-panel roof slab + interior warm linear ceiling LED & exterior soffit downlights
    box(spanG, panelClad, 0, 2.40, 0, 3.68, .28, len + .25)
    box(spanG, bridgeInner, 0, 2.24, 0, 2.92, .06, len - .04)
    box(spanG, warmDownlight, 0, 2.19, 0, .14, .03, len - .4)
    for (const f of [-.32, 0, .32]) {
      box(spanG, warmDownlight, 0, -.86, f * len, .38, .03, .38)
    }
  }

  // Span A (starts cleanly outside the station vestibule at x = 11.75 so ZERO diagonal wall intrudes into the 2F doorway!)
  // Wrapped in eraTag = '2026' so the Musinsa Terrace Skybridge vanishes cleanly in 2000 industrial mode!
  const skybridgeG = new T.Group()
  skybridgeG.name = '무신사테라스・연결육교'
  skybridgeG.userData.eraTag = '2026'
  g.add(skybridgeG)
  const buildBridgeSpan2026 = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, stepDrop: number) => {
    const prev = g.children.length
    buildBridgeSpan(ax, ay, az, bx, by, bz, stepDrop)
    while (g.children.length > prev) skybridgeG.add(g.children[prev])
  }
  const mx = 16.4, my = -5.08, mz = -14.8
  buildBridgeSpan2026(11.75, -4.85, -23.0, mx, my, mz, .06)
  buildBridgeSpan2026(mx, my, mz, 21.9, -5.45, -5.8, .22)

  // Seongsu Station-side hollow sealed connection vestibule tube docking cleanly into East Landing (z = -24.5)
  box(skybridgeG, panelClad, 11.35, -4.85 + 2.42, -24.2, 2.2, .28, 3.8)
  box(skybridgeG, panelClad, 11.35, -4.85 + 1.05, -26.18, 2.0, 2.45, .22)
  box(skybridgeG, panelClad, 11.35, -4.85 + 1.05, -22.82, 1.4, 2.45, .22)
  box(skybridgeG, bridgeFloor, 11.35, -4.85 - .04, -24.2, 2.3, .08, 3.6)
  box(skybridgeG, steelTruss, 11.35, -4.85 - .38, -24.2, 2.2, .62, 3.7)

  // Mid-span stepped metallic landing joint + heavy twin H-steel portal pier grounded on concrete plinth
  box(skybridgeG, panelClad, mx, my + 2.48, mz, 3.85, .28, 3.85)
  box(skybridgeG, steelTruss, mx, my - .42, mz, 3.45, .74, 3.45)
  for (const [ox, oz] of [[-1.05, .85], [1.05, -.85]] as const) {
    box(skybridgeG, steelTruss, mx + ox, (groundY + my - .7) * .5, mz + oz, .36, (my - .7) - groundY, .36)
    box(skybridgeG, paint(0x5a5e60, .82), mx + ox, groundY + .28, mz + oz, .68, .56, .68)
  }
  box(skybridgeG, steelTruss, mx, my - 1.15, mz, 2.6, .34, 2.2)

  // Musinsa Terrace-side heavy cantilevered steel-and-glass reception portal & wall-anchored structural brackets
  const bx = 22.05, by = -5.45, bz = -5.8
  box(skybridgeG, panelClad, bx, by + 2.38, bz, 2.1, .34, 4.4)
  box(skybridgeG, steelTruss, bx, by - .42, bz, 2.0, .72, 4.2)
  box(skybridgeG, bridgeFloor, bx - .2, by - .04, bz, 1.8, .08, 3.4)
  for (const sz of [-1.85, 1.85]) {
    box(skybridgeG, panelClad, bx, by + 1.05, bz + sz, 1.95, 2.4, .28)
    // Grounded steel support columns & diagonal wall-anchor knee struts right against the red-brick facade
    box(skybridgeG, steelTruss, bx - .35, (groundY + by - .7) * .5, bz + sz, .32, (by - .7) - groundY, .32)
    box(skybridgeG, paint(0x5a5e60, .82), bx - .35, groundY + .24, bz + sz, .58, .48, .58)
    rod(skybridgeG, steelTruss, bx + .15, by - 2.15, bz + sz, bx - 1.25, by - .72, bz + sz, .11, 8)
  }
}
