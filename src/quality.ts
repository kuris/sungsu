import { isMobile } from './device'

export type QualityTier = 'high' | 'balanced' | 'performance'
export type QualityMode = 'auto' | QualityTier

export interface QualityProfile {
  readonly label: string
  readonly maxDpr: number
  readonly pixelBudget: number
  readonly ao: boolean
  readonly rays: boolean
  readonly taa: boolean
  readonly motionBlur: boolean
  readonly bloom: boolean
}

export const QUALITY_PROFILES: Record<QualityTier, QualityProfile> = {
  high: {
    label: '고화질',
    maxDpr: isMobile ? 1.35 : 1.6,
    pixelBudget: isMobile ? 1250000 : 3500000,
    ao: true,
    rays: true,
    taa: true,
    motionBlur: true,
    bloom: true,
  },
  balanced: {
    label: '보통',
    maxDpr: isMobile ? 1.15 : 1.25,
    pixelBudget: isMobile ? 850000 : 1800000,
    ao: true,
    rays: false,
    taa: true,
    motionBlur: false,
    bloom: true,
  },
  performance: {
    label: '성능',
    maxDpr: 1.0,
    pixelBudget: isMobile ? 550000 : 1000000,
    ao: false,
    rays: false,
    taa: false,
    motionBlur: false,
    bloom: false,
  },
}

const MODE_ORDER: QualityMode[] = ['auto', 'high', 'balanced', 'performance']
const TIER_ORDER: QualityTier[] = ['high', 'balanced', 'performance']
const STORAGE_KEY = 'seongsu.quality'

function loadMode(): QualityMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && MODE_ORDER.includes(saved as QualityMode)) return saved as QualityMode
  } catch { /* Storage may be blocked. */ }
  return 'auto'
}

function saveMode(mode: QualityMode) {
  try { localStorage.setItem(STORAGE_KEY, mode) } catch { /* Ignore storage errors. */ }
}

export function createQualityController(onTierChange: (tier: QualityTier, profile: QualityProfile) => void) {
  let mode: QualityMode = loadMode()
  let tier: QualityTier = mode === 'auto' ? (isMobile ? 'balanced' : 'high') : mode

  // Auto-tuning state
  let warmup = 3.0
  let cooldown = 0
  let windowTime = 0
  let windowFrames = 0
  let lowStreak = 0
  let highStreak = 0

  const hud = document.getElementById('qualityHud')
  const hudState = document.getElementById('qualityState')

  function syncHud() {
    const label = QUALITY_PROFILES[tier].label
    if (hudState) hudState.textContent = mode === 'auto' ? `⚙️ 자동 (${label})` : `⚙️ ${label}`
    hud?.setAttribute('data-mode', mode)
    hud?.setAttribute('data-tier', tier)
  }

  function applyTier(next: QualityTier, notify = true) {
    if (next === tier && !notify) return
    tier = next
    syncHud()
    onTierChange(tier, QUALITY_PROFILES[tier])
  }

  function resetSampler() {
    windowTime = 0
    windowFrames = 0
    lowStreak = 0
    highStreak = 0
  }

  function setMode(next: QualityMode) {
    mode = next
    saveMode(mode)
    resetSampler()
    cooldown = 0
    const nextTier: QualityTier = mode === 'auto' ? (isMobile ? 'balanced' : 'high') : mode
    applyTier(nextTier, true)
  }

  function cycleMode() {
    const idx = MODE_ORDER.indexOf(mode)
    setMode(MODE_ORDER[(idx + 1) % MODE_ORDER.length])
  }

  hud?.addEventListener('click', () => {
    cycleMode()
    document.querySelector('canvas')?.focus()
  })

  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !document.body.classList.contains('ready')) return
    if (e.code === 'KeyQ') {
      e.preventDefault()
      cycleMode()
    }
  })

  syncHud()

  return {
    get mode() { return mode },
    get tier() { return tier },
    get profile() { return QUALITY_PROFILES[tier] },
    setMode,
    cycleMode,
    sample(dt: number) {
      if (mode !== 'auto' || dt <= 0 || dt > 0.25) return
      if (warmup > 0) {
        warmup -= dt
        return
      }
      if (cooldown > 0) cooldown -= dt
      windowTime += dt
      windowFrames++
      if (windowTime < 1.5) return
      const avgFps = windowFrames / windowTime
      windowTime = 0
      windowFrames = 0
      const idx = TIER_ORDER.indexOf(tier)
      if (avgFps < 28) {
        lowStreak++
        highStreak = 0
        if (lowStreak >= 2 && idx < TIER_ORDER.length - 1) {
          lowStreak = 0
          cooldown = 10
          applyTier(TIER_ORDER[idx + 1], true)
        }
      } else if (avgFps > 54 && cooldown <= 0) {
        highStreak++
        lowStreak = 0
        if (highStreak >= 4 && idx > 0) {
          highStreak = 0
          cooldown = 10
          applyTier(TIER_ORDER[idx - 1], true)
        }
      } else {
        lowStreak = 0
        highStreak = 0
      }
    },
  }
}
