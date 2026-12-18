import * as T from 'three'
import { block, box, label, paint, random, rod, slab } from './parts'
import { concrete, paving } from './surface'
import { suspendName } from './stationSigns'

const iron=paint(0x6b706d,.6,.45)
const galvanized=paint(0x8c9190,.37,.69)
const teal=paint(0x2f684c,.5,.22)
const cream=paint(0xd2d4ce,.58,.22)
const web=paint(0xa9aaa0,.68,.29)
const oxide=paint(0x68503f,.89,.24)
const rubber=paint(0x282727,.66,.09)
const milk=paint(0xe0e3dd,.53,.02)
const light=paint(0xe6fcff,.29,.07,6.7)
const rust=paint(0x91502a,.81,.18)
const lampX=2.97

const stainless=paint(0xcbd1ce,.24,.84)
const archGreen=paint(0x46966b,.42,.38)

function stationPost(root:T.Group,z:number,_band:T.Material,number:T.Material) {
  // Authentic Seongsu Station cylindrical brushed stainless-steel central pillar (no red stripes)
  block(0,z,.64,.64)
  rod(root,iron,0,0,z,0,.16,z,.25,24)
  rod(root,stainless,0,.16,z,0,3.56,z,.21,24)
  rod(root,web,0,3.44,z,0,3.62,z,.25,24)
  box(root,iron,0,3.56,z,.52,.05,.52)
  // Small green Line 2 '성수 211' badge mounted cleanly at eye level on the cylindrical pillar
  box(root,number,0,2.15,z,.14,.19,.44)
  const pipeX=-.16
  rod(root,galvanized,pipeX,.16,z-.18,pipeX,3.45,z-.18,.018,8)
}

function lighting(root:T.Group,x:number,z:number,dim:boolean) {
  for(const s of [-1,1]) {
    rod(root,iron,x,3.325,z+s*1.045,x,4.04,z+s*1.045,.013)
    box(root,web,x,3.292,z+s*1.045,.19,.1,.033)
  }
  box(root,iron,x,3.291,z,.131,.098,2.717)
  box(root,milk,x,3.237,z,.206,.032,2.73)
  for(const s of [-1,1]) {
    box(root,cream,x+s*.102,3.213,z,.014,.064,2.734,0,0,.32*s)
    for (const t of [-1,1]) {
      const a=x+t*.045
      rod(root,dim&&t<0?milk:light,a,3.198,z+s*.043,a,3.198,z+s*1.313,.021,10)
      for(const l of [.029,1.327]) box(root,cream,a,3.201,z+s*l,.058,.071,.038)
    }
  }
}

function frame(root:T.Group,z:number,detail:boolean) {
  // Seongsu Station outward-sloping gabled steel-truss canopy with open Warren web
  for(const s of [-1,1]) {
    const tilt=-.062*s
    const x=s*2.064
    // Bottom horizontal chord & sloped upper chord forming open steel truss
    box(root,cream,x,3.56,z,4.162,.052,.177)
    box(root,cream,x,4.02,z,4.18,.055,.177,0,0,tilt)
    for(let k=0;k<6;k++) {
      const w=.28+.68*k
      const yTop=4.145-w*.062
      box(root,web,w*s,(3.56+yTop)*.5,z,.034,yTop-3.56,.12)
      if(k<5) {
        const wNext=.28+.68*(k+1)
        const yNext=4.145-wNext*.062
        const aY=k%2===0?3.57:yTop
        const bY=k%2===0?yNext:3.57
        rod(root,iron,w*s,aY,z,wNext*s,bY,z,.022,6)
      }
    }
    if(!detail)continue
    for(const t of [-1,1]) {
      const side=z+t*.112
      box(root,iron,s*.248,3.68,z+.044*t,.438,.36,.024)
      for(let i=0;i<3;i++)for(const y of [3.55,3.78]) {
        rod(root,galvanized,s*(.109+i*.124),y,z+.05*t,s*(.109+i*.124),y,z+.083*t,.021,6)
      }
      // Knee brace, paired angle irons along the column web.
      if(z!==-16 && z!==64){
        box(root,web,s*.689,3.23,side,1.35,.084,.027,0,0,s*.44)
        box(root,cream,s*.697,3.206,side,1.36,.016,.084,0,0,s*.44)
      }
    }
    box(root,teal,4.058*s,3.82,z,.18,.31,.2)
    box(root,iron,4.148*s,3.82,z,.035,.34,.27)
    for(const y of [3.74,3.88])rod(root,oxide,4.149*s,y,z,4.189*s,y,z,.023,6)
  }
}

function cables(root:T.Group) {
  const rnd=random(46863)
  for(const side of [-1,1]) {
    // Paired cable trays, cross straps, insulated feeder bundles.
    const x=side*1.307
    for(const t of [-1,1])box(root,iron,x+.181*t,3.321,0,.022,.112,99.98)
    for(let i=0;i<5;i++)rod(root,i===3?oxide:rubber,x+.064*(i-2),3.315,-90,x+.064*(i-2),3.315,90,.029)
    for(let i=-248;i<=248;i++)box(root,web,x,3.277,i*.36,.385,.022,.036)
    rod(root,cream,side*.741,3.331,-90,side*.741,3.331,90,.051,12)
    rod(root,iron,side*.603,3.337,-90,side*.603,3.337,90,.032)
    rod(root,rubber,side*3.133,3.416,-90,side*3.133,3.416,90,.015,7)
    rod(root,iron,side*lampX,3.391,-90,side*lampX,3.391,90,.027)
    for(let z=-88;z<=88;z+=2) {
      box(root,galvanized,side*.998,3.249,z,1.225,.033,.045)
      for(const tx of [.47,1.565]) rod(root,iron,side*tx,3.235,z,side*tx,3.966,z,.011)
      rod(root,iron,side*.741,3.331,z-.044,side*.741,3.331,z+.046,.065)
    }
    for(let i=-22;i<22;i++) {
      const z=i*4
      lighting(root,side*lampX,z+2,i===5||i===-5)
      if(i%2!==0)continue
      const hang=.32+rnd()*.13
      for(let j=0;j<2;j++) {
        const curve=new T.CatmullRomCurve3([
          new T.Vector3(x,3.341,z+.45),
          new T.Vector3(x+side*.366,3.45,z+.52),
          new T.Vector3(side*2.41,3.69-hang,z+.71+j*.09),
          new T.Vector3(side*3.139,3.446,z+.7)
        ])
        root.add(new T.Mesh(new T.TubeGeometry(curve,11,.01+j*.004,5,false),j?rubber:oxide))
      }
    }
  }
}

export function buildCanopy(root:T.Group) {
  const band=label(512,256,c=>{
    c.fillStyle='#e0e3dc'
    c.fillRect(0,0,512,256)
    c.fillStyle='#b9382a'
    c.transform(1,0,-.84,1,0,0)
    for(let x=0;x<740;x+=155)c.fillRect(x,0,73,256)
  })
  const roofing=concrete('corrugated_iron',0x929589,1,.72)
  roofing.metalness=.24
  // Iconic Seongsu Station translucent emerald-green arched skylight roof panels over outer bays
  const greenSkylight=new T.MeshStandardMaterial({
    color:0x4db584,roughness:.24,metalness:.14,transparent:true,opacity:.48,side:T.DoubleSide,
  })
  const plate=label(128,168,c=>{
    c.fillStyle='#007a38'
    c.fillRect(0,0,128,168)
    c.fillStyle='#fff'
    c.font='bold 30px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('성 수',24,44)
    c.font='bold 56px Arial,sans-serif'
    c.fillText('211',16,126)
  })
  for(let z=-88;z<=88;z+=8){
    frame(root,z,true)
    if(z!==-16 && z!==64)stationPost(root,z,band,plate)
    else for(const s of [-1,1]) box(root,cream,s*1.002,2.167,z,.226,2.829,.25)
  }
  box(root,iron,0,4.22,0,.46,.18,180)
  for(const s of [-1,1]) {
    for(const w of [.28,1.21,2.24,3.27,4.078]) {
      const y=4.14-w*.062
      box(root,iron,w*s,y,0,.064,.144,180)
      box(root,web,w*s,y-.08,0,.138,.024,180)
    }
    for(let i=-45;i<45;i++) {
      const gap=(i+24)%8===0
      const z=i*2+1
      // Inner solid spine (x = ±1.06) + arched translucent light-green daylight dome over outer bays
      const innerSheet=box(root,roofing,s*1.06,4.17,z,2.14,.053,gap?.913:1.995,0,0,-.062*s)
      if(gap)innerSheet.position.z+=.54
      // Two-segment curved skylight arch matching Seongsu's arched translucent green canopy
      const midSkylight=box(root,greenSkylight,s*2.55,4.24,z,1.16,.035,gap?.913:1.995,0,0,.16*s)
      const outerSkylight=box(root,greenSkylight,s*3.62,4.08,z,1.18,.035,gap?.913:1.995,0,0,-.28*s)
      if(gap){midSkylight.position.z+=.54;outerSkylight.position.z+=.54}
      // Curved light-green steel arch ribs every 4 m
      if(i%2===0){
        rod(root,archGreen,s*2.02,4.12,z,s*2.65,4.34,z,.034,6)
        rod(root,archGreen,s*2.65,4.34,z,s*3.38,4.28,z,.034,6)
        rod(root,archGreen,s*3.38,4.28,z,s*4.12,3.94,z,.034,6)
      }
      box(root,teal,s*2.08,4.03,z+1,4.212,.131,.053,0,0,-.062*s)
      if(gap) box(root,iron,s*2.08,4.03,z+.08,4.212,.131,.054,0,0,-.062*s)
      box(root,oxide,s*4.124,3.91,z,.156,.055,.054)
    }
    box(root,teal,s*4.153,3.92,0,.11,.42,180)
    box(root,cream,s*4.163,3.72,0,.14,.05,180)
    box(root,rust,s*4.111,3.75,0,.018,.012,180)
    for(let z=-88;z<88;z+=8) {
      for(const t of [-1,1]) rod(root,iron,s*(t===1?.38:3.95),3.98,z,s*(t===1?3.95:.38),3.86,z+8,.017)
    }
  }
  cables(root)
}

export function opposite(root:T.Group) {
  const local=new T.Group()
  local.position.set(-12.075,0,0)
  root.add(local)
  const granite=concrete('concrete_floor_worn_001',0xe4e2d4,.98,.74,'edge')
  // Split opposite 3F platform deck cleanly around the symmetric stairwell floor hole (x_local in -1..+1, z in -21..-12)
  for(const [sx,sw,sz,sd] of [
    [0,7.45,-55.5,69],[2.3625,2.725,-16.5,9],[-2.3625,2.725,-16.5,9],
    [0,7.45,24.0,72],[2.3625,2.725,64.5,9],[-2.3625,2.725,64.5,9],[0,7.45,79.5,21],
  ]) {
    paving(local,granite,sx,sz,sw,sd,2.94)
    box(local,iron,sx,-.902,sz,sw,1.791,sd)
  }
  for(let i=-45;i<45;i++) {
    const z=i*2+.99
    box(local,i%4===0?web:iron,3.708,-.119,z,.066,.229,1.99)
    box(local,oxide,3.718,-.416,z,.091,.042,1.99)
    box(local,paint(0xbf6228),3.648,.003,z,.075,.007,1.995)
    for(let j=0;j<6;j++) {
      box(local,rubber,3.271,.003,z-.84+j*.329,.009,.005,.286)
      box(local,cream,3.548,.006,z-.842+j*.329,.137,.008,.048)
    }
    if(i%2===0) box(local,web,3.667,-.804,z,.185,1.33,.326)
  }
  for(const y of [-.33,-.405,-.504])rod(local,rubber,3.812,y,-90,3.812,y,90,.033)
  box(local,iron,0,3.895,0,7.38,.169,179)
  const name=label(768,260,c=>{
    c.fillStyle='#f4f6f4'
    c.fillRect(0,0,768,260)
    c.fillStyle='#1d2220'
    c.font='bold 88px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('성 수',274,92)
    c.fillStyle='#00a84d'
    c.fillRect(0,115,768,48)
    c.fillStyle='#ffffff'
    c.font='bold 34px Arial,sans-serif'
    c.fillText('211',354,151)
    c.fillStyle='#292b28'
    c.font='bold 54px Arial'
    c.fillText('Seongsu',270,224)
  },.52)
  for(const side of [-1,1]) {
    box(local,cautionPaint,side*3.04,0,0,.354,.018,180)
    for(const x of [.634,1.9,3.2]) box(local,web,side*x,3.755,0,.126,.193,179)
    box(local,teal,side*3.65,3.734,0,.134,.418,179)
  }
  const localLine=label(1088,350,c=>{
    c.fillStyle='#f4f6f4'
    c.fillRect(0,0,1088,350)
    c.fillStyle='#1e2422'
    c.fillRect(0,0,268,350)
    c.fillStyle='#00a84d'
    c.fillRect(268,0,58,350)
    c.fillStyle='white'
    c.font='bold 310px Arial'
    c.fillText('4',46,284)
    c.fillStyle='#1f2321'
    c.font='bold 78px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('2호선 성수지선 (4량 전용)',356,120)
    c.font='bold 50px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('용답 · 신답 · 용두 · 신설동 방면',356,220)
    c.fillStyle='#007a38'
    c.font='bold 38px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('승차 위치 4-1 ~ 7-4  ·  신설동행 환승',356,294)
  },.29)
  // The central columns are on an 8 m grid. Keep signs at least 15m clear of the stairwell exit sign (z = -11.79).
  for (const z of [-76,-60,-44,-28,4,12,28,44,60,76]) suspendName(local,z,3.83,name)
  for(let z=-88;z<=88;z+=8) {
    if(z===-16 || z===64) continue
    box(local,cream,0,1.814,z,.411,3.625,.411)
    box(local,teal,0,1.563,z,.426,1.182,.426)
    box(local,web,0,3.46,z,7.156,.317,.2)
    box(local,iron,0,.193,z,.521,.386,.524)
    for(const s of [-1,1])box(local,web,s*.664,3.155,z,1.339,.114,.163,0,0,s*.449)
    for(const s of [-1,1]) {
      box(local,iron,2.61,3.42,z+s*2,.162,.215,3.4)
      box(local,light,2.61,3.309,z+s*2,.106,.042,3.4)
    }
    if(z%16!==0 && z!==-8) {
      box(local,iron,1.7,2.74,z,.23,.739,2.24)
      box(local,localLine,1.823,2.74,z,2.17,.678,.014,0,Math.PI/2)
      for(const t of [-1,1])rod(local,iron,1.7,2.98,z+t*.908,1.7,3.906,z+t*.908,.024)
    }
  }
  return local
}
const cautionPaint=paint(0xce9e2f)
