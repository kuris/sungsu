import * as T from 'three'
import type { PerspectiveCamera, Scene } from 'three'
import { transit, type EraYear } from './transit'

type Zone = {
  id: string
  x: number
  y: number
  z: number
  radius: number
  eras?: EraYear[]
  prompt: (era: EraYear) => string
  action: (era: EraYear, zone: Zone) => { message: string; sfx: 'coin' | 'beep' | 'clunk' | 'dial' | 'punch' | 'info' }
}

interface DrinkItem {
  name: string
  color: number
  stripe: number
}

const VENDING_DRINKS: Record<EraYear, DrinkItem[]> = {
  1980: [
    { name: '따뜻한 밀크커피', color: 0x8b5a3c, stripe: 0xf4e3c1 },
    { name: '율무차', color: 0xcab086, stripe: 0x6b4f32 },
    { name: '칠성사이다', color: 0x0b7a3e, stripe: 0xffffff },
    { name: '콜라', color: 0xc81e1e, stripe: 0xf5f5f5 },
  ],
  2000: [
    { name: '레쓰비 마일드', color: 0x4b8ec2, stripe: 0xe6f2fa },
    { name: '칠성사이다', color: 0x0b7a3e, stripe: 0xffffff },
    { name: '밀키스', color: 0xf2f4f8, stripe: 0x3b82c4 },
    { name: '비락식혜', color: 0xd9a441, stripe: 0xfff3cf },
  ],
  2026: [
    { name: '삼다수', color: 0x2c82c9, stripe: 0xe8f4fc },
    { name: '칸타타 블랙', color: 0x231f20, stripe: 0xc9a050 },
    { name: '포카리스웨트', color: 0x0d5cb8, stripe: 0xffffff },
    { name: '비타500', color: 0xe87a1e, stripe: 0xffde59 },
  ],
  2126: [],
}

interface DroppedCan {
  drinkName: string
  mesh: T.Group
  vel: T.Vector3
  angVel: T.Vector3
  floorY: number
  bounces: number
  restTime: number
  settled: boolean
}

function playSfx(kind: 'coin' | 'beep' | 'clunk' | 'dial' | 'punch' | 'info' | 'can' | 'pickup') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    const tone = (freq: number, t: number, dur: number, type: OscillatorType = 'sine', gain = .08) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = type
      o.frequency.setValueAtTime(freq, now + t)
      g.gain.setValueAtTime(0.0001, now + t)
      g.gain.exponentialRampToValueAtTime(gain, now + t + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, now + t + dur)
      o.connect(g).connect(ctx.destination)
      o.start(now + t)
      o.stop(now + t + dur + 0.02)
    }
    if (kind === 'coin') {
      tone(1980, 0, .09, 'triangle', .09)
      tone(2420, .07, .12, 'triangle', .07)
      tone(160, .38, .12, 'square', .06)
      tone(110, .48, .16, 'sawtooth', .05)
    } else if (kind === 'beep') {
      tone(1760, 0, .08, 'sine', .07)
      tone(2217, .09, .10, 'sine', .06)
      tone(130, .42, .14, 'square', .05)
    } else if (kind === 'can') {
      tone(1450, 0, .045, 'triangle', .065)
      tone(2180, .01, .035, 'sine', .04)
      tone(1120, .065, .04, 'triangle', .035)
    } else if (kind === 'pickup') {
      tone(587, 0, .07, 'triangle', .07)
      tone(880, .06, .11, 'sine', .08)
    } else if (kind === 'clunk') {
      tone(140, 0, .14, 'square', .06)
      tone(95, .10, .16, 'sawtooth', .05)
    } else if (kind === 'dial') {
      tone(350, 0, .55, 'sine', .05)
      tone(440, 0, .55, 'sine', .05)
    } else if (kind === 'punch') {
      tone(920, 0, .04, 'square', .07)
      tone(420, .04, .06, 'triangle', .06)
    } else {
      tone(660, 0, .08, 'sine', .05)
    }
    setTimeout(() => void ctx.close(), 1200)
  } catch {
    // Ignore audio errors when autoplay is restricted
  }
}

export function createInteractions(camera: PerspectiveCamera, scene?: Scene) {
  let drinkCount = 0
  let collectedCans = 0
  let cooldown = 0
  let toastTimer = 0
  let activeZone: Zone | null = null
  let activeCan: DroppedCan | null = null

  const cansGroup = new T.Group()
  cansGroup.name = 'dropped-vending-cans'
  scene?.add(cansGroup)
  const droppedCans: DroppedCan[] = []
  const MAX_CANS = 16

  const canBodyGeo = new T.CylinderGeometry(0.034, 0.034, 0.122, 16)
  const canStripeGeo = new T.CylinderGeometry(0.0346, 0.0346, 0.032, 16)
  const canRimGeo = new T.CylinderGeometry(0.033, 0.033, 0.008, 16)
  const canTabGeo = new T.BoxGeometry(0.014, 0.003, 0.022)
  const metalMat = new T.MeshStandardMaterial({ color: 0xd9dde2, metalness: 0.85, roughness: 0.22 })

  const spawnDroppedCan = (zone: Zone, drink: DrinkItem) => {
    if (!scene) return
    while (droppedCans.length >= MAX_CANS) {
      const old = droppedCans.shift()
      if (old) cansGroup.remove(old.mesh)
    }
    const g = new T.Group()
    const bodyMat = new T.MeshStandardMaterial({ color: drink.color, metalness: 0.35, roughness: 0.32 })
    const stripeMat = new T.MeshStandardMaterial({ color: drink.stripe, metalness: 0.15, roughness: 0.4 })
    const body = new T.Mesh(canBodyGeo, bodyMat)
    body.castShadow = true
    body.receiveShadow = true
    g.add(body)
    const stripe = new T.Mesh(canStripeGeo, stripeMat)
    g.add(stripe)
    const topRim = new T.Mesh(canRimGeo, metalMat)
    topRim.position.y = 0.062
    g.add(topRim)
    const botRim = new T.Mesh(canRimGeo, metalMat)
    botRim.position.y = -0.062
    g.add(botRim)
    const tab = new T.Mesh(canTabGeo, metalMat)
    tab.position.set(0, 0.067, 0.008)
    g.add(tab)

    const side = camera.position.x >= zone.x ? 1 : -1
    const floorY = 0.034
    const startX = zone.x + side * 0.44
    const startY = 0.48
    const startZ = zone.z + (Math.random() - 0.5) * 0.22
    g.position.set(startX, startY, startZ)
    g.rotation.set(Math.PI * 0.35, Math.random() * Math.PI * 2, Math.random() * 0.5)
    cansGroup.add(g)

    droppedCans.push({
      drinkName: drink.name,
      mesh: g,
      vel: new T.Vector3(
        side * (1.05 + Math.random() * 0.55),
        0.75 + Math.random() * 0.4,
        (Math.random() - 0.5) * 0.65,
      ),
      angVel: new T.Vector3(
        (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 4),
        (Math.random() - 0.5) * 3,
        (Math.random() > 0.5 ? 1 : -1) * (6 + Math.random() * 4),
      ),
      floorY,
      bounces: 0,
      restTime: 0,
      settled: false,
    })
  }

  const hud = document.createElement('div')
  hud.id = 'interactHud'
  hud.setAttribute('aria-live', 'polite')
  hud.style.cssText = [
    'position:fixed', 'left:50%', 'bottom:78px', 'transform:translateX(-50%)',
    'z-index:25', 'pointer-events:none', 'opacity:0', 'transition:opacity .18s ease',
    'padding:8px 16px', 'border-radius:999px',
    'background:rgba(16,22,20,0.82)', 'color:#f4f7f4',
    'border:1px solid rgba(255,255,255,0.22)',
    'font:600 13px/1.3 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'letter-spacing:.01em', 'backdrop-filter:blur(6px)',
    'white-space:nowrap', 'box-shadow:0 6px 20px rgba(0,0,0,.35)',
  ].join(';')
  document.body.appendChild(hud)

  const toast = document.createElement('div')
  toast.id = 'interactToast'
  toast.setAttribute('aria-live', 'polite')
  toast.style.cssText = [
    'position:fixed', 'left:50%', 'bottom:122px', 'transform:translateX(-50%)',
    'z-index:26', 'pointer-events:none', 'opacity:0', 'transition:opacity .22s ease',
    'padding:9px 18px', 'border-radius:10px',
    'background:rgba(12,48,32,0.92)', 'color:#fffdf6',
    'border:1px solid rgba(110,235,165,0.45)',
    'font:700 13.5px/1.35 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'backdrop-filter:blur(6px)', 'box-shadow:0 8px 24px rgba(0,0,0,.4)',
    'max-width:90vw', 'text-align:center',
  ].join(';')
  document.body.appendChild(toast)

  const showToast = (text: string) => {
    toast.textContent = text
    toast.style.opacity = '1'
    toastTimer = 3.2
  }

  const vendAction = (era: EraYear, zone: Zone) => {
    if (era === 2126) {
      return { message: '전원이 끊긴 지 오래된 자판기입니다. 먼지만 쌓여 있습니다.', sfx: 'clunk' as const }
    }
    const list = VENDING_DRINKS[era]
    const drink = list[drinkCount++ % list.length]
    spawnDroppedCan(zone, drink)
    if (era === 1980) {
      return { message: `🪙 100원 동전을 넣었습니다 · 철컹! [${drink.name}] 캔이 바닥으로 떨어졌습니다.`, sfx: 'coin' as const }
    }
    if (era === 2000) {
      return { message: `💵 1,000원 지폐 투입 · [${drink.name}] 캔이 바닥으로 떨어졌습니다! (거스름돈 500원)`, sfx: 'coin' as const }
    }
    return { message: `💳 교통카드 태그 완료 · 삑! [${drink.name}] 캔이 바닥으로 떨어졌습니다.`, sfx: 'beep' as const }
  }

  const vendPrompt = (era: EraYear) => {
    if (era === 1980) return '[E] 100원 동전 넣고 음료 뽑기'
    if (era === 2000) return '[E] 현금(1,000원) 넣고 음료 뽑기'
    if (era === 2026) return '[E] 교통카드 태그하고 음료 뽑기'
    return '[E] 멈춰 선 자판기 살펴보기'
  }

  const zones: Zone[] = [
    // 3F Platform vending machines (north & south)
    { id: 'vend-n1', x: .28, y: 1.5, z: 4.55, radius: 2.3, prompt: vendPrompt, action: vendAction },
    { id: 'vend-n2', x: .28, y: 1.5, z: 3.21, radius: 2.3, prompt: vendPrompt, action: vendAction },
    { id: 'vend-s1', x: -.28, y: 1.5, z: -28.36, radius: 2.3, prompt: vendPrompt, action: vendAction },
    // 3F Timetable / Info
    {
      id: 'timetable', x: .27, y: 1.5, z: -8.0, radius: 2.2,
      eras: [1980],
      prompt: () => '[E] 1980 열차 시간표 확인',
      action: () => ({ message: '첫차 05:30 · 막차 23:42 · 배차간격 6~8분 (신설동 ↔ 잠실)', sfx: 'info' }),
    },
    // 2F Concourse Ticket Booth (1980) / Turnstiles (2000, 2026)
    {
      id: 'gate-1980', x: 3.6, y: -3.4, z: -23.3, radius: 2.8,
      eras: [1980],
      prompt: () => '[E] 종이 승차권 검표하기',
      action: () => ({ message: '찰칵! 역무원이 종이 승차권(80원)에 펀칭을 했습니다.', sfx: 'punch' }),
    },
    {
      id: 'gate-modern', x: 3.6, y: -3.4, z: -25.4, radius: 2.6,
      eras: [2000, 2026],
      prompt: era => era === 2000 ? '[E] 마그네틱 승차권 넣기' : '[E] 교통카드 태그하기',
      action: era => era === 2000
        ? { message: '지잉— 마그네틱 승차권(500원) 확인 후 통과했습니다.', sfx: 'punch' }
        : { message: '삑! 성수역(211) 승차 처리되었습니다. (1,400원)', sfx: 'beep' },
    },
    // 2F Concourse Poster Bulletin Board (1980)
    {
      id: 'board-1980', x: -2.5, y: -3.4, z: -28.6, radius: 2.4,
      eras: [1980],
      prompt: () => '[E] 게시판 포스터 보기',
      action: () => ({ message: '「2호선 성수역 1980년 10월 31일 개통」 · 안전선 안쪽 대기 안내', sfx: 'info' }),
    },
    // 1F 1980 Public Payphone Booth
    {
      id: 'payphone-e', x: 15.2, y: -9.6, z: -9.2, radius: 2.2,
      eras: [1980],
      prompt: () => '[E] 공중전화 수화기 들기 (10원)',
      action: () => ({ message: '뚜르르— 10원짜리 동전을 넣고 신호음을 들었습니다.', sfx: 'dial' }),
    },
    {
      id: 'payphone-w', x: -20.4, y: -9.6, z: -36.5, radius: 2.2,
      eras: [1980],
      prompt: () => '[E] 공중전화 수화기 들기 (10원)',
      action: () => ({ message: '뚜르르— 10원짜리 동전을 넣고 신호음을 들었습니다.', sfx: 'dial' }),
    },
    // 1F 1980 Red Postbox
    {
      id: 'postbox-e', x: 15.3, y: -9.6, z: -7.8, radius: 1.9,
      eras: [1980],
      prompt: () => '[E] 빨간 우체통에 엽서 넣기',
      action: () => ({ message: '툭! 1980년 성수동에서 보내는 엽서를 우체통에 넣었습니다.', sfx: 'clunk' }),
    },
  ]

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code !== 'KeyE' || e.repeat || cooldown > 0) return
    if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return
    if (activeCan) {
      cooldown = 0.35
      const idx = droppedCans.indexOf(activeCan)
      if (idx >= 0) droppedCans.splice(idx, 1)
      cansGroup.remove(activeCan.mesh)
      collectedCans++
      playSfx('pickup')
      showToast(`🥤 [${activeCan.drinkName}] 캔을 주웠습니다! (보유 ${collectedCans}개)`)
      window.dispatchEvent(new CustomEvent('seongsu-can-pickup', { detail: { name: activeCan.drinkName, count: collectedCans } }))
      activeCan = null
      return
    }
    if (!activeZone) return
    cooldown = 0.65
    const res = activeZone.action(transit.era, activeZone)
    window.dispatchEvent(new CustomEvent('seongsu-interact', { detail: activeZone.id }))
    playSfx(res.sfx)
    showToast(res.message)
  }
  window.addEventListener('keydown', onKeyDown)

  return {
    update(dt: number) {
      if (cooldown > 0) cooldown = Math.max(0, cooldown - dt)
      if (toastTimer > 0) {
        toastTimer = Math.max(0, toastTimer - dt)
        if (toastTimer === 0) toast.style.opacity = '0'
      }

      for (const c of droppedCans) {
        if (c.settled) continue
        c.vel.y -= 9.8 * dt
        c.mesh.position.addScaledVector(c.vel, dt)
        c.mesh.rotation.x += c.angVel.x * dt
        c.mesh.rotation.y += c.angVel.y * dt
        c.mesh.rotation.z += c.angVel.z * dt

        if (c.mesh.position.y <= c.floorY) {
          c.mesh.position.y = c.floorY
          if (c.bounces < 3 && Math.abs(c.vel.y) > 0.45) {
            c.vel.y = -c.vel.y * 0.42
            c.vel.x *= 0.72
            c.vel.z *= 0.72
            c.angVel.multiplyScalar(0.62)
            if (c.bounces === 0) playSfx('can')
            c.bounces++
          } else {
            c.vel.y = 0
            const damp = Math.exp(-3.2 * dt)
            c.vel.x *= damp
            c.vel.z *= damp
            c.mesh.rotation.z = T.MathUtils.lerp(c.mesh.rotation.z, Math.PI * 0.5, Math.min(1, dt * 10))
            c.angVel.set(c.vel.z * 28, c.angVel.y * damp, 0)
            c.mesh.position.x = T.MathUtils.clamp(c.mesh.position.x, -2.55, 2.55)
            c.restTime += dt
            if (Math.hypot(c.vel.x, c.vel.z) < 0.04 || c.restTime > 2.2) {
              c.vel.set(0, 0, 0)
              c.angVel.set(0, 0, 0)
              c.mesh.rotation.z = Math.PI * 0.5
              c.settled = true
            }
          }
        }
      }

      const p = camera.position
      const era = transit.era

      // Find nearest pickable dropped can first
      let bestCan: DroppedCan | null = null
      let bestCanD = Infinity
      if (Math.abs(p.y - 1.5) < 2.2) {
        for (const c of droppedCans) {
          if (!c.settled && c.bounces < 1) continue
          const d = Math.hypot(p.x - c.mesh.position.x, p.z - c.mesh.position.z)
          if (d <= 1.75 && d < bestCanD) {
            bestCanD = d
            bestCan = c
          }
        }
      }
      activeCan = bestCan

      let best: Zone | null = null
      let bestD = Infinity
      for (const z of zones) {
        if (z.eras && !z.eras.includes(era)) continue
        const dy = Math.abs(p.y - z.y)
        if (dy > 2.2) continue
        const d = Math.hypot(p.x - z.x, p.z - z.z)
        if (d <= z.radius && d < bestD) {
          bestD = d
          best = z
        }
      }
      activeZone = best

      if (bestCan) {
        hud.textContent = `[E] ${bestCan.drinkName} 캔 줍기`
        hud.style.opacity = '1'
      } else if (best) {
        hud.textContent = best.prompt(era)
        hud.style.opacity = '1'
      } else {
        hud.style.opacity = '0'
      }
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown)
      hud.remove()
      toast.remove()
      cansGroup.removeFromParent()
    },
  }
}
