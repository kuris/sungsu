import * as T from 'three'
import type { Scene } from 'three'

// Walk-in 1F Seongsu red-brick cafe ("성수 로스터리")
// Located on the east sidewalk south of Exit 3 spot 4 (x: 16.6..24.0, z: 14.4..23.6, floor y = -11.2)
const FLOOR_Y = -11.2
const CAFE_X0 = 16.6
const CAFE_X1 = 24.0
const CAFE_Z0 = 14.4
const CAFE_Z1 = 23.6
const CAFE_H = 3.85

interface CafeMenuItem {
  name: string
  price: string
  cupColor: number
  sleeveColor: number
  sips: number
  sipText: string
}

const MENU: CafeMenuItem[] = [
  { name: '아이스 아메리카노', price: '4,500원', cupColor: 0xeef7ff, sleeveColor: 0x7c4a2d, sips: 3, sipText: '시원하고 쌉싸름한 아메리카노 한 모금! 정신이 번쩍 드네요.' },
  { name: '카페 라떼', price: '5,000원', cupColor: 0xf5efe6, sleeveColor: 0x9b6b43, sips: 3, sipText: '부드러운 우유 거품과 고소한 에스프레소가 어우러져요!' },
  { name: '성수 바닐라 라떼', price: '5,500원', cupColor: 0xfff5e1, sleeveColor: 0xc8965a, sips: 3, sipText: '달콤한 바닐라 향이 입안 가득 퍼집니다 ☕' },
  { name: '소금빵 세트', price: '7,800원', cupColor: 0xf7e7ce, sleeveColor: 0x5c3a21, sips: 4, sipText: '바삭한 소금빵 한 입에 따뜻한 커피까지, 성수동 완벽 조합!' },
]

function makeSignTexture(title: string, subtitle: string): T.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 160
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#1e1916'
  ctx.fillRect(0, 0, 512, 160)
  ctx.strokeStyle = '#d4a373'
  ctx.lineWidth = 8
  ctx.strokeRect(10, 10, 492, 140)
  ctx.fillStyle = '#ffe8c2'
  ctx.font = '800 54px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(title, 256, 68)
  ctx.fillStyle = '#d4a373'
  ctx.font = '600 24px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
  ctx.fillText(subtitle, 256, 120)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

function makeMenuTexture(): T.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 280
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#1f2421'
  ctx.fillRect(0, 0, 512, 280)
  ctx.strokeStyle = '#c8965a'
  ctx.lineWidth = 10
  ctx.strokeRect(8, 8, 496, 264)
  ctx.fillStyle = '#f8e6c8'
  ctx.font = '800 32px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('☕ SEONGSU ROASTERY MENU', 256, 50)
  ctx.textAlign = 'left'
  ctx.font = '600 25px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
  MENU.forEach((m, i) => {
    ctx.fillStyle = '#ffffff'
    ctx.fillText(`${i + 1}. ${m.name}`, 44, 108 + i * 42)
    ctx.fillStyle = '#facc15'
    ctx.textAlign = 'right'
    ctx.fillText(m.price, 468, 108 + i * 42)
    ctx.textAlign = 'left'
  })
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function createCafeSystem(scene: Scene) {
  const root = new T.Group()
  root.name = 'seongsu-walkin-cafe'
  scene.add(root)

  const brickMat = new T.MeshStandardMaterial({ color: 0x8a4232, roughness: 0.86, metalness: 0.04 })
  const wallInMat = new T.MeshStandardMaterial({ color: 0xece3d4, roughness: 0.88, metalness: 0.02 })
  const woodFloorMat = new T.MeshStandardMaterial({ color: 0x7b5436, roughness: 0.56, metalness: 0.08 })
  const woodDarkMat = new T.MeshStandardMaterial({ color: 0x4b301d, roughness: 0.48, metalness: 0.1 })
  const steelMat = new T.MeshStandardMaterial({ color: 0x222528, roughness: 0.35, metalness: 0.72 })
  const brassMat = new T.MeshStandardMaterial({ color: 0xc99c57, roughness: 0.28, metalness: 0.82 })
  const glassMat = new T.MeshPhysicalMaterial({
    color: 0xdff2ff, transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.05, side: T.DoubleSide,
  })
  const ceilingMat = new T.MeshStandardMaterial({ color: 0x2b2420, roughness: 0.9 })
  const bulbMat = new T.MeshStandardMaterial({ color: 0xffe6b3, emissive: 0xffc966, emissiveIntensity: 2.0 })

  const w = CAFE_X1 - CAFE_X0
  const d = CAFE_Z1 - CAFE_Z0
  const cx = (CAFE_X0 + CAFE_X1) * 0.5
  const cz = (CAFE_Z0 + CAFE_Z1) * 0.5

  // Floor & Ceiling
  const floor = new T.Mesh(new T.BoxGeometry(w, 0.08, d), woodFloorMat)
  floor.position.set(cx, FLOOR_Y + 0.04, cz)
  floor.receiveShadow = true
  root.add(floor)

  const ceiling = new T.Mesh(new T.BoxGeometry(w + 0.4, 0.26, d + 0.4), ceilingMat)
  ceiling.position.set(cx, FLOOR_Y + CAFE_H + 0.13, cz)
  root.add(ceiling)

  // Back wall (x = CAFE_X1)
  const backWall = new T.Mesh(new T.BoxGeometry(0.28, CAFE_H, d), wallInMat)
  backWall.position.set(CAFE_X1, FLOOR_Y + CAFE_H * 0.5, cz)
  root.add(backWall)

  // Side walls (north z = CAFE_Z0, south z = CAFE_Z1)
  for (const sz of [CAFE_Z0, CAFE_Z1]) {
    const sw = new T.Mesh(new T.BoxGeometry(w, CAFE_H, 0.26), brickMat)
    sw.position.set(cx, FLOOR_Y + CAFE_H * 0.5, sz)
    root.add(sw)
  }

  // Front facade (x = CAFE_X0) with wide open walk-in doorway z = 17.5..20.5
  const frontTop = new T.Mesh(new T.BoxGeometry(0.26, 0.95, d), brickMat)
  frontTop.position.set(CAFE_X0, FLOOR_Y + CAFE_H - 0.475, cz)
  root.add(frontTop)

  // Left/right glass window sections flanking doorway
  for (const [za, zb] of [[CAFE_Z0, 17.5], [20.5, CAFE_Z1]] as const) {
    const segLen = zb - za
    const segZ = (za + zb) * 0.5
    const base = new T.Mesh(new T.BoxGeometry(0.24, 0.85, segLen), brickMat)
    base.position.set(CAFE_X0, FLOOR_Y + 0.425, segZ)
    root.add(base)
    const pane = new T.Mesh(new T.BoxGeometry(0.05, 2.05, segLen - 0.18), glassMat)
    pane.position.set(CAFE_X0, FLOOR_Y + 1.88, segZ)
    root.add(pane)
    const frameL = new T.Mesh(new T.BoxGeometry(0.14, 2.9, 0.12), steelMat)
    frameL.position.set(CAFE_X0, FLOOR_Y + 1.45, za + 0.06)
    root.add(frameL)
    const frameR = new T.Mesh(new T.BoxGeometry(0.14, 2.9, 0.12), steelMat)
    frameR.position.set(CAFE_X0, FLOOR_Y + 1.45, zb - 0.06)
    root.add(frameR)
  }

  // Exterior signboard & awning above doorway
  const sign = new T.Mesh(
    new T.BoxGeometry(0.16, 0.82, 3.6),
    new T.MeshStandardMaterial({ map: makeSignTexture('성수 로스터리', 'OPEN · ENTER [E] ORDER'), emissive: 0x3b2a1c, emissiveIntensity: 0.45 }),
  )
  sign.position.set(CAFE_X0 - 0.22, FLOOR_Y + CAFE_H - 0.35, cz)
  root.add(sign)

  const awning = new T.Mesh(
    new T.BoxGeometry(1.15, 0.12, d - 0.4),
    new T.MeshStandardMaterial({ color: 0x26382d, roughness: 0.78 }),
  )
  awning.position.set(CAFE_X0 - 0.62, FLOOR_Y + 2.75, cz)
  awning.rotation.z = 0.22
  root.add(awning)

  // Glowing menu chalkboard on back wall
  const menuBoard = new T.Mesh(
    new T.BoxGeometry(0.08, 1.45, 2.85),
    new T.MeshStandardMaterial({ map: makeMenuTexture(), emissive: 0x1a1e1c, emissiveIntensity: 0.35 }),
  )
  menuBoard.position.set(CAFE_X1 - 0.18, FLOOR_Y + 2.38, cz)
  root.add(menuBoard)

  // Espresso bar counter (x = 21.4..22.6, z = 16.0..22.0)
  const counter = new T.Mesh(new T.BoxGeometry(1.05, 1.04, 5.8), woodDarkMat)
  counter.position.set(21.85, FLOOR_Y + 0.56, cz)
  root.add(counter)
  const counterTop = new T.Mesh(new T.BoxGeometry(1.22, 0.08, 6.0), new T.MeshStandardMaterial({ color: 0xe8e0d5, roughness: 0.28 }))
  counterTop.position.set(21.85, FLOOR_Y + 1.12, cz)
  root.add(counterTop)

  // Espresso machine & brass trim on counter
  const espBody = new T.Mesh(new T.BoxGeometry(0.56, 0.48, 0.85), steelMat)
  espBody.position.set(21.95, FLOOR_Y + 1.4, 18.0)
  root.add(espBody)
  const espTrim = new T.Mesh(new T.BoxGeometry(0.58, 0.08, 0.87), brassMat)
  espTrim.position.set(21.95, FLOOR_Y + 1.66, 18.0)
  root.add(espTrim)

  // Pastry display case on counter
  const pastryCase = new T.Mesh(new T.BoxGeometry(0.58, 0.44, 0.92), glassMat)
  pastryCase.position.set(21.88, FLOOR_Y + 1.38, 20.6)
  root.add(pastryCase)
  for (let i = 0; i < 3; i++) {
    const bun = new T.Mesh(new T.SphereGeometry(0.08, 10, 8), new T.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.72 }))
    bun.scale.set(1.2, 0.65, 1)
    bun.position.set(21.88, FLOOR_Y + 1.24, 20.32 + i * 0.28)
    root.add(bun)
  }

  // Two cozy interior cafe tables + chairs
  const addTable = (tx: number, tz: number) => {
    const top = new T.Mesh(new T.CylinderGeometry(0.46, 0.46, 0.05, 16), woodFloorMat)
    top.position.set(tx, FLOOR_Y + 0.78, tz)
    root.add(top)
    const leg = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 0.74, 10), steelMat)
    leg.position.set(tx, FLOOR_Y + 0.4, tz)
    root.add(leg)
    for (const side of [-0.62, 0.62]) {
      const seat = new T.Mesh(new T.BoxGeometry(0.36, 0.05, 0.36), woodDarkMat)
      seat.position.set(tx + side, FLOOR_Y + 0.48, tz)
      root.add(seat)
      const cLeg = new T.Mesh(new T.BoxGeometry(0.05, 0.46, 0.05), steelMat)
      cLeg.position.set(tx + side, FLOOR_Y + 0.24, tz)
      root.add(cLeg)
    }
  }
  addTable(18.6, 16.0)
  addTable(18.6, 22.0)

  // Warm pendant lights & point light
  for (const lz of [16.4, 19.0, 21.6]) {
    const cord = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1.0, 6), steelMat)
    cord.position.set(20.6, FLOOR_Y + CAFE_H - 0.5, lz)
    root.add(cord)
    const shade = new T.Mesh(new T.ConeGeometry(0.22, 0.2, 12, 1, true), steelMat)
    shade.position.set(20.6, FLOOR_Y + CAFE_H - 1.02, lz)
    root.add(shade)
    const bulb = new T.Mesh(new T.SphereGeometry(0.06, 8, 8), bulbMat)
    bulb.position.set(20.6, FLOOR_Y + CAFE_H - 1.1, lz)
    root.add(bulb)
  }
  const cafeLight = new T.PointLight(0xffd29d, 10, 14, 1.4)
  cafeLight.position.set(20.2, FLOOR_Y + 2.85, cz)
  root.add(cafeLight)

  // Orderable 3D coffee cup sitting on the pickup counter
  const cupGroup = new T.Group()
  const cupBodyMat = new T.MeshStandardMaterial({ color: 0xf5efe6, roughness: 0.35 })
  const cupSleeveMat = new T.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.78 })
  const cupBody = new T.Mesh(new T.CylinderGeometry(0.048, 0.036, 0.14, 14), cupBodyMat)
  cupBody.position.y = 0.07
  cupGroup.add(cupBody)
  const sleeve = new T.Mesh(new T.CylinderGeometry(0.045, 0.04, 0.06, 14), cupSleeveMat)
  sleeve.position.y = 0.07
  cupGroup.add(sleeve)
  const lid = new T.Mesh(new T.CylinderGeometry(0.052, 0.05, 0.02, 14), new T.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.4 }))
  lid.position.y = 0.145
  cupGroup.add(lid)
  cupGroup.position.set(21.45, FLOOR_Y + 1.16, 19.0)
  cupGroup.visible = false
  root.add(cupGroup)

  // UI elements
  const promptEl = document.createElement('div')
  promptEl.id = 'cafePrompt'
  promptEl.style.cssText = [
    'position:fixed', 'left:50%', 'bottom:118px', 'transform:translateX(-50%)',
    'z-index:26', 'pointer-events:none', 'opacity:0', 'transition:opacity .15s ease',
    'padding:8px 16px', 'border-radius:999px',
    'background:rgba(56,34,18,0.94)', 'color:#ffefd6',
    'border:1px solid rgba(212,163,115,0.68)',
    'font:700 13px/1.3 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'white-space:nowrap', 'box-shadow:0 6px 18px rgba(0,0,0,.38)',
  ].join(';')
  document.body.appendChild(promptEl)

  const menuEl = document.createElement('div')
  menuEl.id = 'cafeMenu'
  menuEl.style.cssText = [
    'position:fixed', 'left:50%', 'top:50%', 'transform:translate(-50%,-50%)',
    'z-index:32', 'display:none', 'width:min(340px,90vw)',
    'padding:16px 18px', 'border-radius:16px',
    'background:rgba(28,20,16,0.96)', 'color:#fff8ee',
    'border:1px solid rgba(212,163,115,0.6)',
    'font:600 13px/1.45 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'box-shadow:0 16px 40px rgba(0,0,0,.55)',
  ].join(';')
  document.body.appendChild(menuEl)

  const cupBadge = document.createElement('div')
  cupBadge.id = 'cafeCupBadge'
  cupBadge.style.cssText = [
    'position:fixed', 'right:14px', 'bottom:182px', 'z-index:24',
    'display:none', 'padding:7px 12px', 'border-radius:10px',
    'background:rgba(48,30,18,0.9)', 'color:#ffe8c8',
    'border:1px solid rgba(212,163,115,0.55)',
    'font:700 11.5px/1.3 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'box-shadow:0 6px 18px rgba(0,0,0,.32)', 'cursor:pointer',
  ].join(';')
  document.body.appendChild(cupBadge)

  const toastEl = document.createElement('div')
  toastEl.id = 'cafeToast'
  toastEl.style.cssText = [
    'position:fixed', 'left:50%', 'top:116px', 'transform:translateX(-50%)',
    'z-index:29', 'pointer-events:none', 'opacity:0', 'transition:opacity .2s ease',
    'padding:9px 18px', 'border-radius:999px',
    'background:rgba(42,26,16,0.94)', 'color:#fff2dc',
    'border:1px solid rgba(212,163,115,0.62)',
    'font:700 13px/1.3 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'box-shadow:0 8px 24px rgba(0,0,0,.4)',
  ].join(';')
  document.body.appendChild(toastEl)

  let toastTimer = 0
  let menuOpen = false
  let readyCup: CafeMenuItem | null = null
  let heldCup: CafeMenuItem | null = null
  let sipsLeft = 0
  let nearCounter = false
  let nearCup = false

  const showToast = (msg: string, sec = 3.2) => {
    toastEl.textContent = msg
    toastEl.style.opacity = '1'
    toastTimer = sec
  }

  const syncCupBadge = () => {
    if (heldCup && sipsLeft > 0) {
      cupBadge.style.display = 'block'
      cupBadge.textContent = `☕ ${heldCup.name} (${sipsLeft}/${heldCup.sips}) · [H] 마시기`
    } else {
      cupBadge.style.display = 'none'
    }
  }

  const orderItem = (idx: number) => {
    const item = MENU[idx]
    if (!item) return
    menuOpen = false
    menuEl.style.display = 'none'
    readyCup = item
    cupBodyMat.color.setHex(item.cupColor)
    cupSleeveMat.color.setHex(item.sleeveColor)
    cupGroup.visible = true
    showToast(`☕ ${item.name} 주문 완료! 카운터에서 [E]로 챙겨가세요.`, 4.2)
  }

  const drinkSip = () => {
    if (!heldCup || sipsLeft <= 0) return
    sipsLeft--
    if (sipsLeft > 0) {
      showToast(`${heldCup.sipText} (남은 양 ${sipsLeft}/${heldCup.sips})`, 3.4)
    } else {
      showToast(`✨ ${heldCup.name} 다 마셨어요! 성수동 산책 기분이 최고예요.`, 3.8)
      heldCup = null
    }
    syncCupBadge()
  }
  cupBadge.addEventListener('click', drinkSip)

  const openMenu = () => {
    menuOpen = true
    menuEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span style="font-size:15px;font-weight:800;color:#ffe6bd;">☕ 성수 로스터리 주문</span>
        <button id="cafeClose" type="button" style="background:rgba(255,255,255,0.12);border:0;color:#fff;border-radius:6px;padding:3px 8px;cursor:pointer;">닫기</button>
      </div>
      <div id="cafeList" style="display:flex;flex-direction:column;gap:7px;"></div>
    `
    const list = menuEl.querySelector('#cafeList') as HTMLDivElement
    MENU.forEach((m, i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.innerHTML = `<span>${i + 1}. ${m.name}</span><span style="color:#facc15;">${m.price}</span>`
      b.style.cssText = [
        'display:flex', 'justify-content:space-between', 'align-items:center',
        'width:100%', 'padding:9px 12px', 'border-radius:9px',
        'background:rgba(212,163,115,0.16)', 'border:1px solid rgba(212,163,115,0.45)',
        'color:#fff8ee', 'cursor:pointer', 'font:700 13px/1.2 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
      ].join(';')
      b.addEventListener('click', () => orderItem(i))
      list.appendChild(b)
    })
    menuEl.querySelector('#cafeClose')?.addEventListener('click', () => {
      menuOpen = false
      menuEl.style.display = 'none'
    })
    menuEl.style.display = 'block'
    promptEl.style.opacity = '0'
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return
    if (menuOpen) {
      if (e.code === 'Digit1') { orderItem(0); return }
      if (e.code === 'Digit2') { orderItem(1); return }
      if (e.code === 'Digit3') { orderItem(2); return }
      if (e.code === 'Digit4') { orderItem(3); return }
      if (e.code === 'Escape') { menuOpen = false; menuEl.style.display = 'none'; return }
      return
    }
    if (e.code === 'KeyH' && heldCup && sipsLeft > 0) {
      drinkSip()
      return
    }
    if (e.code === 'KeyE') {
      if (nearCup && readyCup) {
        heldCup = readyCup
        sipsLeft = readyCup.sips
        readyCup = null
        cupGroup.visible = false
        syncCupBadge()
        showToast(`☕ ${heldCup.name} 수령! [H] 키로 마실 수 있어요.`, 4.0)
      } else if (nearCounter) {
        openMenu()
      }
    }
  }
  window.addEventListener('keydown', onKeyDown)

  return {
    update(dt: number, _elapsed: number, px: number, py: number, pz: number) {
      if (toastTimer > 0) {
        toastTimer = Math.max(0, toastTimer - dt)
        if (toastTimer === 0) toastEl.style.opacity = '0'
      }
      const onStreet = py < -8.2
      nearCup = Boolean(onStreet && readyCup && Math.hypot(px - 21.0, pz - 19.0) <= 2.3)
      nearCounter = Boolean(onStreet && !menuOpen && px >= 18.6 && px <= 21.6 && pz >= 16.0 && pz <= 22.0)

      if (nearCup) {
        promptEl.textContent = `[E] ${readyCup!.name} 받기`
        promptEl.style.opacity = '1'
      } else if (nearCounter) {
        promptEl.textContent = '[E] 성수 로스터리 커피 주문하기'
        promptEl.style.opacity = '1'
      } else {
        promptEl.style.opacity = '0'
      }
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown)
      cupBadge.removeEventListener('click', drinkSip)
      promptEl.remove()
      menuEl.remove()
      cupBadge.remove()
      toastEl.remove()
      root.removeFromParent()
    },
  }
}
