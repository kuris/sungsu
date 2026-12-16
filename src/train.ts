import * as T from 'three'
import { box, label, paint, rod, slab } from './parts'
import { group, rect, sheet, txt } from './stationArt'
import { batchScene } from './batch'
import { compressCanvases } from './compress'
import { lightMaterials } from './materials'
import { nose, trainLength, trainSpeed } from './daylight'

const silver=paint(0xc1c4c1,.39,.57)
const shade=paint(0x7e8584,.42,.7)
const edge=paint(0xced3cf,.29,.76)
const rubber=paint(0x1b2122,.49,.2)
const enamel=paint(0xe3e1d4,.38,.24)
const seats=paint(0x1b6d4e,.72,.04)
const pinkSeat=paint(0xf27ea9,.68,.04)
const floorMat=paint(0xc4c8c6,.58,.08)
const interiorWall=paint(0xe6e8e4,.46,.12)
const line2=paint(0x00a84d,.42,.22)
const dark=paint(0x343536,.59,.54)
const warm=paint(0xfff6df,.46,.07,2.1)
const windscreen=paint(0x233238,.16,.55)
const glass=new T.MeshStandardMaterial({
  color:0x1a373b,roughness:.12,metalness:.33,transparent:true,opacity:.42,depthWrite:false
})
const count=trainLength/20

function screens() {
  const koFont='"Apple SD Gothic Neo","Malgun Gothic",sans-serif'
  const destination=label(800,140,c=>{
    rect(c,'#0b1010',0,0,800,140)
    rect(c,'#00a84d',11,10,284,120)
    txt(c,'2 호 선',152,62,64,'white',800,koFont)
    txt(c,'Line 2',151,112,30,'white')
    txt(c,'내선순환',550,58,76,'#a7ffbe',800,koFont)
    txt(c,'Seongsu · Euljiro',544,114,34,'#e4ffec')
    for(let j=0;j<800;j+=4)rect(c,'#0403028c',j,0,1,140)
    for(let j=0;j<140;j+=4)rect(c,'#04030277',0,j,800,1)
  },1.65)
  const notice=label(256,160,c=>{
    rect(c,'#fffaf2',0,0,256,160)
    rect(c,'#00a84d',0,0,256,60)
    txt(c,'교통약자석',128,33,38,'#fffaf2',800,koFont)
    txt(c,'Priority Seats',128,83,26)
    for (let i=0;i<4;i++){
      rect(c,'#007a38',18+i*57,105,49,49,7)
      txt(c,'♿',42+i*57,132,31,'white')
    }
  })
  const number=label(256,88,c=>{
    rect(c,'#111517',0,0,256,88)
    txt(c,'2114',128,45,62,'#5eff95')
  },1.65)
  const interiorLcd=label(512,128,c=>{
    rect(c,'#0c1216',0,0,512,128)
    rect(c,'#00a84d',0,0,512,26)
    txt(c,'이번 역 · This Stop',256,14,16,'#ffffff',700,koFont)
    txt(c,'211 성수  Seongsu',256,68,38,'#ffffff',900,koFont)
    txt(c,'뚝섬 ← [성수] → 건대입구',256,108,20,'#8effb8',700,koFont)
  },1.9)
  return {destination,notice,number,interiorLcd}
}

function chassis(g:T.Group,power:boolean) {
  box(g,dark,0,-.126,0,2.69,.284,19.57)
  box(g,shade,0,-.352,.42,2.34,.448,7.13)
  for(const z of [-6.67,6.67]) {
    box(g,dark,0,-.559,z,1.76,.489,3.24)
    for(const k of [-1,1]) {
      const dz=z+k*.99
      rod(g,dark,-.689,-.68,dz,.689,-.68,dz,.416,16)
      rod(g,shade,-.821,-.68,dz,.821,-.68,dz,.18,12)
    }
  }
  slab(g,silver,0,2.496,0,2.849,.46,19.55,.213)
  box(g,shade,0,2.785,0,1.84,.204,4.9)
  box(g,silver,0,2.897,0,1.789,.042,4.64)
  for(let i=-12;i<=12;i++)box(g,dark,0,2.801,i*.176,1.848,.107,.081)
  if(power) {
    box(g,dark,0,2.744,5.72,1.629,.144,1.994)
    for(const s of [-1,1]){
      const x=s*.24
      rod(g,dark,x,2.785,5.34,x,3.43,6.71,.046)
      rod(g,dark,x,3.43,6.71,x,3.935,5.47,.032)
      rod(g,shade,x,3.43,6.71,x,3.924,5.71,.021)
    }
    for(const k of [-1,1])rod(g,dark,-.786,3.97,5.6+k*.129,.786,3.97,5.6+k*.129,.025)
  }
}

const vintageGreen=paint(0x165232,.38,.36)
const vintageRoof=paint(0x6e7476,.62,.32)
const vintageWhite=paint(0xf2f4ec,.34,.18)

// Geometry inside the cars continues behind the tinted sliding windows.
function carriage(g:T.Group,i:number,art:ReturnType<typeof screens>,total=count,vintage=false) {
  const bodyMat=vintage?vintageGreen:silver
  const stripeMat=vintage?vintageWhite:line2
  const roofMat=vintage?vintageRoof:silver
  chassis(g,vintage?i===1||i===2:i%3===2)
  if(vintage) slab(g,roofMat,0,2.496,0,2.852,.462,19.56,.213)
  // Interior non-slip floor, bright ceiling panel & central vertical stainless stanchion poles
  box(g,floorMat,0,.04,0,2.72,.04,19.3)
  box(g,interiorWall,0,2.28,0,2.62,.04,19.3)
  for(const z of [-5,0,5]) {
    rod(g,edge,0,.06,z,0,2.26,z,.024,8)
  }
  const cab=i===0||i===total-1
  for(const s of [-1,1]) {
    const side=group(g,s*1.426,0,0,s*Math.PI/2)
    box(side,bodyMat,0,.332,0,19.511,.802,.044)
    box(side,bodyMat,0,2.141,0,19.501,.531,.054)
    box(side,stripeMat,0,.44,.025,19.52,vintage?.22:.26,.011)
    if(!vintage){
      box(side,enamel,0,.58,.026,19.52,.038,.01)
      box(side,line2,0,2.31,.031,19.52,.11,.008)
    }
    box(side,edge,0,.032,.047,19.53,.049,.054)
    rod(side,warm,-9.653,2.196,-.754,9.653,2.196,-.754,.045)
    for(const t of [-1,1])box(side,bodyMat,9.132*t,1.288,0,1.244,1.31,.057)
    for(const x of [-7.5,-2.5,2.5,7.5]) {
      box(side,bodyMat,x,1.323,0,2.061,1.22,.058)
      box(side,rubber,x,1.065,.036,1.397,2.075,.038)
      // Interior above-door Seoul Metro LCD route display facing inward (2026 only)
      if(!vintage) sheet(side,art.interiorLcd,x,2.06,-2.78,1.16,.28)
      for(const d of [-1,1]) {
        const px=x+.34*d
        box(side,vintage?bodyMat:shade,px,1.067,.063,.656,2.034,.029)
        box(side,vintage?bodyMat:edge,px,1.062,.08,.638,1.997,.01)
        if(vintage) box(side,vintageWhite,px,.44,.088,.64,.22,.008)
        slab(side,rubber,px,1.362,.095,.463,1.058,.039,.019)
        box(side,windscreen,px,1.36,.119,.402,.976,.015)
        if(!vintage){
          box(side,enamel,px,1.255,.129,.391,.093,.004)
          box(side,line2,px,1.257,.132,.381,.034,.003)
        }
        box(side,shade,px+d*.307,1.057,.087,.024,2,.025)
        box(side,rubber,px+d*.374,.89,.079,.026,.26,.012)
      }
      box(side,dark,x,2.18,.041,.056,.122,.042)
      box(side,paint(0xd47345,.26,.32),x,2.188,.066,.04,.064,.021)
    }
    for(const x of [-5,0,5]) {
      // Brushed stainless under-seat skirt + 6-seat Line 2 green bench + 1 pink pregnant-priority seat (임산부 배려석)
      box(side,edge,x,.21,-2.42,3.26,.28,.44)
      box(side,seats,x+.24,.445,-2.383,2.78,.173,.516)
      box(side,seats,x+.24,.729,-2.574,2.78,.526,.126)
      box(side,pinkSeat,x-1.39,.448,-2.383,.49,.176,.52)
      box(side,pinkSeat,x-1.39,.729,-2.574,.49,.526,.128)
      box(side,pinkSeat,x-1.39,.062,-1.96,.48,.006,.34)
      // Overhead stainless luggage rack bars above windows
      rod(side,edge,x-1.5,1.96,-2.46,x+1.5,1.96,-2.46,.018,6)
      rod(side,edge,x-1.5,1.96,-2.28,x+1.5,1.96,-2.28,.018,6)
      for(const y of [.749,1.858])box(side,rubber,x,y,.019,3.005,.066,.053)
      for(const d of [-1,1]){
        box(side,glass,x+d*.741,1.306,.032,1.47,1.08,.012)
        box(side,shade,x+d*1.464,1.306,.035,.039,1.124,.051)
        rod(side,edge,x+d*1.487,.343,-.457,x+d*1.487,2.201,-.457,.021)
        // Curved stainless seat-end armrest partition
        box(side,edge,x+d*1.63,.66,-2.38,.035,.52,.48)
      }
      box(side,rubber,x,1.298,.048,.051,1.092,.041)
      box(side,edge,x+.004,1.29,.069,.023,1.094,.015)
      box(side,shade,x,1.004,.039,2.93,.024,.022)
      // Seoul Metro Line 2 green-and-white grab-handle straps
      for(let j=-3;j<=3;j++) {
        const dx=x+.386*j
        box(side,enamel,dx,2.033,-.726,.028,.297,.025)
        rod(side,line2,dx,1.909,-.726,dx-.062,1.808,-.726,.016,5)
        rod(side,line2,dx,1.909,-.726,dx+.062,1.808,-.726,.016,5)
        box(side,line2,dx,1.808,-.726,.125,.024,.025)
      }
    }
    sheet(side,art.destination,4.383,2.122,.06,1.39,.244)
    sheet(side,art.notice,-5.963,1.236,.058,.46,.287)
    const plate=label(128,128,c=>{
      rect(c,'#383f42',0,0,128,128)
      txt(c,String(i+1),64,66,95,'#fffff8')
    })
    sheet(side,plate,8.435,1.809,.056,.228,.228)
    if(cab) {
      const end=(i===0?-1:1)*s
      box(side,rubber,end*9.082,1.406,.04,.692,1.268,.042)
      box(side,windscreen,end*9.082,1.418,.067,.642,1.184,.025)
    }
  }
  for(const d of [-1,1]) {
    box(g,vintage?vintageGreen:shade,0,1.203,d*9.702,2.815,2.435,.079)
    if((i===0 && d===1)||(i===total-1 && d===-1))continue
    box(g,rubber,0,1.028,d*9.862,1.876,2.269,.274)
    for(let j=0;j<3;j++)box(g,dark,0,1.056,d*(9.775+j*.092),1.972,2.367,.045)
  }
  if(cab) noseEnd(g,i===0,art,vintage)
}

function noseEnd(g:T.Group,lead:boolean,art:ReturnType<typeof screens>,vintage=false) {
  // Seoul Metro Line 2 front cab: 2026 VVVF ('2008') or 1980 inaugural dark-green resistance cab ('2001')
  const n=group(g,0,0,lead?9.75:-9.75,lead?0:Math.PI)
  const cabBody=vintage?vintageGreen:paint(0xf2f4f2,.32,.2)
  const frontV=vintage?label(512,256,c=>{
    rect(c,'#165232',0,0,512,256)
    rect(c,'#f2f4ec',0,92,512,56)
    txt(c,'2001',256,192,66,'#f2f4ec',900,'Arial,sans-serif')
  }):label(512,256,c=>{
    rect(c,'#f2f4f2',0,0,512,256)
    // Iconic Line 2 green V-shaped lower nose band
    c.fillStyle='#00a84d'
    c.beginPath()
    c.moveTo(0,24); c.lineTo(72,24); c.lineTo(138,142); c.lineTo(374,142)
    c.lineTo(440,24); c.lineTo(512,24); c.lineTo(512,96); c.lineTo(408,224)
    c.lineTo(104,224); c.lineTo(0,96); c.closePath()
    c.fill()
    // Seoul Metro circular emblem above the green V-band
    c.fillStyle='#1b5896'
    c.beginPath(); c.arc(256,78,34,0,Math.PI*2); c.fill()
    txt(c,'S',256,81,44,'#ffffff',900,'Arial,sans-serif')
    // Centered white '2008' train number on the green band
    txt(c,'2008',256,184,68,'#ffffff',900,'Arial,sans-serif')
  })
  slab(n,cabBody,0,1.273,0,2.88,2.758,.449,.204)
  if(vintage){
    // Authentic 1980-1982 Seoul Line 2 3-window front face: centered silver-framed gangway door + twin cab windows + twin round headlights
    box(n,edge,0,1.38,.235,.82,1.88,.045)
    box(n,vintageGreen,0,1.38,.25,.72,1.78,.03)
    box(n,windscreen,0,1.72,.268,.56,.78,.022)
    for(const s of [-1,1]){
      box(n,edge,s*.96,1.66,.24,.78,.94,.04)
      box(n,windscreen,s*.96,1.66,.26,.68,.84,.022)
      // Twin stacked round chrome-bezel headlights/taillights
      for(const dx of [-.14,.14]){
        rod(n,edge,s*.92+dx,.68,.23,s*.92+dx,.68,.275,.105,14)
        rod(n,lead?paint(0xffefc5,.2,.2,6.0):paint(0xcb2208,.2,.2,3.2),s*.92+dx,.68,.27,s*.92+dx,.68,.288,.078,12)
      }
    }
    sheet(n,frontV,0,.64,.242,2.74,.56)
    box(n,shade,0,-.187,.01,2.564,.388,.272)
    box(n,dark,0,-.184,.198,.698,.457,.262)
    sheet(n,art.destination,0,2.371,.287,1.46,.246)
    return
  }
  slab(n,rubber,0,1.62,.175,2.72,1.92,.195,.095)
  slab(n,windscreen,0,1.58,.25,2.56,1.28,.085,.038)
  box(n,shade,0,1.58,.302,.042,1.29,.025)
  sheet(n,frontV,0,.46,.242,2.74,1.12)
  box(n,shade,0,-.187,.01,2.564,.388,.272)
  box(n,dark,0,-.184,.198,.698,.457,.262)
  sheet(n,art.destination,.0,2.371,.287,1.46,.246)
  for(const s of [-1,1]) {
    box(n,lead?paint(0xffefc5,.2,.2,6.3):paint(0xcb2208,.2,.2,3),s*.86,.96,.282,.38,.13,.021)
    rod(n,rubber,s*.713,.98,.316,s*.366,1.34,.316,.019)
    box(n,dark,s*.488,1.21,.339,.734,.032,.026,0,0,s*.211)
    box(n,edge,s*.835,-.485,.026,.689,.352,.257,.34)
  }
}

// Export AAA high-poly 1980 inaugural 4-car dark-green Line 2 train sharing exact carriage/bogie/interior craft
export function buildVintage1980Train(root:T.Group) {
  const art=screens()
  const tg=group(root,5.99,0,24)
  for(let i=0;i<4;i++) carriage(group(tg,0,0,-10-i*20),i,art,4,true)
}

export async function passingTrain(scene:T.Scene,probes:T.Data3DTexture) {
  const root=new T.Group()
  const art=screens()
  for(let i=0;i<count;i++)carriage(group(root,0,0,-10-i*20),i,art)
  const cars=await batchScene(root)
  scene.add(cars)
  cars.traverse(o=>{
    if(o instanceof T.Mesh) {
      o.castShadow=false
      o.material=o.material.clone()
    }
  })
  await compressCanvases([cars])
  lightMaterials(cars,probes,true)
  return (t:number)=>{
    const front=((t+7)%58)*trainSpeed-180
    cars.position.set(-5.99,0,front)
    nose.value=front
    cars.visible=front<trainLength+180
  }
}
