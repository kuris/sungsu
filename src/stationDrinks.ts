import { type Group, Mesh, MeshStandardMaterial, CylinderGeometry } from 'three'
import { block, box, label, paint, rod, slab, random } from './parts'
import { group, rect, txt, sheet, ink, mincho, white } from './stationArt'
import { coffee, recyclingMark } from './stationCoffee'

const chalk = paint(0xe2e1d8,.37,.25)
const silver = paint(0xb2b8b7,.28,.7)
const trim = paint(0x555958,.45,.56)
const dark = paint(0x1f2424,.4,.18)
const aqua = paint(0x1287a5,.32,.28)
const accent = paint(0xff9816,.28,.12,.34)
const glow = paint(0xe2f9fe,.5,.08,1.42)
const glass = new MeshStandardMaterial({
  color:0x9dc3c7,transparent:true,depthWrite:false,opacity:.079,roughness:.081,metalness:.26
})

const ko = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'

const brands = [
  ['삼다수','JEJU', '#daebfb','#077597',0xb3dbed],
  ['칠성사이다','CIDER','#0b8c42','#f4fff8',0xd8f5e0],
  ['옥수수차','수염차','#c8961e','#fff8d6',0xd4b238],
  ['밀키스','MILKIS','#1d62c4','#f2f7ff',0xcce8ff],
  ['칸타타','블랙','#14171c','#dca865',0x1b1611],
  ['레쓰비','마일드','#1b6ca8','#fff6e0',0xbf7d38],
  ['비타500','VITA','#d94a16','#fff6d6',0xff9915],
  ['레모나','스파클','#f4d929','#186346',0xffd839],
  ['조지아','오리지널','#8f461a','#ffdb7c',0x312113],
  ['콜라','CLASSIC','#be071e','#ffeee7',0x2a1511],
  ['포카리','스웨트','#4bb8e0','#0949a7',0xb2dcdf],
  ['비락식혜','전통음료','#e8b84b','#5a2810',0xd8a848],
] as const

function stock() {
  const print = label(2048,1536,c => {
    brands.forEach(([name,sub,bg,fg],i) => {
      c.save()
      c.translate((i%4)*512, Math.floor(i/4)*512)
      rect(c,bg,0,0,512,512)
      rect(c,fg,0,14,512,8)
      rect(c,fg,0,473,512,21)
      txt(c, sub, 256, 78, 42, fg, 800, ko)
      c.save()
      c.translate(256,238)
      c.rotate(-.12)
      const vertical = name.length <= 3
      if (vertical) {
        for(let j=0;j<name.length;j++) {
          txt(c,name[j],0,(j-(name.length-1)*.5)*92,98,fg,900,ko)
        }
      } else {
        txt(c,name,0,0,118,fg,900,ko)
      }
      c.restore()
      rect(c,fg,175,401,162,47,6)
      txt(c, i===4||i===5||i===8 ? '175 ml' : '500 ml',256,426,34,bg,800,'Arial,sans-serif')
      for(let j=0;j<21;j++) rect(c,fg,12+j*4,97,1+j%4,233)
      const v=c.createLinearGradient(86,0,421,0)
      for(const [position,shade] of [[0,.6],[.22,0],[.27,.25],[.55,0],[.61,.43],[.74,0],[1,.62]]) {
        v.addColorStop(position,'rgba(255,255,255,'+shade+')')
      }
      c.fillStyle = v
      c.fillRect(0,0,512,512)
      c.restore()
    })
  },.42)
  print.roughness = .28
  return brands.map(([, , , , liquid], i) => {
    const bottle = new CylinderGeometry(.032,.032,.11,12,1,true,-Math.PI)
    const uv = bottle.getAttribute('uv')
    for(let j=0;j<uv.count;j++) {
      uv.setXY(j, (i%4+.004+uv.getX(j)*.992)/4,(2-Math.floor(i/4)+.004+uv.getY(j)*.992)/3)
    }
    return { bottle, print, liquid: paint(liquid,.145,.21,.45), can:i===4||i===8 }
  })
}

function machineGraphics() {
  const prices = [false,true].map(hot => label(1550,51,c => {
    rect(c,hot ? '#bd1e16' : '#007a45',0,0,1550,51)
    for(let i=0;i<12;i++) {
      const x=(i+.5)*1550/12
      rect(c,white,x-54,15,108,34,5)
      txt(c,hot ? '따뜻한 음료' : '시원한 음료',x,8,12,white,700,ko)
      txt(c,['1,000원','1,200원','1,500원','800원'][i%4],x,33,24,ink,900,ko)
    }
  },.48))
  const ic = label(288,381,c => {
    rect(c,ink,0,0,288,381)
    rect(c,'#93dfcd',18,21,252,89,6)
    txt(c,'카드·현금 결제',144,52,26,ink,800,ko)
    txt(c,'0 원',210,86,26,ink,800,ko)
    rect(c,'#00a84d',26,133,236,159,30)
    txt(c,'CARD',144,196,64,white,900,'Arial,sans-serif')
    txt(c,'교통카드를 대주세요',144,264,20,white,700,ko)
    txt(c,'티머니 · 신용카드',144,335,22,white,700,ko)
  },.64)
  const logo = label(731,105,c => {
    rect(c,'#f3faf7',0,0,731,105)
    txt(c,'성수음료',168,54,66,'#008a42',900,ko)
    txt(c,'잠시, 쉬어가세요.',488,54,32,'#28463a',700,ko)
    rect(c,'#00a84d',652,0,79,105)
    txt(c,'24H',691,56,28,white,800,'Arial,sans-serif')
  },.78)
  const advert = label(850,300,c => {
    const water=c.createLinearGradient(0,0,830,300)
    water.addColorStop(0,'#01558d')
    water.addColorStop(1,'#5cc4d8')
    c.fillStyle=water
    c.fillRect(0,0,850,300)
    const r=random(51)
    for(let i=0; i<70;i++) {
      const x=r()*850, y=r()*300,s=r()**3*28+3
      rect(c,'#ffffff20',x-s,y-s,s*2,s*2,s)
      rect(c,'#ffffff50',x-s*.58,y-s*.46,s*.37,s*.32,s)
    }
    txt(c,'제주의 맑은 물.',318,112,64,white,800,ko)
    txt(c,'한라산 화산암반수 삼다수',315,220,34,'#e4f8ff',700,ko)
    c.translate(734,141)
    c.rotate(.25)
    rect(c,'#a1deff',-51,-92,102,219,24)
    rect(c,white,-26,-117,52,29,6)
    rect(c,'#f4fcff',-52,-42,104,122,3)
    txt(c,'삼다수',0,15,28,'#116887',900,ko)
  })
  const info = label(412,400,c => {
    rect(c,white,0,0,412,400)
    rect(c,'#007a45',0,0,412,61)
    txt(c,'자판기 관리번호',207,32,34,white,800,ko)
    txt(c,'SM - 211 - 04',206,113,48,ink,900,'Arial,sans-serif')
    txt(c,'상품 미배출 · 거스름돈 오류 시',206,181,22,ink,700,ko)
    txt(c,'역무실로 문의해 주세요',206,221,22,ink,700,ko)
    rect(c,'#ffcf10',16,260,380,66)
    txt(c,'서울교통공사 성수역',206,296,28,ink,800,ko)
    txt(c,'고객센터 1577-1234',206,362,28,ink,700,ko)
  })
  return {prices,ic,logo,advert,info,stock:stock()}
}

function drinks(g: Group, art: ReturnType<typeof machineGraphics>, blue: boolean) {
  box(g,glow,0,1.36,.241,1.113,.88,.03)
  box(g,glow,0,1.737,.345,1.105,.015,.155)
  for(let row=0;row<3;row++) {
    const y=.953+row*.268
    const hot = row===0 && blue
    const led = hot ? paint(0xff400e,.27,.12,1.75) : paint(0x38b8ff,.25,.1,1.8)
    box(g,chalk,0,y-.026,.349,1.109,.065,.193)
    sheet(g,art.prices[+hot],0,y-.012,.447,1.10,.036)
    box(g,trim,0,y-.047,.445,1.102,.025,.012)
    for(let i=0;i<12;i++) {
      const x=(i-5.5)*1.1/12
      const choice=hot ? [4,8,5][i%3] : (i+row*3+(blue ? 1:0)) % 12
      const {bottle, print, liquid, can} = art.stock[choice]
      const canister = new Mesh(bottle,print)
      canister.position.set(x,y+.079,.367)
      canister.rotation.y=.085*Math.sin(31*i+row)
      g.add(canister)
      rod(g,can ? silver : liquid,x,y+.006,.367,x,y+.025,.367,.031,12)
      rod(g,can ? silver : liquid,x,y+.133,.367,x,y+(can ? .14 : .168),.367,.031,12)
      if(!can) {
        rod(g,liquid,x,y+.167,.367,x,y+.18,.367,.023)
        rod(g,choice===1 ? aqua:chalk,x,y+.18,.367,x,y+.201,.367,.015)
      }
      rod(g,silver,x,y-.047,.449,x,y-.047,.463,.011,10).scale.x *= 2.42
      rod(g,led,x,y-.047,.463,x,y-.047,.466,.008,10).scale.x *= 2.41
    }
  }
  box(g,glass,0,1.319,.433,1.105,.847,.002)
  for(const dir of [-1,1]) {
    box(g,chalk,.585*dir,1.374,.359,.061,.973,.187)
    box(g,silver,.553*dir,1.374,.445,.009,.964,.01)
  }
}

function machine(parent: Group, art: ReturnType<typeof machineGraphics>, z: number, sign: number, blue: boolean) {
  block(.28*sign,z,.928,1.237)
  const g=group(parent,.28*sign,0,z,sign*Math.PI*.5)
  const body=blue ? aqua:chalk
  slab(g,body,0,.973,-.05,1.224,1.804,.643,.031)
  slab(g,body,0,.481,.336,1.225,.819,.219,.019)
  box(g,trim,0,.892,.35,1.198,.009,.194)
  slab(g,chalk,0,1.793,.356,1.224,.139,.207,.013)
  sheet(g,art.logo,0,1.794,.46,.895,.124)
  for (const dir of [-1,1]) {
    box(g,trim,0,.057,dir*.284,1.225,.077,.136)
    box(g,dark,dir*.606,.975,.255,.009,1.762,.024)
    rod(g,silver,.505*dir,.027,.36,.505*dir,.127,.36,.021)
    box(g,dark,.49*dir,.014,.10,.105,.027,.72)
    // Side panels are flush decals, readable when approaching along the platform.
    sheet(g,art.logo,.613*dir,1.498,-.049,.58,.092,dir*Math.PI*.5)
    sheet(g,art.info,.614*dir,.609,.088,.18,.173,dir*Math.PI*.5)
    for(let i=0;i<9;i++) box(g,trim,dir*.6125,.153+i*.019,-.068,.002,.008,.357)
    for(let i=0;i<2;i++) box(g,silver,.614*dir,.353+i*.994,.255,.017,.115,.037)
  }
  drinks(g,art,blue)
  // Payment module and change return.
  slab(g,silver,.352,.68,.455,.415,.356,.031,.013)
  slab(g,dark,.266,.69,.495,.182,.261,.076,.019)
  sheet(g,art.ic,.266,.692,.534,.155,.211)
  rod(g,silver,.464,.762,.461,.464,.762,.502,.06,16)
  box(g,dark,.464,.761,.505,.009,.067,.007)
  rod(g,accent,.465,.619,.479,.465,.619,.509,.029,12)
  slab(g,accent,.487,.617,.516,.084,.021,.025,.007,0,0,-.34)
  box(g,dark,.339,.45,.459,.222,.061,.039)
  box(g,accent,.339,.451,.482,.175,.006,.008)
  slab(g,silver,.353,.303,.455,.197,.129,.028,.009)
  box(g,dark,.353,.302,.474,.175,.106,.009)
  box(g,silver,.353,.325,.481,.163,.052,.009,-.18)
  rod(g,trim,.553,.424,.438,.553,.424,.462,.016)
  box(g,dark,.553,.424,.463,.004,.019,.006)
  // Hinged dispensing door and illuminated return marker.
  slab(g,silver,-.223,.392,.461,.689,.223,.043,.016)
  slab(g,dark,-.223,.392,.482,.641,.192,.026,.009)
  box(g,trim,-.223,.421,.497,.612,.121,.014,-.11)
  box(g,silver,-.223,.337,.495,.619,.014,.036)
  box(g,glow,-.223,.472,.507,.556,.006,.006)
  sheet(g,art.advert,-.219,.687,.447,.653,.227)
  for(let i=0;i<6;i++) box(g,trim,-.079,.128+i*.019,.447,.918,.006,.004)
  for(let i=0;i<12;i++) box(g,body,-.546+i*.083,.167,.45,.008,.122,.005)
  // Rear service hatch and cable.
  box(g,trim,.0,.94,-.376,1.135,1.652,.014)
  box(g,body,.0,.94,-.384,1.106,1.634,.016)
  for(let i=0;i<10;i++) box(g,trim,0,.233+i*.02,-.394,.68,.009,.005)
  rod(g,dark,-.5,.049,-.411,-.5,.45,-.39,.019)
  rod(g,dark,-.5,.049,-.411,.59,.033,-.415,.019)
}

function recycle(g: Group, z: number, sign: number) {
  block(.258*sign,z,.577,.655)
  const body = group(g,.258*sign,0,z,sign*Math.PI/2)
  slab(body,trim,0,.552,0,.65,1.043,.554,.028)
  slab(body,dark,0,.58,.275,.605,.968,.023,.011)
  box(body,trim,0,.376,.298,.567,.512,.018)
  box(body,dark,0,.041,0,.629,.082,.486)
  box(body,silver,0,.651,.313,.58,.015,.012)
  const print=label(620,107,c=>{
    rect(c,white,0,0,620,107)
    rect(c,'#0684b2',0,0,310,34)
    rect(c,'#19824c',310,0,310,34)
    txt(c,'CANS / BOTTLES',156,18,25,white)
    txt(c,'PET BOTTLES',465,18,25,white)
    txt(c,'캔 · 유리병',156,75,34,ink,800,ko)
    txt(c,'페트병',465,75,34,ink,800,ko)
  })
  sheet(body,print,0,.744,.288,.57,.098)
  sheet(body,recyclingMark(),-.326,.711,.03,.241,.248,-Math.PI*.5)
  for (const x of [-.326,.326]) {
    box(body,dark,x,.153,0,.004,.006,.496)
    box(body,dark,x,.99,0,.004,.007,.496)
    for(let j=-1;j<=1;j++)box(body,dark,x,.231+j*.022,0,.004,.007,.28)
  }
  for(const dir of [-1,1]) {
    rod(body,silver,.141*dir,.909,.285,.141*dir,.909,.306,.099,24)
    rod(body,paint(0x07090a),.141*dir,.909,.305,.141*dir,.909,.312,.081,24)
    rod(body,silver,.256*dir,.598,.307,.256*dir,.598,.316,.011)
  }
}

function eraPrices(hot: boolean, list: readonly string[]) {
  return label(1550, 51, c => {
    rect(c, hot ? '#bd1e16' : '#007a45', 0, 0, 1550, 51)
    for (let i = 0; i < 12; i++) {
      const x = (i + .5) * 1550 / 12
      rect(c, white, x - 54, 15, 108, 34, 5)
      txt(c, hot ? '따뜻한 음료' : '시원한 음료', x, 8, 12, white, 700, ko)
      txt(c, list[i % list.length], x, 33, 24, ink, 900, ko)
    }
  }, .48)
}

function retroMachine(
  parent: Group,
  era: '1980' | '2000',
  art: ReturnType<typeof machineGraphics>,
  z: number,
  sign: number,
  alt: boolean
) {
  const is80 = era === '1980'
  const g = group(parent, .28 * sign, 0, z, sign * Math.PI * .5)
  const body = is80
    ? paint(alt ? 0x2f5f47 : 0xc7642b, .48, .22)
    : paint(alt ? 0x1c7894 : 0xd8dfd9, .38, .26)
  const fascia = is80 ? paint(0xe8dec4, .52, .08) : chalk
  const trimMat = is80 ? paint(0x463d34, .58, .35) : trim
  const metalMat = is80 ? paint(0xa6a8a0, .38, .68) : silver

  const header = label(731, 105, c => {
    rect(c, is80 ? '#f0e6cc' : '#edf6f0', 0, 0, 731, 105)
    rect(c, is80 ? '#9c2f1f' : '#007a3d', 0, 0, 14, 105)
    txt(
      c,
      is80 ? '자동판매기' : '음료자판기',
      178, 52, 58, is80 ? '#7a2518' : '#006e38', 900, ko
    )
    txt(
      c,
      is80 ? '50원 · 100원 동전전용' : '지폐 · 동전 현금전용',
      510, 54, 28, '#282420', 800, ko
    )
  }, .45)

  const payPanel = label(288, 381, c => {
    rect(c, is80 ? '#2f2c28' : '#263030', 0, 0, 288, 381)
    if (is80) {
      // 1980: Strictly coin-only (no card reader, no LCD screen, no bill slot)
      rect(c, '#c9be9e', 20, 22, 248, 72, 4)
      txt(c, '동전 전용', 144, 58, 38, '#7a2518', 900, ko)
      rect(c, '#444038', 24, 118, 240, 134, 6)
      txt(c, '사용가능 주화', 144, 152, 24, '#f0e6cc', 800, ko)
      txt(c, '50원 · 100원', 144, 198, 34, '#ffda78', 900, ko)
      txt(c, '※ 구긴 지폐·카드 불가', 144, 234, 16, '#ded4bc', 700, ko)
      rect(c, '#9c2f1f', 48, 286, 192, 68, 8)
      txt(c, '거스름돈 반환', 144, 322, 24, '#fff8ea', 800, ko)
    } else {
      // 2000: Cash (coins + 1,000 KRW bill), monochrome green LCD, no contactless card
      rect(c, '#8fb89e', 18, 21, 252, 76, 6)
      txt(c, '투입금액', 84, 48, 22, ink, 800, ko)
      txt(c, '0 원', 194, 72, 30, ink, 900, ko)
      rect(c, '#161b1b', 24, 118, 240, 74, 4)
      rect(c, '#588868', 46, 149, 196, 12, 2)
      txt(c, '1,000원 지폐 투입구', 144, 178, 20, '#d8f0df', 700, ko)
      rect(c, '#007a3d', 28, 224, 232, 82, 8)
      txt(c, '현금 전용', 144, 266, 36, white, 900, ko)
      txt(c, '50원 · 100원 · 500원 · 천원', 144, 344, 19, '#dce6df', 700, ko)
    }
  }, is80 ? .18 : .42)

  const infoPlaque = label(412, 400, c => {
    rect(c, is80 ? '#ede4cc' : white, 0, 0, 412, 400)
    rect(c, is80 ? '#7a2518' : '#006e38', 0, 0, 412, 61)
    txt(c, is80 ? '취급주의 · 안내' : '자판기 관리번호', 207, 32, 32, white, 800, ko)
    txt(c, is80 ? '동전 전용' : 'SM - 211 - 02', 206, 122, 44, ink, 900, ko)
    txt(c, is80 ? '고장 시 역무실 신고' : '미배출·거스름돈 오류 시', 206, 192, 24, ink, 700, ko)
    txt(c, is80 ? '서울지하철공사 성수역' : '역무실로 문의해 주세요', 206, 238, 24, ink, 700, ko)
    rect(c, is80 ? '#2f5f47' : '#ffcf10', 18, 286, 376, 66)
    txt(c, is80 ? '1980 개통기념' : '서울지하철공사 성수역', 206, 320, 28, is80 ? white : ink, 800, ko)
  })

  const prices = is80
    ? [false, true].map(h => eraPrices(h, ['100원', '150원', '200원', '250원']))
    : [false, true].map(h => eraPrices(h, ['400원', '500원', '600원', '700원']))

  const advert = label(850, 300, c => {
    if (is80) {
      rect(c, '#efe6cc', 0, 0, 850, 300)
      rect(c, '#9c2f1f', 0, 0, 850, 22)
      rect(c, '#2f5f47', 0, 278, 850, 22)
      txt(c, '시원한 청량음료', 425, 118, 66, '#7a2518', 900, ko)
      txt(c, '따뜻한 밀크커피 · 율무차 · 사이다', 425, 206, 36, '#28362e', 800, ko)
    } else {
      const gr = c.createLinearGradient(0, 0, 850, 300)
      gr.addColorStop(0, '#0c6848')
      gr.addColorStop(1, '#269468')
      c.fillStyle = gr
      c.fillRect(0, 0, 850, 300)
      txt(c, '시원한 음료 한 캔!', 425, 116, 62, white, 900, ko)
      txt(c, '500원 동전 · 1,000원 지폐 사용가능', 425, 208, 34, '#e6ffef', 800, ko)
    }
  }, is80 ? .08 : .22)

  // Cabinet shell
  slab(g, body, 0, .973, -.05, 1.224, 1.804, .643, .031)
  slab(g, body, 0, .481, .336, 1.225, .819, .219, .019)
  box(g, trimMat, 0, .892, .35, 1.198, .009, .194)
  slab(g, fascia, 0, 1.793, .356, 1.224, .139, .207, .013)
  sheet(g, header, 0, 1.794, .46, .895, .124)
  for (const dir of [-1, 1]) {
    box(g, trimMat, 0, .057, dir * .284, 1.225, .077, .136)
    box(g, dark, dir * .606, .975, .255, .009, 1.762, .024)
    sheet(g, header, .613 * dir, 1.498, -.049, .58, .092, dir * Math.PI * .5)
    sheet(g, infoPlaque, .614 * dir, .609, .088, .18, .173, dir * Math.PI * .5)
  }

  // Drink display window (classic physical push-buttons on 1980, muted lamps on 2000)
  const displayGlow = is80 ? paint(0xf4e4be, .45, .05, .65) : glow
  box(g, displayGlow, 0, 1.36, .241, 1.113, .88, .03)
  for (let row = 0; row < 3; row++) {
    const y = .953 + row * .268
    const hot = row === 0 && alt
    box(g, fascia, 0, y - .026, .349, 1.109, .065, .193)
    sheet(g, prices[+hot], 0, y - .012, .447, 1.10, .036)
    box(g, trimMat, 0, y - .047, .445, 1.102, .025, .012)
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * 1.1 / 12
      const choice = hot ? [4, 8, 5][i % 3] : (i + row * 3 + (alt ? 1 : 0)) % 12
      const { bottle, print, liquid, can } = art.stock[choice]
      const canister = new Mesh(bottle, print)
      canister.position.set(x, y + .079, .367)
      canister.rotation.y = .085 * Math.sin(31 * i + row)
      g.add(canister)
      rod(g, can ? metalMat : liquid, x, y + .006, .367, x, y + .025, .367, .031, 12)
      rod(g, can ? metalMat : liquid, x, y + .133, .367, x, y + (can ? .14 : .168), .367, .031, 12)
      // Mechanical square push-buttons in 1980 vs lit pill buttons in 2000
      if (is80) {
        box(g, hot ? paint(0xb82c1c, .45, .15) : paint(0xf2ecda, .5, .1), x, y - .047, .458, .052, .024, .018)
      } else {
        rod(g, metalMat, x, y - .047, .449, x, y - .047, .463, .011, 10).scale.x *= 2.42
        rod(g, hot ? paint(0xff5a22, .3, .1, 1.2) : paint(0x46c86a, .3, .1, 1.1), x, y - .047, .463, x, y - .047, .466, .008, 10).scale.x *= 2.41
      }
    }
  }
  box(g, glass, 0, 1.319, .433, 1.105, .847, .002)

  // Era-authentic payment panel
  slab(g, metalMat, .352, .68, .455, .415, .356, .031, .013)
  slab(g, dark, .266, .69, .488, .182, .261, .058, .015)
  sheet(g, payPanel, .266, .692, .519, .155, .211)
  // Physical chrome coin slot
  rod(g, metalMat, .464, .762, .461, .464, .762, .502, .054, 16)
  box(g, dark, .464, .761, .505, .009, .064, .007)
  // Mechanical change return lever (prominent in 1980)
  rod(g, is80 ? paint(0xc4281c, .38, .28) : accent, .465, .619, .479, .465, .619, .509, .029, 12)
  // Bill acceptor slot ONLY in 2000 (absent in 1980!)
  if (!is80) {
    box(g, dark, .339, .45, .459, .222, .061, .039)
    box(g, paint(0x28c468, .3, .1, .6), .339, .451, .482, .175, .006, .008)
  }
  // Change return tray
  slab(g, metalMat, .353, .303, .455, .197, .129, .028, .009)
  box(g, dark, .353, .302, .474, .175, .106, .009)
  // Hinged dispensing flap & advert
  slab(g, metalMat, -.223, .392, .461, .689, .223, .043, .016)
  slab(g, dark, -.223, .392, .482, .641, .192, .026, .009)
  box(g, trimMat, -.223, .421, .497, .612, .121, .014, -.11)
  sheet(g, advert, -.219, .687, .447, .653, .227)
}

function vintageBin(parent: Group, z: number, sign: number, era: '1980' | '2000') {
  const g = group(parent, .258 * sign, 0, z, sign * Math.PI / 2)
  if (era === '1980') {
    rod(g, paint(0x1f6244, .48, .38), 0, 0, 0, 0, .82, 0, .20, 14)
    rod(g, paint(0xbac0bc, .36, .72), 0, .82, 0, 0, .88, 0, .21, 14)
    rod(g, dark, 0, .86, 0, 0, .91, 0, .12, 12)
  } else {
    slab(g, trim, 0, .552, 0, .62, 1.0, .48, .025)
    box(g, paint(0x1e5c96, .5, .2), -.15, .94, 0, .28, .12, .42)
    box(g, paint(0x1d6a42, .5, .2), .15, .94, 0, .28, .12, .42)
    const print = label(512, 96, c => {
      rect(c, white, 0, 0, 512, 96)
      rect(c, '#1e5c96', 0, 0, 256, 32)
      rect(c, '#1d6a42', 256, 0, 256, 32)
      txt(c, '일반쓰레기', 128, 66, 32, ink, 800, ko)
      txt(c, '재활용품', 384, 66, 32, ink, 800, ko)
    })
    sheet(g, print, 0, .72, .248, .54, .10)
  }
}

export function installVending(g: Group) {
  const art = machineGraphics()

  // 2026 (and 2126 ruins): modern T-money / Credit Card IC vending machines & PET recycling bins
  const g2026 = group(g, 0, 0, 0)
  g2026.userData.eraTag = '2026'
  machine(g2026, art, 4.55, 1, false)
  sheet(g2026, coffee(), .24, 1.43, 5.166, .568, .681)
  machine(g2026, art, 3.21, 1, true)
  machine(g2026, art, -28.36, -1, false)
  recycle(g2026, 5.57, 1)
  recycle(g2026, -29.38, -1)
  const can = new Mesh(art.stock[9].bottle, art.stock[9].print)
  can.rotation.set(.17, .4, 1.58)
  can.position.set(.501, .029, 5.17)
  can.scale.set(.89, .72, .92)
  g2026.add(can)
  rod(g2026, silver, .464, .029, 5.187, .539, .029, 5.154, .026, 12)

  // 2000: Cash-only (coin + 1,000 KRW bill acceptor), no contactless card terminal
  const g2000 = group(g, 0, 0, 0)
  g2000.userData.eraTag = '2000'
  retroMachine(g2000, '2000', art, 4.55, 1, false)
  retroMachine(g2000, '2000', art, 3.21, 1, true)
  retroMachine(g2000, '2000', art, -28.36, -1, false)
  vintageBin(g2000, 5.57, 1, '2000')
  vintageBin(g2000, -29.38, -1, '2000')

  // 1980: Coin-only retro enamel vending machines (50원/100원), NO card reader, NO bill slot, NO LCD
  const g1980 = group(g, 0, 0, 0)
  g1980.userData.eraTag = '1980'
  retroMachine(g1980, '1980', art, 4.55, 1, false)
  retroMachine(g1980, '1980', art, 3.21, 1, true)
  retroMachine(g1980, '1980', art, -28.36, -1, false)
  vintageBin(g1980, 5.57, 1, '1980')
  vintageBin(g1980, -29.38, -1, '1980')
}
