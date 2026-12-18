import {
  BackSide,
  CanvasTexture,
  CylinderGeometry,
  Mesh,
  MeshBasicMaterial,
  MirroredRepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Group,
} from 'three'

// Removes bright sky pixels from the top downward per column so pale-blue/cream sky
// disappears cleanly while sunlit white granite rocks inside the mountain stay solid,
// and softly fades the bottom edge into warm atmospheric horizon haze.
function buildSeamlessCutout(img: HTMLImageElement, bottomFadeStart = 0.74, mistHex = [224, 212, 198] as const) {
  const w = img.naturalWidth || 1024
  const h = img.naturalHeight || 384
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d')!
  ctx.drawImage(img, 0, 0, w, h)
  const id = ctx.getImageData(0, 0, w, h)
  const d = id.data

  // Sample average sky color from the top strip so we detect both warm golden & cool blue sky
  let skyR = 0, skyG = 0, skyB = 0, cnt = 0
  for (let y = 0; y < Math.min(8, h); y++) {
    for (let x = 0; x < w; x += 4) {
      const i = (y * w + x) * 4
      skyR += d[i]; skyG += d[i + 1]; skyB += d[i + 2]; cnt++
    }
  }
  if (cnt) { skyR /= cnt; skyG /= cnt; skyB /= cnt }

  // For each column, walk downward from y=0 to find where the actual ridge/rooftop silhouette starts
  const ridgeY = new Int16Array(w)
  for (let x = 0; x < w; x++) {
    let found = Math.floor(h * 0.65)
    for (let y = 0; y < Math.floor(h * 0.78); y++) {
      const i = (y * w + x) * 4
      const r = d[i], g = d[i + 1], b = d[i + 2]
      const lum = 0.299 * r + 0.587 * g + 0.114 * b
      const distSky = Math.hypot(r - skyR, g - skyG, b - skyB)
      const isWarmSky = r > 185 && g > 170 && b > 140
      const isCoolSky = b > 165 && lum > 150 && (b - r) > -28
      const isSky = (lum > 142 && distSky < 95) || isWarmSky || isCoolSky
      if (!isSky && lum < 165) {
        found = y
        break
      }
    }
    ridgeY[x] = found
  }

  // Smooth the detected ridge line horizontally (5-pixel box blur) for clean anti-aliased silhouettes
  const smoothY = new Float32Array(w)
  for (let x = 0; x < w; x++) {
    const x0 = Math.max(0, x - 2)
    const x1 = Math.min(w - 1, x + 2)
    let sum = 0
    for (let k = x0; k <= x1; k++) sum += ridgeY[k]
    smoothY[x] = sum / (x1 - x0 + 1)
  }

  const feather = 6
  const fadeSpan = Math.max(0.01, 1 - bottomFadeStart)
  for (let y = 0; y < h; y++) {
    const v = y / h
    let botA = 1
    let mistT = 0
    if (v > bottomFadeStart) {
      const t = Math.min(1, (v - bottomFadeStart) / fadeSpan)
      // Smoothstep alpha fade + soft aerial-perspective mist blend at the base
      const s = t * t * (3 - 2 * t)
      botA = 1 - s
      mistT = s * 0.72
    }
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const dy = y - smoothY[x]
      let topA = 1
      if (dy < -feather) topA = 0
      else if (dy < feather) topA = (dy + feather) / (2 * feather)
      if (mistT > 0) {
        d[i] = Math.round(d[i] + (mistHex[0] - d[i]) * mistT)
        d[i + 1] = Math.round(d[i + 1] + (mistHex[1] - d[i + 1]) * mistT)
        d[i + 2] = Math.round(d[i + 2] + (mistHex[2] - d[i + 2]) * mistT)
      }
      d[i + 3] = Math.round(d[i + 3] * topA * botA)
    }
  }
  ctx.putImageData(id, 0, 0)
  const tex = new CanvasTexture(cv)
  tex.colorSpace = SRGBColorSpace
  tex.wrapS = MirroredRepeatWrapping
  tex.anisotropy = 4
  return tex
}

export function addSeamlessPanoramaRing(
  parent: Group,
  file: string,
  radius: number,
  height: number,
  yCenter: number,
  repeats = 4,
  opacity = 0.96,
  renderOrder = -2,
  onLoaded?: () => void,
  bottomFadeStart = 0.74
) {
  new TextureLoader().load(
    `${import.meta.env.BASE_URL}station/${file}`,
    rawTex => {
      const img = rawTex.image as HTMLImageElement
      const tex = img && img.naturalWidth ? buildSeamlessCutout(img, bottomFadeStart) : rawTex
      tex.wrapS = MirroredRepeatWrapping
      tex.repeat.set(repeats, 1)
      tex.needsUpdate = true
      const mat = new MeshBasicMaterial({
        map: tex,
        side: BackSide,
        transparent: true,
        opacity,
        depthWrite: false,
        fog: false,
      })
      const ring = new Mesh(new CylinderGeometry(radius, radius, height, 84, 1, true), mat)
      ring.position.set(0, yCenter, 0)
      ring.renderOrder = renderOrder
      parent.add(ring)
      onLoaded?.()
    },
    undefined,
    () => { /* Optional asset */ }
  )
}
