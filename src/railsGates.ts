import { Group } from 'three'
import { box, rod, paint, slab } from './parts'
import { face, doorArt } from './railsArt'

const inox = paint(0xc6cbc6, .32, .69)
const polish = paint(0xd9dcd6, .21, .77)
const satin = paint(0x898981, .56, .56)
const black = paint(0x202322, .75)
const rubber = paint(0x343836, .81)
const line2 = paint(0x00a84d, .42, .22)
const yellow = paint(0xf5c400, .47)
const ivory = paint(0xd6d8d1, .47, .18)
const light = paint(0xa1fdb6, .18, .15, 1.4)
type Graphics = ReturnType<typeof doorArt>

// Korean standard full-height sliding PSD leaf (height ~2.12 m)
function leaf(g: Group, dir: number, art: Graphics) {
  const x = dir * .55
  face(g, art.glass, x, 1.15, 0, 1.048, 1.84)
  for (const [y, h] of [[.14, .16], [2.1, .11]]) {
    slab(g, inox, x, y, 0, 1.089, h, .069, .008)
    box(g, black, x, y > 1 ? 2.04 : .225, .003, 1.08, .016, .043)
    box(g, polish, x, y + h / 2 - .006, .035, 1.076, .008, .004)
  }
  box(g, rubber, dir * .009, 1.12, 0, .017, 2.02, .054)
  box(g, black, dir * .065, 1.12, 0, .017, 1.88, .037)
  box(g, inox, dir * .041, 1.12, 0, .049, 1.94, .061)
  box(g, yellow, dir * .04, 1.12, .031, .036, 1.9, .003)
  box(g, black, dir * 1.079, 1.12, 0, .025, 1.94, .069)
  box(g, line2, x, 1.15, .0356, 1.054, .052, .003)
  box(g, line2, x, .154, .035, 1.048, .014, .003)
  for (const i of [0, 1]) {
    for (const sign of [-1, 1]) {
      box(g, ivory, dir * (.124 + i * .033), 1.15 + sign * .01, .038, .01, .03, .002,
        0, 0, dir * sign * .78)
    }
  }
  if (dir === 1) face(g, art.red, .906, 1.32, .004, .112, .126)
}

// Slim flush aluminum vertical jamb/mullion frame (modern Seoul Metro integrated PSD)
function cabinet(g: Group, dir: number, n: number, art: Graphics) {
  const x = dir * 1.39
  // Slim continuous anodized aluminum vertical stiles + flush glass side-panel (no protruding Japanese motor box)
  box(g, rubber, x, .026, 0, .58, .05, .14)
  box(g, satin, x, .11, 0, .58, .12, .13)
  for (const s of [-1, 1]) {
    box(g, inox, x + s * .255, 1.14, 0, .075, 2.04, .12)
  }
  box(g, black, dir * 1.096, 1.12, 0, .022, 2.02, .11)
  face(g, art.fixedGlass, x, 1.14, 0, .46, 1.88)
  box(g, inox, x, 1.15, 0, .54, .052, .10)
  box(g, line2, x, 1.15, .052, .52, .042, .004)
  if (dir === 1) {
    face(g, art.boards, x, 1.02, .055, .30, .112, n)
  }
}

const red = paint(0xbf2314, .45)
function fixedPanel(g: Group, n: number, art: Graphics) {
  // Full-height fixed PSD glass screen between sliding door bays
  box(g, satin, 2.5, .105, 0, 1.64, .18, .182)
  box(g, ivory, 2.5, .21, 0, 1.64, .08, .2)
  face(g, art.fixedGlass, 2.5, 1.19, 0, 1.56, 1.88)
  box(g, inox, 2.5, 1.15, 0, 1.64, .055, .09)
  box(g, line2, 2.5, 1.15, .047, 1.63, .044, .004)
  box(g, inox, 2.5, 1.19, 0, .052, 1.9, .085)
  box(g, black, 2.5, 2.13, 0, 1.646, .045, .18)
  // Korean PSD emergency door push-bar handle (비상문 손잡이)
  box(g, red, 2.86, 1.02, .062, .26, .055, .042)
  box(g, inox, 2.74, 1.02, .052, .04, .09, .04)
  box(g, inox, 2.98, 1.02, .052, .04, .09, .04)
  if (n % 4 === 3) {
    face(g, art.notice, 2.5, 1.058, .052, .46, .12)
  }
}

function header(g: Group, i: number, art: Graphics) {
  // Continuous upper PSD lintel beam with Line 2 green route strip & "안전문"
  const span = i < 20 ? 5.0 : 3.36
  const cx = i < 20 ? .82 : 0
  slab(g, inox, cx, 2.31, 0, span, .31, .24, .012)
  box(g, black, cx, 2.155, 0, span, .022, .22)
  box(g, line2, cx, 2.26, -.122, span - .04, .09, .004)
  face(g, art.topBar, 0, 2.31, .123, 3.24, .28)
  if (i < 20) face(g, art.topBar, 2.5, 2.31, .123, 1.64, .28)
}

// 21 openings on each platform edge. Left-hand geometry is rotated, not mirrored,
// so glass markings, cabinet lettering, and the order of cars stay readable.
export function buildGates(scene: Group) {
  const art = doorArt()
  for (const side of [1, -1]) {
    for (let i = 0; i <= 20; i++) {
      const g = new Group()
      g.rotation.y = -side * Math.PI / 2
      g.position.set(side * 3.9, 0, (i - 10) * 5 * side)
      scene.add(g)
      for (const dir of [-1, 1]) {
        leaf(g, dir, art)
        cabinet(g, dir, i, art)
      }
      if (i < 20) fixedPanel(g, i, art)
      else endRail(g, 1)
      header(g, i, art)
      if (i === 0) endRail(g, -1)
    }
  }
}

function endRail(g: Group, dir: number) {
  for (let i = 0; i < 12; i++) {
    const x = dir * (1.77 + i * .164)
    rod(g, satin, x, .159, 0, x, 1.121, 0, .013)
  }
  for (const i of [2.68, 3.65]) {
    box(g, satin, dir * i, .566, 0, .077, 1.132, .077)
    box(g, black, dir * i, .022, 0, .161, .044, .193)
  }
  for (const y of [.159, 1.121]) rod(g, inox, dir * 1.68, y, 0, dir * 3.72, y, 0, .034)
}
