import { Box3, Color, Group, LatheGeometry, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, Vector2, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { box, label, paint, rod } from './parts'

const ko = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'

function makeSignBoard(bg: string, fg: string, accent: string, title: string, sub1: string, sub2: string, glow = 0) {
  return label(256, 384, c => {
    c.fillStyle = bg; c.fillRect(0, 0, 256, 384)
    c.fillStyle = accent; c.fillRect(0, 0, 256, 72)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '900 30px ' + ko; c.fillText(title, 128, 48)
    c.fillStyle = fg
    c.font = '800 32px ' + ko; c.fillText(sub1, 128, 174)
    c.font = '700 24px ' + ko; c.fillText(sub2, 128, 238)
    c.strokeStyle = accent; c.lineWidth = 6
    c.strokeRect(14, 92, 228, 268)
  }, glow)
}

export async function buildStreetLife(scene: Group, ground: number) {
  const root = new Group()
  root.name = '성수역・거리생활소품'
  root.userData.eraTag = 'post1980'
  scene.add(root)

  // Preload photorealistic Poly Haven CC0 GLB street props once and clone across both sidewalks
  const gltfLoader = new GLTFLoader()
  const loadProp = async (file: string, targetHeight: number): Promise<Object3D | null> => {
    try {
      const gltf = await gltfLoader.loadAsync(`models/${file}`)
      const m = gltf.scene
      const b0 = new Box3().setFromObject(m)
      const sz = b0.getSize(new Vector3())
      const s = targetHeight / Math.max(sz.y, .01)
      m.scale.setScalar(s)
      m.updateMatrixWorld(true)
      const b1 = new Box3().setFromObject(m)
      const c1 = b1.getCenter(new Vector3())
      m.position.set(-c1.x, -b1.min.y, -c1.z)
      m.traverse(o => {
        if (o instanceof Mesh) {
          o.castShadow = true
          o.receiveShadow = true
        }
      })
      const wrap = new Group()
      wrap.add(m)
      return wrap
    } catch {
      return null
    }
  }
  const [glbBench, glbHydrant, glbCrate, glbScooter] = await Promise.all([
    loadProp('bench.glb', .86),
    loadProp('fire_hydrant.glb', .84),
    loadProp('crate.glb', .52),
    loadProp('scooter_hq.glb', 1.16),
  ])
  const placeGlb = (proto: Object3D | null, x: number, z: number, yaw = 0, topple = false, yOff = 0) => {
    if (!proto) return false
    const inst = proto.clone(true)
    inst.position.set(x, ground + .06 + yOff, z)
    inst.rotation.y = yaw
    if (topple) inst.userData.topple = true
    root.add(inst)
    return true
  }

  const darkMetal = paint(0x282c2e, .48, .55)
  const steel = paint(0xc4cacd, .28, .78)
  const wood = paint(0x8a5e3b, .78, .05)
  const woodDark = paint(0x4a3424, .82, .05)
  const coneOrange = paint(0xff5210, .44, .08)
  const whiteStripe = paint(0xf4f6f2, .45, .1)
  const yellowTactile = paint(0xf2c200, .52, .06)
  const kepcoGreen = paint(0x2d6448, .58, .35)
  const redPost = paint(0xcc241c, .36, .25)
  const tireMat = paint(0x181a1c, .85, .05)
  const planterBrick = paint(0x9a3d2c, .84, .04)
  const shrubMat = paint(0x31622e, .86, .02)
  const shrubLight = paint(0x4a7d3a, .84, .02)
  const plasticBlue = paint(0x1f62a8, .48, .12)
  const plasticWhite = paint(0xeaece8, .46, .08)

  // 1. Yellow tactile guidance strips at ground exit portals (Exits 1, 2, 3, 4)
  for (const [ex, ez, dir] of [
    [9.5, -10.2, 1], [9.5, -38.8, -1], [-17.2, -10.2, 1], [-17.2, -38.8, -1],
  ] as const) {
    box(root, yellowTactile, ex, ground + .068, ez + dir * 1.4, .34, .012, 3.0)
    box(root, yellowTactile, ex + (ex > 0 ? 1.5 : -1.5), ground + .068, ez + dir * 2.8, 3.2, .012, .34)
  }

  // 2. Seoul Standard Brushed Stainless Horizontal 2-Compartment Recycling Bin (서울시 표준 스테인리스 가로형 분리수거함)
  const binFace = label(512, 256, c => {
    c.fillStyle = '#c8ced2'; c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#24282c'; c.fillRect(0, 0, 512, 14)
    c.fillStyle = '#00a84d'; c.fillRect(20, 26, 224, 52)
    c.fillStyle = '#1b64b0'; c.fillRect(268, 26, 224, 52)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '800 28px ' + ko
    c.fillText('일반쓰레기', 132, 62)
    c.fillText('재활용품', 380, 62)
    // Recessed dark throw-in chute slots + white pictograms
    c.fillStyle = '#14181a'
    c.fillRect(46, 102, 172, 64); c.fillRect(294, 102, 172, 64)
    c.fillStyle = '#383e42'; c.font = '700 18px ' + ko
    c.fillText('서울특별시 성동구', 256, 232)
  })
  const brushedBin = paint(0xc6ccd0, .24, .82)
  const addTrashBin = (x: number, z: number, yaw = 0) => {
    const g = new Group()
    g.position.set(x, ground + .06, z); g.rotation.y = yaw
    g.userData.topple = true
    root.add(g)
    // Heavy dark plinth, brushed stainless body, curved rain canopy hood & side trim
    box(g, darkMetal, 0, .05, 0, 1.12, .10, .52)
    box(g, brushedBin, 0, .50, 0, 1.08, .82, .48)
    box(g, binFace, 0, .52, .245, 1.02, .72, .015)
    box(g, binFace, 0, .52, -.245, 1.02, .72, .015)
    box(g, darkMetal, 0, .96, 0, 1.14, .08, .56)
    box(g, brushedBin, 0, 1.03, 0, 1.16, .06, .58)
  }
  addTrashBin(11.3, -10.5, 0)
  addTrashBin(11.3, -38.5, Math.PI)
  addTrashBin(-18.8, -10.5, 0)
  addTrashBin(-18.8, -38.5, Math.PI)
  addTrashBin(-12.2, -20.8, Math.PI / 2)

  // 3. Seongsu-dong A-Frame Sidewalk Signs (카페·수제화거리·팝업스토어·식당 입간판)
  const signCafe = makeSignBoard('#242220', '#f5efe6', '#c87d32', 'SEONGSU CAFE', '아메리카노 3,500', '핸드드립 · 베이커리')
  const signShoe = makeSignBoard('#f5f0e6', '#26201c', '#8e3824', '성수동 수제화', '맞춤 구두 · 가죽공방', '100% 장인 수제화')
  const signPopup = makeSignBoard('#141618', '#ffffff', '#00a84d', 'POP-UP STORE', '성수 에디션 오픈', 'OPEN 11:00 ~ 20:00')
  const signFood = makeSignBoard('#fff9ea', '#221c18', '#d6321e', '점심 특선', '김치찌개 · 제육', '성수 직장인 맛집')
  const addAFrame = (x: number, z: number, yaw: number, mat: MeshStandardMaterial) => {
    const g = new Group()
    g.position.set(x, ground + .06, z); g.rotation.y = yaw
    g.userData.topple = true
    root.add(g)
    box(g, woodDark, 0, .54, .14, .62, 1.04, .04, -.16)
    box(g, mat, 0, .56, .165, .54, .84, .015, -.16)
    box(g, woodDark, 0, .54, -.14, .62, 1.04, .04, .16)
    box(g, mat, 0, .56, -.165, .54, .84, .015, .16)
  }
  // South sidewalk (Exits 1 & 2 — Handmade Shoe Street & cafes)
  addAFrame(-20.4, -35.5, .28, signShoe)
  addAFrame(-20.2, -42.5, -.22, signCafe)
  addAFrame(-20.4, -14.5, .18, signFood)
  addAFrame(-20.0, -5.5, -.25, signPopup)
  // North sidewalk (Exits 3 & 4 — Yeonmujang-gil & Musinsa side)
  addAFrame(16.6, -12.8, -.28, signPopup)
  addAFrame(16.4, -29.5, .22, signCafe)
  addAFrame(16.6, -41.0, -.18, signFood)

  // 4. High-Poly PBR GLB Delivery Scooters (scooter_hq.glb + Korean insulated delivery top-box & glowing lamps)
  const scooterTireGeo = new LatheGeometry([
    new Vector2(.14, -.06), new Vector2(.23, -.07), new Vector2(.25, 0), new Vector2(.23, .07), new Vector2(.14, .06),
  ], 20)
  scooterTireGeo.rotateZ(Math.PI / 2)
  const addScooter = (x: number, z: number, yaw: number, bodyCol: number, boxCol: number) => {
    const g = new Group()
    g.position.set(x, ground + .06, z); g.rotation.y = yaw
    g.userData.topple = true
    root.add(g)
    if (glbScooter) {
      const sc = glbScooter.clone(true)
      sc.traverse(o => {
        if (!(o instanceof Mesh) || !(o.material instanceof MeshStandardMaterial)) return
        const name = (o.material.name || '').toLowerCase()
        if (name.includes('paint_peach') || name.includes('body_pbr')) {
          const m = o.material.clone()
          m.color.setHex(bodyCol)
          m.roughness = .24
          m.metalness = .35
          o.material = m
        } else if (name.includes('lamp_butter')) {
          const m = o.material.clone()
          m.emissive.setHex(0xfff4d0)
          m.emissiveIntensity = 2.0
          o.material = m
        } else if (name.includes('taillight')) {
          const m = o.material.clone()
          m.emissive.setHex(0xff2220)
          m.emissiveIntensity = 1.8
          o.material = m
        }
      })
      g.add(sc)
      // Korean insulated delivery top-box mounted neatly on rear rack
      const dbox = paint(boxCol, .28, .38)
      box(g, darkMetal, 0, .70, -.64, .38, .04, .38)
      box(g, dbox, 0, .92, -.66, .42, .40, .42)
      box(g, whiteStripe, 0, .95, -.875, .32, .06, .01)
      return
    }
    const body = paint(bodyCol, .20, .62)
    const dbox = paint(boxCol, .28, .42)
    for (const wz of [-.62, .62]) {
      const w = new Mesh(scooterTireGeo, tireMat)
      w.position.set(0, .25, wz); w.castShadow = true; g.add(w)
      rod(g, steel, -.075, .25, wz, .075, .25, wz, .14, 14)
    }
    // Contoured front fender, curved leg shield, tapered seat & rear cowl
    box(g, body, 0, .35, .02, .36, .14, 1.18)
    box(g, body, 0, .66, .48, .38, .58, .20, -.24)
    box(g, paint(0x1a1e22, .65, .15), 0, .60, -.12, .32, .12, .58)
    rod(g, darkMetal, -.30, .96, .40, .30, .96, .40, .018, 8)
    // Chrome wing mirrors on stalks + glowing headlight
    for (const sx of [-.26, .26]) {
      rod(g, steel, sx, .96, .40, sx * 1.15, 1.08, .42, .009, 6)
      box(g, darkMetal, sx * 1.18, 1.09, .42, .10, .06, .04)
    }
    box(g, paint(0xfff4d0, .12, .1, 2.4), 0, .86, .58, .18, .10, .04)
    // Korean insulated delivery top-box with reflective safety strip
    box(g, darkMetal, 0, .72, -.58, .42, .05, .42)
    box(g, dbox, 0, .98, -.60, .46, .44, .46)
    box(g, whiteStripe, 0, 1.02, -.835, .36, .08, .01)
  }
  addScooter(-20.8, -32.2, 1.32, 0xe8ecee, 0xd8dce0)
  addScooter(-20.6, -45.2, 1.65, 0x26323a, 0x20b2aa)
  addScooter(16.8, -34.2, -1.42, 0xc82820, 0xd8dce0)
  addScooter(16.5, 11.4, -1.25, 0x2a2e32, 0xf2b818)

  // 5. Shared Electric Kickboards (전동 킥보드 — 노란색/민트색) parked near exits
  const addKickboard = (x: number, z: number, yaw: number, col: number) => {
    const g = new Group()
    g.position.set(x, ground + .06, z); g.rotation.y = yaw
    g.userData.topple = true
    root.add(g)
    const accent = paint(col, .34, .35)
    box(g, darkMetal, 0, .12, 0, .16, .05, .98)
    box(g, accent, 0, .15, 0, .12, .02, .72)
    rod(g, accent, 0, .14, .42, 0, 1.08, .34, .024, 6)
    rod(g, darkMetal, -.22, 1.08, .34, .22, 1.08, .34, .018, 6)
    for (const wz of [-.44, .46]) rod(g, tireMat, -.04, .11, wz, .04, .11, wz, .11, 10)
  }
  addKickboard(-19.5, -36.8, .4, 0xf4c400)
  addKickboard(-19.2, -36.2, .65, 0x22c8a4)
  addKickboard(-19.4, -12.6, -.3, 0xf4c400)
  addKickboard(12.2, -11.8, .35, 0x22c8a4)
  addKickboard(12.5, -12.4, .15, 0xf4c400)
  addKickboard(12.2, -37.2, -.4, 0x22c8a4)

  // 6. Sidewalk Cafe Terrace Tables, Poly Haven CC0 Wooden Benches & Convenience Store Parasol Set
  const addCafeBench = (x: number, z: number, yaw: number) => {
    if (placeGlb(glbBench, x, z, yaw, false)) return
    const g = new Group()
    g.position.set(x, ground + .06, z); g.rotation.y = yaw
    root.add(g)
    box(g, wood, 0, .44, 0, 1.55, .07, .44)
    box(g, wood, 0, .78, -.20, 1.55, .28, .05, -.12)
    for (const sx of [-.62, .62]) {
      box(g, darkMetal, sx, .22, 0, .06, .44, .42)
      box(g, darkMetal, sx, .62, -.19, .05, .42, .05)
    }
  }
  const addParasolTable = (x: number, z: number, umbrellaCol: number) => {
    const g = new Group()
    g.position.set(x, ground + .06, z)
    root.add(g)
    const uMat = paint(umbrellaCol, .68, .05)
    rod(g, steel, 0, 0, 0, 0, 2.25, 0, .028, 8)
    rod(g, plasticWhite, 0, .74, 0, 0, .78, 0, .48, 16) // table top
    rod(g, uMat, 0, 2.22, 0, 0, 2.02, 0, 1.05, 10) // umbrella canopy
    for (const [cx, cz] of [[-.68, 0], [.68, 0]] as const) {
      box(g, plasticBlue, cx, .44, cz, .40, .05, .40)
      box(g, plasticBlue, cx + Math.sign(cx) * .18, .66, cz, .05, .42, .38)
      for (const lx of [-.16, .16]) for (const lz of [-.16, .16]) {
        rod(g, steel, cx + lx, 0, cz + lz, cx + lx, .44, cz + lz, .016, 6)
      }
    }
  }
  addCafeBench(-20.8, -28.0, Math.PI / 2)
  addCafeBench(-20.8, -19.0, Math.PI / 2)
  addParasolTable(-20.6, -40.5, 0x1b5896) // Convenience store terrace beside Exit 2
  addParasolTable(17.2, -26.5, 0x264c38)  // Cafe terrace on north sidewalk
  addCafeBench(17.4, -18.5, -Math.PI / 2)

  // 7. KEPCO Green Street Transformer Cabinets (한전 지상변압기), Red Mailbox & Orange Traffic Cones
  const dangerSticker = label(128, 128, c => {
    c.fillStyle = '#f2c200'; c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#181a1c'; c.textAlign = 'center'
    c.font = '900 28px ' + ko; c.fillText('위험', 64, 52)
    c.font = '800 22px ' + ko; c.fillText('고압전기', 64, 96)
  })
  const addTransformer = (x: number, z: number) => {
    box(root, paint(0x6e7274, .82), x, ground + .16, z, 1.28, .20, 1.08)
    box(root, kepcoGreen, x, ground + .86, z, 1.16, 1.22, .94)
    box(root, dangerSticker, x, ground + .96, z + .48, .28, .28, .015)
    box(root, dangerSticker, x, ground + .96, z - .48, .28, .28, .015)
  }
  addTransformer(-18.6, -21.0)
  addTransformer(11.6, -24.5)

  // Iconic Korean Red Mailbox (우체통) beside Exit 2
  box(root, redPost, -19.8, ground + .96, -33.2, .44, .76, .42)
  rod(root, darkMetal, -19.8, ground + .06, -33.2, -19.8, ground + .58, -33.2, .045, 8)
  box(root, darkMetal, -19.8, ground + 1.18, -32.98, .28, .06, .03)

  // Sculpted Tapered Reflective Traffic Cones (라바콘: LatheGeometry 테이퍼 몸체 + 고무 받침 + 이중 반사띠)
  const coneGeo = new LatheGeometry([
    new Vector2(.18, .05), new Vector2(.135, .07), new Vector2(.092, .38),
    new Vector2(.055, .64), new Vector2(.038, .70), new Vector2(.022, .70),
  ], 18)
  const bandGeo = new LatheGeometry([
    new Vector2(.096, .34), new Vector2(.080, .44),
    new Vector2(.074, .49), new Vector2(.062, .57),
  ], 18)
  const addCone = (x: number, z: number) => {
    const g = new Group()
    g.position.set(x, ground + .06, z)
    g.userData.topple = true
    root.add(g)
    box(g, darkMetal, 0, .025, 0, .36, .05, .36)
    g.add(new Mesh(coneGeo, coneOrange))
    g.add(new Mesh(bandGeo, whiteStripe))
  }
  for (const [cx, cz] of [
    [-20.5, -30.0], [-20.5, -47.0], [-19.4, -7.2], [16.8, -16.0], [16.8, -32.5],
  ] as const) addCone(cx, cz)

  // Cast-iron Seoul Manhole Covers (원형 주철 맨홀 뚜껑) & Sidewalk Drain Grates (배수구 그레이팅)
  const manholeTex = label(256, 256, c => {
    c.clearRect(0, 0, 256, 256)
    c.fillStyle = '#3a3e42'
    c.beginPath(); c.arc(128, 128, 122, 0, Math.PI * 2); c.fill()
    c.strokeStyle = '#5c6268'; c.lineWidth = 10
    c.beginPath(); c.arc(128, 128, 108, 0, Math.PI * 2); c.stroke()
    c.lineWidth = 4
    for (const r of [84, 58]) { c.beginPath(); c.arc(128, 128, r, 0, Math.PI * 2); c.stroke() }
    for (let a = 0; a < 12; a++) {
      const ang = a * Math.PI / 6
      c.beginPath(); c.moveTo(128 + Math.cos(ang) * 58, 128 + Math.sin(ang) * 58)
      c.lineTo(128 + Math.cos(ang) * 108, 128 + Math.sin(ang) * 108); c.stroke()
    }
    c.fillStyle = '#8c949a'; c.textAlign = 'center'; c.font = '800 22px ' + ko
    c.fillText('서울하수', 128, 136)
  })
  manholeTex.transparent = false; manholeTex.alphaTest = .4; manholeTex.roughness = .62; manholeTex.metalness = .68
  const manholeGeo = new PlaneGeometry(.76, .76)
  for (const [mx, mz] of [
    [-18.2, -35.0], [-18.2, -16.0], [-18.2, -2.0], [11.8, -35.0], [11.8, -15.0], [11.8, 3.5],
  ] as const) {
    const mh = new Mesh(manholeGeo, manholeTex)
    mh.position.set(mx, ground + .068, mz)
    mh.rotation.x = -Math.PI / 2
    root.add(mh)
  }

  // Eye-level 1F Shopfront Architectural Depth (유리창 너머 카페·공방 내부 조명 + 출입문 프레임 + 간판)
  const shopInterior = label(512, 256, c => {
    const grd = c.createLinearGradient(0, 0, 0, 256)
    grd.addColorStop(0, '#2a2018'); grd.addColorStop(.55, '#4c3824'); grd.addColorStop(1, '#1e1610')
    c.fillStyle = grd; c.fillRect(0, 0, 512, 256)
    // Warm hanging pendant lamps & glowing counter shelves inside Seongsu cafe/workshop
    for (const px of [96, 256, 416]) {
      const glow = c.createRadialGradient(px, 68, 4, px, 68, 72)
      glow.addColorStop(0, 'rgba(255,232,175,0.95)'); glow.addColorStop(1, 'rgba(255,180,90,0)')
      c.fillStyle = glow; c.fillRect(px - 72, 0, 144, 150)
      c.fillStyle = '#181410'; c.fillRect(px - 2, 0, 4, 52)
    }
    c.fillStyle = '#221a14'; c.fillRect(0, 178, 512, 78) // interior wood counter silhouette
    c.fillStyle = '#8c6844'; c.fillRect(28, 168, 456, 12)
  }, .48)
  const shopGlass = new MeshStandardMaterial({ color: 0x1e2c32, roughness: .12, metalness: .65, transparent: true, opacity: .34 })
  const addShopfrontBay = (sx: number, sz: number, faceDir: 1 | -1, signTitle: string, signCol: string) => {
    const g = new Group()
    g.position.set(sx, ground + .06, sz)
    root.add(g)
    // Recessed warm lit interior plane + glossy exterior glass pane + dark aluminum door frame
    box(g, shopInterior, -faceDir * .18, 1.48, 0, .04, 2.75, 5.4)
    box(g, shopGlass, 0, 1.48, 0, .04, 2.75, 5.4)
    for (const dz of [-2.7, -1.1, .9, 2.7]) box(g, darkMetal, faceDir * .03, 1.48, dz, .10, 2.84, .10)
    box(g, darkMetal, faceDir * .03, 2.88, 0, .12, .12, 5.55)
    // Glass entrance door handle bar
    rod(g, steel, faceDir * .08, .92, .65, faceDir * .08, 1.48, .65, .02, 8)
    // Fascia signboard above entrance
    const fascia = label(512, 96, c => {
      c.fillStyle = signCol; c.fillRect(0, 0, 512, 96)
      c.fillStyle = '#ffffff'; c.textAlign = 'center'
      c.font = '800 38px ' + ko; c.fillText(signTitle, 256, 62)
    }, .35)
    box(g, darkMetal, faceDir * .12, 3.24, 0, .20, .64, 5.5)
    box(g, fascia, faceDir * .23, 3.24, 0, .02, .56, 5.36)
  }
  addShopfrontBay(-25.8, -39.5, 1, '성수 수제화 공방 · HANDMADE SHOES', '#24201c')
  addShopfrontBay(-25.8, -28.0, 1, 'SEONGSU ROASTERY · COFFEE', '#28362e')
  addShopfrontBay(-25.8, -14.5, 1, '성수동 베이커리 · BAKERY CAFE', '#4c2c22')
  addShopfrontBay(18.8, -34.5, -1, '연무장길 팝업 · SELECT SHOP', '#1d242a')
  addShopfrontBay(18.8, -22.5, -1, '성수 에스프레소 바 · ESPRESSO', '#362820')

  // South sidewalk low red-brick planters & lush shrubs (matching north sidewalk Seongsu vibe)
  for (const pz of [-43.5, -31.0, -16.5, -3.5]) {
    box(root, planterBrick, -20.8, ground + .32, pz, .95, .56, 3.2)
    box(root, whiteStripe, -20.8, ground + .62, pz, 1.02, .05, 3.26)
    for (const dz of [-1.0, 0, 1.0]) {
      box(root, dz === 0 ? shrubLight : shrubMat, -20.8, ground + .86, pz + dz, .78, .54, .88, .08, dz * .4, -.06)
    }
  }

  // Shopfront fabric awnings along South Sidewalk (Exit 1 & Exit 2 commercial strip)
  const awningCols = [0x1e3c58, 0x7c2a24, 0x224a34, 0x2c2e32]
  for (let i = 0; i < 4; i++) {
    const az = -44.0 + i * 13.5
    box(root, paint(awningCols[i], .78, .05), -21.8, ground + 2.95, az, 1.55, .14, 6.2, 0, 0, -.26)
  }

  // 8. Poly Haven CC0 Fire Hydrants & Stacked Wooden Crates + Street Drink Vending Machine
  placeGlb(glbHydrant, -19.2, -34.2, 0)
  placeGlb(glbHydrant, 11.4, -7.8, Math.PI)
  placeGlb(glbHydrant, -18.8, -14.2, .4)
  placeGlb(glbCrate, -20.9, -39.2, .15, true, 0)
  placeGlb(glbCrate, -20.9, -39.2, -.22, true, .52)
  placeGlb(glbCrate, 17.4, -30.8, .3, true, 0)
  placeGlb(glbCrate, 17.4, 4.4, -.12, true, 0)

  const vendFront = makeSignBoard('#f2f4f2', '#1a2024', '#00a84d', '음료 자판기', 'COFFEE · TEA', '24H OPEN', .65)
  box(root, paint(0xdadcd8, .44, .32), -21.5, ground + .98, -37.2, .72, 1.84, 1.08)
  box(root, vendFront, -21.13, ground + 1.04, -37.2, .02, 1.48, .92)
}

export function ruinStreetLife(root: Group) {
  const props = root.getObjectByName('성수역・거리생활소품')
  if (!(props instanceof Group)) return
  const rustTint = new Color(0x523622)
  const moss = paint(0x2e5c26, .88, .02)
  props.children.forEach((child, i) => {
    if (child.userData?.topple) {
      child.rotation.z += (i % 2 === 0 ? 1 : -1) * (.22 + (i % 3) * .12)
      child.position.y -= .08
    }
    child.traverse(o => {
      if (!(o instanceof Mesh)) return
      const mat = o.material as MeshStandardMaterial
      if (!mat) return
      if (mat.emissiveIntensity && mat.emissiveIntensity > 0) {
        const dead = mat.clone()
        dead.emissiveIntensity = 0
        dead.color.multiplyScalar(.32)
        dead.roughness = .88
        o.material = dead
      } else if (i % 3 === 0 && mat.color) {
        const aged = mat.clone()
        aged.color.lerp(rustTint, .42)
        aged.roughness = Math.min(1, (aged.roughness ?? .5) + .28)
        o.material = aged
      }
    })
  })
  // Moss cushions over street transformers in 2126
  box(props, moss, -18.6, -11.2 + 1.50, -21.0, 1.05, .14, .82)
  box(props, moss, 11.6, -11.2 + 1.50, -24.5, 1.05, .14, .82)
}
