import { ImageLoader } from 'three'
import { label, random } from './parts'
import { rect, txt, ink, mincho, white, orange, type Page } from './stationArt'

function paper(c: Page) {
  const rand = random(207)
  const v = c.createLinearGradient(0,40,792,0)
  for (let i = 0; i <= 31; i++) v.addColorStop(i/31, i%7 === 0 ? '#ffffff1b' : '#2818050c')
  c.fillStyle = v
  c.fillRect(0,0,800,1100)
  for (let i = 0; i < 7000; i++) {
    rect(c, i%3 === 0 ? '#ffffff35' : '#301a1018',rand()*790,rand()*1100,rand()*2+1,1)
  }
}

function vertical(c: Page, str: string, x: number, y: number, size: number, color: string) {
  Array.from(str).forEach((ch,i) => txt(c,ch,x,y+i*size*1.12,size,color,700,mincho))
}

const line2 = '#00a84d'
const koFont = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'

function fareMap() {
  return label(800, 1100, c => {
    const blue = '#14332a'
    rect(c, white, 0, 0, 800, 1100)
    rect(c, blue, 0, 0, 800, 94)
    txt(c,'수도권  전철노선도',242,49,42,white,800,koFont)
    txt(c,'Seoul Metro Network',615,48,26,white)
    const lines = [
      ['#0052a4', 0, 380, 420,380, 492,452, 642,452, 687,407, 687,256],
      ['#ef7c1c', 0, 394, 412,394, 484,466, 760,466, 800,426],
      ['#00a5de', 555,100,555,194, 662,301,662,716,780,834,780,931],
      [line2, 368,370,368,602,461,695,648,695,648,306,539,197,442,197,368,271,368,370],
      ['#996cac',800,250,734,250,585,399,505,399,473,367,301,367,280,388,280,597],
      ['#cd7c2f', 0, 725,155,725,326,554,504,554,615,443,615,223,727,111],
      ['#747f00',0,809,138,809,301,646,457,646,740,363,800,363],
      ['#e6186c',260,922,260,867,557,570,675,570,769,664,800,664],
      ['#bdb092',162,94,162,155,700,693,700,926],
      ['#f5a200',0,288,260,288,443,105],
      ['#77c4a3',0,553,211,553,531,233,800,233],
      ['#d4003b',112,96,112,505,0,617],
    ] as const
    for (const [color, ...points] of lines) {
      c.beginPath()
      c.moveTo(points[0],points[1])
      for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1])
      c.strokeStyle=color
      c.lineWidth=color===line2?12:8
      c.stroke()
      for(let i=2;i<points.length;i+=2) {
        const x=points[i-2], y=points[i-1], dx=points[i]-x, dy=points[i+1]-y
        const n=Math.ceil(Math.hypot(dx,dy)/50)
        for(let j=0;j<n;j++) {
          const px=x+dx*j/n, py=y+dy*j/n
          rect(c,ink,px-6,py-6,12,12,5)
          rect(c,white,px-4,py-4,8,8,4)
        }
      }
    }
    const names: [string,number,number][] = [
      ['시청',368,393],['강남',497,696],['을지로',465,379],['홍대입구',268,379],['왕십리',648,370],
      ['건대입구',662,510],['잠실',648,640],['뚝섬',648,430],['선릉',580,696],['신도림',292,640],
      ['서울역',368,480],['사당',395,696],['교대',440,696],['신설동',600,245],['용답',695,310],
    ]
    for (const [name,x,y] of names) {
      rect(c,white,x-40,y-16,80,30,3)
      txt(c,name,x,y,18,ink,700,koFont)
    }
    rect(c,line2,585,435,126,52,12)
    txt(c,'211 성수',648,462,28,white,800,koFont)
    rect(c, blue, 0, 935, 800, 165)
    txt(c,'2호선  성수역',173,991,36,white,800,koFont)
    txt(c,'환승 안내    Transfer Guide',536,989,28,white,700,koFont)
    txt(c,'성수지선(용답·신답·용두·신설동 · 4번 승강장 4량) 환승 · 1~4번 출구',400,1052,22,'#b8f5cf',700,koFont)
    paper(c)
  },.16)
}

function festival() {
  return label(800,1100,c => {
    const brick='#8f3929',green='#00a84d'
    rect(c,'#f6efe4',0,0,800,1100)
    rect(c,brick,0,0,800,360)
    for(let y=0;y<360;y+=30) {
      rect(c,'#5c201744',0,y,800,3)
      for(let x=(y%60?0:30);x<800;x+=60) rect(c,'#5c201744',x,y,3,30)
    }
    txt(c,'SEONGSU RED BRICK',400,145,56,'#fff4e4',800,'Arial,sans-serif')
    txt(c,'성수동 로컬 페스티벌',400,255,74,'#ffffff',800,koFont)
    txt(c,'연무장길 · 아차산로 일대',400,460,44,brick,700,koFont)
    txt(c,'성수 아트 &',400,590,112,ink,800,koFont)
    txt(c,'크래프트 위크',400,725,112,green,800,koFont)
    rect(c,'#18261f',0,843,800,257)
    txt(c,'10.17 토  ‒  18 일',400,931,78,white,800,koFont)
    txt(c,'성수역 3번 출구 · 붉은벽돌 거리 일대',400,1028,34,'#b8f5cf',700,koFont)
    paper(c)
  },.11)
}

export async function posters() {
  const loader = new ImageLoader().setPath(import.meta.env.BASE_URL + 'station/')
  const [fuji, ramen, brick] = await Promise.all([
    loader.loadAsync('train.png'),
    loader.loadAsync('ramen.png'),
    loader.loadAsync('seongsu_brick.png').catch(() => null),
  ])
  const journey = label(800,1100,c => {
    rect(c,'#f9f4e9',0,0,800,1100)
    c.drawImage(fuji,0,0,800,544)
    txt(c,'도시의 궤적.',342,102,74,white,700,koFont)
    txt(c,'서울 2호선 고가 철도의 기억',400,655,54,'#142444',800,koFont)
    txt(c,'사진으로 보는 성수 · 뚝섬 · 한강 철교',400,750,36,'#112243',700,koFont)
    rect(c,line2,67,804,665,6)
    txt(c,'철도 사진전',210,880,46,ink,800,koFont)
    txt(c,'성수 문화예술공간 기획전시실',560,875,26,ink,700,koFont)
    txt(c,'10:00–18:00   월요일 휴관   무료 관람',400,956,32,ink,700,koFont)
    txt(c,'S E O U L   M E T R O   E X H I B I T I O N',400,1040,26,'#006d32')
    paper(c)
  },.14)
  const noodles = label(800,1100,c => {
    rect(c,'#241c1b',0,0,800,1100)
    c.drawImage(ramen,-237,229,1333,751)
    const v=c.createLinearGradient(0,90,0,1000)
    v.addColorStop(.14,'#241c1b')
    v.addColorStop(.36,'#241c1b00')
    v.addColorStop(.77,'#241c1b00')
    v.addColorStop(.98,'#241c1b')
    c.fillStyle=v
    c.fillRect(0,90,800,910)
    txt(c,'마지막 한 방울까지.',402,153,76,white,800,koFont)
    rect(c,'#b82e1c',639,323,98,435)
    vertical(c,'진한육수',687,425,58,white)
    txt(c,'성수 면옥',329,924,78,white,800,koFont)
    txt(c,'성수역 3번 출구 도보 1분',311,1028,34,white,700,koFont)
    txt(c,'연중무휴',670,1028,30,'#ffc756',700,koFont)
    paper(c)
  },.13)
  const result = [journey,noodles,festival(),fareMap()]
  if (brick) {
    const cafe = label(800,1100,c => {
      c.drawImage(brick,0,0,800,1100)
      const v=c.createLinearGradient(0,680,0,1100)
      v.addColorStop(0,'#1b141000')
      v.addColorStop(1,'#1b1410d8')
      c.fillStyle=v
      c.fillRect(0,680,800,420)
      txt(c,'연무장길',400,900,82,white,900,koFont)
      txt(c,'붉은벽돌 카페거리 · 성수역 4번 출구',400,992,34,'#ffd8a8',700,koFont)
      paper(c)
    },.12)
    result.push(cafe)
  }
  return result
}
