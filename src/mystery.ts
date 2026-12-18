import * as T from 'three'
import type { Scene } from 'three'
import { transit } from './transit'

type EraYear = 1980 | 2000 | 2026 | 2126

interface MysteryClue {
  id: string
  era: EraYear
  floor: 3 | 2 | 1
  x: number
  y: number
  z: number
  color: number
  emissive: number
  title: string
  shortHint: string
  codeFragment?: string
  image: string
  text: string
  isVault?: boolean
}

const CLUES: MysteryClue[] = [
  {
    id: 'clue-2026',
    era: 2026,
    floor: 3,
    x: 1.6, y: 0, z: 6.2,
    color: 0xff4fa3,
    emissive: 0xd81b60,
    title: '낡은 엽서 조각',
    shortHint: '2026년 · 3층 승강장 중앙',
    image: 'clues/clue_2026_postcard.png',
    text: '"1980년 개통 첫날, 첫 역무원이 남긴 숫자가 승강장 북쪽 끝에 있다." → [1980년]으로 이동하세요.',
  },
  {
    id: 'clue-1980',
    era: 1980,
    floor: 3,
    x: -1.8, y: 0, z: -30.0,
    color: 0xff4fa3,
    emissive: 0xd81b60,
    title: '황동 역무원 일지',
    shortHint: '1980년 · 3층 승강장 북쪽',
    codeFragment: '90',
    image: 'clues/clue_1980_logbook.png',
    text: '"개통 기념 열차 편명: [90]번. 다음 흔적은 2000년 2층 대합실 개찰구 옆에 남겼다." (단서 1/2 획득: 90)',
  },
  {
    id: 'clue-2000',
    era: 2000,
    floor: 2,
    x: 2.6, y: -4.85, z: -22.8,
    color: 0xff4fa3,
    emissive: 0xd81b60,
    title: '호출기 메모 & 디스크',
    shortHint: '2000년 · 2층 대합실 개찰구 옆',
    codeFragment: '87',
    image: 'clues/clue_2000_pager.png',
    text: '"급히 남긴 호출기 끝번호: [87]. 네 자리 암호를 들고 2126년 승강장 중앙(처음 엽서 자리)으로 가라." (단서 2/2 획득: 87)',
  },
  {
    id: 'vault-2126',
    era: 2126,
    floor: 3,
    x: 1.6, y: 0, z: 6.2,
    color: 0xff5eb2,
    emissive: 0xe11d74,
    title: '미래 타임캡슐 금고',
    shortHint: '2126년 · 3층 승강장 중앙',
    image: 'clues/clue_2126_vault.png',
    text: '1980년부터 2126년까지 이어진 성수역의 타임캡슐입니다. 네 자리 암호를 입력하세요.',
    isVault: true,
  },
]

const VAULT_CODE = '9087'

export function createMysterySystem(presentScene: Scene, futureScene?: Scene) {
  let stepIndex = 0
  let solved = false
  let expanded = false
  let promptActive = false
  let modalOpen = false
  let pulse = 0
  let toastTimer = 0
  const collectedCodes: string[] = []

  const root = new T.Group()
  root.name = 'seongsu-era-mystery'
  presentScene.add(root)
  let mountedScene: Scene = presentScene

  // Glowing 3D artifact + ring (only visible when player is in the matching era!)
  const marker = new T.Group()
  const orbMat = new T.MeshStandardMaterial({
    color: 0xff4fa3, emissive: 0xd81b60, emissiveIntensity: 1.1, roughness: 0.22, metalness: 0.25,
  })
  const orb = new T.Mesh(new T.OctahedronGeometry(0.22, 0), orbMat)
  orb.position.y = 1.05
  marker.add(orb)

  const ringMat = new T.MeshBasicMaterial({
    color: 0xff5eb2, side: T.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false,
  })
  const ring = new T.Mesh(new T.RingGeometry(0.36, 0.52, 28), ringMat)
  ring.rotation.x = -Math.PI * 0.5
  ring.position.y = 0.08
  marker.add(ring)

  const pillarMat = new T.MeshBasicMaterial({
    color: 0xff5eb2, side: T.DoubleSide, transparent: true, opacity: 0.24, depthWrite: false,
  })
  const pillar = new T.Mesh(new T.CylinderGeometry(0.08, 0.34, 2.4, 16, 1, true), pillarMat)
  pillar.position.y = 1.25
  marker.add(pillar)

  const vaultBox = new T.Group()
  const safeBody = new T.Mesh(
    new T.BoxGeometry(0.62, 0.58, 0.52),
    new T.MeshStandardMaterial({ color: 0x2a2f35, roughness: 0.45, metalness: 0.72 }),
  )
  safeBody.position.y = 0.34
  vaultBox.add(safeBody)
  const safePad = new T.Mesh(
    new T.BoxGeometry(0.18, 0.18, 0.04),
    new T.MeshStandardMaterial({ color: 0xff5eb2, emissive: 0xff2f92, emissiveIntensity: 1.4 }),
  )
  safePad.position.set(0, 0.38, -0.27)
  vaultBox.add(safePad)
  const safeLidRim = new T.Mesh(
    new T.BoxGeometry(0.66, 0.06, 0.56),
    new T.MeshStandardMaterial({ color: 0xff5eb2, emissive: 0xd81b60, emissiveIntensity: 0.7, metalness: 0.5 }),
  )
  safeLidRim.position.y = 0.64
  vaultBox.add(safeLidRim)
  vaultBox.visible = false
  marker.add(vaultBox)

  marker.visible = false
  root.add(marker)

  // Compact HUD toggle chip + expandable mystery card (top-left below Scenario panel)
  const chip = document.createElement('button')
  chip.id = 'mysteryChip'
  chip.type = 'button'
  chip.style.cssText = [
    'position:fixed', 'left:14px', 'top:198px', 'z-index:24',
    'padding:6px 11px', 'border-radius:999px',
    'background:rgba(48,16,36,0.9)', 'color:#ffe4f2',
    'border:1px solid rgba(255,79,163,0.7)',
    'font:700 11.5px/1.2 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'backdrop-filter:blur(8px)', 'box-shadow:0 6px 18px rgba(0,0,0,.34)',
    'cursor:pointer', 'user-select:none',
  ].join(';')
  chip.textContent = '🕰 미스테리 · 단서 보기 (J)'
  document.body.appendChild(chip)

  const card = document.createElement('div')
  card.id = 'mysteryCard'
  card.style.cssText = [
    'position:fixed', 'left:14px', 'top:232px', 'z-index:24',
    'display:none', 'width:264px', 'max-width:calc(100vw - 28px)',
    'padding:11px 12px', 'border-radius:12px',
    'background:rgba(38,14,28,0.94)', 'color:#fff0f7',
    'border:1px solid rgba(255,79,163,0.62)',
    'font:500 11.5px/1.45 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'backdrop-filter:blur(10px)', 'box-shadow:0 10px 26px rgba(0,0,0,.45)',
    'user-select:none',
  ].join(';')
  document.body.appendChild(card)

  const promptEl = document.createElement('div')
  promptEl.id = 'mysteryPrompt'
  promptEl.style.cssText = [
    'position:fixed', 'left:50%', 'bottom:164px', 'transform:translateX(-50%)',
    'z-index:26', 'pointer-events:none', 'opacity:0', 'transition:opacity .15s ease',
    'padding:8px 16px', 'border-radius:999px',
    'background:rgba(76,18,52,0.95)', 'color:#ffe8f4',
    'border:1px solid rgba(255,112,184,0.8)',
    'font:700 13px/1.3 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'white-space:nowrap', 'box-shadow:0 6px 18px rgba(0,0,0,.4)',
  ].join(';')
  document.body.appendChild(promptEl)

  const toastEl = document.createElement('div')
  toastEl.id = 'mysteryToast'
  toastEl.style.cssText = [
    'position:fixed', 'left:50%', 'top:160px', 'transform:translateX(-50%)',
    'z-index:30', 'pointer-events:none', 'opacity:0', 'transition:opacity .2s ease',
    'max-width:min(520px,90vw)', 'padding:11px 18px', 'border-radius:12px',
    'background:rgba(28,20,46,0.96)', 'color:#faf5ff',
    'border:1px solid rgba(196,181,253,0.68)',
    'font:600 13px/1.45 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'text-align:center', 'box-shadow:0 12px 30px rgba(0,0,0,.5)',
  ].join(';')
  document.body.appendChild(toastEl)

  const modal = document.createElement('div')
  modal.id = 'mysteryVaultModal'
  modal.style.cssText = [
    'position:fixed', 'left:50%', 'top:50%', 'transform:translate(-50%,-50%)',
    'z-index:33', 'display:none', 'width:min(320px,90vw)',
    'padding:18px', 'border-radius:16px',
    'background:rgba(16,24,22,0.97)', 'color:#ecfdf5',
    'border:1px solid rgba(52,211,153,0.62)',
    'font:600 13px/1.45 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'box-shadow:0 18px 44px rgba(0,0,0,.6)', 'text-align:center',
  ].join(';')
  modal.innerHTML = `
    <div style="font-size:15px;font-weight:800;color:#6ee7b7;margin-bottom:6px;">🔐 2126 타임캡슐 금고</div>
    <div style="font-size:12px;color:#cbd5e1;margin-bottom:10px;">1980년과 2000년에서 모은 네 자리 숫자를 입력하세요.</div>
    <input id="mvInput" maxlength="4" placeholder="0000" style="width:120px;text-align:center;font:800 22px monospace;letter-spacing:.25em;padding:7px;border-radius:8px;border:1px solid #34d399;background:#0f172a;color:#6ee7b7;outline:none;" />
    <div id="mvErr" style="color:#fca5a5;font-size:11.5px;min-height:18px;margin-top:6px;"></div>
    <div style="display:flex;gap:8px;justify-content:center;margin-top:8px;">
      <button id="mvSubmit" type="button" style="padding:7px 16px;border-radius:8px;border:0;background:#10b981;color:#052e16;font-weight:800;cursor:pointer;">열기</button>
      <button id="mvCancel" type="button" style="padding:7px 14px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:transparent;color:#e2e8f0;cursor:pointer;">닫기</button>
    </div>
  `
  document.body.appendChild(modal)

  const mvInput = modal.querySelector('#mvInput') as HTMLInputElement
  const mvErr = modal.querySelector('#mvErr') as HTMLDivElement
  const mvSubmit = modal.querySelector('#mvSubmit') as HTMLButtonElement
  const mvCancel = modal.querySelector('#mvCancel') as HTMLButtonElement

  const showToast = (msg: string, sec = 5.5, imgRel?: string) => {
    if (imgRel) {
      const url = `${import.meta.env.BASE_URL}${imgRel}`
      toastEl.innerHTML = `<img src="${url}" alt="" onerror="this.style.display='none'" style="display:block;width:240px;max-width:100%;height:auto;margin:0 auto 8px;border-radius:8px;border:1px solid rgba(196,181,253,0.45);" /><div>${msg}</div>`
    } else {
      toastEl.textContent = msg
    }
    toastEl.style.opacity = '1'
    toastTimer = sec
  }

  const renderCard = () => {
    const codeStr = collectedCodes.length > 0 ? collectedCodes.join(' - ') : '아직 없음'
    if (solved) {
      chip.textContent = '🕰 미스테리 완료 ✨'
      card.innerHTML = `
        <div style="font-weight:800;font-size:12.5px;color:#6ee7b7;margin-bottom:4px;">✨ 성수역 4시 17분의 타임캡슐 (완료)</div>
        <div style="color:#e2e8f0;margin-bottom:6px;">"시대가 바뀌고 풍경이 달라져도, 이 승강장에서 스쳐 간 사람들의 온기는 남는다."</div>
        <div style="color:#a7f3d0;font-size:11px;">획득 암호: ${VAULT_CODE}</div>
        <button id="mystReset" type="button" style="margin-top:8px;padding:4px 10px;border-radius:6px;border:0;background:rgba(255,255,255,0.12);color:#fff;font-size:11px;cursor:pointer;">처음부터 다시</button>
      `
      card.querySelector('#mystReset')?.addEventListener('click', () => {
        stepIndex = 0
        solved = false
        collectedCodes.length = 0
        renderCard()
      })
      return
    }
    const clue = CLUES[stepIndex]
    const sameEra = transit.era === clue.era
    chip.textContent = `🕰 미스테리 ${stepIndex + 1}/${CLUES.length} (${clue.era}년)`
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span style="font-weight:800;color:#c4b5fd;">성수역 4시 17분의 타임캡슐</span>
        <span style="font-size:10px;color:#ddd6fe;">${stepIndex + 1}/${CLUES.length}</span>
      </div>
      <div style="font-weight:700;color:#fff;margin-bottom:2px;">목표: ${clue.title}</div>
      <div style="color:#cbd5e1;margin-bottom:6px;">${clue.shortHint}</div>
      <div style="font-size:11px;color:#fde68a;margin-bottom:6px;">단서 조각: <b>${codeStr}</b></div>
      ${sameEra
        ? `<div style="color:#6ee7b7;font-size:11px;">현재 시대가 일치해요! 빛나는 표식을 찾아 [E]를 누르세요.</div>`
        : `<button id="mystJumpEra" type="button" style="width:100%;padding:6px 8px;border-radius:7px;border:1px solid rgba(167,139,250,0.65);background:rgba(139,92,246,0.28);color:#fff;font-weight:700;font-size:11.5px;cursor:pointer;">→ ${clue.era}년으로 시대 이동</button>`
      }
    `
    card.querySelector('#mystJumpEra')?.addEventListener('click', () => {
      transit.setEra(clue.era, false)
      showToast(`${clue.era}년 성수역으로 이동합니다...`, 2.8)
    })
  }

  const toggleCard = () => {
    expanded = !expanded
    card.style.display = expanded ? 'block' : 'none'
    renderCard()
  }
  chip.addEventListener('click', toggleCard)

  const submitVault = () => {
    const val = mvInput.value.trim()
    if (val === VAULT_CODE) {
      modalOpen = false
      modal.style.display = 'none'
      solved = true
      marker.visible = false
      expanded = true
      card.style.display = 'block'
      renderCard()
      showToast('✨ 타임캡슐이 열렸습니다! 1980~2126 성수역의 기억이 하나로 이어졌어요.', 7.0)
    } else {
      mvErr.textContent = '암호가 맞지 않아요. (힌트: 1980년 90 + 2000년 87)'
    }
  }
  mvSubmit.addEventListener('click', submitVault)
  mvCancel.addEventListener('click', () => {
    modalOpen = false
    modal.style.display = 'none'
  })
  mvInput.addEventListener('keydown', (e) => {
    e.stopPropagation()
    if (e.key === 'Enter') submitVault()
    if (e.key === 'Escape') {
      modalOpen = false
      modal.style.display = 'none'
    }
  })

  const interactClue = () => {
    if (solved) return
    const clue = CLUES[stepIndex]
    if (clue.isVault) {
      modalOpen = true
      mvInput.value = ''
      mvErr.textContent = ''
      modal.style.display = 'block'
      mvInput.focus()
      return
    }
    if (clue.codeFragment && !collectedCodes.includes(clue.codeFragment)) {
      collectedCodes.push(clue.codeFragment)
    }
    showToast(clue.text, 7.0, clue.image)
    stepIndex++
    expanded = true
    card.style.display = 'block'
    renderCard()
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (modalOpen) return
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return
    if (e.code === 'KeyJ') {
      e.preventDefault()
      toggleCard()
      return
    }
    if (e.code === 'KeyE' && promptActive) {
      interactClue()
    }
  }
  window.addEventListener('keydown', onKeyDown)

  renderCard()

  let lastEra: EraYear = transit.era

  return {
    update(dt: number, px: number, py: number, pz: number) {
      pulse += dt
      if (toastTimer > 0) {
        toastTimer = Math.max(0, toastTimer - dt)
        if (toastTimer === 0) toastEl.style.opacity = '0'
      }
      if (transit.era !== lastEra) {
        lastEra = transit.era
        renderCard()
      }
      if (solved) {
        marker.visible = false
        promptActive = false
        promptEl.style.opacity = '0'
        return
      }
      const clue = CLUES[stepIndex]
      const targetScene = clue.era === 2126 && futureScene ? futureScene : presentScene
      if (mountedScene !== targetScene) {
        mountedScene.remove(root)
        targetScene.add(root)
        mountedScene = targetScene
      }
      const matchingEra = transit.era === clue.era
      marker.visible = matchingEra
      if (matchingEra) {
        orbMat.color.setHex(clue.color)
        orbMat.emissive.setHex(clue.emissive)
        ringMat.color.setHex(clue.color)
        vaultBox.visible = Boolean(clue.isVault)
        marker.position.set(clue.x, clue.y, clue.z)
        orb.rotation.y += dt * 1.8
        orb.position.y = (clue.isVault ? 1.25 : 1.05) + Math.sin(pulse * 2.8) * 0.1
        const sc = 1 + Math.sin(pulse * 3.8) * 0.14
        ring.scale.set(sc, sc, 1)

        const dist = Math.hypot(px - clue.x, pz - clue.z)
        const near = Math.abs(py - clue.y) < 2.2 && dist <= 3.1
        promptActive = near
        if (near && !modalOpen) {
          promptEl.textContent = clue.isVault
            ? '[E] 2126 타임캡슐 금고 열기'
            : `[E] 단서 조사: ${clue.title}`
          promptEl.style.opacity = '1'
        } else {
          promptEl.style.opacity = '0'
        }
      } else {
        promptActive = false
        promptEl.style.opacity = '0'
      }
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown)
      chip.removeEventListener('click', toggleCard)
      mvSubmit.removeEventListener('click', submitVault)
      chip.remove()
      card.remove()
      promptEl.remove()
      toastEl.remove()
      modal.remove()
      root.removeFromParent()
    },
  }
}
