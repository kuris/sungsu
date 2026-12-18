import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { transit } from './transit'

type NpcState = 'walk' | 'phone' | 'wait' | 'look' | 'greet' | 'wave'
type HairStyle = 'long' | 'ponytail' | 'bob' | 'bun' | 'wavy' | 'layered'
type OutfitKind = 'trench' | 'jeans' | 'onepiece' | 'pleated' | 'longskirt' | 'miniskirt'

interface NpcManifestEntry {
  id: string
  url: string
  height?: number
  yawOffset?: number
}

interface NpcSpec {
  id: string
  name: string
  greeting: string
  heightScale: number
  shoulderScale: number
  hipScale: number
  skin: number
  hairColor: number
  hairStyle: HairStyle
  outfit: OutfitKind
  topColor: number
  bottomColor: number
  shoeColor: number
  bagColor: number
  lipColor: string
  y: number
  waypoints: [number, number][]
  startState: NpcState
}

const NPC_SPECS: NpcSpec[] = [
  {
    id: 'jisoo', name: '지수', greeting: '안녕하세요! 성수역 정말 분위기 있죠?',
    heightScale: 1.02, shoulderScale: 0.96, hipScale: 1.0,
    skin: 0xf4d8c4, hairColor: 0x2c1e18, hairStyle: 'long',
    outfit: 'trench', topColor: 0xcab090, bottomColor: 0x22262c, shoeColor: 0x2b2420, bagColor: 0x5c3a28,
    lipColor: '#c96f72', y: 0,
    waypoints: [[2.05, 16.5], [2.15, 29.0], [1.95, 39.5], [2.10, 24.0]],
    startState: 'walk',
  },
  {
    id: 'haeun', name: '하은', greeting: '성수동 카페 가는 길이에요. 좋은 하루 되세요!',
    heightScale: 0.98, shoulderScale: 0.95, hipScale: 0.98,
    skin: 0xf7e0cf, hairColor: 0x1a1718, hairStyle: 'ponytail',
    outfit: 'jeans', topColor: 0xf0ece2, bottomColor: 0x6f94ba, shoeColor: 0xf4f4f2, bagColor: 0x2a2d34,
    lipColor: '#d47c7e', y: 0,
    waypoints: [[-2.15, 14.5], [-2.25, 23.0], [-2.05, 30.5]],
    startState: 'phone',
  },
  {
    id: 'seoyeon', name: '서연', greeting: '열차 곧 올 것 같네요. 반가워요!',
    heightScale: 0.99, shoulderScale: 0.92, hipScale: 1.04,
    skin: 0xf0d0ba, hairColor: 0x4b2e22, hairStyle: 'wavy',
    outfit: 'onepiece', topColor: 0xd49aa2, bottomColor: 0xd49aa2, shoeColor: 0xded4c8, bagColor: 0xe8e0d4,
    lipColor: '#c45e68', y: 0,
    waypoints: [[1.95, -24.5], [2.10, -32.5], [1.90, -39.5]],
    startState: 'walk',
  },
  {
    id: 'minji', name: '민지', greeting: '여기 햇빛이 참 잘 들어오네요.',
    heightScale: 1.04, shoulderScale: 0.98, hipScale: 0.96,
    skin: 0xf5dac6, hairColor: 0x261a16, hairStyle: 'bun',
    outfit: 'pleated', topColor: 0x233048, bottomColor: 0x4b515c, shoeColor: 0x1b1c20, bagColor: 0x8a6d52,
    lipColor: '#bd6165', y: 0,
    waypoints: [[-2.20, -33.5], [-2.05, -42.5], [-2.25, -46.5]],
    startState: 'look',
  },
  {
    id: 'chaewon', name: '채원', greeting: '반가워요! 개찰구는 바로 앞쪽이에요.',
    heightScale: 0.97, shoulderScale: 0.93, hipScale: 1.02,
    skin: 0xf6ddd0, hairColor: 0x5c4033, hairStyle: 'layered',
    outfit: 'longskirt', topColor: 0x7b8970, bottomColor: 0xeae4d6, shoeColor: 0xf0ede6, bagColor: 0xcfc4b0,
    lipColor: '#d07474', y: -4.85,
    waypoints: [[1.20, -25.6], [1.35, -22.2], [-0.40, -24.0]],
    startState: 'phone',
  },
  {
    id: 'yujin', name: '유진', greeting: '연무장길 쪽으로 나가실 건가요? 안녕하세요!',
    heightScale: 1.01, shoulderScale: 0.97, hipScale: 0.97,
    skin: 0xf2d4c0, hairColor: 0x2e201b, hairStyle: 'bob',
    outfit: 'miniskirt', topColor: 0x496588, bottomColor: 0x202228, shoeColor: 0x1d1e22, bagColor: 0x78302e,
    lipColor: '#c95f66', y: -4.85,
    waypoints: [[6.00, -26.2], [6.40, -22.6], [7.20, -24.5]],
    startState: 'walk',
  },
  // 1F 성수동 연무장길(대림창고·어니언 앞) 산책 캐릭터 (동쪽·서쪽 보도 전역 분산)
  {
    id: 'seoa', name: '서아', greeting: '대림창고 쪽 붉은 벽돌 골목, 오늘 날씨 정말 좋네요!',
    heightScale: 1.02, shoulderScale: 0.95, hipScale: 0.98,
    skin: 0xf3d7c2, hairColor: 0x2c201a, hairStyle: 'long',
    outfit: 'jeans', topColor: 0x1f2226, bottomColor: 0x7d9fc2, shoeColor: 0xf2f0ea, bagColor: 0xd8cebc,
    lipColor: '#c86c70', y: -11.2,
    waypoints: [[14.4, 34.0], [14.7, 26.0], [14.5, 20.0], [14.8, 30.0]],
    startState: 'walk',
  },
  {
    id: 'dain', name: '다인', greeting: '어니언 커피 마시러 가는 길이에요. 성수동 너무 예쁘죠?',
    heightScale: 1.01, shoulderScale: 0.94, hipScale: 1.01,
    skin: 0xf6dfd0, hairColor: 0x9c7b52, hairStyle: 'wavy',
    outfit: 'trench', topColor: 0xede6d6, bottomColor: 0xe6decb, shoeColor: 0xd9cbb4, bagColor: 0xe4dccb,
    lipColor: '#d17878', y: -11.2,
    waypoints: [[15.5, 4.0]],
    startState: 'wait',
  },
  // 추가 3층 주 승강장 (전 구간 분산 — 3층 최다 배치)
  {
    id: 'jiwon', name: '지원', greeting: '오늘 성수역 분위기 진짜 힙하네요!',
    heightScale: 1.02, shoulderScale: 0.95, hipScale: 0.98,
    skin: 0xf4d8c4, hairColor: 0x1e1818, hairStyle: 'long',
    outfit: 'jeans', topColor: 0x222226, bottomColor: 0x3b4250, shoeColor: 0x1a1a1c, bagColor: 0x383232,
    lipColor: '#c45e66', y: 0,
    waypoints: [[1.85, 31.5]],
    startState: 'wait',
  },
  {
    id: 'sumin', name: '수민', greeting: '운동 끝나고 성수 카페 들르려고요!',
    heightScale: 1.03, shoulderScale: 0.96, hipScale: 0.97,
    skin: 0xf2d4c0, hairColor: 0x2b1e18, hairStyle: 'ponytail',
    outfit: 'jeans', topColor: 0xd47a6a, bottomColor: 0x24262b, shoeColor: 0xecebe6, bagColor: 0x2f3138,
    lipColor: '#cc6f70', y: 0,
    waypoints: [[-2.05, -14.5]],
    startState: 'wait',
  },
  {
    id: 'sohee', name: '소희', greeting: '북쪽 끝 승강장은 한적해서 좋네요.',
    heightScale: 1.0, shoulderScale: 0.95, hipScale: 0.98,
    skin: 0xf4d8c4, hairColor: 0x261a16, hairStyle: 'long',
    outfit: 'trench', topColor: 0xb43a3e, bottomColor: 0x26282e, shoeColor: 0x1f1e22, bagColor: 0x3e2a24,
    lipColor: '#c45a60', y: 0,
    waypoints: [[1.95, -76.0]],
    startState: 'wait',
  },
  {
    id: 'yuna', name: '유나', greeting: '미팅 끝나고 잠실 쪽으로 이동 중이에요!',
    heightScale: 1.0, shoulderScale: 0.94, hipScale: 0.99,
    skin: 0xf6dfd0, hairColor: 0x3b261e, hairStyle: 'wavy',
    outfit: 'trench', topColor: 0xd4c2a8, bottomColor: 0x2e2a26, shoeColor: 0x362a24, bagColor: 0x6e5440,
    lipColor: '#c86e70', y: 0,
    waypoints: [[-2.05, -60.0]],
    startState: 'wait',
  },
  {
    id: 'areum', name: '아름', greeting: '성수역 중앙 승강장, 환승 안내가 잘 되어 있네요!',
    heightScale: 0.99, shoulderScale: 0.94, hipScale: 0.98,
    skin: 0xf5dac6, hairColor: 0x2c1e18, hairStyle: 'bun',
    outfit: 'onepiece', topColor: 0x4b5c6e, bottomColor: 0x363e4a, shoeColor: 0x24262b, bagColor: 0x705844,
    lipColor: '#c86c72', y: 0,
    waypoints: [[2.05, -18.0], [2.10, -8.0], [1.95, -13.0]],
    startState: 'walk',
  },
  {
    id: 'hannah', name: '한나', greeting: '바람이 시원하네요. 열차 기다리는 중이에요!',
    heightScale: 0.99, shoulderScale: 0.94, hipScale: 0.98,
    skin: 0xf4d8c4, hairColor: 0x3a261e, hairStyle: 'bob',
    outfit: 'miniskirt', topColor: 0x323842, bottomColor: 0x202228, shoeColor: 0x2a2422, bagColor: 0x6e4a3a,
    lipColor: '#cc6e72', y: 0,
    waypoints: [[-2.00, 2.0]],
    startState: 'wait',
  },
  {
    id: 'gaeun', name: '가은', greeting: '여름엔 시원한 성수동 카페 투어가 최고죠!',
    heightScale: 1.01, shoulderScale: 0.95, hipScale: 0.99,
    skin: 0xf4d8c4, hairColor: 0x4a3224, hairStyle: 'layered',
    outfit: 'jeans', topColor: 0xdce4ea, bottomColor: 0x6d92b4, shoeColor: 0xf0eee8, bagColor: 0xd4c8b8,
    lipColor: '#d07476', y: 0,
    waypoints: [[-1.95, 52.0]],
    startState: 'wait',
  },
  {
    id: 'doyeon', name: '도연', greeting: '남쪽 승강장까지 쭉 걸으니 기분이 상쾌하네요.',
    heightScale: 1.02, shoulderScale: 0.96, hipScale: 0.98,
    skin: 0xf3d7c2, hairColor: 0x1e1818, hairStyle: 'bob',
    outfit: 'pleated', topColor: 0x243450, bottomColor: 0x20283c, shoeColor: 0x1a1c22, bagColor: 0x2e2a28,
    lipColor: '#c45e66', y: 0,
    waypoints: [[1.90, 74.0]],
    startState: 'wait',
  },
  // 3층 반대편 승강장 (x ≈ -12.075, 전 구간 분산)
  {
    id: 'seohyun', name: '서현', greeting: '건대입구 방면 열차 기다리고 있어요!',
    heightScale: 1.0, shoulderScale: 0.95, hipScale: 0.98,
    skin: 0xf5dac6, hairColor: 0x241a16, hairStyle: 'long',
    outfit: 'trench', topColor: 0x6e7278, bottomColor: 0x2a2c32, shoeColor: 0x1e1f24, bagColor: 0x3b3532,
    lipColor: '#c6686c', y: 0,
    waypoints: [[-10.2, -52.0]],
    startState: 'wait',
  },
  {
    id: 'claire', name: '세린', greeting: '이쪽 승강장도 뷰가 정말 좋네요!',
    heightScale: 1.0, shoulderScale: 0.95, hipScale: 0.99,
    skin: 0xf5dac6, hairColor: 0x2e201a, hairStyle: 'layered',
    outfit: 'jeans', topColor: 0x5c6878, bottomColor: 0x2c323c, shoeColor: 0x222428, bagColor: 0x4e3c32,
    lipColor: '#ca6c70', y: 0,
    waypoints: [[-13.8, -16.0]],
    startState: 'wait',
  },
  {
    id: 'yeseo', name: '예서', greeting: '반대편 승강장에서도 햇빛이 잘 드네요.',
    heightScale: 1.01, shoulderScale: 0.95, hipScale: 0.99,
    skin: 0xf6dfd0, hairColor: 0x2e201a, hairStyle: 'layered',
    outfit: 'trench', topColor: 0x5c6066, bottomColor: 0x2e3036, shoeColor: 0x1f2024, bagColor: 0x4a423e,
    lipColor: '#c86c70', y: 0,
    waypoints: [[-10.3, 18.0]],
    startState: 'wait',
  },
  {
    id: 'jiwoo', name: '지우', greeting: '오늘도 활기찬 하루 되세요!',
    heightScale: 1.0, shoulderScale: 0.94, hipScale: 0.98,
    skin: 0xf4d8c4, hairColor: 0x261c18, hairStyle: 'ponytail',
    outfit: 'pleated', topColor: 0x363a42, bottomColor: 0x22252b, shoeColor: 0x1d1e22, bagColor: 0x52423a,
    lipColor: '#cc6e72', y: 0,
    waypoints: [[-13.7, 54.0]],
    startState: 'wait',
  },
  // 추가 2층 주 대합실 (2명, 기존보다 간격 확대)
  {
    id: 'hyeri', name: '혜리', greeting: '여기 조명 좋아서 셀카 찍고 있었어요!',
    heightScale: 0.97, shoulderScale: 0.93, hipScale: 0.99,
    skin: 0xf6ddd0, hairColor: 0x3b261e, hairStyle: 'wavy',
    outfit: 'miniskirt', topColor: 0xe8e2d8, bottomColor: 0x2c3444, shoeColor: 0xf0ede8, bagColor: 0xc8b8a4,
    lipColor: '#d07474', y: -4.85,
    waypoints: [[-1.25, -23.2]],
    startState: 'wait',
  },
  {
    id: 'eunji', name: '은지', greeting: '연무장길 팝업스토어 가시는 길인가요?',
    heightScale: 1.0, shoulderScale: 0.95, hipScale: 0.98,
    skin: 0xf5dac6, hairColor: 0x261a16, hairStyle: 'ponytail',
    outfit: 'pleated', topColor: 0xf2f0eb, bottomColor: 0xf2f0eb, shoeColor: 0xe8e6e0, bagColor: 0xd8d2c8,
    lipColor: '#ca6c72', y: -4.85,
    waypoints: [[7.35, -22.2]],
    startState: 'wait',
  },
  // 2층 북쪽 환승 대합실 (z ≈ 69.0..75.0, 넓게 분산)
  {
    id: 'mirae', name: '미래', greeting: '후드 입고 밤산책 나오기 딱 좋아요!',
    heightScale: 0.98, shoulderScale: 0.94, hipScale: 0.97,
    skin: 0xf6dfd0, hairColor: 0x241c1a, hairStyle: 'long',
    outfit: 'jeans', topColor: 0x3c4452, bottomColor: 0x24262c, shoeColor: 0xdedad2, bagColor: 0x383432,
    lipColor: '#c86a70', y: -4.85,
    waypoints: [[-9.5, 72.0]],
    startState: 'wait',
  },
  {
    id: 'sujin', name: '수진', greeting: '북쪽 출구 쪽이 훨씬 한적해서 좋네요!',
    heightScale: 0.99, shoulderScale: 0.94, hipScale: 0.97,
    skin: 0xf2d4c0, hairColor: 0x241a16, hairStyle: 'ponytail',
    outfit: 'jeans', topColor: 0x2e3238, bottomColor: 0x22252b, shoeColor: 0xebe8e2, bagColor: 0x3a3634,
    lipColor: '#c96b70', y: -4.85,
    waypoints: [[2.8, 72.4]],
    startState: 'wait',
  },
  // 추가 1층 아차산로 동쪽·서쪽 보도 (전역 분산)
  {
    id: 'yerin', name: '예린', greeting: '보드 타기 딱 좋은 날씨네요!',
    heightScale: 0.99, shoulderScale: 0.94, hipScale: 0.97,
    skin: 0xf4d8c4, hairColor: 0x2c201a, hairStyle: 'bob',
    outfit: 'jeans', topColor: 0x383c42, bottomColor: 0x5c7fa3, shoeColor: 0xedeae2, bagColor: 0x3c3a36,
    lipColor: '#c96f72', y: -11.2,
    waypoints: [[14.6, -28.0]],
    startState: 'wait',
  },
  {
    id: 'yeri', name: '예리', greeting: '건너편 골목에도 감성 카페가 정말 많아요!',
    heightScale: 1.01, shoulderScale: 0.95, hipScale: 0.98,
    skin: 0xf4d8c4, hairColor: 0x1a1618, hairStyle: 'long',
    outfit: 'miniskirt', topColor: 0x1e1e22, bottomColor: 0x1a1a1e, shoeColor: 0x161618, bagColor: 0x36242a,
    lipColor: '#be5864', y: -11.2,
    waypoints: [[-19.0, -14.0]],
    startState: 'wait',
  },
  {
    id: 'hayoung', name: '하영', greeting: '여름 성수동 거리 느낌 너무 좋아요.',
    heightScale: 1.01, shoulderScale: 0.95, hipScale: 0.99,
    skin: 0xefd0b8, hairColor: 0x4b2e22, hairStyle: 'wavy',
    outfit: 'jeans', topColor: 0x4c8ca8, bottomColor: 0x2a2e34, shoeColor: 0xded8cc, bagColor: 0xe0d6c4,
    lipColor: '#c8686c', y: -11.2,
    waypoints: [[15.6, 5.2]],
    startState: 'wait',
  },
  {
    id: 'nari', name: '나리', greeting: '서울숲 쪽으로 산책 가려고요. 반가워요!',
    heightScale: 1.0, shoulderScale: 0.94, hipScale: 0.98,
    skin: 0xf6dfd0, hairColor: 0x201816, hairStyle: 'bun',
    outfit: 'jeans', topColor: 0x80848a, bottomColor: 0x24262b, shoeColor: 0x24262b, bagColor: 0x8a7e72,
    lipColor: '#c96d74', y: -11.2,
    waypoints: [[14.5, 1.4]],
    startState: 'wait',
  },
  {
    id: 'bora', name: '보라', greeting: '성수동 밤거리도 진짜 멋져요!',
    heightScale: 0.99, shoulderScale: 0.94, hipScale: 0.97,
    skin: 0xf2d4c0, hairColor: 0x1c181a, hairStyle: 'layered',
    outfit: 'miniskirt', topColor: 0x262028, bottomColor: 0x1f1e22, shoeColor: 0x1b1a1c, bagColor: 0x5c2e3e,
    lipColor: '#b95264', y: -11.2,
    waypoints: [[15.5, -2.5]],
    startState: 'wait',
  },
]

interface NpcInstance {
  spec: NpcSpec
  root: T.Group
  procBody: T.Group
  gltfRoot: T.Group | null
  mixer: T.AnimationMixer | null
  walkAction: T.AnimationAction | null
  headBone: T.Object3D | null
  rightArmBone: T.Object3D | null
  rightForearmBone: T.Object3D | null
  vroidRig: {
    lArm: T.Object3D
    rArm: T.Object3D
    lLeg: T.Object3D
    rLeg: T.Object3D
    lShin: T.Object3D
    rShin: T.Object3D
    lArmQ: T.Quaternion
    rArmQ: T.Quaternion
    lLegQ: T.Quaternion
    rLegQ: T.Quaternion
    lShinQ: T.Quaternion
    rShinQ: T.Quaternion
    walkWeight: number
  } | null
  headPivot: T.Group
  torso: T.Group
  leftArm: T.Group
  rightArm: T.Group
  rightForearm: T.Group
  leftLeg: T.Group
  rightLeg: T.Group
  leftCalf: T.Group
  rightCalf: T.Group
  phone: T.Mesh
  pos: T.Vector2
  yaw: number
  targetYaw: number
  headYaw: number
  headPitch: number
  wpIndex: number
  state: NpcState
  stateTimer: number
  walkPhase: number
  speed: number
  greetCooldown: number
}

function makeFaceTexture(skinHex: number, lipColor: string): T.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const c = canvas.getContext('2d')!
  const base = `#${skinHex.toString(16).padStart(6, '0')}`
  c.fillStyle = base
  c.fillRect(0, 0, 128, 128)
  for (const cx of [38, 90]) {
    const g = c.createRadialGradient(cx, 74, 2, cx, 74, 15)
    g.addColorStop(0, 'rgba(226,128,132,0.28)')
    g.addColorStop(1, 'rgba(226,128,132,0)')
    c.fillStyle = g
    c.fillRect(cx - 16, 58, 32, 32)
  }
  c.strokeStyle = '#33241d'
  c.lineWidth = 3.2
  c.lineCap = 'round'
  c.beginPath(); c.moveTo(32, 46); c.quadraticCurveTo(43, 42, 54, 46); c.stroke()
  c.beginPath(); c.moveTo(74, 46); c.quadraticCurveTo(85, 42, 96, 46); c.stroke()
  for (const ex of [43, 85]) {
    c.fillStyle = '#201816'
    c.beginPath(); c.ellipse(ex, 58, 5.5, 4.6, 0, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#ffffff'
    c.beginPath(); c.arc(ex - 1.6, 56.2, 1.4, 0, Math.PI * 2); c.fill()
  }
  c.fillStyle = 'rgba(130,90,72,0.25)'
  c.beginPath(); c.ellipse(64, 71, 2.4, 3.2, 0, 0, Math.PI * 2); c.fill()
  c.strokeStyle = lipColor
  c.lineWidth = 3.2
  c.beginPath(); c.moveTo(54, 84); c.quadraticCurveTo(64, 90, 74, 84); c.stroke()
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export function createNpcSystem(scene: T.Scene, camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
  const group = new T.Group()
  group.name = 'seongsu-npcs-2026'
  scene.add(group)

  const headGeo = new T.SphereGeometry(0.115, 16, 14)
  const hairCapGeo = new T.SphereGeometry(0.123, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)
  const neckGeo = new T.CylinderGeometry(0.038, 0.044, 0.08, 10)
  const torsoGeo = new T.CylinderGeometry(0.135, 0.105, 0.42, 12)
  const pelvisGeo = new T.CylinderGeometry(0.112, 0.132, 0.16, 12)
  const armGeo = new T.CylinderGeometry(0.036, 0.030, 0.27, 8)
  const forearmGeo = new T.CylinderGeometry(0.029, 0.024, 0.25, 8)
  const handGeo = new T.SphereGeometry(0.026, 8, 8)
  const thighGeo = new T.CylinderGeometry(0.058, 0.044, 0.39, 10)
  const calfGeo = new T.CylinderGeometry(0.042, 0.030, 0.39, 10)
  const shoeGeo = new T.BoxGeometry(0.072, 0.055, 0.17)
  const skirtMidiGeo = new T.CylinderGeometry(0.125, 0.23, 0.48, 14)
  const skirtLongGeo = new T.CylinderGeometry(0.125, 0.25, 0.66, 14)
  const skirtMiniGeo = new T.CylinderGeometry(0.122, 0.185, 0.28, 14)
  const coatGeo = new T.CylinderGeometry(0.145, 0.22, 0.72, 14)
  const phoneGeo = new T.BoxGeometry(0.068, 0.128, 0.01)
  const phoneMat = new T.MeshStandardMaterial({
    color: 0x161c22, emissive: 0x8cd2ff, emissiveIntensity: 0.95, roughness: 0.25, metalness: 0.4,
  })
  const bagGeo = new T.BoxGeometry(0.08, 0.18, 0.22)
  const strapGeo = new T.CylinderGeometry(0.008, 0.008, 0.42, 6)

  const npcs: NpcInstance[] = []
  const clickTargets: T.Object3D[] = []

  const toast = document.createElement('div')
  toast.id = 'npcToast'
  toast.style.cssText = [
    'position:fixed', 'left:50%', 'top:76px', 'transform:translateX(-50%)',
    'z-index:26', 'pointer-events:none', 'opacity:0', 'transition:opacity .2s ease',
    'padding:8px 16px', 'border-radius:999px',
    'background:rgba(20,24,30,0.88)', 'color:#ffffff',
    'border:1px solid rgba(255,214,224,0.45)',
    'font:600 13px/1.3 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'backdrop-filter:blur(6px)', 'box-shadow:0 6px 20px rgba(0,0,0,.35)',
  ].join(';')
  document.body.appendChild(toast)
  let toastTimer = 0

  for (const spec of NPC_SPECS) {
    const root = new T.Group()
    root.position.set(spec.waypoints[0][0], spec.y, spec.waypoints[0][1])
    root.userData.npcId = spec.id
    group.add(root)

    // Procedural body kept hidden so only rigged GLB female characters appear
    const procBody = new T.Group()
    procBody.scale.setScalar(spec.heightScale)
    procBody.visible = false
    root.add(procBody)

    const skinMat = new T.MeshStandardMaterial({ color: spec.skin, roughness: 0.62, metalness: 0.02 })
    const hairMat = new T.MeshStandardMaterial({ color: spec.hairColor, roughness: 0.55, metalness: 0.08 })
    const topMat = new T.MeshStandardMaterial({ color: spec.topColor, roughness: 0.72, metalness: 0.04 })
    const botMat = new T.MeshStandardMaterial({ color: spec.bottomColor, roughness: 0.75, metalness: 0.04 })
    const shoeMat = new T.MeshStandardMaterial({ color: spec.shoeColor, roughness: 0.48, metalness: 0.1 })
    const bagMat = new T.MeshStandardMaterial({ color: spec.bagColor, roughness: 0.52, metalness: 0.12 })
    const faceMat = new T.MeshStandardMaterial({ map: makeFaceTexture(spec.skin, spec.lipColor), roughness: 0.58 })

    const pelvis = new T.Mesh(pelvisGeo, botMat)
    pelvis.position.y = 0.86
    pelvis.scale.set(spec.hipScale, 1, 0.85)
    procBody.add(pelvis)

    if (spec.outfit === 'onepiece' || spec.outfit === 'pleated') {
      const sk = new T.Mesh(skirtMidiGeo, botMat)
      sk.position.y = 0.70
      procBody.add(sk)
    } else if (spec.outfit === 'longskirt') {
      const sk = new T.Mesh(skirtLongGeo, botMat)
      sk.position.y = 0.60
      procBody.add(sk)
    } else if (spec.outfit === 'miniskirt') {
      const sk = new T.Mesh(skirtMiniGeo, botMat)
      sk.position.y = 0.78
      procBody.add(sk)
    } else if (spec.outfit === 'trench') {
      const coat = new T.Mesh(coatGeo, topMat)
      coat.position.y = 0.82
      coat.scale.set(1, 1, 0.86)
      procBody.add(coat)
    }

    const torso = new T.Group()
    torso.position.y = 0.94
    procBody.add(torso)
    const chest = new T.Mesh(torsoGeo, topMat)
    chest.position.y = 0.21
    chest.scale.set(spec.shoulderScale, 1, 0.76)
    torso.add(chest)

    const bag = new T.Mesh(bagGeo, bagMat)
    bag.position.set(-0.18 * spec.shoulderScale, -0.02, 0.02)
    torso.add(bag)
    const strap = new T.Mesh(strapGeo, bagMat)
    strap.position.set(-0.13 * spec.shoulderScale, 0.20, 0.01)
    strap.rotation.z = -0.22
    torso.add(strap)

    const neck = new T.Mesh(neckGeo, skinMat)
    neck.position.y = 0.44
    torso.add(neck)

    const headPivot = new T.Group()
    headPivot.position.y = 0.56
    torso.add(headPivot)

    const head = new T.Mesh(headGeo, faceMat)
    head.rotation.y = -Math.PI * 0.5
    headPivot.add(head)

    const cap = new T.Mesh(hairCapGeo, hairMat)
    cap.position.y = 0.006
    headPivot.add(cap)
    if (spec.hairStyle === 'long' || spec.hairStyle === 'layered' || spec.hairStyle === 'wavy') {
      const hLen = spec.hairStyle === 'long' ? 0.34 : spec.hairStyle === 'layered' ? 0.28 : 0.24
      const backHair = new T.Mesh(new T.BoxGeometry(0.19, hLen, 0.085), hairMat)
      backHair.position.set(0, -hLen * 0.36, -0.075)
      headPivot.add(backHair)
      for (const s of [-1, 1]) {
        const side = new T.Mesh(new T.BoxGeometry(0.045, hLen * 0.72, 0.07), hairMat)
        side.position.set(s * 0.10, -hLen * 0.22, -0.01)
        headPivot.add(side)
      }
    } else if (spec.hairStyle === 'bob') {
      const bob = new T.Mesh(new T.CylinderGeometry(0.118, 0.132, 0.17, 12), hairMat)
      bob.position.set(0, -0.035, -0.025)
      headPivot.add(bob)
    } else if (spec.hairStyle === 'ponytail') {
      const tail = new T.Mesh(new T.ConeGeometry(0.055, 0.24, 10), hairMat)
      tail.position.set(0, -0.08, -0.145)
      tail.rotation.x = 2.65
      headPivot.add(tail)
    } else if (spec.hairStyle === 'bun') {
      const bun = new T.Mesh(new T.SphereGeometry(0.062, 10, 10), hairMat)
      bun.position.set(0, 0.06, -0.12)
      headPivot.add(bun)
    }

    const buildArm = (side: -1 | 1) => {
      const armPivot = new T.Group()
      armPivot.position.set(side * 0.165 * spec.shoulderScale, 0.38, 0)
      torso.add(armPivot)
      const upper = new T.Mesh(armGeo, topMat)
      upper.position.y = -0.13
      armPivot.add(upper)
      const forearm = new T.Group()
      forearm.position.y = -0.26
      armPivot.add(forearm)
      const lower = new T.Mesh(forearmGeo, skinMat)
      lower.position.y = -0.12
      forearm.add(lower)
      const hand = new T.Mesh(handGeo, skinMat)
      hand.position.y = -0.25
      forearm.add(hand)
      return { armPivot, forearm }
    }
    const L = buildArm(-1)
    const R = buildArm(1)

    const phone = new T.Mesh(phoneGeo, phoneMat)
    phone.position.set(0, -0.26, 0.03)
    phone.rotation.x = -0.7
    phone.visible = false
    R.forearm.add(phone)

    const buildLeg = (side: -1 | 1) => {
      const legPivot = new T.Group()
      legPivot.position.set(side * 0.072 * spec.hipScale, 0.80, 0)
      procBody.add(legPivot)
      const thigh = new T.Mesh(thighGeo, spec.outfit === 'onepiece' || spec.outfit === 'miniskirt' ? skinMat : botMat)
      thigh.position.y = -0.195
      legPivot.add(thigh)
      const calf = new T.Group()
      calf.position.y = -0.39
      legPivot.add(calf)
      const lower = new T.Mesh(calfGeo, spec.outfit === 'onepiece' || spec.outfit === 'miniskirt' ? skinMat : botMat)
      lower.position.y = -0.195
      calf.add(lower)
      const shoe = new T.Mesh(shoeGeo, shoeMat)
      shoe.position.set(0, -0.395, 0.045)
      calf.add(shoe)
      return { legPivot, calf }
    }
    const LL = buildLeg(-1)
    const RL = buildLeg(1)

    const hit = new T.Mesh(
      new T.CylinderGeometry(0.28, 0.28, 1.72, 8),
      new T.MeshBasicMaterial({ visible: false })
    )
    hit.position.y = 0.86
    hit.userData.npcId = spec.id
    root.add(hit)
    clickTargets.push(hit)

    npcs.push({
      spec, root, procBody,
      gltfRoot: null, mixer: null, walkAction: null,
      headBone: null, rightArmBone: null, rightForearmBone: null,
      vroidRig: null,
      headPivot, torso,
      leftArm: L.armPivot, rightArm: R.armPivot, rightForearm: R.forearm,
      leftLeg: LL.legPivot, rightLeg: RL.legPivot, leftCalf: LL.calf, rightCalf: RL.calf,
      phone,
      pos: new T.Vector2(spec.waypoints[0][0], spec.waypoints[0][1]),
      yaw: 0, targetYaw: 0, headYaw: 0, headPitch: 0,
      wpIndex: 1 % spec.waypoints.length,
      state: spec.startState,
      stateTimer: 4 + Math.random() * 5,
      walkPhase: Math.random() * Math.PI * 2,
      speed: 0.72 + Math.random() * 0.24,
      greetCooldown: 0,
    })
  }

  // NPC visibility toggle (HUD button #npcHud & N key) persisted in localStorage
  const npcHud = document.getElementById('npcHud')
  const npcStateEl = document.getElementById('npcState')
  const npcKey = 'seongsu.showNpcs'
  let showNpcs = true
  try { if (localStorage.getItem(npcKey) === '0') showNpcs = false } catch { /* Storage may be blocked. */ }
  const syncNpcHud = () => {
    npcHud?.setAttribute('aria-pressed', String(showNpcs))
    if (npcStateEl) npcStateEl.textContent = showNpcs ? '👥 캐릭터 ON' : '👥 캐릭터 OFF'
  }
  const toggleNpcs = () => {
    showNpcs = !showNpcs
    syncNpcHud()
    try { localStorage.setItem(npcKey, showNpcs ? '1' : '0') } catch { /* Remember for this page only. */ }
    if (!showNpcs) {
      group.visible = false
      toast.style.opacity = '0'
      toastTimer = 0
    }
  }
  syncNpcHud()
  const onNpcHudClick = () => {
    toggleNpcs()
    canvas.focus()
  }
  npcHud?.addEventListener('click', onNpcHudClick)
  const onNpcKeyDown = (e: KeyboardEvent) => {
    const el = document.activeElement as HTMLElement | null
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) return
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !document.body.classList.contains('ready')) return
    if (e.code === 'KeyN') {
      e.preventDefault()
      toggleNpcs()
    }
  }
  window.addEventListener('keydown', onNpcKeyDown)

  // Lazy-load rigged GLB models sequentially (1 at a time) so main thread & input stay responsive
  const gltfLoader = new GLTFLoader()
  gltfLoader.setMeshoptDecoder(MeshoptDecoder)
  let glbLoadStarted = false
  const loadedNpcIds = new Set<string>()
  const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms))

  async function loadGlbManifest() {
    if (glbLoadStarted) return
    glbLoadStarted = true
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}npcs/manifest.json`)
      if (!res.ok) return
      const entries = (await res.json()) as NpcManifestEntry[]
      if (!Array.isArray(entries) || entries.length === 0) return
      for (const entry of entries) {
        if (!showNpcs) {
          glbLoadStarted = false
          return
        }
        if (loadedNpcIds.has(entry.id)) continue
        const npc = npcs.find(n => n.spec.id === entry.id)
        if (!npc) continue
        loadedNpcIds.add(entry.id)
        await new Promise<void>((resolve) => {
          gltfLoader.load(
            `${import.meta.env.BASE_URL}${entry.url}`,
          (gltf) => {
            const model = gltf.scene
            const holder = new T.Group()
            if (entry.yawOffset) model.rotation.y = entry.yawOffset
            model.traverse((obj) => {
              if ((obj as T.Mesh).isMesh) {
                const m = obj as T.Mesh
                m.castShadow = true
                m.receiveShadow = true
              }
            })

            // Relax VRoid/VRM T-pose arms once at load time (zero per-frame accumulation)
            const lUpper = model.getObjectByName('J_Bip_L_UpperArm_87')
            const rUpper = model.getObjectByName('J_Bip_R_UpperArm_106')
            const lLower = model.getObjectByName('J_Bip_L_LowerArm_86')
            const rLower = model.getObjectByName('J_Bip_R_LowerArm_105')
            if (lUpper) lUpper.rotation.x = -1.25
            if (rUpper) rUpper.rotation.x = -1.25
            if (lLower) lLower.rotation.z = 0.22
            if (rLower) rLower.rotation.z = -0.22

            // Relax business-casual.glb & female-character-2 T-pose arms once at load time (local +X rotates arm downward)
            const bcLeft = model.getObjectByName('LeftArm_013') ?? model.getObjectByName('LeftArm_31')
            const bcRight = model.getObjectByName('RightArm_039') ?? model.getObjectByName('RightArm_57')
            if (bcLeft) bcLeft.rotateX(1.30)
            if (bcRight) bcRight.rotateX(1.30)

            // Capture VRoid princess.glb leg/arm rest quaternions for drift-free walk/stop motion
            const lLeg = model.getObjectByName('J_Bip_L_UpperLeg_146')
            const rLeg = model.getObjectByName('J_Bip_R_UpperLeg_182')
            const lShin = model.getObjectByName('J_Bip_L_LowerLeg_145')
            const rShin = model.getObjectByName('J_Bip_R_LowerLeg_181')
            if (lUpper && rUpper && lLeg && rLeg && lShin && rShin) {
              npc.vroidRig = {
                lArm: lUpper, rArm: rUpper, lLeg, rLeg, lShin, rShin,
                lArmQ: lUpper.quaternion.clone(),
                rArmQ: rUpper.quaternion.clone(),
                lLegQ: lLeg.quaternion.clone(),
                rLegQ: rLeg.quaternion.clone(),
                lShinQ: lShin.quaternion.clone(),
                rShinQ: rShin.quaternion.clone(),
                walkWeight: 0,
              }
            }

            // Start animation BEFORE measuring bounds so animated Mixamo hip offsets are baked in
            const isIdleClip = entry.url.toLowerCase().includes('idle')
            if (gltf.animations.length > 0) {
              const mixer = new T.AnimationMixer(model)
              npc.mixer = mixer
              const walkClip = gltf.animations.find(a => a.name.toLowerCase().includes('walk')) ?? gltf.animations[0]
              if (walkClip) {
                const act = mixer.clipAction(walkClip)
                act.setEffectiveWeight(1)
                act.play()
                act.paused = false
                npc.walkAction = act
              }
              mixer.update(0)
            }

            // Compute exact posed world-space bounds using skinned vertex positions
            model.position.set(0, 0, 0)
            model.scale.setScalar(1)
            model.updateMatrixWorld(true)
            let minY = Infinity
            let maxY = -Infinity
            const tmpV = new T.Vector3()
            model.traverse((obj) => {
              if (!(obj as T.Mesh).isMesh) return
              const mesh = obj as T.Mesh
              const pos = mesh.geometry?.getAttribute('position')
              if (!pos || pos.count === 0) return
              const stride = Math.max(1, Math.floor(pos.count / 4000))
              const skinned = (mesh as T.SkinnedMesh).isSkinnedMesh ? (mesh as T.SkinnedMesh) : null
              if (skinned) skinned.skeleton?.update()
              for (let i = 0; i < pos.count; i += stride) {
                if (skinned && typeof skinned.getVertexPosition === 'function') {
                  skinned.getVertexPosition(i, tmpV)
                } else {
                  tmpV.fromBufferAttribute(pos, i)
                }
                tmpV.applyMatrix4(mesh.matrixWorld)
                if (tmpV.y < minY) minY = tmpV.y
                if (tmpV.y > maxY) maxY = tmpV.y
              }
            })
            if (!Number.isFinite(minY) || !Number.isFinite(maxY) || maxY - minY < 0.01) {
              const box = new T.Box3().setFromObject(model)
              minY = box.min.y
              maxY = box.max.y
            }
            const rawH = maxY - minY
            const targetH = entry.height ?? 1.66
            const scale = rawH > 0.01 ? targetH / rawH : 1
            model.scale.setScalar(scale)
            model.position.y = -minY * scale
            if (isIdleClip) {
              npc.state = 'wait'
              npc.spec.waypoints = [npc.spec.waypoints[0]]
              npc.wpIndex = 0
            }

            holder.add(model)
            npc.root.add(holder)
            npc.gltfRoot = holder
            npc.procBody.visible = false

            // Add crisp floating nameplate above head (green accent for scenario NPCs)
            const isQuestNpc = npc.spec.id === 'jisoo' || npc.spec.id === 'sohee' || npc.spec.id === 'chaewon' || npc.spec.id === 'yerin'
            const nc = document.createElement('canvas')
            nc.width = 256
            nc.height = 80
            const nctx = nc.getContext('2d')!
            nctx.clearRect(0, 0, 256, 80)
            nctx.fillStyle = isQuestNpc ? 'rgba(12, 42, 28, 0.88)' : 'rgba(18, 22, 26, 0.78)'
            nctx.strokeStyle = isQuestNpc ? 'rgba(58, 232, 136, 0.9)' : 'rgba(255, 255, 255, 0.5)'
            nctx.lineWidth = 4
            nctx.beginPath()
            nctx.roundRect(18, 12, 220, 56, 28)
            nctx.fill()
            nctx.stroke()
            nctx.fillStyle = '#ffffff'
            nctx.font = '700 32px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
            nctx.textAlign = 'center'
            nctx.textBaseline = 'middle'
            nctx.fillText(npc.spec.name, 128, 42)
            const ntex = new T.CanvasTexture(nc)
            ntex.colorSpace = T.SRGBColorSpace
            const nameSprite = new T.Sprite(new T.SpriteMaterial({
              map: ntex,
              transparent: true,
              depthWrite: false,
            }))
            nameSprite.position.set(0, targetH + 0.24, 0)
            nameSprite.scale.set(0.68, 0.21, 1)
            npc.root.add(nameSprite)

            npc.headBone = model.getObjectByName('Head') ?? model.getObjectByName('head') ?? null
            npc.rightArmBone = model.getObjectByName('RightArm') ?? null
            npc.rightForearmBone = model.getObjectByName('RightForeArm') ?? null
            resolve()
          },
          undefined,
          (err) => {
            console.warn(`[NPC] Failed to load ${entry.url}, keeping procedural fallback`, err)
            resolve()
          },
          )
        })
        await sleep(80)
      }
    } catch (err) {
      console.warn('[NPC] manifest.json unavailable, keeping procedural NPCs', err)
    }
  }

  const raycaster = new T.Raycaster()
  const ndc = new T.Vector2()
  let downX = 0, downY = 0
  const onPointerDown = (e: PointerEvent) => {
    downX = e.clientX
    downY = e.clientY
  }
  const onPointerUp = (e: PointerEvent) => {
    if (!group.visible) return
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return
    const rect = canvas.getBoundingClientRect()
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(ndc, camera)
    const hits = raycaster.intersectObjects(clickTargets, false)
    if (!hits.length) return
    const id = hits[0].object.userData.npcId as string
    const npc = npcs.find(n => n.spec.id === id)
    if (!npc) return
    npc.state = 'wave'
    npc.stateTimer = 3.2
    npc.targetYaw = Math.atan2(camera.position.x - npc.pos.x, camera.position.z - npc.pos.y)
    toast.textContent = `${npc.spec.name}: "${npc.spec.greeting}"`
    toast.style.opacity = '1'
    toastTimer = 3.2
  }
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointerup', onPointerUp)

  const dampAngle = (a: number, b: number, k: number, dt: number) => {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI
    if (diff < -Math.PI) diff += Math.PI * 2
    return a + diff * (1 - Math.exp(-k * dt))
  }

  const LOOK_RADIUS = 4.2
  const STOP_RADIUS = 3.5

  return {
    getNpcPosition(id: string) {
      const npc = npcs.find(n => n.spec.id === id)
      if (!npc) return null
      return { x: npc.pos.x, y: npc.spec.y, z: npc.pos.y }
    },
    update(
      dt: number,
      elapsed: number,
      playerPos?: { x: number; y: number; z: number },
      dialogueNpcId?: string | null,
    ) {
      if (toastTimer > 0) {
        toastTimer = Math.max(0, toastTimer - dt)
        if (toastTimer === 0) toast.style.opacity = '0'
      }
      const show = showNpcs && transit.era === 2026 && transit.age.value < 0.5
      group.visible = show
      if (!show) return
      if (!glbLoadStarted) void loadGlbManifest()

      const px = playerPos ? playerPos.x : camera.position.x
      const py = playerPos ? playerPos.y : camera.position.y - 1.6
      const pz = playerPos ? playerPos.z : camera.position.z

      const isPlayerEngaged = (npc: NpcInstance) => {
        if (npc.spec.id === dialogueNpcId) return 'dialogue' as const
        if (npc.state === 'wave') return 'dialogue' as const
        if (Math.abs(py - npc.spec.y) >= 2.2) return 'none' as const
        const d = Math.hypot(px - npc.pos.x, pz - npc.pos.y)
        if (d <= STOP_RADIUS) return 'stop' as const
        if (d <= LOOK_RADIUS) return 'look' as const
        return 'none' as const
      }

      for (let i = 0; i < npcs.length; i++) {
        const a = npcs[i]
        if (a.greetCooldown > 0) a.greetCooldown -= dt
        const aEngaged = isPlayerEngaged(a) !== 'none'
        for (let j = i + 1; j < npcs.length; j++) {
          const b = npcs[j]
          if (Math.abs(a.spec.y - b.spec.y) > 1.5) continue
          const dx = b.pos.x - a.pos.x
          const dz = b.pos.y - a.pos.y
          const d = Math.hypot(dx, dz)
          if (d > 0.001 && d < 0.92) {
            const push = (0.92 - d) * 0.5 * Math.min(1, dt * 6)
            const nx = dx / d, nz = dz / d
            a.pos.x -= nx * push; a.pos.y -= nz * push
            b.pos.x += nx * push; b.pos.y += nz * push
          }
          const bEngaged = isPlayerEngaged(b) !== 'none'
          if (d < 2.2 && a.greetCooldown <= 0 && b.greetCooldown <= 0 && !aEngaged && !bEngaged) {
            a.state = 'greet'; a.stateTimer = 2.6; a.greetCooldown = 14
            b.state = 'greet'; b.stateTimer = 2.6; b.greetCooldown = 14
            a.targetYaw = Math.atan2(dx, dz)
            b.targetYaw = Math.atan2(-dx, -dz)
          }
        }
      }

      for (const npc of npcs) {
        npc.stateTimer -= dt
        const isStaticGlb = Boolean(npc.gltfRoot && !npc.mixer && !npc.vroidRig)
        const engaged = isPlayerEngaged(npc)
        const facingPlayer = engaged !== 'none'
        const holdStill = engaged === 'dialogue' || engaged === 'stop'
        const yawToPlayer = Math.atan2(px - npc.pos.x, pz - npc.pos.y)

        if (isStaticGlb) {
          // Static East Asian GLB characters stand naturally in place and turn when approached/talking
          if (npc.state === 'wave' && npc.stateTimer <= 0) {
            npc.state = 'wait'
            npc.stateTimer = 8
          } else if (npc.state !== 'wave') {
            npc.state = 'wait'
          }
          if (facingPlayer) {
            npc.targetYaw = yawToPlayer
          }
          npc.yaw = dampAngle(npc.yaw, npc.targetYaw, facingPlayer ? 7 : 5, dt)
          npc.root.position.set(npc.pos.x, npc.spec.y, npc.pos.y)
          npc.root.rotation.y = npc.yaw
          if (npc.gltfRoot) {
            const breathe = 1 + Math.sin(elapsed * 1.8 + npc.walkPhase) * 0.006
            npc.gltfRoot.scale.set(1, breathe, 1)
            npc.gltfRoot.rotation.x = npc.state === 'wave' ? 0.05 * Math.abs(Math.sin(elapsed * 3.2)) : 0
          }
          continue
        }

        if (holdStill) {
          // Stop moving and turn smoothly toward the player when inside the stop zone or in dialogue
          npc.targetYaw = yawToPlayer
          if (npc.state === 'wave' && npc.stateTimer <= 0) {
            npc.state = 'wait'
            npc.stateTimer = 6
          }
        } else if (facingPlayer) {
          // Approaching zone: look/angle toward player and hold ready to interact
          npc.targetYaw = yawToPlayer
          if (npc.state === 'walk') {
            const [tx, tz] = npc.spec.waypoints[npc.wpIndex]
            const dx = tx - npc.pos.x
            const dz = tz - npc.pos.y
            const dist = Math.hypot(dx, dz)
            if (dist < 0.35) {
              npc.wpIndex = (npc.wpIndex + 1) % npc.spec.waypoints.length
              npc.state = 'wait'
              npc.stateTimer = 3.2 + Math.random() * 4.0
            }
          } else if (npc.stateTimer <= 0) {
            npc.state = 'wait'
            npc.stateTimer = 4
          }
        } else if (npc.state === 'walk') {
          const [tx, tz] = npc.spec.waypoints[npc.wpIndex]
          const dx = tx - npc.pos.x
          const dz = tz - npc.pos.y
          const dist = Math.hypot(dx, dz)
          if (dist < 0.35) {
            npc.wpIndex = (npc.wpIndex + 1) % npc.spec.waypoints.length
            const roll = Math.random()
            npc.state = roll < 0.36 ? 'phone' : roll < 0.65 ? 'look' : 'wait'
            npc.stateTimer = 3.2 + Math.random() * 4.0
          } else {
            const step = npc.speed * dt
            npc.pos.x += (dx / dist) * step
            npc.pos.y += (dz / dist) * step
            npc.targetYaw = Math.atan2(dx, dz)
            npc.walkPhase += dt * npc.speed * 6.2
          }
        } else if (npc.state === 'wave') {
          npc.targetYaw = yawToPlayer
          if (npc.stateTimer <= 0) {
            npc.state = 'walk'
            npc.stateTimer = 8
          }
        } else if (npc.stateTimer <= 0) {
          npc.state = 'walk'
          npc.stateTimer = 7 + Math.random() * 6
        }

        if (npc.spec.y === 0) {
          if (npc.spec.waypoints[0][0] < -6) {
            npc.pos.x = T.MathUtils.clamp(npc.pos.x, -14.2, -9.9)
          } else {
            npc.pos.x = T.MathUtils.clamp(npc.pos.x, -2.55, 2.55)
          }
        } else if (npc.spec.y === -11.2) {
          if (npc.spec.waypoints[0][0] < 0) {
            npc.pos.x = T.MathUtils.clamp(npc.pos.x, -20.2, -17.8)
            npc.pos.y = T.MathUtils.clamp(npc.pos.y, -45.0, 55.0)
          } else {
            npc.pos.x = T.MathUtils.clamp(npc.pos.x, 13.8, 16.2)
            npc.pos.y = T.MathUtils.clamp(npc.pos.y, -45.0, 60.0)
          }
        } else if (npc.spec.waypoints[0][1] > 40) {
          npc.pos.x = T.MathUtils.clamp(npc.pos.x, -17.5, 9.8)
          npc.pos.y = T.MathUtils.clamp(npc.pos.y, 69.6, 74.4)
        } else if (npc.spec.id === 'chaewon' || npc.spec.id === 'hyeri') {
          npc.pos.x = T.MathUtils.clamp(npc.pos.x, -1.8, 2.3)
          npc.pos.y = T.MathUtils.clamp(npc.pos.y, -27.2, -20.6)
        } else {
          npc.pos.x = T.MathUtils.clamp(npc.pos.x, 5.1, 7.9)
          npc.pos.y = T.MathUtils.clamp(npc.pos.y, -27.4, -20.6)
        }

        npc.yaw = dampAngle(npc.yaw, npc.targetYaw, facingPlayer ? 7.5 : 6, dt)
        npc.root.position.set(npc.pos.x, npc.spec.y, npc.pos.y)
        npc.root.rotation.y = npc.yaw

        const isWalking = npc.state === 'walk' && !facingPlayer
        const wp = npc.walkPhase
        const swing = isWalking ? Math.sin(wp) * 0.44 : 0
        const kneeL = isWalking ? Math.max(0, -Math.sin(wp)) * 0.42 : 0
        const kneeR = isWalking ? Math.max(0, Math.sin(wp)) * 0.42 : 0
        const bob = isWalking ? Math.abs(Math.sin(wp)) * 0.022 : Math.sin(elapsed * 1.9 + wp) * 0.006

        let rArmX = -swing * 0.65
        let rArmZ = -0.08
        let rForeX = isWalking ? -0.18 : -0.1
        let lArmX = swing * 0.65
        let hYaw = 0
        let hPitch = 0

        if (engaged === 'dialogue' || npc.state === 'wave') {
          if (npc.state === 'wave') {
            rArmX = -2.15
            rArmZ = -0.35 + Math.sin(elapsed * 9.5) * 0.32
            rForeX = -0.35
          }
          hPitch = -0.04
        } else if (facingPlayer) {
          hYaw = 0
          hPitch = -0.03
        } else if (npc.state === 'phone') {
          rArmX = -0.55
          rForeX = -1.05
          hPitch = 0.34
          hYaw = Math.sin(elapsed * 0.8 + wp) * 0.08
        } else if (npc.state === 'look') {
          hYaw = Math.sin(elapsed * 1.15 + wp) * 0.48
          hPitch = -0.04
        } else if (npc.state === 'greet') {
          hPitch = 0.14 * Math.abs(Math.sin(elapsed * 3.0))
          rArmX = -0.65
          rForeX = -0.55
        }

        npc.headYaw = T.MathUtils.lerp(npc.headYaw, hYaw, 6 * dt)
        npc.headPitch = T.MathUtils.lerp(npc.headPitch, hPitch, 6 * dt)

        if (npc.mixer && npc.gltfRoot) {
          if (npc.walkAction) {
            // Keep weight pinned at 1 so Mixamo models never blend back to a mismatched bind pose (floating/dropping)
            npc.walkAction.setEffectiveWeight(1)
            const isIdleClip = npc.spec.waypoints.length <= 1
            npc.walkAction.timeScale = isIdleClip
              ? 1
              : isWalking
                ? Math.max(0.75, npc.speed * 1.15)
                : 0.08
          }
          npc.mixer.update(dt)
          // Avoid mutating Mixamo bones additively (prevents quaternion drift/inversion when idle)
          // Use subtle root-level sway/nod only so every GLB character stays upright & natural.
          npc.gltfRoot.rotation.x = npc.state === 'greet' && !facingPlayer
            ? 0.08 * Math.abs(Math.sin(elapsed * 3.0))
            : npc.state === 'phone' && !facingPlayer
              ? 0.04
              : 0
          npc.gltfRoot.rotation.z = npc.state === 'wave'
            ? Math.sin(elapsed * 5.0) * 0.03
            : 0
          npc.gltfRoot.rotation.y = npc.state === 'look' && !facingPlayer
            ? Math.sin(elapsed * 1.15 + wp) * 0.22
            : 0
        } else if (npc.vroidRig && npc.gltfRoot) {
          const rig = npc.vroidRig
          rig.walkWeight = T.MathUtils.lerp(rig.walkWeight, isWalking ? 1 : 0, Math.min(1, dt * 7))
          const w = rig.walkWeight
          const legS = Math.sin(wp) * 0.36 * w
          const kneeL = Math.max(0, Math.sin(wp)) * 0.42 * w
          const kneeR = Math.max(0, -Math.sin(wp)) * 0.42 * w
          const armS = Math.sin(wp) * 0.28 * w
          const qTmp = new T.Quaternion()
          const axX = new T.Vector3(1, 0, 0)
          const axZ = new T.Vector3(0, 0, 1)
          rig.lLeg.quaternion.copy(rig.lLegQ).multiply(qTmp.setFromAxisAngle(axX, -legS))
          rig.rLeg.quaternion.copy(rig.rLegQ).multiply(qTmp.setFromAxisAngle(axX, legS))
          rig.lShin.quaternion.copy(rig.lShinQ).multiply(qTmp.setFromAxisAngle(axX, kneeL))
          rig.rShin.quaternion.copy(rig.rShinQ).multiply(qTmp.setFromAxisAngle(axX, kneeR))
          rig.lArm.quaternion.copy(rig.lArmQ).multiply(qTmp.setFromAxisAngle(axZ, -armS))
          rig.rArm.quaternion.copy(rig.rArmQ).multiply(qTmp.setFromAxisAngle(axZ, -armS))
          const vBob = isWalking ? Math.abs(Math.sin(wp)) * 0.018 * w : Math.sin(elapsed * 1.8 + wp) * 0.004
          npc.gltfRoot.position.y = vBob
          npc.gltfRoot.rotation.x = npc.state === 'greet' && !facingPlayer
            ? 0.08 * Math.abs(Math.sin(elapsed * 3.0))
            : 0
          npc.gltfRoot.rotation.y = npc.state === 'look' && !facingPlayer
            ? Math.sin(elapsed * 1.15 + wp) * 0.20
            : 0
        } else {
          npc.torso.position.y = 0.94 + bob
          npc.leftLeg.rotation.x = T.MathUtils.lerp(npc.leftLeg.rotation.x, swing, 10 * dt)
          npc.rightLeg.rotation.x = T.MathUtils.lerp(npc.rightLeg.rotation.x, -swing, 10 * dt)
          npc.leftCalf.rotation.x = T.MathUtils.lerp(npc.leftCalf.rotation.x, kneeL, 10 * dt)
          npc.rightCalf.rotation.x = T.MathUtils.lerp(npc.rightCalf.rotation.x, kneeR, 10 * dt)
          npc.phone.visible = npc.state === 'phone' && !facingPlayer
          npc.leftArm.rotation.x = T.MathUtils.lerp(npc.leftArm.rotation.x, lArmX, 8 * dt)
          npc.rightArm.rotation.x = T.MathUtils.lerp(npc.rightArm.rotation.x, rArmX, 8 * dt)
          npc.rightArm.rotation.z = T.MathUtils.lerp(npc.rightArm.rotation.z, rArmZ, 8 * dt)
          npc.rightForearm.rotation.x = T.MathUtils.lerp(npc.rightForearm.rotation.x, rForeX, 8 * dt)
          npc.headPivot.rotation.set(npc.headPitch, npc.headYaw, 0)
        }
      }
    },
    dispose() {
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointerup', onPointerUp)
      npcHud?.removeEventListener('click', onNpcHudClick)
      window.removeEventListener('keydown', onNpcKeyDown)
      toast.remove()
      group.removeFromParent()
    },
  }
}
