import {
  CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace,
  type Object3D,
} from 'three'
import { signFaceDepth } from './parts'

type Context = CanvasRenderingContext2D
type Random = () => number

// Seongsu-dong facade palette: heavy emphasis on red brick (styles 0, 2, 4, 5, 7)
// mixed with modern knowledge-industry / office towers (styles 1, 3, 6).
export const walls = [
  '#aa4732', '#b4b7b5', '#963826', '#d2d0c8',
  '#b54e37', '#883324', '#8b9596', '#c05a3f',
]

function surface(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}

export function texture(c: Context, color = true) {
  const map = new CanvasTexture(c.canvas)
  if (color) map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}

function rect(c: Context, color: string | CanvasGradient, x: number, y: number, w: number, h: number) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}

function wall(c: Context, rand: Random, style: number) {
  const brick = [0, 2, 4, 5, 7].includes(style)
  const tile = brick ? [16, 0, 14, 0, 16, 14, 0, 16][style] : [13, 32, 9, 64, 9, 16, 32, 8][style]
  const height = brick ? 7 : [6, 24, 6, 64, 6, 16, 32, 7][style]
  rect(c, walls[style], 0, 0, 256, 256)
  for (let row = 0, j = 0; j < 256; row++, j += height) {
    rect(c, brick ? '#d5cbc055' : '#2422224b', 0, j, 256, 1)
    rect(c, brick ? '#2b130e48' : '#ffffff35', 0, j + 1, 256, 1)
    const offset = brick && row % 2 ? -tile / 2 : 0
    for (let i = offset; i < 256; i += tile) {
      rect(c, brick ? '#c9bfb44c' : '#21191b3f', i, j, 1, height)
      c.globalAlpha = rand() * (brick ? .14 : .052)
      rect(c, rand() < .52 ? '#1e0b08' : '#e6a07e', i + 1, j + 1, tile - 1, height - 1)
      c.globalAlpha = 1
    }
  }
  const runoff = c.createLinearGradient(0, 0, 0, 256)
  runoff.addColorStop(0, '#140f0c8f')
  runoff.addColorStop(.19, '#120f0c09')
  runoff.addColorStop(.76, '#180d0b00')
  runoff.addColorStop(1, '#25130031')
  rect(c, runoff, 0, 0, 256, 256)
  for (let i = 0; i < 45; i++) {
    const x = rand() * 256
    const h = rand() ** 3 * 102
    const stain = c.createLinearGradient(x, 0, x, h)
    stain.addColorStop(0, '#27201542')
    stain.addColorStop(1, '#261b1300')
    rect(c, stain, x, 0, rand() * 12 + 1, h)
  }
}

function room(c: Context, orm: Context, light: Context, rand: Random, style: number, variant: number) {
  if (variant === 7) return
  const service = variant === 6
  const office = style === 1 || style === 3 || style === 6
  const x = service ? 84 : office ? 1 : 39
  const y = service ? 60 : office ? 37 : 42
  const w = 256 - 2 * x
  const h = service ? 62 : office ? 145 : style === 4 ? 132 : 184
  const alu = style === 2 || style === 4 ? '#705646' : '#969996'
  const count = service || !office ? 2 : 3
  const span = (w - 6) / count
  const on = !service && rand() < .14
  const shade = Math.floor(rand() * 7)
  const sky = c.createLinearGradient(0, y, 0, y + h)
  sky.addColorStop(0, '#39474e')
  sky.addColorStop(.42, on ? '#af8966' : '#6a7b7e')
  sky.addColorStop(.46, on ? '#907651' : '#5a6769')
  sky.addColorStop(1, on ? '#66513b' : '#232b2f')
  rect(c, '#33251c36', x - 1, y + h + 2, w + 2, 10)
  rect(c, '#322820', x - 1, y - 1, w + 2, h + 4)
  rect(c, alu, x + 1, y + 1, w - 2, h)
  rect(c, '#161919', x + 2, y + 2, w - 4, h - 4)
  for (let k = 0; k < count; k++) {
    const a = x + 5 + span * k
    const width = span - 4
    rect(c, sky, a, y + 4, width, h - 9)
    rect(orm, '#ff3474', a, y + 4, width, h - 9)
    if (on) rect(light, '#b37239', a, y + 4, width, h - 9)
    if (shade < 4 && !service) {
      const drop = (shade === 0 ? rand() * .75 : .9) * (h - 9)
      rect(c, on ? '#ebd9b67d' : '#b7b3ac78', a, y + 4, width, drop)
      if (office) {
        for (let r = 0; r < drop; r += 3) rect(c, '#181b184d', a, y + 4 + r, width, .85)
      } else {
        for (let r = 0; r < width; r += 5) {
          rect(c, rand() < .42 ? '#151c1942' : '#eee8e22e', a + r, y + 4, rand() * 4, drop)
        }
      }
    }
    // Irregular roofline reflected in the lower part of the glass
    for (let i = 0; i < width; i += 14) {
      const rise = (.14 + rand() * .28) * (h - 9)
      rect(c, '#16212444', a + i, y + h - 5 - rise, Math.min(14, width - i), rise)
    }
    if (on && office) rect(light, '#fff5de', a + 4, y + 17, width - 8, 3)
    rect(c, alu, a - 4, y + 3, 3, h - 6)
    rect(c, '#d4d2c6', a - 3, y + 3, 1, h - 6)
    rect(c, '#1118176c', a, y + 3, 2, h - 7)
  }
  if (!service && style !== 3) {
    const cut = y + h * (office ? .22 : .63)
    rect(c, '#1b1c1d', x, cut, w, 4)
    rect(c, alu, x, cut, w, 2.7)
  }
  if (variant === 5 && !office) {
    rect(c, '#665f58', x + 3, y + 3, w - 6, h - 6)
    for (let i = 4; i < h - 3; i += 5) rect(c, '#c3b9a8', x + 3, y + i, w - 6, 3)
    rect(orm, '#ffae32', x + 3, y + 3, w - 6, h - 6)
    rect(light, '#000000', x + 3, y + 3, w - 6, h - 6)
  }
  rect(c, '#1016166e', x + 3, y + 2, w - 6, 6)
  rect(c, '#cecfc7', x - 2, y + h - 1, w + 4, 2)
  for (const corner of [x, x + w - 4]) {
    const stain = c.createLinearGradient(0, y + h + 3, 0, 256)
    stain.addColorStop(0, '#291f1588')
    stain.addColorStop(1, '#291f1500')
    rect(c, stain, corner, y + h + 3, 4, 256 - y - h)
  }
}

function tiles(columns: number, rows: number) {
  return Array.from({length: columns * rows}, (_, index) => {
    const geometry = new PlaneGeometry()
    const uv = geometry.attributes.uv
    for (let i = 0; i < 4; i++) {
      uv.setXY(i,
        (index % columns + .006 + .988 * uv.getX(i)) / columns,
        1 - (Math.floor(index / columns) + .006 + .988 * (1 - uv.getY(i))) / rows)
    }
    return geometry
  })
}

function decals(mat: MeshStandardMaterial, columns: number, rows: number) {
  const planes = tiles(columns, rows)
  return (parent: Object3D, index: number, x: number, y: number, z: number,
          w: number, h: number, angle = 0) => {
    const mesh = new Mesh(planes[index], mat)
    mesh.scale.set(w, h, 1)
    mesh.position.set(x, y, z)
    mesh.rotation.y = angle
    parent.add(mesh)
  }
}

function windows(rand: Random) {
  const c = surface(2048, 2048)
  const orm = surface(1024, 1024)
  const light = surface(1024, 1024)
  rect(orm, '#ffdf08', 0, 0, 1024, 1024)
  rect(light, '#000000', 0, 0, 1024, 1024)
  orm.scale(.5, .5)
  light.scale(.5, .5)
  for (let style = 0; style < walls.length; style++) {
    for (let variant = 0; variant < 8; variant++) {
      for (const ctx of [c, orm, light]) {
        ctx.save()
        ctx.translate(variant * 256, style * 256)
        ctx.beginPath()
        ctx.rect(0, 0, 256, 256)
        ctx.clip()
      }
      wall(c, rand, style)
      room(c, orm, light, rand, style, variant)
      for (const ctx of [c, orm, light]) ctx.restore()
    }
  }
  const packed = texture(orm, false)
  return decals(new MeshStandardMaterial({
    map: texture(c), roughnessMap: packed, metalnessMap: packed,
    metalness: 1, emissive: 0xffffff, emissiveMap: texture(light), emissiveIntensity: .86,
  }), 8, 8)
}

const hoardings = [
  ['성수동 카페', 'ROASTERY & BAKERY', '연무장길', '#3a2820', '#f8ebd6'],
  ['성수부동산', '상가 · 오피스 · 임대 전문', '02-464', '#007a45', '#fff8d6'],
  ['아차산 약국', '처방전 조제 · 의약품', '2번출구', '#fcf8ee', '#b81d22'],
  ['성수 치과', '야간 · 토요일 진료', '역 1분', '#f4f6f4', '#16528e'],
  ['대림 공업사', '정밀가공 · 금속제작', '성수2가', '#233b5c', '#f4f2ea'],
  ['성수 수제화', 'HANDMADE SHOES', '장인공방', '#5c2d20', '#faecd4'],
  ['NH 농협', 'NONGHYUP BANK', '성수동점', '#f5f8f4', '#007c45'],
  ['무신사 테라스', 'SEONGSU TERRACE', '복합문화', '#8f3829', '#fff7ee'],
  ['24시 편의점', '도시락 · 커피 · 택배', '연중무휴', '#00569c', '#ffffff'],
  ['성수 인쇄소', '옵셋 · 패키지 제작', '상담환영', '#253240', '#ffefce'],
  ['연무장 빵집', 'ARTISAN BAKERY', '성수본점', '#c48f2e', '#1f2326'],
  ['성수 철물', '건축자재 · 공구일체', '도소매', '#f4eee0', '#1e4d4f'],
]

function boards() {
  const ko = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif'
  const ctx = surface(2048, 1536)
  hoardings.forEach(([name, copy, badge, bg, fg], index) => {
    ctx.save()
    ctx.translate(index % 2 * 1024, Math.floor(index / 2) * 256)
    rect(ctx, bg, 0, 0, 1024, 256)
    ctx.textAlign = 'center'
    if ([2, 3, 6].includes(index)) {
      if (index === 6) {
        ctx.strokeStyle = fg
        ctx.lineWidth = 20
        for (const x of [112, 180]) {
          ctx.beginPath()
          ctx.arc(x, 125, 61, 0, 2 * Math.PI)
          ctx.stroke()
        }
      } else {
        rect(ctx, fg, 102, 32, 71, 189)
        rect(ctx, fg, 42, 91, 191, 71)
      }
      ctx.fillStyle = fg
      ctx.font = '900 132px ' + ko
      ctx.fillText(name, 635, 150, 676)
      ctx.font = 'bold 42px ' + ko
      ctx.fillText(copy + '    ' + badge, 635, 219, 670)
    } else if ([5, 7, 8, 10].includes(index)) {
      ctx.strokeStyle = fg
      ctx.lineWidth = 3
      ctx.strokeRect(17, 15, 990, 226)
      ctx.fillStyle = fg
      ctx.font = '800 124px ' + ko
      ctx.fillText(name, 512, 150, 880)
      ctx.font = '600 38px ' + ko
      ctx.fillText(copy + '    /    ' + badge, 512, 217, 840)
    } else {
      rect(ctx, fg, 741, 36, 251, 165)
      ctx.fillStyle = fg
      ctx.font = '900 136px ' + ko
      ctx.fillText(name, 378, 152, 675)
      ctx.font = 'bold 42px ' + ko
      ctx.fillText(copy, 378, 222, 640)
      ctx.fillStyle = bg
      ctx.font = 'bold 54px ' + ko
      ctx.fillText(badge, 866, 138, 233)
    }
    for (let i = 0; i < 1024; i += 256) {
      rect(ctx, '#18121630', i, 0, 2, 256)
      rect(ctx, '#ffffff42', i + 2, 0, 2, 256)
    }
    const fade = ctx.createLinearGradient(0, 0, 0, 256)
    fade.addColorStop(0, '#25100045')
    fade.addColorStop(.09, '#25100000')
    fade.addColorStop(.84, '#25100000')
    fade.addColorStop(1, '#2510001a')
    rect(ctx, fade, 0, 0, 1024, 256)
    ctx.restore()
  })
  const map = texture(ctx)
  return decals(new MeshStandardMaterial({
    ...signFaceDepth, map, roughness: .62, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .19,
  }), 2, 6)
}

function projectingSigns() {
  const ko = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif'
  const ctx = surface(1536, 512)
  hoardings.forEach(([name, , badge, bg, fg], index) => {
    ctx.save()
    ctx.translate(index * 128, 0)
    rect(ctx, bg, 0, 0, 128, 512)
    rect(ctx, fg, 5, 5, 118, 70)
    ctx.textAlign = 'center'
    ctx.fillStyle = bg
    ctx.font = 'bold 26px ' + ko
    ctx.fillText(badge, 64, 50, 109)
    ctx.fillStyle = fg
    const chars = Array.from(name.replace(/\s+/g, ''))
    const step = 413 / chars.length
    ctx.font = `bold ${Math.min(88, step)}px ` + ko
    chars.forEach((letter, i) => ctx.fillText(letter, 64, 77 + (i + .86) * step))
    ctx.restore()
  })
  const map = texture(ctx)
  return decals(new MeshStandardMaterial({
    ...signFaceDepth, map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .42,
  }), 12, 1)
}

export function cityAtlas(rand: Random) {
  return { facade: windows(rand), sign: boards(), projectingSign: projectingSigns() }
}
