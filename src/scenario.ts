import * as T from 'three'
import type { PerspectiveCamera, Scene } from 'three'
import { transit } from './transit'

type NpcPosLookup = (id: string) => { x: number; y: number; z: number } | null

interface DialogueChoice {
  label: string
  reply: string
}

interface ScenarioStep {
  id: string
  floor: 3 | 2 | 1
  kind: 'interact' | 'npc' | 'item'
  npcId?: string
  title: string
  speaker?: string
  desc: string
  x: number
  y: number
  z: number
  interactIds?: string[]
  radius: number
  dialogue: string
  voice: string
  itemColor?: number
  itemEmissive?: number
  choices?: DialogueChoice[]
}

interface ScenarioDef {
  id: string
  title: string
  steps: ScenarioStep[]
}

interface RandomEventDef {
  id: string
  npcId: string
  speaker: string
  floor: 3 | 2 | 1
  x: number
  y: number
  z: number
  title: string
  prompt: string
  choices: DialogueChoice[]
}

// 5개 음성 시나리오 (scripts/voice_manifest.json 과 1:1 매칭)
const SCENARIOS: ScenarioDef[] = [
  {
    id: 'wallet',
    title: '분홍 카드지갑 찾기',
    steps: [
      {
        id: 'vending', floor: 3, kind: 'interact',
        title: '음료 한 캔 뽑기',
        desc: '3층 승강장 자판기 앞에서 [E] 키를 눌러 음료를 뽑아보세요.',
        x: 0.28, y: 0, z: 4.55,
        interactIds: ['vend-n1', 'vend-n2', 'vend-s1'],
        radius: 2.6,
        dialogue: '찰컹! 캔이 바닥에 떨어졌네요. 이제 승강장의 지수에게 가볼까요?',
        voice: 'voice/sc_vending.mp3',
      },
      {
        id: 'npc-jisoo', floor: 3, kind: 'npc', npcId: 'jisoo',
        title: '지수 만나기', speaker: '지수',
        desc: '3층 주 승강장의 지수 근처에서 [E] 키로 대화하세요.',
        x: 2.05, y: 0, z: 16.5, radius: 3.6,
        dialogue: '혹시 북쪽 끝 승강장의 소희님께 분홍색 카드지갑 못 보셨는지 여쭤봐 주실래요?',
        voice: 'voice/sc_jisoo.mp3',
        choices: [
          { label: '바로 다녀올게요!', reply: '지수: "정말 고마워요! 북쪽 끝으로 쭉 가시면 소희님이 계실 거예요."' },
          { label: '무슨 색 지갑이에요?', reply: '지수: "금색 장식이 달린 분홍색 카드지갑이에요. 꼭 부탁드려요!"' },
        ],
      },
      {
        id: 'npc-sohee', floor: 3, kind: 'npc', npcId: 'sohee',
        title: '북쪽 끝 소희에게 묻기', speaker: '소희',
        desc: '3층 북쪽 끝(z = -76)의 소희에게 가서 [E] 키로 대화하세요.',
        x: 1.95, y: 0, z: -76.0, radius: 3.8,
        dialogue: '아! 그 카드지갑, 반대편 승강장 남쪽(지우 근처)에 있던 걸 봤어요!',
        voice: 'voice/sc_sohee.mp3',
        choices: [
          { label: '반대편은 어떻게 가요?', reply: '소희: "중앙 계단으로 2층 내려갔다가 반대편 계단으로 올라가시면 돼요."' },
          { label: '알려주셔서 감사해요!', reply: '소희: "조심히 다녀오세요! 금방 찾으실 거예요."' },
        ],
      },
      {
        id: 'item-wallet', floor: 3, kind: 'item',
        title: '분홍 카드지갑 찾기',
        desc: '2층 통로를 건너 반대편 승강장(z = +44)에서 [E] 키로 주우세요.',
        x: -11.5, y: 0, z: 44.0, radius: 3.4,
        dialogue: '분실된 [분홍색 카드지갑]을 찾았습니다! 2층 대합실 채원님께 돌려드려요.',
        voice: 'voice/sc_wallet.mp3',
        itemColor: 0xf472b6, itemEmissive: 0xbe185d,
      },
      {
        id: 'npc-chaewon', floor: 2, kind: 'npc', npcId: 'chaewon',
        title: '채원에게 전달하기', speaker: '채원',
        desc: '2층 주 대합실 채원 근처에서 [E] 키로 카드지갑을 돌려주세요.',
        x: 1.2, y: -4.85, z: -25.6, radius: 3.8,
        dialogue: '정말 감사해요! 보답으로 드리는 카페 쿠폰, 1층 예린님께 전해주세요!',
        voice: 'voice/sc_chaewon.mp3',
        choices: [
          { label: '꼭 전해드릴게요', reply: '채원: "예린님은 동쪽 출구 계단 아래 1층 보도에 있어요!"' },
          { label: '찾아서 다행이에요', reply: '채원: "정말 하늘이 도왔네요. 다시 한번 감사드려요!"' },
        ],
      },
      {
        id: 'npc-yerin', floor: 1, kind: 'npc', npcId: 'yerin',
        title: '1층 예린에게 쿠폰 전달', speaker: '예린',
        desc: '동쪽 출구 계단으로 내려가 1층 보도(z = -28)의 예린에게 [E] 키로 전달하세요.',
        x: 14.6, y: -11.2, z: -28.0, radius: 4.0,
        dialogue: '와, 쿠폰 고마워요! 덕분에 오늘 성수동 산책이 완벽해졌네요!',
        voice: 'voice/sc_yerin.mp3',
        choices: [
          { label: '맛있게 드세요!', reply: '예린: "네! 오늘 하루 기분 최고네요. 다음에 또 봐요!"' },
          { label: '어디 카페 가실 거예요?', reply: '예린: "바로 옆 성수 로스터리 카페에 들를 거예요!"' },
        ],
      },
    ],
  },
  {
    id: 'coffee',
    title: '성수 커피 심부름',
    steps: [
      {
        id: 'sc2-haeun', floor: 3, kind: 'npc', npcId: 'haeun',
        title: '하은의 부탁 듣기', speaker: '하은',
        desc: '3층 주 승강장의 하은에게 [E] 키로 말을 걸어보세요.',
        x: -2.15, y: 0, z: 14.5, radius: 3.6,
        dialogue: '어머, 마침 잘 오셨어요! 서연님께 전해드릴 성수 원두 주문을 확인해주실래요?',
        voice: 'voice/sc2_haeun.mp3',
        choices: [
          { label: '네, 확인해 올게요', reply: '하은: "서연님은 북쪽 방향 승강장에 있어요. 고마워요!"' },
          { label: '어떤 원두예요?', reply: '하은: "성수 로스터리 시그니처 블렌드예요. 취향부터 여쭤봐 주세요."' },
        ],
      },
      {
        id: 'sc2-seoyeon', floor: 3, kind: 'npc', npcId: 'seoyeon',
        title: '서연에게 주문 확인', speaker: '서연',
        desc: '3층 승강장 서연(z = -24.5)에게 [E] 키로 대화하세요.',
        x: 1.95, y: 0, z: -24.5, radius: 3.6,
        dialogue: '아이스 라떼랑 고소한 원두로 부탁드려요! 2층 대합실 유진님께 받아주시면 돼요.',
        voice: 'voice/sc2_seoyeon.mp3',
        choices: [
          { label: '고소한 원두로 메모 완료!', reply: '서연: "완벽해요! 2층 개찰구 쪽 유진님께 가시면 준비돼 있을 거예요."' },
          { label: '산미 있는 원두는 어때요?', reply: '서연: "오늘은 부드럽고 고소한 맛이 더 끌리네요. 고마워요!"' },
        ],
      },
      {
        id: 'sc2-yujin', floor: 2, kind: 'npc', npcId: 'yujin',
        title: '2층 유진에게 원두 받기', speaker: '유진',
        desc: '2층 대합실의 유진에게 [E] 키로 원두 봉투를 받으세요.',
        x: 6.0, y: -4.85, z: -26.2, radius: 3.8,
        dialogue: '주문하신 원두 봉투 여기 있어요. 1층 어니언 앞 다인님께 전해주세요!',
        voice: 'voice/sc2_yujin.mp3',
        choices: [
          { label: '향 좋네요, 다녀올게요', reply: '유진: "갓 볶은 거라 향이 진하죠! 조심히 내려가세요."' },
          { label: '저도 한 잔 마시고 싶네요', reply: '유진: "1층 성수 로스터리 카페 들어가서 직접 주문해보세요!"' },
        ],
      },
      {
        id: 'sc2-dain', floor: 1, kind: 'npc', npcId: 'dain',
        title: '1층 다인에게 전달', speaker: '다인',
        desc: '1층 동쪽 보도(z = 4.0)의 다인에게 [E] 키로 전달하세요.',
        x: 15.5, y: -11.2, z: 4.0, radius: 4.0,
        dialogue: '향 진짜 좋네요! 덕분에 오늘 오후 커피 타임이 완벽해졌어요!',
        voice: 'voice/sc2_dain.mp3',
        choices: [
          { label: '좋은 커피 타임 되세요!', reply: '다인: "고마워요! 성수동 골목 천천히 둘러보세요."' },
          { label: '이 근처 디저트도 추천해주세요', reply: '다인: "바로 남쪽 성수 로스터리 소금빵이 진짜 맛있어요!"' },
        ],
      },
    ],
  },
  {
    id: 'film',
    title: '노을 필름 스팟 투어',
    steps: [
      {
        id: 'sc3-minji', floor: 3, kind: 'npc', npcId: 'minji',
        title: '민지의 부탁', speaker: '민지',
        desc: '3층 주 승강장의 민지(z = -33.5)에게 [E] 키로 대화하세요.',
        x: -2.2, y: 0, z: -33.5, radius: 3.6,
        dialogue: '노을 빛이 딱 좋아요! 반대편 승강장 세린님께 필름통 여분 있는지 물어봐 주세요.',
        voice: 'voice/sc3_minji.mp3',
        choices: [
          { label: '빛 진짜 예쁘네요, 갈게요', reply: '민지: "이 시간대 성수역 노을은 놓치기 아깝죠! 부탁드려요."' },
          { label: '어떤 필름 쓰세요?', reply: '민지: "따뜻한 색감의 400감도 컬러 필름을 주로 써요!"' },
        ],
      },
      {
        id: 'sc3-claire', floor: 3, kind: 'npc', npcId: 'claire',
        title: '세린에게 필름통 묻기', speaker: '세린',
        desc: '3층 반대편 승강장의 세린(z = -16.0)에게 [E] 키로 대화하세요.',
        x: -13.8, y: 0, z: -16.0, radius: 3.8,
        dialogue: '여분 필름통이 저기 남쪽 벤치 근처에 있을 거예요. 챙겨서 미래님께 전해줄래요?',
        voice: 'voice/sc3_claire.mp3',
        choices: [
          { label: '바로 챙겨서 갈게요', reply: '세린: "미래님은 2층 북쪽 환승 대합실에 계실 거예요!"' },
          { label: '건대 방면 뷰도 좋네요', reply: '세린: "맞아요, 여기 바람도 시원하고 사진이 정말 잘 나와요."' },
        ],
      },
      {
        id: 'sc3-film', floor: 3, kind: 'item',
        title: '여분 필름통 줍기',
        desc: '반대편 승강장(x = -10.3, z = 28.0)에서 [E] 키로 필름통을 챙기세요.',
        x: -10.3, y: 0, z: 28.0, radius: 3.4,
        dialogue: '감성 필름통을 찾았습니다! 이제 2층 북쪽 대합실의 미래님께 가보세요.',
        voice: 'voice/sc3_film.mp3',
        itemColor: 0xf59e0b, itemEmissive: 0xb45309,
      },
      {
        id: 'sc3-mirae', floor: 2, kind: 'npc', npcId: 'mirae',
        title: '미래에게 전달', speaker: '미래',
        desc: '2층 북쪽 환승 대합실 미래(z = 72.0)에게 [E] 키로 전달하세요.',
        x: -9.5, y: -4.85, z: 72.0, radius: 4.0,
        dialogue: '와, 진짜 찾아주셨네요! 오늘 성수 노을 사진은 무조건 인생샷이겠어요!',
        voice: 'voice/sc3_mirae.mp3',
        choices: [
          { label: '멋진 사진 남기세요!', reply: '미래: "고마워요! 덕분에 필름 걱정 없이 찍을 수 있겠어요."' },
          { label: '인화 잘 되길 바랄게요', reply: '미래: "네! 결과물 나오면 여기로 또 놀러 올게요!"' },
        ],
      },
    ],
  },
  {
    id: 'airpods',
    title: '잃어버린 이어폰 추적',
    steps: [
      {
        id: 'sc4-doyeon', floor: 3, kind: 'npc', npcId: 'doyeon',
        title: '도연의 고민', speaker: '도연',
        desc: '3층 남쪽 끝 승강장의 도연(z = 74.0)에게 [E] 키로 대화하세요.',
        x: 1.9, y: 0, z: 74.0, radius: 3.8,
        dialogue: '큰일 났어요! 내리다가 이어폰 케이스를 잃어버렸는데 가은님이 보셨을까요?',
        voice: 'voice/sc4_doyeon.mp3',
        choices: [
          { label: '가은님께 여쭤볼게요', reply: '도연: "바로 앞쪽(z = 52) 승강장에 가은님이 계실 거예요. 감사해요!"' },
          { label: '케이스 색이 어때요?', reply: '도연: "반짝이는 흰색 케이스예요. 꼭 찾아주세요!"' },
        ],
      },
      {
        id: 'sc4-gaeun', floor: 3, kind: 'npc', npcId: 'gaeun',
        title: '가은에게 단서 듣기', speaker: '가은',
        desc: '3층 승강장의 가은(z = 52.0)에게 [E] 키로 대화하세요.',
        x: -1.95, y: 0, z: 52.0, radius: 3.8,
        dialogue: '아까 승강장 중앙 쪽에서 흰색 케이스를 본 것 같아요! 찾아서 혜리님께 맡겨주세요.',
        voice: 'voice/sc4_gaeun.mp3',
        choices: [
          { label: '중앙으로 가볼게요!', reply: '가은: "자판기에서 북쪽으로 조금만 가면 보일 거예요!"' },
          { label: '혜리님은 어디 계세요?', reply: '가은: "2층 주 대합실 중앙에 계세요. 부탁드려요!"' },
        ],
      },
      {
        id: 'sc4-airpods', floor: 3, kind: 'item',
        title: '이어폰 케이스 찾기',
        desc: '3층 중앙 승강장(x = 2.1, z = -4.0)에서 [E] 키로 주우세요.',
        x: 2.1, y: 0, z: -4.0, radius: 3.4,
        dialogue: '흰색 이어폰 케이스를 주웠습니다! 이제 2층 대합실 혜리님께 전해주세요.',
        voice: 'voice/sc4_airpods.mp3',
        itemColor: 0xf8fafc, itemEmissive: 0x38bdf8,
      },
      {
        id: 'sc4-hyeri', floor: 2, kind: 'npc', npcId: 'hyeri',
        title: '혜리에게 맡기기', speaker: '혜리',
        desc: '2층 주 대합실 혜리(z = -23.2)에게 [E] 키로 전달하세요.',
        x: -1.25, y: -4.85, z: -23.2, radius: 3.8,
        dialogue: '고마워요! 도연님께 안전하게 전해드릴게요. 정말 다행이에요!',
        voice: 'voice/sc4_hyeri.mp3',
        choices: [
          { label: '도연님이 기뻐하시겠네요', reply: '혜리: "네! 덕분에 성수역이 더 따뜻한 곳처럼 느껴져요."' },
          { label: '조명 진짜 좋네요', reply: '혜리: "그렇죠? 여기서 사진 찍으면 완전 잘 나와요!"' },
        ],
      },
    ],
  },
  {
    id: 'popup',
    title: '연무장길 팝업 초대장',
    steps: [
      {
        id: 'sc5-jiwon', floor: 3, kind: 'npc', npcId: 'jiwon',
        title: '지원에게 초대장 받기', speaker: '지원',
        desc: '3층 주 승강장의 지원(z = 31.5)에게 [E] 키로 대화하세요.',
        x: 1.85, y: 0, z: 31.5, radius: 3.6,
        dialogue: '오늘 연무장길 팝업 초대장이 남았어요! 2층 은지님께 일정 확인 부탁드려요.',
        voice: 'voice/sc5_jiwon.mp3',
        choices: [
          { label: '어떤 팝업이에요?', reply: '지원: "로컬 향수랑 소품 브랜드들이 모인 전시형 팝업이에요!"' },
          { label: '은지님께 가볼게요', reply: '지원: "2층 동쪽 출구 쪽 은지님께 여쭤보시면 돼요."' },
        ],
      },
      {
        id: 'sc5-eunji', floor: 2, kind: 'npc', npcId: 'eunji',
        title: '2층 은지에게 일정 확인', speaker: '은지',
        desc: '2층 대합실 은지(z = -22.2)에게 [E] 키로 대화하세요.',
        x: 7.35, y: -4.85, z: -22.2, radius: 3.8,
        dialogue: '저녁 여섯 시 오픈이에요! 1층 건너편 골목 예리님께 먼저 초대장 전해주세요.',
        voice: 'voice/sc5_eunji.mp3',
        choices: [
          { label: '서쪽 보도로 갈게요', reply: '은지: "길 건너편 서쪽 보도에 예리님이 계실 거예요!"' },
          { label: '사람 많을까요?', reply: '은지: "초대장 있으시면 대기 없이 바로 입장하실 수 있어요."' },
        ],
      },
      {
        id: 'sc5-yeri', floor: 1, kind: 'npc', npcId: 'yeri',
        title: '1층 서쪽 예리에게 전달', speaker: '예리',
        desc: '1층 서쪽 보도 예리(x = -19.0, z = -14.0)에게 [E] 키로 대화하세요.',
        x: -19.0, y: -11.2, z: -14.0, radius: 4.0,
        dialogue: '센스 있네요! 마지막 초대장은 대림창고 앞 서아님께 드리면 딱 맞을 거예요.',
        voice: 'voice/sc5_yeri.mp3',
        choices: [
          { label: '6시에 봬요!', reply: '예리: "좋아요! 건너편 골목도 분위기 좋으니까 들러보세요."' },
          { label: '서아님께 바로 갈게요', reply: '예리: "대림창고 앞 동쪽 보도 남쪽에 계실 거예요!"' },
        ],
      },
      {
        id: 'sc5-seoa', floor: 1, kind: 'npc', npcId: 'seoa',
        title: '1층 동쪽 서아에게 전달', speaker: '서아',
        desc: '1층 동쪽 보도 서아(x = 14.4, z = 34.0)에게 [E] 키로 대화하세요.',
        x: 14.4, y: -11.2, z: 34.0, radius: 4.0,
        dialogue: '와, 팝업 초대장 너무 고마워요! 오늘 성수동 완전 알차게 보낼 것 같아요!',
        voice: 'voice/sc5_seoa.mp3',
        choices: [
          { label: '즐거운 구경 되세요!', reply: '서아: "감사해요! 붉은 벽돌 골목 산책도 꼭 해보세요."' },
          { label: '저도 나중에 가볼게요', reply: '서아: "오시면 인사해요! 오늘 날씨 정말 최고네요!"' },
        ],
      },
    ],
  },
]

// 일반 랜덤 이벤트 30개 (전원 29명 NPC 각각 + 1개 추가 성수 카페 수다 · 음성 없음, 다이얼로그 선택지 전용)
const RANDOM_EVENTS: RandomEventDef[] = [
  {
    id: 'rnd-jisoo', npcId: 'jisoo', speaker: '지수', floor: 3, x: 2.05, y: 0, z: 16.5,
    title: '성수역 첫인상',
    prompt: '성수역은 언제 와도 분위기가 특별한 것 같아요. 어떤 시간대가 제일 좋으세요?',
    choices: [
      { label: '노을 지는 저녁 5시', reply: '지수: "맞아요! 벽돌 건물에 노을 빛 번질 때가 최고죠."' },
      { label: '조용한 오전 시간대', reply: '지수: "햇살 맑고 한적해서 산책하기 정말 좋더라고요."' },
    ],
  },
  {
    id: 'rnd-haeun', npcId: 'haeun', speaker: '하은', floor: 3, x: -2.15, y: 0, z: 14.5,
    title: '카페 지도 공유',
    prompt: '요즘 연무장길에 새로 생긴 카페가 너무 많더라고요! 주로 어떻게 고르세요?',
    choices: [
      { label: '지나다가 향 좋은 곳으로!', reply: '하은: "오, 감성파시네요! 로스터리 골목에선 실패 없죠."' },
      { label: '리뷰랑 사진 미리 검색', reply: '하은: "저도요! 웨이팅 적은 시간대 노리는 게 꿀팁이에요."' },
    ],
  },
  {
    id: 'rnd-seoyeon', npcId: 'seoyeon', speaker: '서연', floor: 3, x: 1.95, y: 0, z: -24.5,
    title: '열차 기다리기',
    prompt: '다음 열차 올 때까지 잠깐 남았네요. 기다릴 때 보통 뭐 하세요?',
    choices: [
      { label: '음악 들으며 멍 때리기', reply: '서연: "바쁜 하루에 잠깐 숨 돌리는 최고의 시간이죠."' },
      { label: '주변 풍경 구경하기', reply: '서연: "성수역은 고가라서 창밖 뷰가 탁 트여 좋아요!"' },
    ],
  },
  {
    id: 'rnd-minji', npcId: 'minji', speaker: '민지', floor: 3, x: -2.2, y: 0, z: -33.5,
    title: '사진 구도 토크',
    prompt: '여기 승강장에서 찍으면 레트로한 느낌 잘 나오지 않나요?',
    choices: [
      { label: '열차 들어올 때가 짱!', reply: '민지: "초록색 2호선 들어오는 순간 셔터 누르면 완벽해요!"' },
      { label: '건너편 건물 배경으로', reply: '민지: "맞아요, 성수동 특유의 붉은 벽돌이 색감을 살려줘요."' },
    ],
  },
  {
    id: 'rnd-chaewon', npcId: 'chaewon', speaker: '채원', floor: 2, x: 1.2, y: -4.85, z: -25.6,
    title: '개찰구 꿀팁',
    prompt: '성수역 개찰구 출구가 헷갈릴 때 많죠! 어디로 나가실 예정이에요?',
    choices: [
      { label: '연무장길 쪽 3·4번 출구', reply: '채원: "카페랑 소품샵 가실 거면 3·4번 출구가 제일 가까워요!"' },
      { label: '서울숲 쪽 1·2번 출구', reply: '채원: "산책하시기 좋겠네요! 나무 그늘도 시원해요."' },
    ],
  },
  {
    id: 'rnd-yujin', npcId: 'yujin', speaker: '유진', floor: 2, x: 6.0, y: -4.85, z: -26.2,
    title: '주말 약속 토크',
    prompt: '연무장길 쪽으로 나가시면 주말엔 사람 진짜 많죠?',
    choices: [
      { label: '그래도 활기차서 좋아요', reply: '유진: "맞아요, 성수동만의 에너지가 느껴지잖아요!"' },
      { label: '안쪽 골목이 더 좋아요', reply: '유진: "센스 있으시네요! 조용한 숨은 카페가 많아요."' },
    ],
  },
  {
    id: 'rnd-seoa', npcId: 'seoa', speaker: '서아', floor: 1, x: 14.4, y: -11.2, z: 34.0,
    title: '붉은 벽돌 골목',
    prompt: '대림창고 앞 붉은 벽돌 벽, 그냥 지나치기 아깝지 않나요?',
    choices: [
      { label: '오늘 날씨랑 찰떡이에요', reply: '서아: "햇빛이 따뜻하게 반사돼서 걷기만 해도 기분 좋죠!"' },
      { label: '잠깐 사진 한 장 찍을게요', reply: '서아: "좋아요! 배경이 예뻐서 어떻게 찍어도 잘 나와요."' },
    ],
  },
  {
    id: 'rnd-dain', npcId: 'dain', speaker: '다인', floor: 1, x: 15.5, y: -11.2, z: 4.0,
    title: '원두 취향',
    prompt: '커피 마실 때 산미 있는 원두랑 고소한 원두 중 어느 쪽이 좋으세요?',
    choices: [
      { label: '고소하고 묵직한 맛', reply: 'dain: "라떼랑 찰떡이죠! 저도 고소한 원두가 제일 좋아요."' },
      { label: '화사한 산미 있는 맛', reply: 'dain: "아이스 드립으로 마시면 향이 정말 끝내주죠!"' },
    ].map(c => ({ label: c.label, reply: c.reply.replace('dain:', '다인:') })),
  },
  {
    id: 'rnd-jiwon', npcId: 'jiwon', speaker: '지원', floor: 3, x: 1.85, y: 0, z: 31.5,
    title: '성수 트렌드',
    prompt: '요즘 성수동에서 제일 핫한 아이템 뭐라고 생각하세요?',
    choices: [
      { label: '로컬 향수 & 인센스', reply: '지원: "맞아요, 골목마다 향기가 달라서 구경하는 재미가 있죠!"' },
      { label: '소금빵 & 디저트', reply: '지원: "빵지순례 필수 코스죠! 줄 설 가치가 있어요."' },
    ],
  },
  {
    id: 'rnd-sumin', npcId: 'sumin', speaker: '수민', floor: 3, x: -2.05, y: 0, z: -14.5,
    title: '오운완 토크',
    prompt: '방금 운동 끝났는데 집까지 걸어갈까요, 아니면 바로 카페 갈까요?',
    choices: [
      { label: '무조건 아이스 아메리카노!', reply: '수민: "역시 제 마음을 아시네요! 보상도 중요하죠."' },
      { label: '서울숲까지 산책 추천', reply: '수민: "바람도 시원하니까 마무리 유산소로 딱이겠어요."' },
    ],
  },
  {
    id: 'rnd-sohee', npcId: 'sohee', speaker: '소희', floor: 3, x: 1.95, y: 0, z: -76.0,
    title: '북쪽 승강장 여유',
    prompt: '여기 북쪽 끝 승강장은 중앙보다 훨씬 한적해서 좋죠?',
    choices: [
      { label: '조용해서 딱 좋아요', reply: '소희: "저도 항상 이쪽 칸으로 타요. 여유가 있거든요."' },
      { label: '생각 정리하기 좋네요', reply: '소희: "잠시 쉬었다 가기 딱 좋은 숨은 자리죠."' },
    ],
  },
  {
    id: 'rnd-yuna', npcId: 'yuna', speaker: '유나', floor: 3, x: -2.05, y: 0, z: -60.0,
    title: '영수증 주워주기',
    prompt: '어? 방금 제 가방에서 카페 영수증이 떨어졌는데, 쿠폰 도장 찍혀 있던가요?',
    choices: [
      { label: '네, 9개나 찍혀 있어요!', reply: '유나: "헉, 한 잔만 더 마시면 무료네요! 진짜 감사해요!"' },
      { label: '여기 살짝 구겨졌네요', reply: '유나: "괜찮아요, 스탬프만 보이면 돼요. 고마워요!"' },
    ],
  },
  {
    id: 'rnd-areum', npcId: 'areum', speaker: '아름', floor: 3, x: 2.05, y: 0, z: -18.0,
    title: '환승 꿀팁 퀴즈',
    prompt: '혹시 2호선 순환선 말고 성수지선 탈 때 어느 쪽이 더 가까운지 아세요?',
    choices: [
      { label: '건대입구 반대편 방향!', reply: '아름: "정답이에요! 역시 성수역 자주 오시는군요."' },
      { label: '사실 매번 헷갈려요', reply: '아름: "저도 그래요! 바닥 안내선 따라가면 제일 편하더라고요."' },
      { label: '그냥 앱 켜서 볼게요', reply: '아름: "그게 제일 정확하긴 하죠! 안전하게 이동하세요."' },
    ],
  },
  {
    id: 'rnd-hannah', npcId: 'hannah', speaker: '한나', floor: 3, x: -2.0, y: 0, z: 2.0,
    title: '저녁 메뉴 밸런스',
    prompt: '오늘 퇴근길 저녁 메뉴 고민 중인데, 성수동에서 뭐가 더 끌리세요?',
    choices: [
      { label: '뜨끈한 감자탕', reply: '한나: "크~ 역시 성수동 클래식이죠! 오늘 그걸로 정했어요."' },
      { label: '감성 파스타 & 와인', reply: '한나: "연무장길 안쪽 골목에 분위기 좋은 곳 많잖아요!"' },
      { label: '가벼운 샐러드 볼', reply: '한나: "건강 챙기시는군요! 저도 내일부터 도전해볼게요."' },
    ],
  },
  {
    id: 'rnd-gaeun', npcId: 'gaeun', speaker: '가은', floor: 3, x: -1.95, y: 0, z: 52.0,
    title: '디저트 추천',
    prompt: '오늘 달달한 거 당기는데 케이크랑 소금빵 중 뭐가 좋을까요?',
    choices: [
      { label: '버터향 가득 소금빵!', reply: '가은: "바삭하고 짭짤한 그 맛, 못 참죠!"' },
      { label: '부드러운 딸기 케이크', reply: '가은: "기분 전환엔 역시 상큼한 케이크가 최고예요."' },
    ],
  },
  {
    id: 'rnd-doyeon', npcId: 'doyeon', speaker: '도연', floor: 3, x: 1.9, y: 0, z: 74.0,
    title: '끝에서 끝 산책',
    prompt: '남쪽 끝까지 걸어오시느라 수고 많으셨어요! 걷는 거 좋아하세요?',
    choices: [
      { label: '산책 좋아해요!', reply: '도연: "저도 하루 만 보 채우려고 일부러 걸어 다녀요!"' },
      { label: '풍경 보느라 금방 왔어요', reply: '도연: "성수역은 구경할 게 많아서 시간이 훌쩍 가죠."' },
    ],
  },
  {
    id: 'rnd-seohyun', npcId: 'seohyun', speaker: '서현', floor: 3, x: -10.2, y: 0, z: -52.0,
    title: '건대 방면 수다',
    prompt: '건대입구 쪽으로 가는 길인데, 이 시간대면 사람이 좀 덜하죠?',
    choices: [
      { label: '지금이 딱 한적해요', reply: '서현: "다행이네요! 창가 자리 앉아서 갈 수 있겠어요."' },
      { label: '곧 붐빌 시간이에요', reply: '서현: "그럼 이번 열차 꼭 타야겠네요. 알려주셔서 감사해요!"' },
    ],
  },
  {
    id: 'rnd-claire', npcId: 'claire', speaker: '세린', floor: 3, x: -13.8, y: 0, z: -16.0,
    title: '반대편 승강장 뷰',
    prompt: '반대편 승강장은 햇빛도 좋고 시야가 탁 트여 있지 않아요?',
    choices: [
      { label: '성수동 골목이 다 보이네요', reply: '세린: "고가역이라서 마치 전망대 같은 느낌이에요!"' },
      { label: '기분까지 상쾌해져요', reply: '세린: "맞아요, 답답할 때 잠깐 서 있기만 해도 좋더라고요."' },
    ],
  },
  {
    id: 'rnd-yeseo', npcId: 'yeseo', speaker: '예서', floor: 3, x: -10.3, y: 0, z: 18.0,
    title: '햇빛 맛집',
    prompt: '여기 반대편 승강장 햇빛 들어오는 각도 진짜 예쁘지 않아요?',
    choices: [
      { label: '노을 질 때가 최고예요', reply: '예서: "맞아요! 벽돌 건물 위로 주황빛 번질 때가 예술이에요."' },
      { label: '아침 햇살도 좋아요', reply: '예서: "이른 아침엔 조용하고 맑아서 또 다른 매력이 있죠."' },
    ],
  },
  {
    id: 'rnd-jiwoo', npcId: 'jiwoo', speaker: '지우', floor: 3, x: -13.7, y: 0, z: 54.0,
    title: '플레이리스트 추천',
    prompt: '성수역에서 열차 기다릴 때 들으면 딱 좋은 노래 스타일 뭐라고 생각하세요?',
    choices: [
      { label: '잔잔한 시티팝', reply: '지우: "완전 찰떡이네요! 노을이랑 분위기 너무 잘 어울려요."' },
      { label: '경쾌한 인디 밴드', reply: '지우: "발걸음이 가벼워지죠! 추천해주신 느낌으로 틀어볼게요."' },
      { label: '재즈 피아노', reply: '지우: "카페 온 기분 들겠어요. 센스 좋으시네요!"' },
    ],
  },
  {
    id: 'rnd-hyeri', npcId: 'hyeri', speaker: '혜리', floor: 2, x: -1.25, y: -4.85, z: -23.2,
    title: '대합실 조명',
    prompt: '2층 대합실 조명 은근히 부드러워서 사진 잘 나오지 않아요?',
    choices: [
      { label: '완전 포토존이네요!', reply: '혜리: "그죠! 저도 지나가다 꼭 한 장 찍게 돼요."' },
      { label: '눈이 편안해서 좋아요', reply: '혜리: "맞아요, 차분하고 따뜻한 분위기라 좋아요."' },
    ],
  },
  {
    id: 'rnd-eunji', npcId: 'eunji', speaker: '은지', floor: 2, x: 7.35, y: -4.85, z: -22.2,
    title: '팝업 구경 팁',
    prompt: '성수동 팝업스토어 돌아다닐 때 제일 좋은 동선이 있을까요?',
    choices: [
      { label: '오픈 직후 오전에 방문', reply: '은지: "맞아요! 기다림도 적고 사진 찍기 훨씬 편해요."' },
      { label: '골목마다 발길 닿는 대로', reply: '은지: "예상 못한 숨은 브랜드 발견하는 재미가 있죠!"' },
    ],
  },
  {
    id: 'rnd-mirae', npcId: 'mirae', speaker: '미래', floor: 2, x: -9.5, y: -4.85, z: 72.0,
    title: '후드티 산책',
    prompt: '가볍게 후드 입고 밤바람 쐬러 나오기 딱 좋은 날씨죠?',
    choices: [
      { label: '걷기 최고 날씨예요', reply: '미래: "선선한 바람 덕분에 발걸음이 가벼워요!"' },
      { label: '따뜻한 라떼 한 잔 땡기네요', reply: '미래: "1층 성수 로스터리에서 라떼 한 잔 테이크아웃 해보세요!"' },
    ],
  },
  {
    id: 'rnd-sujin', npcId: 'sujin', speaker: '수진', floor: 2, x: 2.8, y: -4.85, z: 72.4,
    title: '숨은 휴식 스팟',
    prompt: '북쪽 출구 쪽은 사람도 적고 정말 조용하죠? 잠깐 쉬어가기 좋은 곳이에요.',
    choices: [
      { label: '저도 여기 좋아해요', reply: '수진: "아는 사람만 아는 힐링 스팟이죠! 편히 쉬다 가세요."' },
      { label: '처음 와봤는데 좋네요', reply: '수진: "발견하셨네요! 복잡한 날엔 이쪽으로 나오면 딱이에요."' },
    ],
  },
  {
    id: 'rnd-yerin', npcId: 'yerin', speaker: '예린', floor: 1, x: 14.6, y: -11.2, z: -28.0,
    title: '스케이트보드 라이프',
    prompt: '성수동 평지 구간이 많아서 크루징하기 진짜 좋더라고요!',
    choices: [
      { label: '멋지시네요, 조심하세요!', reply: '예린: "고마워요! 사람 많은 곳에선 꼭 들고 걸어요."' },
      { label: '저도 배워보고 싶네요', reply: '예린: "서울숲 공터에서 연습하면 금방 익숙해질 거예요!"' },
    ],
  },
  {
    id: 'rnd-yeri', npcId: 'yeri', speaker: '예리', floor: 1, x: -19.0, y: -11.2, z: -14.0,
    title: '서쪽 골목 추천',
    prompt: '건너편 서쪽 골목은 동쪽보다 좀 더 차분해서 단골 카페가 많아요.',
    choices: [
      { label: '숨은 맛집 궁금해요!', reply: '예리: "작은 핸드드립 바들이 진짜 실력파들이에요."' },
      { label: '조용한 분위기 좋아해요', reply: '예리: "책 한 권 챙겨 오시면 완벽한 오후가 될 거예요."' },
    ],
  },
  {
    id: 'rnd-hayoung', npcId: 'hayoung', speaker: '하영', floor: 1, x: 15.6, y: -11.2, z: 5.2,
    title: '성수 카페 취향',
    prompt: '성수동 카페 투어 하실 때 제일 먼저 보는 게 뭐예요?',
    choices: [
      { label: '원두와 커피 맛', reply: '하영: "진짜 커피 마니아시네요! 연무장길 로스터리들 다 훌륭해요."' },
      { label: '공간과 인테리어', reply: '하영: "창고 개조한 공간들이 성수동만의 매력이죠!"' },
      { label: '시그니처 디저트', reply: '하영: "달달한 거 하나 있으면 하루 피로가 싹 풀리죠."' },
    ],
  },
  {
    id: 'rnd-nari', npcId: 'nari', speaker: '나리', floor: 1, x: 14.5, y: -11.2, z: 1.4,
    title: '서울숲 산책 코스',
    prompt: '여기서 서울숲까지 걸어가 보신 적 있어요? 오늘 바람이 딱 좋아요.',
    choices: [
      { label: '천천히 걸으면 금방이에요', reply: '나리: "맞아요, 골목 구경하면서 가면 10분도 안 걸리더라고요!"' },
      { label: '오늘 한번 가볼게요', reply: '나리: "사슴 있는 쪽까지 쭉 돌아보시는 거 추천드려요!"' },
    ],
  },
  {
    id: 'rnd-bora', npcId: 'bora', speaker: '보라', floor: 1, x: 15.5, y: -11.2, z: -2.5,
    title: '야경 산책 토크',
    prompt: '해 지고 나서 켜지는 골목 조명들, 낮이랑 또 다른 느낌이지 않나요?',
    choices: [
      { label: '밤거리가 더 감성적이에요', reply: '보라: "저도요! 조용한 음악 틀고 걷기 딱 좋은 거리예요."' },
      { label: '낮에도 활기차서 좋아요', reply: '보라: "낮엔 활기차고 밤엔 차분해서 하루 종일 매력 있죠."' },
    ],
  },
  {
    id: 'rnd-cafe-chat', npcId: 'dain', speaker: '다인', floor: 1, x: 16.5, y: -11.2, z: 19.0,
    title: '성수 로스터리 신메뉴',
    prompt: '바로 옆 성수 로스터리 카페 들어가 보셨어요? 직접 주문해서 마실 수 있어요!',
    choices: [
      { label: '바닐라 라떼 마셔볼래요', reply: '다인: "달콤하고 고소해서 진짜 인기 많아요. 안에서 [E]로 주문해보세요!"' },
      { label: '소금빵 세트 궁금해요', reply: '다인: "방금 구워 나온 소금빵이랑 커피 조합, 강추예요!"' },
    ],
  },
]

function getFloor(y: number): 3 | 2 | 1 {
  if (y > -2.6) return 3
  if (y > -8.2) return 2
  return 1
}

export function createScenarioSystem(camera: PerspectiveCamera, scene: Scene) {
  let scenarioIndex = 0
  let stepIndex = 0
  let completed = false
  let visible = true
  let msgTimer = 0
  let pulse = 0
  let muted = false
  let activeAudio: HTMLAudioElement | null = null
  let dialogueNpcId: string | null = null
  let liveTarget = { x: SCENARIOS[0].steps[0].x, y: SCENARIOS[0].steps[0].y, z: SCENARIOS[0].steps[0].z }

  let promptTarget:
    | { kind: 'scenario'; step: ScenarioStep }
    | { kind: 'random'; event: RandomEventDef }
    | null = null
  let choicesOpen = false
  let openMode: 'scenario' | 'random' | null = null
  let pendingChoices: DialogueChoice[] = []
  let activeRandomNpcId: string | null = null
  let activeScenarioStepToAdvance = false
  const usedRandomIds = new Set<string>()
  let lastRandomPos: { x: number; y: number; z: number; floor: 3 | 2 | 1 } | null = null

  const currentScenario = () => SCENARIOS[scenarioIndex]
  const currentStep = () => currentScenario().steps[stepIndex]

  const playVoice = (relPath: string) => {
    if (muted) return
    try {
      if (activeAudio) {
        activeAudio.pause()
        activeAudio = null
      }
      const audio = new Audio(`${import.meta.env.BASE_URL}${relPath}`)
      audio.volume = 0.9
      activeAudio = audio
      void audio.play().catch(() => { /* Autoplay or missing file */ })
    } catch {
      // Ignore audio errors
    }
  }

  const onMute = (e: Event) => {
    muted = Boolean((e as CustomEvent<boolean>).detail)
    if (muted && activeAudio) {
      activeAudio.pause()
      activeAudio = null
    }
  }
  window.addEventListener('seongsu-mute', onMute)

  const beacon = new T.Group()
  beacon.name = 'scenario-beacon'
  const ringGeo = new T.RingGeometry(0.42, 0.58, 32)
  const ringMat = new T.MeshBasicMaterial({
    color: 0x22d878, side: T.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false,
  })
  const ring = new T.Mesh(ringGeo, ringMat)
  ring.rotation.x = -Math.PI * 0.5
  ring.position.y = 0.04
  beacon.add(ring)

  const pillarGeo = new T.CylinderGeometry(0.08, 0.36, 2.2, 16, 1, true)
  const pillarMat = new T.MeshBasicMaterial({
    color: 0x22d878, side: T.DoubleSide, transparent: true, opacity: 0.16, depthWrite: false,
  })
  const pillar = new T.Mesh(pillarGeo, pillarMat)
  pillar.position.y = 1.15
  beacon.add(pillar)
  scene.add(beacon)

  const itemMesh = new T.Group()
  itemMesh.name = 'scenario-item'
  const itemBodyMat = new T.MeshStandardMaterial({
    color: 0xf472b6, roughness: 0.38, metalness: 0.1, emissive: 0xbe185d, emissiveIntensity: 0.35,
  })
  const wBody = new T.Mesh(new T.BoxGeometry(0.24, 0.05, 0.16), itemBodyMat)
  itemMesh.add(wBody)
  const wClasp = new T.Mesh(
    new T.BoxGeometry(0.05, 0.058, 0.05),
    new T.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 }),
  )
  wClasp.position.set(0, 0.005, 0.065)
  itemMesh.add(wClasp)
  itemMesh.visible = false
  scene.add(itemMesh)

  const panel = document.createElement('div')
  panel.id = 'scenarioPanel'
  panel.style.cssText = [
    'position:fixed', 'left:14px', 'top:62px', 'z-index:24',
    'width:264px', 'max-width:calc(100vw - 28px)',
    'padding:10px 12px', 'border-radius:12px',
    'background:rgba(14,18,20,0.86)', 'color:#f2f7f4',
    'border:1px solid rgba(72,226,140,0.4)',
    'font:500 12px/1.4 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'backdrop-filter:blur(8px)', 'box-shadow:0 8px 24px rgba(0,0,0,.35)',
    'pointer-events:auto', 'user-select:none',
  ].join(';')
  panel.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:5px;">
      <span id="scBadge" style="font-weight:800;font-size:11px;color:#3ae888;letter-spacing:.02em;">시나리오 1/5</span>
      <div style="display:flex;gap:3px;">
        <button id="scPrev" type="button" title="이전 시나리오" style="background:rgba(255,255,255,0.1);border:0;color:#d6e2db;border-radius:5px;padding:2px 6px;font-size:10px;cursor:pointer;">‹</button>
        <button id="scNext" type="button" title="다음 시나리오" style="background:rgba(255,255,255,0.1);border:0;color:#d6e2db;border-radius:5px;padding:2px 6px;font-size:10px;cursor:pointer;">›</button>
        <button id="scRandom" type="button" title="랜덤 대화 찾기 (30개)" style="background:rgba(245,158,11,0.22);border:1px solid rgba(251,191,36,0.45);color:#fde68a;border-radius:5px;padding:2px 6px;font-size:10px;cursor:pointer;">랜덤</button>
        <button id="scHide" type="button" style="background:rgba(255,255,255,0.1);border:0;color:#d6e2db;border-radius:5px;padding:2px 6px;font-size:10px;cursor:pointer;">G</button>
      </div>
    </div>
    <div id="scName" style="font-weight:700;font-size:10.5px;color:#9debc0;margin-bottom:2px;"></div>
    <div id="scTitle" style="font-weight:700;font-size:13px;color:#ffffff;margin-bottom:2px;"></div>
    <div id="scDesc" style="color:#c8d6ce;font-size:11.5px;"></div>
    <div id="scDist" style="margin-top:5px;font-weight:700;font-size:11px;color:#7df2b0;"></div>
  `
  document.body.appendChild(panel)

  const dlg = document.createElement('div')
  dlg.id = 'scenarioDialogue'
  dlg.style.cssText = [
    'position:fixed', 'left:50%', 'bottom:118px', 'transform:translateX(-50%)',
    'z-index:28', 'pointer-events:none', 'opacity:0', 'transition:opacity .2s ease',
    'width:min(540px,92vw)', 'padding:13px 16px', 'border-radius:14px',
    'background:rgba(14,20,19,0.95)', 'color:#fffdf6',
    'border:1px solid rgba(90,235,155,0.52)',
    'font:600 13.5px/1.45 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'backdrop-filter:blur(10px)', 'box-shadow:0 12px 32px rgba(0,0,0,.5)',
  ].join(';')
  document.body.appendChild(dlg)

  const promptEl = document.createElement('div')
  promptEl.id = 'scenarioPrompt'
  promptEl.style.cssText = [
    'position:fixed', 'left:50%', 'bottom:72px', 'transform:translateX(-50%)',
    'z-index:26', 'pointer-events:none', 'opacity:0', 'transition:opacity .15s ease',
    'padding:8px 16px', 'border-radius:999px',
    'background:rgba(18,52,36,0.92)', 'color:#e9fff2',
    'border:1px solid rgba(72,226,140,0.65)',
    'font:700 13px/1.3 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
    'white-space:nowrap', 'box-shadow:0 6px 18px rgba(0,0,0,.35)',
  ].join(';')
  document.body.appendChild(promptEl)

  const mapWrap = document.createElement('div')
  mapWrap.id = 'minimapWrap'
  mapWrap.style.cssText = [
    'position:fixed', 'right:14px', 'bottom:14px', 'z-index:24',
    'width:152px', 'padding:6px', 'border-radius:12px',
    'background:rgba(14,18,20,0.84)',
    'border:1px solid rgba(255,255,255,0.2)',
    'backdrop-filter:blur(8px)', 'box-shadow:0 8px 24px rgba(0,0,0,.38)',
    'pointer-events:none', 'user-select:none',
  ].join(';')
  mapWrap.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;padding:0 2px;font:700 10.5px/1 'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#dbe7e0;">
      <span id="mmFloor">3F 승강장</span>
      <span style="color:#3ae888;">● 목표</span>
    </div>
    <canvas id="mmCanvas" width="140" height="140" style="display:block;border-radius:8px;background:#101618;"></canvas>
  `
  document.body.appendChild(mapWrap)

  const badgeEl = panel.querySelector('#scBadge') as HTMLSpanElement
  const nameEl = panel.querySelector('#scName') as HTMLDivElement
  const titleEl = panel.querySelector('#scTitle') as HTMLDivElement
  const descEl = panel.querySelector('#scDesc') as HTMLDivElement
  const distEl = panel.querySelector('#scDist') as HTMLDivElement
  const prevBtn = panel.querySelector('#scPrev') as HTMLButtonElement
  const nextBtn = panel.querySelector('#scNext') as HTMLButtonElement
  const randomBtn = panel.querySelector('#scRandom') as HTMLButtonElement
  const hideBtn = panel.querySelector('#scHide') as HTMLButtonElement
  const mmFloor = mapWrap.querySelector('#mmFloor') as HTMLSpanElement
  const mmCanvas = mapWrap.querySelector('#mmCanvas') as HTMLCanvasElement
  const ctx = mmCanvas.getContext('2d')!

  const clearDialogue = () => {
    dlg.style.opacity = '0'
    dlg.style.pointerEvents = 'none'
    choicesOpen = false
    openMode = null
    pendingChoices = []
    activeRandomNpcId = null
    activeScenarioStepToAdvance = false
    dialogueNpcId = null
    msgTimer = 0
  }

  const showToastDialogue = (text: string, mode: 'scenario' | 'random', voicePath?: string) => {
    const tag = mode === 'scenario' ? '시나리오' : '랜덤 대화'
    const tagColor = mode === 'scenario' ? '#3ae888' : '#fbbf24'
    dlg.style.borderColor = mode === 'scenario' ? 'rgba(90,235,155,0.52)' : 'rgba(251,191,36,0.55)'
    dlg.innerHTML = `
      <div style="font-size:11px;font-weight:800;color:${tagColor};margin-bottom:4px;">${tag}</div>
      <div style="text-align:left;">${text}</div>
    `
    dlg.style.opacity = '1'
    dlg.style.pointerEvents = 'none'
    choicesOpen = false
    openMode = null
    pendingChoices = []
    msgTimer = 5.4
    if (voicePath) playVoice(voicePath)
  }

  const pickChoice = (idx: number) => {
    if (!choicesOpen || idx < 0 || idx >= pendingChoices.length) return
    const chosen = pendingChoices[idx]
    const wasScenario = openMode === 'scenario'
    const shouldAdvance = activeScenarioStepToAdvance
    showToastDialogue(chosen.reply, wasScenario ? 'scenario' : 'random')
    activeScenarioStepToAdvance = false
    activeRandomNpcId = null
    if (wasScenario && shouldAdvance) {
      if (stepIndex + 1 >= currentScenario().steps.length) {
        completed = true
      } else {
        stepIndex++
      }
      syncCard()
    }
  }

  const showChoiceDialogue = (
    speaker: string,
    text: string,
    choices: DialogueChoice[],
    mode: 'scenario' | 'random',
    npcId: string,
    voicePath?: string,
    advanceOnPick = false,
  ) => {
    openMode = mode
    choicesOpen = true
    pendingChoices = choices
    dialogueNpcId = npcId
    activeRandomNpcId = mode === 'random' ? npcId : null
    activeScenarioStepToAdvance = advanceOnPick
    msgTimer = 0

    const tag = mode === 'scenario' ? `시나리오 · ${speaker}` : `랜덤 대화 · ${speaker}`
    const tagColor = mode === 'scenario' ? '#3ae888' : '#fbbf24'
    const btnBg = mode === 'scenario' ? 'rgba(34,216,120,0.14)' : 'rgba(245,158,11,0.14)'
    const btnBorder = mode === 'scenario' ? 'rgba(72,226,140,0.45)' : 'rgba(251,191,36,0.45)'
    dlg.style.borderColor = mode === 'scenario' ? 'rgba(90,235,155,0.58)' : 'rgba(251,191,36,0.58)'
    dlg.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
        <span style="font-size:11px;font-weight:800;color:${tagColor};">${tag}</span>
        <span style="font-size:10.5px;color:#9cb0a5;">번호키 1-${choices.length} 또는 클릭</span>
      </div>
      <div style="text-align:left;margin-bottom:9px;">"${text}"</div>
      <div id="scChoiceList" style="display:flex;flex-direction:column;gap:5px;"></div>
    `
    const list = dlg.querySelector('#scChoiceList') as HTMLDivElement
    choices.forEach((c, i) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = `${i + 1}. ${c.label}`
      b.style.cssText = [
        'width:100%', 'text-align:left', 'padding:7px 10px', 'border-radius:8px',
        `background:${btnBg}`, `border:1px solid ${btnBorder}`,
        'color:#f4fff8', 'cursor:pointer',
        'font:600 12.5px/1.3 "Apple SD Gothic Neo","Malgun Gothic",sans-serif',
      ].join(';')
      b.addEventListener('click', () => pickChoice(i))
      list.appendChild(b)
    })

    dlg.style.opacity = '1'
    dlg.style.pointerEvents = 'auto'
    promptEl.style.opacity = '0'
    if (voicePath) playVoice(voicePath)
  }

  const syncCard = () => {
    const sc = currentScenario()
    nameEl.textContent = sc.title
    if (completed) {
      badgeEl.textContent = `완료 🎉 (${scenarioIndex + 1}/${SCENARIOS.length})`
      titleEl.textContent = '시나리오 완주!'
      descEl.textContent = '[›] 버튼으로 다음 시나리오를 즐겨보세요.'
      distEl.textContent = '주변 캐릭터에게 [E]로 30개 랜덤 대화 가능!'
      beacon.visible = false
      itemMesh.visible = false
      promptEl.style.opacity = '0'
      return
    }
    const s = currentStep()
    liveTarget = { x: s.x, y: s.y, z: s.z }
    badgeEl.textContent = `시나리오 ${scenarioIndex + 1}/${SCENARIOS.length} · ${stepIndex + 1}/${sc.steps.length}`
    titleEl.textContent = s.title
    descEl.textContent = s.desc
    beacon.visible = visible
    beacon.position.set(s.x, s.y, s.z)
    itemMesh.visible = visible && s.kind === 'item'
    if (itemMesh.visible) {
      itemBodyMat.color.setHex(s.itemColor ?? 0xf472b6)
      itemBodyMat.emissive.setHex(s.itemEmissive ?? 0xbe185d)
      itemMesh.position.set(s.x, s.y + 0.52, s.z)
    }
  }

  const selectScenario = (nextIdx: number) => {
    scenarioIndex = (nextIdx + SCENARIOS.length) % SCENARIOS.length
    stepIndex = 0
    completed = false
    lastRandomPos = null
    if (activeAudio) {
      activeAudio.pause()
      activeAudio = null
    }
    clearDialogue()
    syncCard()
  }

  const highlightRandomEvent = () => {
    const pool = RANDOM_EVENTS.filter(ev => !usedRandomIds.has(ev.id))
    const list = pool.length > 0 ? pool : RANDOM_EVENTS
    if (pool.length === 0) usedRandomIds.clear()
    const picked = list[Math.floor(Math.random() * list.length)]
    usedRandomIds.add(picked.id)
    lastRandomPos = { x: picked.x, y: picked.y, z: picked.z, floor: picked.floor }
    showToastDialogue(
      `[추천 랜덤 만남] ${picked.floor}층의 <b>${picked.speaker}</b>님(${picked.title}) 근처에서 [E]를 눌러 대화해보세요!`,
      'random',
    )
    msgTimer = 6.0
  }

  const advanceImmediate = (done: ScenarioStep) => {
    dialogueNpcId = done.kind === 'npc' && done.npcId ? done.npcId : null
    showToastDialogue(done.dialogue, 'scenario', done.voice)
    promptEl.style.opacity = '0'
    if (stepIndex + 1 >= currentScenario().steps.length) {
      completed = true
    } else {
      stepIndex++
    }
    syncCard()
  }

  const setVisible = (next: boolean) => {
    visible = next
    panel.style.display = next ? 'block' : 'none'
    mapWrap.style.display = next ? 'block' : 'none'
    beacon.visible = next && !completed
    itemMesh.visible = next && !completed && currentStep().kind === 'item'
    if (!next) promptEl.style.opacity = '0'
  }

  prevBtn.addEventListener('click', () => selectScenario(scenarioIndex - 1))
  nextBtn.addEventListener('click', () => selectScenario(scenarioIndex + 1))
  randomBtn.addEventListener('click', highlightRandomEvent)
  hideBtn.addEventListener('click', () => setVisible(false))

  const isPresentEra = () => transit.era === 2026 && transit.age.value < 0.5

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return
    if (!isPresentEra()) return
    if (e.code === 'KeyG') {
      e.preventDefault()
      setVisible(!visible)
      return
    }
    if (choicesOpen) {
      if (e.code === 'Digit1') { pickChoice(0); return }
      if (e.code === 'Digit2') { pickChoice(1); return }
      if (e.code === 'Digit3') { pickChoice(2); return }
      if (e.code === 'Escape') { clearDialogue(); return }
      return
    }
    if (e.code === 'KeyE' && promptTarget && visible) {
      if (promptTarget.kind === 'scenario') {
        const s = promptTarget.step
        if (s.kind === 'npc' && s.choices && s.choices.length > 0 && s.npcId) {
          showChoiceDialogue(s.speaker ?? 'NPC', s.dialogue, s.choices, 'scenario', s.npcId, s.voice, true)
        } else {
          advanceImmediate(s)
        }
      } else {
        const ev = promptTarget.event
        // Random events: dialogue-only, NO voice
        showChoiceDialogue(ev.speaker, ev.prompt, ev.choices, 'random', ev.npcId, undefined, false)
      }
    }
  }
  window.addEventListener('keydown', onKeyDown)

  const onInteract = (e: Event) => {
    if (completed || !isPresentEra()) return
    const id = (e as CustomEvent<string>).detail
    const s = currentStep()
    if (s.kind === 'interact' && s.interactIds?.includes(id)) {
      advanceImmediate(s)
    }
  }
  window.addEventListener('seongsu-interact', onInteract)

  syncCard()

  const toMapX = (wx: number) => ((wx + 26) / 52) * 140
  const toMapY = (wz: number) => ((92 - wz) / 184) * 140

  const drawMinimap = (floor: 3 | 2 | 1, px: number, pz: number, yaw: number) => {
    ctx.clearRect(0, 0, 140, 140)
    ctx.fillStyle = '#0f1618'
    ctx.fillRect(0, 0, 140, 140)

    ctx.strokeStyle = 'rgba(255,255,255,0.05)'
    ctx.lineWidth = 1
    for (let i = 28; i < 140; i += 28) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 140); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(140, i); ctx.stroke()
    }

    const rect = (x1: number, z1: number, x2: number, z2: number, fill: string, stroke?: string) => {
      const mx1 = toMapX(x1), my1 = toMapY(z2)
      const w = toMapX(x2) - mx1, h = toMapY(z1) - my1
      ctx.fillStyle = fill
      ctx.fillRect(mx1, my1, w, h)
      if (stroke) {
        ctx.strokeStyle = stroke
        ctx.lineWidth = 1
        ctx.strokeRect(mx1, my1, w, h)
      }
    }

    if (floor === 3) {
      mmFloor.textContent = '3F 승강장'
      rect(-19.0, -90, -15.3, 90, 'rgba(90,110,120,0.22)')
      rect(-8.9, -90, -3.5, 90, 'rgba(90,110,120,0.22)')
      rect(3.5, -90, 7.2, 90, 'rgba(90,110,120,0.22)')
      rect(-15.2, -89, -8.95, 89, 'rgba(180,205,192,0.28)', 'rgba(210,235,220,0.4)')
      rect(-3.43, -89, 3.43, 89, 'rgba(180,205,192,0.34)', 'rgba(210,235,220,0.5)')
      rect(-1.0, -21, 1.0, -12, '#eab308')
      rect(-1.0, 60, 1.0, 69, '#eab308')
      rect(-13.1, -21, -11.1, -12, '#eab308')
      rect(-13.1, 60, -11.1, 69, '#eab308')
    } else if (floor === 2) {
      mmFloor.textContent = '2F 대합실'
      rect(-18.1, -27.2, -4.5, -21.8, 'rgba(180,205,192,0.28)', 'rgba(210,235,220,0.45)')
      rect(-4.8, -28.7, 10.4, -19.2, 'rgba(180,205,192,0.34)', 'rgba(210,235,220,0.5)')
      rect(-18.0, 69.0, 10.4, 75.0, 'rgba(180,205,192,0.34)', 'rgba(210,235,220,0.5)')
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(toMapX(3.6), toMapY(-28.4))
      ctx.lineTo(toMapX(3.6), toMapY(-19.2))
      ctx.stroke()
      rect(8.5, -22.5, 10.5, -11.0, '#eab308')
      rect(8.5, -38.0, 10.5, -26.5, '#eab308')
      rect(8.5, 74.5, 10.5, 86.5, '#eab308')
      rect(-18.2, 74.5, -16.2, 86.5, '#eab308')
    } else {
      mmFloor.textContent = '1F 성수동'
      rect(-17.8, -85, 13.6, 90, 'rgba(65,75,84,0.55)')
      rect(13.6, -85, 20.5, 90, 'rgba(180,205,192,0.30)')
      rect(-22.0, -85, -17.8, 90, 'rgba(180,205,192,0.30)')
      // Walk-in 1F Cafe marker ("성수 로스터리")
      rect(16.6, 14.4, 24.0, 23.6, 'rgba(212,163,115,0.68)', '#fde68a')
      ctx.fillStyle = '#fff5e1'
      ctx.font = 'bold 9px sans-serif'
      ctx.fillText('☕', toMapX(18.0), toMapY(18.2))
      rect(8.5, -13.0, 10.5, -11.0, '#eab308')
      rect(8.5, -38.0, 10.5, -36.0, '#eab308')
      rect(8.5, 85.0, 10.5, 87.0, '#eab308')
      rect(-18.2, 85.0, -16.2, 87.0, '#eab308')
    }

    if (isPresentEra()) {
      for (const ev of RANDOM_EVENTS) {
        if (ev.floor !== floor) continue
        ctx.beginPath()
        ctx.arc(toMapX(ev.x), toMapY(ev.z), 2.0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(251,191,36,0.58)'
        ctx.fill()
      }

      if (lastRandomPos && lastRandomPos.floor === floor) {
        ctx.beginPath()
        ctx.arc(toMapX(lastRandomPos.x), toMapY(lastRandomPos.z), 4.5 + Math.sin(pulse * 5) * 1.1, 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(251,191,36,0.9)'
        ctx.lineWidth = 1.4
        ctx.stroke()
      }
    }

    if (!completed && isPresentEra()) {
      const s = currentStep()
      const tx = toMapX(liveTarget.x)
      const ty = toMapY(liveTarget.z)
      const sameFloor = s.floor === floor
      const r = 4.2 + Math.sin(pulse * 5) * 1.3
      ctx.beginPath()
      ctx.arc(tx, ty, r + 2.5, 0, Math.PI * 2)
      ctx.fillStyle = sameFloor ? 'rgba(34,216,120,0.28)' : 'rgba(234,179,8,0.28)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(tx, ty, 3.6, 0, Math.PI * 2)
      ctx.fillStyle = sameFloor ? (s.kind === 'item' ? '#f472b6' : '#22d878') : '#facc15'
      ctx.fill()
    }

    const mx = toMapX(px)
    const my = toMapY(pz)
    const dirX = -Math.sin(yaw)
    const dirY = Math.cos(yaw)
    const angle = Math.atan2(dirY, dirX)
    ctx.beginPath()
    ctx.moveTo(mx, my)
    ctx.arc(mx, my, 12, angle - 0.45, angle + 0.45)
    ctx.closePath()
    ctx.fillStyle = 'rgba(56,189,248,0.32)'
    ctx.fill()

    ctx.beginPath()
    ctx.arc(mx, my, 3.4, 0, Math.PI * 2)
    ctx.fillStyle = '#38bdf8'
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1.2
    ctx.stroke()
  }

  return {
    update(dt: number, playerX: number, playerY: number, playerZ: number, playerYaw: number, getNpcPos?: NpcPosLookup) {
      pulse += dt
      const activeEra = isPresentEra()
      const floor = getFloor(playerY)
      if (!activeEra) {
        if (choicesOpen || msgTimer > 0 || dialogueNpcId) clearDialogue()
        if (activeAudio) { activeAudio.pause(); activeAudio = null }
        promptTarget = null
        promptEl.style.opacity = '0'
        beacon.visible = false
        itemMesh.visible = false
        panel.style.display = 'none'
        if (visible) drawMinimap(floor, playerX, playerZ, playerYaw)
        return
      }
      if (visible) {
        panel.style.display = 'block'
        beacon.visible = !completed
        itemMesh.visible = !completed && currentStep().kind === 'item'
      }
      if (msgTimer > 0 && !choicesOpen) {
        msgTimer = Math.max(0, msgTimer - dt)
        if (msgTimer === 0) {
          dlg.style.opacity = '0'
          dialogueNpcId = null
        }
      }
      let nextPrompt: typeof promptTarget = null

      if (!completed) {
        const s = currentStep()
        const live = s.npcId && getNpcPos ? getNpcPos(s.npcId) : null
        liveTarget = live ?? { x: s.x, y: s.y, z: s.z }
        beacon.position.set(liveTarget.x, liveTarget.y, liveTarget.z)

        const dist = Math.hypot(playerX - liveTarget.x, playerZ - liveTarget.z)
        const floorNote = s.floor === floor ? '같은 층' : `${s.floor}층으로 이동`
        distEl.textContent = `거리 약 ${Math.round(dist)}m · ${floorNote}`

        if ((s.kind === 'npc' || s.kind === 'item') && Math.abs(playerY - liveTarget.y) < 2.2 && dist <= s.radius) {
          nextPrompt = { kind: 'scenario', step: s }
        }

        if (visible) {
          const sc = 1 + Math.sin(pulse * 4) * 0.14
          ring.scale.set(sc, sc, 1)
          pillarMat.opacity = 0.12 + Math.sin(pulse * 3) * 0.06
          if (itemMesh.visible) {
            itemMesh.position.y = liveTarget.y + 0.52 + Math.sin(pulse * 3.2) * 0.08
            itemMesh.rotation.y += dt * 1.6
          }
        }
      }

      // Check nearby random conversation NPCs (dialogue-only, NO voice)
      if (!nextPrompt && !choicesOpen) {
        let bestDist = 3.6
        for (const ev of RANDOM_EVENTS) {
          const live = getNpcPos ? getNpcPos(ev.npcId) : null
          const tx = live ? live.x : ev.x
          const ty = live ? live.y : ev.y
          const tz = live ? live.z : ev.z
          if (Math.abs(playerY - ty) >= 2.2) continue
          const d = Math.hypot(playerX - tx, playerZ - tz)
          if (d <= bestDist) {
            bestDist = d
            nextPrompt = { kind: 'random', event: ev }
          }
        }
      }

      promptTarget = nextPrompt
      if (promptTarget && visible && !choicesOpen) {
        if (promptTarget.kind === 'scenario') {
          const s = promptTarget.step
          promptEl.style.background = 'rgba(18,52,36,0.92)'
          promptEl.style.borderColor = 'rgba(72,226,140,0.65)'
          promptEl.textContent = s.kind === 'item'
            ? `[E] ${s.title}`
            : `[E] ${s.speaker ?? 'NPC'}와 대화하기 (시나리오)`
        } else {
          promptEl.style.background = 'rgba(58,42,14,0.92)'
          promptEl.style.borderColor = 'rgba(251,191,36,0.65)'
          promptEl.textContent = `[E] ${promptTarget.event.speaker}와 수다 떨기 (랜덤)`
        }
        promptEl.style.opacity = '1'
      } else if (!choicesOpen) {
        promptEl.style.opacity = '0'
      }

      if (visible) {
        drawMinimap(floor, playerX, playerZ, playerYaw)
      }
    },
    getDialogueNpcId() {
      return activeRandomNpcId ?? dialogueNpcId
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('seongsu-interact', onInteract)
      window.removeEventListener('seongsu-mute', onMute)
      if (activeAudio) {
        activeAudio.pause()
        activeAudio = null
      }
      panel.remove()
      dlg.remove()
      promptEl.remove()
      mapWrap.remove()
      beacon.removeFromParent()
      itemMesh.removeFromParent()
    },
  }
}
