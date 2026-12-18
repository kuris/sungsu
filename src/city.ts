import { Group, Mesh, MeshStandardMaterial, BoxGeometry, ExtrudeGeometry, Shape, ShapeGeometry } from 'three'
import { addSeamlessPanoramaRing } from './panorama'
import { box, rod, paint, label, random } from './parts'
import { cityAtlas, texture, walls } from './cityAtlas'
import { streets } from './cityStreet'
import { yieldPage } from './startup'

const ground = -11.2
const halfTurn = Math.PI * .5

// A whole building per box beyond the first two blocks. This keeps the
// disappearing silhouettes dense without submitting thousands of tiny panes.
function highRise(rand: () => number, style: number) {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 1024
  const ctx = c.getContext('2d')!
  ctx.fillStyle = walls[style]
  ctx.fillRect(0, 0, c.width, c.height)
  const cols = style === 6 ? 12 : 6
  const spacing = c.width / cols
  const inset = style === 4 ? 22 : style === 6 ? 2 : 12
  for (let i = 0; i < 12; i++) {
    const y = Math.floor(i * 1024 / 12)
    for (let j = 0; j < cols; j++) {
      const x = j * spacing
      const tone = 44 + rand() * 78
      ctx.fillStyle = rand() < .06 ? '#ce9e62' : `rgb(${tone},${tone + 12},${tone + 17})`
      ctx.fillRect(x + inset, y + 8, spacing - 2 * inset, 59)
      ctx.fillStyle = '#121f239b'
      ctx.fillRect(x + inset, y + 8, spacing - 2 * inset, 6)
      ctx.fillStyle = '#ccccbe'
      ctx.fillRect(x + spacing / 2 - 2, y + 8, 3, 59)
    }
    ctx.fillStyle = '#0b0d1055'
    ctx.fillRect(0, y, 768, style === 4 ? 20 : 5)
    ctx.fillStyle = '#f0efdb'
    ctx.fillRect(0, y - 5, 768, 4)
  }
  return new MeshStandardMaterial({ map: texture(ctx), roughness: .48, metalness: .24 })
}

function airConGrille() {
  return label(240, 164, c => {
    c.fillStyle = '#bcbaaf'
    c.fillRect(0, 0, 240, 164)
    c.fillStyle = '#464742'
    c.beginPath()
    c.arc(86, 82, 76, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = '#adaea3'
    c.lineWidth = 2
    for (let i = 8; i < 80; i += 6) {
      c.beginPath()
      c.arc(86, 82, i, 0, 2 * Math.PI)
      c.stroke()
    }
    c.fillStyle = '#727573'
    c.fillRect(174, 0, 2, 164)
    c.fillStyle = '#467793'
    c.fillRect(190, 20, 40, 8)
    c.fillStyle = '#efe6cf'
    c.fillRect(190, 34, 40, 22)
  })
}

export async function buildCity(rootScene: Group) {
  const scene = new Group()
  scene.name = '성수・현대고층도시'
  scene.userData.eraTag = 'post1980'
  rootScene.add(scene)
  const rand = random(8715)
  const range = (a: number, b: number) => a + (b - a) * rand()
  const sample = (n: number) => Math.floor(rand() * n)
  const { facade, sign, projectingSign } = cityAtlas(random(322))
  const metal = paint(0x696966, .48, .6)
  const buff = paint(0xd2cfc0, .7, .21)
  const shade = paint(0x47423d, .82)
  const silver = paint(0xb8b8b0, .35, .67)
  const roof = paint(0x8c9190, .73, .15)
  const urethane = paint(0x3a7450, .68, .08)
  const blueTank = paint(0x1b66a8, .38, .12)
  const glass = paint(0x41505b, .3, .42)
  const railing = paint(0x555758, .47, .47)
  const wall = walls.map(tint => paint(tint, .85, .04))
  const fan = airConGrille()
  const prism = new BoxGeometry()
  const towers = [1, 4, 5, 6].map(style => highRise(rand, style))

  function billboard(g: Group, w: number, h: number, index: number) {
    const width = Math.min(9, w * .92)
    const height = width * .25
    for (const k of [-.43, 0, .43]) {
      const x = k * width
      box(g, metal, x, h + height * .5 + .42, -.6, .095, height + .92, .11)
      rod(g, metal, x, h + height + .68, -.6, x, h, -2.4, .048, 4)
      rod(g, railing, x, h + height + .79, -.56, x, h + height + 1.14, .12, .032, 5)
      box(g, shade, x, h + height + 1.07, .16, .44, .1, .18, -.35)
    }
    box(g, metal, 0, h + height * .5 + .78, -.46, width + .09, height + .09, .2)
    sign(g, index, 0, h + height * .5 + .78, -.349, width, height)
  }

  function equipment(g: Group, w: number, d: number, h: number, style: number) {
    const x = (rand() < .5 ? 1 : -1) * w * .24
    if (rand() < .72) {
      const top = range(1.85, 2.65)
      box(g, wall[style], x, h + top / 2, -.62 * d, w * .32, top, 3.25)
      box(g, roof, x, h + top, -.62 * d, w * .32 + .22, .12, 3.46)
      box(g, metal, x, h + .93, -.62 * d + 1.67, .88, 1.86, .09)
      if (rand() < .72) {
        // Korean rooftop blue PE/FRP or stainless cylindrical water tank on steel stand
        const base = h + top
        const z = -.62 * d
        const tankMat = rand() < .68 ? blueTank : silver
        for (const sx of [-.62, .62]) {
          for (const sz of [-.62, .62]) {
            rod(g, metal, x + sx, base, z + sz, x + sx, base + .48, z + sz, .045, 6)
          }
        }
        box(g, metal, x, base + .48, z, 1.48, .07, 1.48)
        let bottom = .52
        for (const t of [.6, 1.32, 2.02]) {
          rod(g, tankMat, x, base + bottom, z, x, base + t, z, .88, 12)
          bottom = t + .07
          rod(g, silver, x, base + t, z, x, base + bottom, z, .91, 12)
        }
        rod(g, tankMat, x, base + bottom, z, x, base + 2.22, z, .88, 12)
        rod(g, tankMat, x, base + 2.22, z, x, base + 2.38, z, .34, 10)
      }
    }
    if (rand() < .65) {
      rod(g, metal, -x, h, -d * .53, -x, h + 2.8, -d * .53, .04)
      for (const y of [h + 1.9, h + 2.5]) {
        const z = -.53 * d
        rod(g, metal, -x - .81, y, z, -x + .59, y, z, .026, 4)
        for (let i = 0; i < 6; i++) {
          rod(g, metal, -x - .75 + i * .24, y, z - .43, -x - .75 + i * .24, y, z + .43, .014, 4)
        }
      }
    }
    for (let i = 0; i < 3; i++) {
      box(g, roof, -x, h + .44, -1.6 - 1.15 * i, 1.5, .9, .88)
      box(g, shade, -x, h + .9, -1.6 - 1.15 * i, 1.32, .06, .71)
    }
  }

  function balcony(g: Group, w: number, bays: number, y: number, story: number, style: number) {
    // End the slab at the facade plane so its ends never cover the side walls.
    const depth = 1.155
    box(g, wall[style], 0, y + .05, depth / 2, w, .21, depth)
    box(g, style === 0 || style === 2 ? glass : wall[style], 0, y + .68, 1.105, w, .84, .115)
    box(g, silver, 0, y + 1.24, 1.1, w + .06, .06, .07)
    for (let k = 0; k <= bays; k++) {
      const x = (k / bays - .5) * w
      box(g, railing, x, y + .72, 1.165, .06, 1.09, .059)
      if (k === 0 || k === bays) {
        box(g, wall[style], x, y + story / 2, .54, .15, story, 1.14)
      } else {
        box(g, buff, x, y + story * .4, .56, .04, story * .77, .95)
      }
      if (k === bays || rand() > .26) continue
      // A clothes pole and towels peeking out above the balcony screen
      box(g, silver, x + 1.2, y + 1.79, .74, 1.82, .05, .05)
      for (let j = 0; j < 3; j++) {
        box(g, [buff, glass, wall[7]][sample(3)], x + .67 + .53 * j, y + 1.44, .77,
          .45, .74, .055, range(-.15, .15))
      }
    }
  }

  let boardNumber = 0
  function building(side: number, x: number, z: number, w: number, floors: number, detailed: boolean) {
    const g = new Group()
    scene.add(g)
    g.position.set(side * x, ground, z)
    g.rotation.y = -side * halfTurn
    const style = sample(walls.length)
    const office = [1, 3, 6].includes(style)
    const story = office ? range(3.2, 3.48) : range(2.84, 3.14)
    const h = floors * story
    const d = range(8, 13)
    const bays = Math.max(2, Math.round(w / range(2.45, 3.46)))
    const across = Math.round(d / 3.43)
    const terrace = !office && rand() < .72
    const shop = !terrace && rand() < .8
    // The atlas already contains the wall around each window. Use those
    // panels as the building envelope, with a blind panel closing the rear.
    // A second wall behind the glazing consumes the same depth values at range.
    facade(g, style * 8 + 7, 0, h / 2, -d, w, h, Math.PI)
    box(g, detailed && rand() < .72 ? urethane : roof, 0, h + .045, -.5 * d, w + .45, .21, d + .38)
    if (detailed) {
      box(g, wall[style], 0, h + .33, .02, w + .1, .54, .17)
      box(g, metal, 0, h + .59, .02, w + .17, .079, .22)
      if (rand() < .91) equipment(g, w, d, h, style)
      rod(g, metal, -.48 * w, .14, .11, -.48 * w, h + .37, .11, .078)
      rod(g, silver, .478 * w, .14, .1, .478 * w, h + .4, .1, .05)
      if (office) {
        for (let col = 0; col <= bays; col++) {
          const cx = w * (col / bays - .5)
          box(g, style === 6 ? silver : wall[style], cx, h / 2, .094, .153, h + .12, .32)
        }
      }
    } else {
      box(g, roof, .21 * w, h + .98, -.61 * d, .37 * w, 1.96, 4)
    }
    for (let floor = 0; floor < floors; floor++) {
      const y = story * floor
      const cy = y + story / 2
      for (let col = 0; col < bays; col++) {
        const cx = w * ((col + .5) / bays - .5)
        const variant = !office && rand() < .12 ? 5 : sample(5)
        facade(g, style * 8 + variant, cx, cy, 0, w / bays, story)
        if (detailed && !terrace && floor > 0 && rand() < .44) {
          const ax = cx + w / bays * .2
          // Korean exterior AC outdoor unit on steel L-angle bracket (실외기 앵글)
          box(g, metal, ax, y + .09, .24, .9, .05, .48)
          box(g, buff, ax, y + .4, .22, .83, .58, .41)
          box(g, fan, ax, y + .4, .431, .78, .54, .02)
          rod(g, buff, ax + .4, y + .36, .22, ax + .62, y + 1.55, .08, .047)
          if (rand() < .45) {
            box(g, buff, ax, y + 1.02, .22, .8, .54, .39)
            box(g, fan, ax, y + 1.02, .421, .75, .5, .02)
          }
        }
      }
      for (const edge of [-1, 1]) {
        for (let i = 0; i < across; i++) {
          const variant = office || i === 0 ? sample(5) : (i % 2 === 0 ? 6 : 7)
          facade(g, style * 8 + variant, edge * w / 2, cy, -d * (i + .5) / across,
            d / across, story, edge * halfTurn)
        }
      }
      if (detailed) {
        if (terrace && floor > 0) balcony(g, w, bays, y, story, style)
        else {
          box(g, style === 4 ? wall[4] : roof, 0, y + .17, .12, w + .2, .25, .31)
          box(g, silver, 0, y + story - .38, .11, w + .12, .08, .28)
        }
      }
    }
    if (detailed && shop) {
      const index = boardNumber++ % 12
      const roofBoard = h < 14 && rand() < .62
      if ((roofBoard && !(side > 0 && z < -8 && z > -45)) || (side > 0 && z > -20 && z < -12)) {
        billboard(g, w, h, index)
      } else {
        const width = Math.min(w - .32, 6)
        const y = Math.min((3 + index % 2) * story, h - 1.04)
        box(g, metal, 0, y, .46, width + .1, width * .25 + .1, .28)
        sign(g, index, 0, y, .612, width, width * .25)
      }
      const direction = rand() < .5 ? 1 : -1
      const tip = direction * (w * .5 - .23)
      const anchor = Math.min(h - 1.05, 8.5 + .41 * (index % 4))
      for (const delta of [-1.7, 1.7]) box(g, metal, tip, anchor + delta, .23, .11, .1, .56)
      box(g, metal, tip, anchor, .82, .28, 4.67, 1.14)
      for (const face of [1, -1]) {
        projectingSign(g, index, tip + face * .149, anchor, .82, 1.08, 4.52, face * halfTurn)
      }
    }
  }

  for (const side of [1, -1]) {
    await yieldPage()
    // North plaza and the low-rise blocks west of it leave a view of the
    // setting sun along the track. Tallest buildings line the south street.
    for (let row = 0; row < 2; row++) {
      let z = -139
      while (z < 129) {
        const w = row ? range(10, 18) : range(6.84, 13.92)
        const plaza = side > 0 && !row && z < 3 && z + w > -11
        if (!plaza) {
          const x = (side > 0 ? 19 : 26.3) + range(.2, 3.6) + row * 23
          const northRise = side > 0 && z < 6 && z > -122
          const floors = northRise ? (row ? 5 + sample(4) : 4 + sample(3))
            : (row ? 5 + sample(6) : 4 + sample(side > 0 ? 4 : 5))
          building(side, x, z + w / 2, w, floors, !row && Math.abs(z) < 85)
        }
        z += w + (rand() < .31 ? range(5.35, 9.62) : range(.36, 1.65))
      }
    }
    for (let row = 0; row < 3; row++) {
      for (let z = -196; z < 196; z += range(18, 27)) {
        const x = (side > 0 ? 76 : 85) + row * 38 + range(0, 9)
        const h = side > 0 ? range(12, .397 * x) : range(17, 46 + 13 * row)
        const tower = new Mesh(prism, towers[sample(towers.length)])
        tower.position.set(side * x, ground + h / 2, z)
        tower.scale.set(range(14, 24), h, range(11, 17))
        scene.add(tower)
        box(scene, roof, side * (x + 3), h + ground + 2, z + 1, 7.3, 4, 9)
      }
    }
  }
  for (const end of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const h = range(18, 46)
      const tower = new Mesh(prism, towers[sample(towers.length)])
      tower.position.set(i * 18, ground + h / 2, end * range(201, 246))
      tower.scale.set(range(12, 16), h, range(11, 19))
      scene.add(tower)
    }
  }
  // Slender buildings enclosing the pedestrian street behind the arch.
  for (const side of [-1, 1]) {
    const wing = new Group()
    scene.add(wing)
    wing.position.set(side === -1 ? 30.1 : 31.7, ground, -2.88 + side * 6.03)
    wing.rotation.y = -halfTurn
    const style = side === -1 ? 3 : 4
    const stories = side === -1 ? 5 : 4
    const h = stories * 3.1
    facade(wing, style * 8 + 7, 0, h / 2, -9, 5.24, h, Math.PI)
    facade(wing, style * 8 + 7, side * 2.62, h / 2, -4.5, 9, h, side * halfTurn)
    box(wing, roof, 0, h, -4.51, 5.52, .25, 9.34)
    box(wing, wall[style], 1, h + 1.14, -5.2, 2.41, 2.28, 3.1)
    box(wing, metal, -2.45, h / 2, .06, .12, h + .1, .24)
    for (let floor = 0; floor < stories; floor++) {
      const y = floor * 3.1 + 1.55
      for (const bay of [-1, 1]) {
        facade(wing, style * 8 + sample(5), 1.31 * bay, y, 0, 2.62, 3.1)
      }
      for (let col = 0; col < 3; col++) {
        facade(wing, style * 8 + sample(5), -side * 2.62, y, -1.5 - 3 * col,
          3, 3.1, -side * halfTurn)
      }
      box(wing, wall[style], 0, y - 1.37, .16, 5.28, .28, .54)
    }
    box(wing, metal, 0, 6.8, .42, 5.13, 1.31, .14)
    sign(wing, side === -1 ? 3 : 10, 0, 6.8, .5, 5.01, 1.23)
    box(wing, metal, -side * 2.36, 9, .64, 1.02, 4.12, .37)
    projectingSign(wing, side === -1 ? 3 : 10, -side * 2.36, 9, .848, .94, 4.02)
  }

  // Two late-Showa houses with a deep eave and standing-seam roofs.
  const slate = paint(0x475055, .54, .43)
  const gable = new ShapeGeometry(new Shape().moveTo(-3.25, 0).lineTo(3.25, 0).lineTo(0, 1.14))
  // A single folded roof avoids overlapping end caps along the ridge.
  const section = new Shape().moveTo(-3.88, 6.38).lineTo(0, 7.74).lineTo(3.88, 6.38)
    .lineTo(3.88, 6.58).lineTo(0, 7.94).lineTo(-3.88, 6.58)
  const pitchedRoof = new ExtrudeGeometry(section, {depth: 6.03, bevelEnabled: false})
  for (const z of [-65.58, 16.37]) {
    const house = new Group()
    scene.add(house)
    house.position.set(23.7, ground, z)
    house.rotation.y = -halfTurn
    const style = z < 0 ? 2 : 7
    facade(house, style * 8 + 7, 0, 3.32, -6.5, 5.56, 6.64, Math.PI)
    const folded = new Mesh(pitchedRoof, slate)
    folded.position.set(3.015, 0, -3.25)
    folded.rotation.y = -halfTurn
    house.add(folded)
    for (const side of [-1, 1]) {
      for (let i = -5; i <= 5; i++) {
        box(house, metal, .54 * i, 7.26, -3.25 + side * 1.94, .047, .11, 4.02, side * .337)
      }
      const panel = new Mesh(gable, wall[style])
      panel.position.set(side * 2.78, 6.64, -3.25)
      panel.rotation.y = side * halfTurn
      house.add(panel)
      for (let i = 0; i < 2; i++) {
        const y = 1.66 + i * 3.32
        facade(house, style * 8 + sample(5), 1.39 * side, y, 0, 2.78, 3.32)
        facade(house, style * 8 + 7, side * 2.78, y, -1.27, 2.54, 3.32, side * halfTurn)
        facade(house, style * 8 + 6, side * 2.78, y, -3.9, 2.72, 3.32, side * halfTurn)
        facade(house, style * 8 + 7, side * 2.78, y, -5.88, 1.24, 3.32, side * halfTurn)
      }
    }
    rod(house, metal, -3, 7.87, -3.25, 3, 7.87, -3.25, .11)
    rod(house, metal, -2.9, 6.43, .68, 2.9, 6.43, .68, .082)
    rod(house, metal, -1.5, 7.7, -3.25, -1.5, 10.07, -3.25, .037)
    rod(house, metal, -2.45, 9.91, -3.25, -.65, 9.91, -3.25, .019)
    for (let i = 0; i < 8; i++) {
      rod(house, metal, -2.43 + i * .24, 9.91, -3.74, -2.43 + i * .24, 9.91, -2.76, .017, 5)
    }
  }
  // Iconic tall Seongsu red-brick landmark tower (Musinsa Terrace) with real brick masonry + bump,
  // vertical terrace void opening, 3D raised signage & diagonal stepped metallic skybridge
  const brickTex = label(512, 512, c => {
    const r = random(7712)
    c.fillStyle = '#c8bfb5'
    c.fillRect(0, 0, 512, 512)
    const palette = ['#a34332', '#943a2b', '#b04e39', '#8a3528', '#ba5841', '#9c402e']
    const bh = 16, bw = 42
    for (let row = 0, y = 0; y < 512; row++, y += bh) {
      const off = (row % 2) * (bw / 2)
      for (let x = -bw; x < 512 + bw; x += bw) {
        c.fillStyle = palette[Math.floor(r() * palette.length)]
        c.fillRect(x + off + 1.5, y + 1.5, bw - 3, bh - 3)
        c.fillStyle = r() < .5 ? 'rgba(255,220,190,0.08)' : 'rgba(30,10,8,0.12)'
        c.fillRect(x + off + 1.5, y + 1.5, bw - 3, 3)
      }
    }
    for (let i = 0; i < 40; i++) {
      const x = r() * 512, h = 40 + r() * 200
      const g = c.createLinearGradient(x, 0, x, h)
      g.addColorStop(0, 'rgba(35,18,14,0.16)')
      g.addColorStop(1, 'rgba(35,18,14,0)')
      c.fillStyle = g
      c.fillRect(x, r() * 200, 4 + r() * 14, h)
    }
  })
  brickTex.roughness = .82
  brickTex.metalness = .04
  brickTex.bumpMap = brickTex.map
  brickTex.bumpScale = .038
  if (brickTex.map) {
    brickTex.map.repeat.set(3, 7)
    brickTex.map.wrapS = brickTex.map.wrapT = 1000
  }

  const landmark = new Group()
  scene.add(landmark)
  landmark.position.set(22.2, ground, -3.2)
  landmark.rotation.y = -halfTurn
  const lmDark = paint(0x42474b, .42, .56)
  const lmGlass = new MeshStandardMaterial({
    color: 0x263842, roughness: .14, metalness: .35, transparent: true, opacity: .62,
  })
  const lmWood = paint(0x7c5c42, .78, .04)
  const lmW = 12.6, lmD = 11.4
  // Build tower around a REAL recessed vertical terrace void (y = 11.5..20.0) so crown & logo frame cleanly from street!
  box(landmark, brickTex, 0, 5.75, -lmD * .5, lmW, 11.5, lmD)          // Lower brick block
  box(landmark, brickTex, 0, 24.5, -lmD * .5, lmW, 9.0, lmD)           // Upper crown brick block
  box(landmark, brickTex, -4.45, 15.75, -lmD * .5, 3.7, 8.5, lmD)      // Left brick pier framing void
  box(landmark, brickTex, 4.45, 15.75, -lmD * .5, 3.7, 8.5, lmD)       // Right brick pier framing void
  box(landmark, brickTex, 0, 15.75, -lmD + 2.4, 5.2, 8.5, 4.8)         // Recessed back wall inside void
  // Slatted warm wood soffit & glass terrace balustrade inside the vertical void
  box(landmark, lmWood, 0, 19.8, -3.2, 5.2, .35, 6.2)
  box(landmark, lmGlass, 0, 12.2, -.4, 5.2, 1.35, .14)
  box(landmark, lmDark, 0, 11.55, -.4, 5.4, .22, .35)
  // Ground-floor glass lobby & dark metallic canopy
  box(landmark, lmGlass, 0, 2.5, -.15, 9.8, 4.8, .3)
  box(landmark, lmDark, 0, 5.15, .45, lmW + .3, .42, 1.25)

  // Raised 3D-effect 'musinsa terrace' white logo + tenant stack clearly visible above the vertical void
  const lmSign = label(1024, 340, c => {
    c.clearRect(0, 0, 1024, 340)
    c.textAlign = 'center'
    c.fillStyle = 'rgba(20,10,8,0.55)'
    c.font = '800 88px Arial,sans-serif'
    c.fillText('musinsa terrace', 518, 102)
    c.fillStyle = '#ffffff'
    c.fillText('musinsa terrace', 512, 96)
    c.font = '700 42px Arial,sans-serif'
    c.fillText('STARBUCKS  ·  MONAMI  ·  ADER', 512, 184)
    c.font = '700 38px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('성수 테라스  ·  복합문화공간', 512, 260)
  }, .52)
  lmSign.transparent = true
  box(landmark, lmSign, 0, 23.6, .14, 10.8, 3.5, .14)

  // Distant real-photo Achasan mountain ridge panorama behind 2026/2000 skyscrapers
  addSeamlessPanoramaRing(scene, 'achasan_panorama.png', 295, 128, ground + 34, 4, 0.92, -2)

  await yieldPage()
  await streets(rootScene, random(2966))
}
