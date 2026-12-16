import * as T from 'three'
import { ball, block, box, label, paint, random, rod } from './parts'
import { concrete, paving } from './surface'
import { buildConcourse } from './concourse'

const steel=paint(0x999997,.3,.78)
const offwhite=paint(0xdddacb)
const black=paint(0x242728)
const oxide=paint(0x4e463c,.84,.21)
const caution=paint(0xe9b229,.61,.08)
const tau=Math.PI*2

function tactile(root:T.Group) {
  const rnd=random(121)
  // Korean standard vivid yellow tactile paving blocks (점자블록)
  const tileMats=[0xf5c400,0xeebb00,0xffcc10,0xf0bf05,0xf7c818].map(c=>paint(c,.48,.06))
  const stud=new T.CylinderGeometry(.0105,.013,.0055,10)
  const surface=paint(0xffd21c,.38,.1)
  // A single 108 m bounding sphere kept every stud on both edges in view.
  // Short independent rows allow regular frustum culling in all three views.
  const row=()=>new T.InstancedMesh(stud,surface,40*25)
  let studs=row()
  let count=0
  const flush=()=>{
    studs.count=count
    studs.userData.studs=true
    root.add(studs)
    studs=row()
    count=0
  }
  const matrix=new T.Matrix4()
  const plate=(x:number,z:number) => {
    if(count===studs.instanceMatrix.count)flush()
    box(root,tileMats[Math.floor(rnd()*5)],x,.002,z,.298,.01,.298)
    for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++)
      studs.setMatrixAt(count++,matrix.makeTranslation(x+a*.054,.0097,z+b*.054))
  }
  for(const sign of [-1,1]) {
    for(let i=0;i<360;i++) {
      const z=-53.85+i*.3
      plate(3.18*sign,z)
      box(root,tileMats[i%4],2.997*sign,.002,z,.062,.01,.298)
      box(root,tileMats[i%4],2.992*sign,.009,z,.028,.005,.278)
    }
    for(let i=0;i<7;i++) {
      const x=sign*(1.047+.295*i)
      box(root,tileMats[0],x,.002,-11.25,.293,.01,.298)
      for(let j=-2;j<2;j++) box(root,tileMats[4],x,.009,-11.217+j*.069,.271,.005,.034)
    }
    for(const z of [-11.25,-11.55]) for(const x of [.15,.45,.75]) plate(sign*x,z)
    flush()
  }
}

function markings(root:T.Group) {
  const rand=random(3978)
  function stamp(text:string) {
    return label(768,224,c=>{
      c.fillStyle='#f2f4f0'
      c.fillRect(0,0,768,224)
      c.fillStyle='#00a84d'
      c.fillRect(7,7,754,210)
      c.fillStyle='#ffffff'
      c.textAlign='center'
      c.font='900 84px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
      c.fillText(text,384,108)
      c.font='bold 48px Arial'
      c.fillText('Boarding Point',384,182)
      c.globalCompositeOperation='destination-out'
      for(let i=0;i<9000;i++) c.fillRect(rand()*768,rand()*224,rand()**4*4,rand()*2.5)
      for(let i=0;i<110;i++) c.fillRect(rand()*768,rand()*224,rand()*42,rand()*2)
    })
  }
  const arrow=label(128,128,c=>{
    c.fillStyle='#fff5da'
    c.beginPath()
    c.moveTo(64,6)
    c.lineTo(125,67)
    c.lineTo(91,67)
    c.lineTo(91,120)
    c.lineTo(37,120)
    c.lineTo(37,67)
    c.lineTo(3,67)
    c.closePath()
    c.fill()
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<2400;i++)c.fillRect(rand()*128,rand()*128,rand()*3,rand()*2)
  })
  const mark=stamp('승 차 위 치')
  for(const m of [mark,arrow]) {
    m.transparent=true
    m.depthWrite=false
    m.opacity=.8
    m.roughness=.82
  }
  for(const s of [-1,1]) {
    for(let z=-50;z<=50;z+=5) {
      for(const [mat,d,w,h] of [[mark,0,.62,.18],[arrow,-.54,.17,.17],[arrow,.54,.17,.17]] as const) {
        const p=new T.Mesh(new T.PlaneGeometry(w,h),mat)
        p.position.set(s*2.766,.002,z+d)
        p.rotation.set(-Math.PI/2,0,-s*Math.PI/2)
        root.add(p)
      }
      for (const d of [-.74,.74]) {
        box(root,offwhite,s*2.49,.001,z+d,.72,.001,.035)
        box(root,offwhite,s*2.05,.001,z+d,.078,.001,.035)
      }
    }
  }
}

function stairwell(parent:T.Group, cx = 0, withConcourse = true) {
  const root = cx === 0 ? parent : new T.Group()
  if (cx !== 0) {
    root.position.set(cx, 0, 0)
    parent.add(root)
  }
  const ledge=paint(0x9fa4a3,.45,.38)
  // 30 walkable steps descending cleanly from 3F platform (Z = -12, Y = 0) to 2F concourse (Z = -21, Y = -4.85)
  for(let i=0;i<30;i++) {
    const y=-.1617*(i+1), z=-12-.3*(i+.5)
    box(root,paint(0x79766c),0,y-.097,z,2,.194,.304)
    box(root,steel,0,y,z-.125,1.994,.009,.048)
    box(root,caution,0,y+.004,z-.08,1.994,.008,.033)
    box(root,black,0,y+.003,z-.044,1.994,.006,.031)
  }
  const wall=label(512,512,c=>{
    const ko='"Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    // Iconic Seongsu stairwell two-tone ceramic brick tiles: warm terracotta top + pale mint-cream bottom
    c.fillStyle='#c48466'
    c.fillRect(0,0,512,168)
    c.fillStyle='#d5dfd4'
    c.fillRect(0,168,512,344)
    for(let row=0,y=0;y<512;row++,y+=24){
      c.fillStyle='#6c706a55'
      c.fillRect(0,y,512,2)
      const off=(row%2)*32
      for(let x=-32;x<544;x+=64) c.fillRect(x+off,y,2,24)
    }
    // Iconic Seongsu vintage framed "[뛰][지][맙][시][다]" tiles
    const chars=['뛰','지','맙','시','다']
    chars.forEach((ch,i)=>{
      const bx=34+i*90
      c.fillStyle='#1c1e1d'
      c.fillRect(bx,102,78,78)
      c.fillStyle='#f6f7f4'
      c.fillRect(bx+6,108,66,66)
      c.fillStyle='#181a19'
      c.textAlign='center'
      c.font='900 50px '+ko
      c.fillText(ch,bx+39,158)
    })
    // Backlit green Line 2 "→ ② 호선 갈아타는 곳" sign centered on the mint tiles
    c.fillStyle='#1a201d'
    c.fillRect(166,204,180,268)
    c.fillStyle='#24a846'
    c.fillRect(174,212,164,252)
    c.fillStyle='#ffffff'
    c.textAlign='center'
    c.font='900 44px Arial,sans-serif'
    c.fillText('→',256,256)
    c.beginPath(); c.arc(256,304,34,0,Math.PI*2); c.fill()
    c.fillStyle='#24a846'
    c.font='900 46px Arial,sans-serif'
    c.fillText('2',256,321)
    c.fillStyle='#ffffff'
    c.font='800 22px '+ko
    c.fillText('갈아타는 곳',256,372)
    c.font='600 15px Arial,sans-serif'
    c.fillText('Transfer to Line 2',256,396)
    c.fillText('1·2·3·4번 출구',256,434)
  },.35)
  // Upper lintel wall at top of concourse doorway (leaving full 2.6 m clear walk-through below Y = -2.25!)
  box(root,wall,0,-1.12,-20.9,2.1,2.2,.25)
  box(root,oxide,0,-.08,-20.674,1.99,.12,.22)
  box(root,paint(0xf3edc6,.5,0,3),0,-.15,-20.624,1.8,.06,.12)
  // Solid sloped concrete stringer walls (ExtrudeGeometry) running seamlessly from 3F parapet down to 2F concourse floor (-4.85)
  const stringerShape=new T.Shape()
  stringerShape.moveTo(-11.9,.88)
  stringerShape.lineTo(-21.05,.88)
  stringerShape.lineTo(-21.05,-4.85)
  stringerShape.lineTo(-19.5,-4.85)
  stringerShape.lineTo(-11.9,-.55)
  stringerShape.closePath()
  const stringerGeo=new T.ExtrudeGeometry(stringerShape,{depth:.12,bevelEnabled:false})
  // ExtrudeGeometry is in (X=Z_world, Y=Y_world, Z=thickness) -> rotate +90deg around Y so X_local -> -Z_world? Wait: rotateY(-PI/2) maps +X -> +Z, +Z -> -X
  stringerGeo.translate(0,0,-.06)
  stringerGeo.rotateY(-Math.PI/2)
  for(const s of [-1,1]) {
    const sw=new T.Mesh(stringerGeo,ledge)
    sw.position.set(s*1.0,0,0)
    root.add(sw)
    for(let i=0;i<15;i++) {
      const z=-12.25-.596*i
      box(root,offwhite,s*1.065,.501,z,.026,.815,.586)
      box(root,steel,s*1.062,.075,z,.05,.15,.596)
    }
    for(const y of [.87,1.04]) rod(root,steel,s*1.02,y,-11.97,s*1.02,y,-21.0,.044,12)
    // Continuous sloped stainless handrail anchored directly into the solid stringer wall
    rod(root,steel,s*.86,.91,-11.9,s*.86,-3.88,-20.85,.034,14)
    rod(root,steel,s*.86,.91,-11.9,s*1.02,.91,-12.02,.034,14)
    for(let i=0;i<7;i++) {
      const z=-12.05-i*1.44
      rod(root,steel,s*1.02,.04,z,s*1.02,1.04,z,.031)
      const y=.91+(z+11.9)*(-4.79/8.95)
      rod(root,steel,s*.86,y,z,s*.86,y-.09,z,.018)
      rod(root,steel,s*.86,y-.09,z,s*.98,y-.09,z,.018)
    }
    // Side guardrail collision only on main platform (oppositePlatform handles its own colliders in walk.ts)
    if(cx===0) block(s*1.06,-16.5,.16,9.0)
  }
  box(root,ledge,0,.49,-21.05,2.12,1,.12)
  box(root,steel,0,1,-21.05,2.19,.068,.157)
  if(cx===0) block(0,-21.05,2.12,.22)
  const exit=label(1024,256,c=>{
    c.fillStyle='#ffcf10'
    c.fillRect(0,0,1024,256)
    c.fillStyle='#181815'
    c.font='bold 104px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('↓ 나가는 곳',26,136)
    c.font='bold 42px Arial'
    c.fillText('Exit',245,210)
    c.font='bold 52px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('1·2·3·4번 출구',572,118)
    c.font='bold 34px Arial'
    c.fillText('Achasan-ro / Yeonmujang-gil',548,188)
  },.38)
  box(root,black,0,2.68,-11.79,2.1,.55,.16)
  box(root,exit,0,2.68,-11.701,2.05,.515,.012)
  for(const s of [-1,1]) rod(root,steel,.72*s,2.9,-11.79,.72*s,4,-11.79,.021)
  if(withConcourse) buildConcourse(parent)
}

function ends(root:T.Group) {
  const stop=label(512,256,c=>{
    c.fillStyle='#e8e6d9'
    c.fillRect(0,0,512,256)
    c.fillStyle='#b42e17'
    c.fillRect(6,6,500,156)
    c.fillStyle='white'
    c.font='bold 96px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('출입금지',62,122)
    c.fillStyle='#252525'
    c.font='bold 49px Arial'
    c.fillText('NO ENTRY',123,225)
  })
  for(const s of [-1,1]) {
    const z=s*53.72
    for(let i=-4;i<=4;i++) {
      rod(root,steel,i,0,z,i,1.25,z,.043,12)
      box(root,oxide,i,.04,z,.21,.08,.19)
    }
    for(let j=0;j<=3;j++) rod(root,steel,-4,.163+j*.36,z,4,.163+j*.36,z,.036,12)
    for(let j=-31;j<=31;j++) rod(root,steel,j*.125,.14,z,j*.125,1.22,z,.012,6)
    for(const x of [-2.5,.5,2.5]) box(root,stop,x,.858,z,.68,.34,.12)
  }
}

// Debris collects at posts and drainage channels, more rarely on the footway.
function traces(root:T.Group) {
  const rnd=random(7530)
  const colors=[0x946336,0xad7e35,0x6d5832,0x978448].map(c=>paint(c,.78,0))
  const leaf=new T.Shape()
  leaf.moveTo(-.03,0)
  leaf.lineTo(-.011,.012)
  leaf.lineTo(.014,.01)
  leaf.lineTo(.045,-.001)
  leaf.lineTo(0,-.013)
  leaf.closePath()
  const geo=new T.ShapeGeometry(leaf)
  for(let i=0;i<285;i++) {
    const x=(rnd()<.5?-1:1)*(rnd()<.75?3.47+rnd()*.16:.32+rnd()*2.5)
    const m=new T.Mesh(geo,colors[i%4])
    m.rotation.set(-1.54,0,rnd()*tau)
    m.position.set(x,.003,rnd()*105-52)
    m.scale.setScalar(.32+rnd()*.95)
    root.add(m)
  }
  const ticket=label(320,170,c=>{
    c.fillStyle='#e2c3a7'
    c.fillRect(0,0,320,170)
    c.fillStyle='#484039'
    c.font='bold 32px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('성수 → 1,400원',26,71)
    c.font='19px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('1회용 교통카드 · 서울교통공사 2호선',16,119)
  })
  for(const [x,z] of [[.51,6.78],[-1.196,-14.6],[2.81,25.6]]) {
    box(root,ticket,x,.002,z,.086,.046,.001,-Math.PI/2,0,-.57)
    ball(root,black,x+.019,.003,z+.002,.0016,.0007,.0016)
  }
}

export function buildDeck(root:T.Group) {
  const base=concrete('concrete_floor',0x747b84,.92,.8)
  const deck=concrete('concrete_floor',0xbcd8ff,.68,.6,'floor')
  const edge=concrete('concrete_floor_worn_001',0xffffff,1.18,.74,'edge')
  edge.color.multiplyScalar(2.35)
  for(const [x,w,z,d] of [[0,8.5,21,66],[0,8.5,-37.5,33.0],[2.625,3.25,-16.5,9.0],[-2.625,3.25,-16.5,9.0]]) {
    box(root,base,x,-.892,z,w,1.754,d)
    const side=Math.sign(x)
    paving(root,deck,x?side*1.985:0,z,x?1.97:5.94,d,3.54)
  }
  for(const s of [-1,1]) {
    paving(root,edge,s*3.61,0,1.28,108,2.32)
    for(const z of [-41.25,-28,-11.97,3.8,18.01,38.4,49]) {
      box(root,oxide,s*2.01,.0008,z,1.91,.001,.013)
    }
    box(root,black,s*3.58,.001,0,.052,.002,108)
    // Korean platform edge safety warning stripe (연단 안전선)
    box(root,paint(0xf5c400,.52,.06),s*3.45,.003,0,.14,.004,108)
    box(root,black,s*3.36,.003,0,.03,.004,108)
    box(root,paint(0xf5c400,.52,.06),s*4.127,.003,0,.11,.005,108)
    box(root,steel,s*4.22,.002,0,.047,.005,108)
    for(let i=-53;i<54;i++) {
      for(const d of [-.017,.017]) box(root,steel,s*3.58+d,.003,i+.5,.009,.007,.998)
      for(let j=0;j<16;j++) box(root,oxide,s*3.58,.004,i+j/16,.046,.006,.01)
    }
  }
  tactile(root)
  markings(root)
  stairwell(root, 0, true)
  stairwell(root, -12.075, false)
  ends(root)
  traces(root)
}
