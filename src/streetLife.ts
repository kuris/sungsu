import { Box3, Color, Group, Mesh, MeshStandardMaterial, Object3D, Vector3 } from 'three'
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
  scene.add(root)

  // Preload photorealistic Poly Haven CC0 GLB street props once and clone across both sidewalks
  const gltfLoader = new GLTFLoader()
  const loadProp = async (file: string, targetHeight: number): Promise<Object3D | null> => {
    try {
      const gltf = await gltfLoader.loadAsync(`/models/${file}`)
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
  const [glbBench, glbHydrant, glbTrash, glbCrate] = await Promise.all([
    loadProp('bench.glb', .86),
    loadProp('fire_hydrant.glb', .84),
    loadProp('trash_can.glb', .96),
    loadProp('crate.glb', .52),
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

  // 2. Seoul Street Recycling Trash Bins (서울시 2구 가로 휴지통) beside Exits 1~4 & Bus Stop
  const binFace = label(256, 256, c => {
    c.fillStyle = '#383d40'; c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#00a84d'; c.fillRect(14, 24, 108, 44)
    c.fillStyle = '#1b64b0'; c.fillRect(134, 24, 108, 44)
    c.fillStyle = '#ffffff'; c.textAlign = 'center'
    c.font = '800 22px ' + ko
    c.fillText('일반쓰레기', 68, 54)
    c.fillText('재활용품', 188, 54)
    c.fillStyle = '#14181a'
    c.fillRect(28, 92, 80, 42); c.fillRect(148, 92, 80, 42)
  })
  const addTrashBin = (x: number, z: number, yaw = 0) => {
    if (placeGlb(glbTrash, x, z, yaw, true)) return
    const g = new Group()
    g.position.set(x, ground + .06, z); g.rotation.y = yaw
    g.userData.topple = true
    root.add(g)
    box(g, darkMetal, 0, .48, 0, .92, .96, .46)
    box(g, steel, 0, .98, 0, .96, .06, .50)
    box(g, binFace, 0, .54, .235, .86, .74, .015)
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

  // 4. Korean Delivery Scooters with Thermal Boxes (배달 오토바이) parked along curbs
  const addScooter = (x: number, z: number, yaw: number, bodyCol: number, boxCol: number) => {
    const g = new Group()
    g.position.set(x, ground + .06, z); g.rotation.y = yaw
    g.userData.topple = true
    root.add(g)
    const body = paint(bodyCol, .28, .52)
    const dbox = paint(boxCol, .36, .28)
    // Wheels
    for (const wz of [-.62, .62]) {
      rod(g, tireMat, -.07, .24, wz, .07, .24, wz, .24, 12)
      rod(g, steel, -.08, .24, wz, .08, .24, wz, .13, 10)
    }
    // Floorboard, leg shield, handlebars & seat
    box(g, body, 0, .36, 0, .38, .18, 1.28)
    box(g, body, 0, .68, .48, .42, .62, .22, -.22)
    box(g, darkMetal, 0, .62, -.14, .34, .14, .62) // seat
    rod(g, darkMetal, -.32, .96, .42, .32, .96, .42, .02, 6) // handlebars
    box(g, paint(0xfff4d0, .15, .1, 2.2), 0, .86, .59, .18, .12, .04) // headlight
    // Iconic Korean rear delivery box (배달통)
    box(g, dbox, 0, .96, -.62, .48, .46, .48)
    box(g, whiteStripe, 0, 1.02, -.865, .36, .12, .01)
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

  // Orange Rubber Traffic Cones (주황색 라바콘) & Low Brick Planters along South Sidewalk
  const addCone = (x: number, z: number) => {
    const g = new Group()
    g.position.set(x, ground + .06, z)
    g.userData.topple = true
    root.add(g)
    box(g, coneOrange, 0, .03, 0, .34, .06, .34)
    rod(g, coneOrange, 0, .06, 0, 0, .68, 0, .11, 10)
    rod(g, whiteStripe, 0, .36, 0, 0, .50, 0, .095, 10)
  }
  for (const [cx, cz] of [
    [-20.5, -30.0], [-20.5, -47.0], [-19.4, -7.2], [16.8, -16.0], [16.8, -32.5],
  ] as const) addCone(cx, cz)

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
