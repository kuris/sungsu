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
    for(let i=0;i<600;i++) {
      const z=-89.85+i*.3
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
    for(let z=-85;z<=85;z+=5) {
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

function stairwellFar(parent:T.Group, cx = 0) {
  // Real Seongsu second end-of-platform stairwell (z = +60 .. +69) descending from 3F (y = 0) to 2F transfer concourse (y = -4.85)
  const root = new T.Group()
  root.position.set(cx, 0, 0)
  parent.add(root)
  const ledge=paint(0x9fa4a3,.45,.38)
  for(let i=0;i<30;i++) {
    const y=-.1617*(i+1), z=60+.3*(i+.5)
    box(root,paint(0x79766c),0,y-.097,z,2,.194,.304)
    box(root,steel,0,y,z+.125,1.994,.009,.048)
    box(root,caution,0,y+.004,z+.08,1.994,.008,.033)
    box(root,black,0,y+.003,z+.044,1.994,.006,.031)
  }
  const lintel=label(512,512,c=>{
    const ko='"Apple SD Gothic Neo","Malgun Gothic",sans-serif'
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
    c.fillStyle='#1a201d'
    c.fillRect(106,204,300,268)
    c.fillStyle='#24a846'
    c.fillRect(114,212,284,252)
    c.fillStyle='#ffffff'
    c.textAlign='center'
    c.font='900 44px Arial,sans-serif'
    c.fillText('↔',256,260)
    c.font='800 32px '+ko
    c.fillText('건너편 승강장 환승',256,336)
    c.font='600 22px '+ko
    c.fillText('1·2번 ↔ 3·4번(성수지선)',256,396)
  },.35)
  box(root,lintel,0,-1.12,68.9,2.1,2.2,.25)
  const stringerShape=new T.Shape()
  stringerShape.moveTo(59.9,.88)
  stringerShape.lineTo(69.05,.88)
  stringerShape.lineTo(69.05,-4.85)
  stringerShape.lineTo(67.5,-4.85)
  stringerShape.lineTo(59.9,-.55)
  stringerShape.closePath()
  const stringerGeo=new T.ExtrudeGeometry(stringerShape,{depth:.12,bevelEnabled:false})
  stringerGeo.translate(0,0,-.06)
  stringerGeo.rotateY(-Math.PI/2)
  for(const s of [-1,1]) {
    const sw=new T.Mesh(stringerGeo,ledge)
    sw.position.set(s*1.0,0,0)
    root.add(sw)
    for(const y of [.87,1.04]) rod(root,steel,s*1.02,y,59.97,s*1.02,y,69.0,.044,12)
    rod(root,steel,s*.86,.91,59.9,s*.86,-3.88,68.85,.034,14)
    if(cx===0) block(s*1.06,64.5,.16,9.0)
  }
  box(root,ledge,0,.49,69.05,2.12,1,.12)
  box(root,steel,0,1,69.05,2.19,.068,.157)
  if(cx===0) block(0,69.05,2.12,.22)
  const exit=label(1024,256,c=>{
    c.fillStyle='#00a84d'
    c.fillRect(0,0,1024,256)
    c.fillStyle='#181d1a'
    c.fillRect(0,0,1024,18)
    c.fillStyle='#ffffff'
    c.textAlign='center'
    c.font='bold 74px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('↓ 건너편 승강장 · 환승 연결통로',512,112)
    c.font='bold 42px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText(cx===0 ? '3·4번 승강장 (성수지선 4량) 방면' : '1·2번 승강장 (2호선 본선) 방면',512,192)
  },.38)
  box(root,black,0,2.68,59.79,2.4,.55,.16)
  box(root,exit,0,2.68,59.701,2.35,.515,.012)
  for(const s of [-1,1]) rod(root,steel,.78*s,2.9,59.79,.78*s,4,59.79,.021)
}

function transferConcourse2(parent:T.Group) {
  // 2F North/End Transfer Concourse connecting Stairwell 3 (x=0), Stairwell 4 (x=-12.075),
  // and both 1F Achasan-ro sidewalk exit stairs (x=-17.2 and x=+9.5) at z=69..75, y=-4.85
  const g=new T.Group()
  g.name='성수역・2층환승통로(10-4)'
  parent.add(g)
  const y=-4.85, ceilY=-2.25
  const wallH=ceilY-y, wallMid=(y+ceilY)*.5
  const ko='"Apple SD Gothic Neo","Malgun Gothic",sans-serif'
  const darkMetal=paint(0x252b29,.44,.58)
  const brushed=paint(0xc4c9c7,.28,.80)
  const railMat=paint(0x9fa4a3,.45,.38)
  const yellow=paint(0xf5c400,.48,.06)
  const cardGlow=paint(0x16d86c,.22,.1,2.2)
  const ledMat=paint(0xf6fffc,.12,.04,4.8)
  const gateGlass=new T.MeshStandardMaterial({
    color:0xaed8e8,roughness:.12,metalness:.2,transparent:true,opacity:.48
  })

  // Crisp ceramic tile wall texture matching real Seongsu Line 2 concourse walls
  const concWallTex=label(512,512,c=>{
    c.fillStyle='#e2e6e3'
    c.fillRect(0,0,512,300)
    c.fillStyle='#cfd7d2'
    c.fillRect(0,300,512,212)
    c.fillStyle='#00a84d'
    c.fillRect(0,292,512,14)
    for(let ry=0;ry<512;ry+=64){
      c.fillStyle='rgba(50,60,55,0.16)'
      c.fillRect(0,ry,512,2)
      const off=(Math.floor(ry/64)%2)*64
      for(let rx=-64;rx<576;rx+=128) c.fillRect(rx+off,ry,2,64)
    }
    const gr=c.createLinearGradient(0,440,0,512)
    gr.addColorStop(0,'rgba(24,28,26,0)')
    gr.addColorStop(1,'rgba(24,28,26,0.22)')
    c.fillStyle=gr; c.fillRect(0,440,512,72)
  })
  concWallTex.roughness=.52
  concWallTex.metalness=.06
  if(concWallTex.map){
    concWallTex.map.wrapS=concWallTex.map.wrapT=T.RepeatWrapping
    concWallTex.map.repeat.set(3,1)
  }

  const floor=concrete('concrete_floor_worn_001',0xcbc8be,.88,.48,'floor')
  const cx=-3.8, totalW=29.2
  paving(g,floor,cx,72.0,totalW,6.0,2.8,y)
  box(g,paint(0x787c7a,.85),cx,y-.16,72.0,totalW+.2,.3,6.2)
  box(g,paint(0xd0d6d4,.52,.22),cx,ceilY,72.0,totalW+.2,.16,6.2)

  // Suspended aluminum louver baffles & bright recessed LED ceiling light strips
  for(let lx=-17.6;lx<=10.0;lx+=1.15){
    box(g,paint(0x8d9692,.48,.42),lx,ceilY-.10,72.0,.06,.12,5.8)
  }
  for(const lz of [70.6,73.4]){
    for(const lx of [-15.2,-9.8,-4.2,1.4,7.0]){
      box(g,darkMetal,lx,ceilY-.11,lz,3.6,.05,.24)
      box(g,ledMat,lx,ceilY-.14,lz,3.4,.025,.16)
    }
  }

  // Yellow tactile guidance strips linking both platform stairs and both exit stairs
  box(g,yellow,cx,y+.006,71.8,26.8,.01,.32)
  for(const tx of [-12.075,0]){
    box(g,yellow,tx,y+.006,70.4,.32,.01,2.8)
  }
  for(const tx of [-17.2,9.5]){
    box(g,yellow,tx,y+.006,73.4,.32,.01,3.2)
  }

  // South wall (z=69.05) open at stair4 (x=-12.075±1.05) and stair3 (x=0±1.05)
  for(const [sx,sw] of [[-15.7625,5.275],[-6.0375,9.975],[5.925,9.75]] as const){
    box(g,concWallTex,sx,wallMid,69.05,sw,wallH,.18)
    box(g,darkMetal,sx,y+.09,69.15,sw,.18,.04)
  }
  // North wall (z=74.95) open at exitWest2 (x=-17.2±1.05) and exitEast2 (x=+9.5±1.05)
  for(const [nx,nw] of [[-3.85,24.6],[-18.325,.15],[10.675,.25]] as const){
    box(g,concWallTex,nx,wallMid,74.95,nw,wallH,.18)
    box(g,darkMetal,nx,y+.09,74.85,nw,.18,.04)
  }
  // East & west end walls
  for(const ex of [10.8,-18.4]){
    box(g,concWallTex,ex,wallMid,72.0,.18,wallH,6.0)
    box(g,darkMetal,ex-(ex>0?.10:-.10),y+.09,72.0,.04,.18,6.0)
  }

  // Paid-to-unpaid fare gate (개찰구) turnstile banks separating transfer aisle from street exits
  const addTurnstileBank=(gx:number)=>{
    // 3 sleek stainless turnstile housings leaving 2 wide walkable lanes (z=70.9 and z=72.9)
    for(const gz of [69.9,71.9,73.9]){
      box(g,brushed,gx,y+.50,gz,.26,1.0,1.22)
      box(g,darkMetal,gx,y+.99,gz,.28,.05,1.26)
      // Angled T-money card reader pads on both ends
      for(const sz of [-.58,.58]){
        box(g,darkMetal,gx,y+.96,gz+sz,.24,.10,.16)
        box(g,cardGlow,gx,y+1.015,gz+sz,.16,.02,.11)
      }
      // Side flap barriers
      if(gz<73.5) box(g,gateGlass,gx,y+.56,gz+.98,.03,.66,.58)
    }
    // Overhead "개찰구 / T-money" suspended header
    const gateSign=label(512,112,c=>{
      c.fillStyle='#18201e'; c.fillRect(0,0,512,112)
      c.fillStyle='#00a84d'; c.fillRect(0,96,512,16)
      c.fillStyle='#ffffff'; c.textAlign='center'
      c.font='900 44px '+ko
      c.fillText('개 찰 구  ·  Exit Gates',256,64)
    },.45)
    for(const sz of [70.2,73.6]) rod(g,darkMetal,gx,ceilY-.12,sz,gx,y+2.25,sz,.022,6)
    box(g,darkMetal,gx,y+2.18,71.9,.10,.36,3.8)
    box(g,gateSign,gx+.06,y+2.18,71.9,.02,.32,3.6,0,Math.PI/2)
    box(g,gateSign,gx-.06,y+2.18,71.9,.02,.32,3.6,0,-Math.PI/2)
  }
  addTurnstileBank(5.9)
  addTurnstileBank(-14.6)

  // Suspended directional signs at both stair landings
  const makeHangingSign=(tx:number,text:string,sub:string,bg='#00a84d')=>{
    const mat=label(768,160,c=>{
      c.fillStyle=bg; c.fillRect(0,0,768,160)
      c.fillStyle='#182420'; c.fillRect(0,0,768,14)
      c.fillStyle='#ffffff'; c.textAlign='center'
      c.font='900 44px '+ko
      c.fillText(text,384,78)
      c.font='700 28px '+ko
      c.fillText(sub,384,128)
    },.42)
    for(const ox of [-.95,.95]) rod(g,darkMetal,tx+ox,ceilY-.12,71.2,tx+ox,y+2.28,71.2,.02,6)
    box(g,darkMetal,tx,y+2.14,71.2,2.45,.42,.12)
    box(g,mat,tx,y+2.14,71.27,2.38,.37,.015)
    box(g,mat,tx,y+2.14,71.13,2.38,.37,.015)
  }
  makeHangingSign(0,'↑ 1·2번 승강장 (본선)','건대입구·잠실 / 뚝섬·왕십리')
  makeHangingSign(-12.075,'↑ 3·4번 승강장 (성수지선)','용답 · 신답 · 용두 · 신설동 (4량)')

  // Backlit Seoul Metro Line 2 route map & fare board centered on north wall
  const mapBoard=label(1024,512,c=>{
    c.fillStyle='#f4f6f4'; c.fillRect(0,0,1024,512)
    c.fillStyle='#00a84d'; c.fillRect(0,0,1024,84)
    c.fillStyle='#ffffff'; c.textAlign='center'
    c.font='900 44px '+ko
    c.fillText('서울 지하철 2호선 노선 안내  ·  성수역 (211)',512,56)
    // Main loop line
    c.strokeStyle='#00a84d'; c.lineWidth=18
    c.beginPath(); c.moveTo(88,240); c.lineTo(936,240); c.stroke()
    // Seongsu branch line rising upward
    c.beginPath(); c.moveTo(512,240); c.lineTo(512,150); c.lineTo(820,150); c.stroke()
    const mainStations:[string,number][]=[['왕십리',160],['뚝섬',336],['성수',512],['건대입구',688],['잠실',864]]
    for(const [nm,sx] of mainStations){
      c.fillStyle=nm==='성수'?'#ffcf10':'#ffffff'
      c.strokeStyle='#00723b'; c.lineWidth=6
      c.beginPath(); c.arc(sx,240,nm==='성수'?20:14,0,Math.PI*2); c.fill(); c.stroke()
      c.fillStyle='#18201e'; c.font=(nm==='성수'?'900 32px ':'700 26px ')+ko
      c.fillText(nm,sx,300)
    }
    const branchStations:[string,number][]=[['용답',600],['신답',676],['용두',748],['신설동',820]]
    for(const [nm,sx] of branchStations){
      c.fillStyle='#ffffff'; c.strokeStyle='#00723b'; c.lineWidth=5
      c.beginPath(); c.arc(sx,150,11,0,Math.PI*2); c.fill(); c.stroke()
      c.fillStyle='#24302c'; c.font='700 22px '+ko
      c.fillText(nm,sx,124)
    }
    c.fillStyle='#e8eeea'; c.fillRect(48,350,928,120)
    c.fillStyle='#1e2824'; c.font='800 30px '+ko
    c.fillText('기본운임 (교통카드) : 일반 1,400원  ·  청소년 800원  ·  어린이 500원',512,402)
    c.fillStyle='#00723b'; c.font='700 24px '+ko
    c.fillText('성수지선(신설동행) 4번 승강장 (4-1 ~ 7-4) 이용',512,446)
  },.42)
  box(g,darkMetal,-6.04,y+1.45,74.82,3.4,1.72,.08)
  box(g,mapBoard,-6.04,y+1.45,74.77,3.26,1.58,.02)

  // T-money card reload kiosks near both exit areas
  const addKiosk=(kx:number)=>{
    box(g,paint(0x284e82,.38,.28),kx,y+.92,74.56,.78,1.84,.54)
    const screen=label(256,320,c=>{
      c.fillStyle='#102848'; c.fillRect(0,0,256,320)
      c.fillStyle='#1da8e8'; c.fillRect(16,20,224,62)
      c.fillStyle='#ffffff'; c.textAlign='center'
      c.font='900 28px '+ko; c.fillText('교통카드 충전',128,62)
      c.fillStyle='#dceeff'; c.font='700 22px '+ko
      c.fillText('1회용 · 정기권 발급',128,140)
      c.fillStyle='#16d86c'; c.fillRect(44,196,168,58)
      c.fillStyle='#0c1a14'; c.font='900 24px '+ko
      c.fillText('T-money 충전',128,234)
    },.65)
    box(g,screen,kx,y+1.26,74.28,.56,.70,.02)
  }
  addKiosk(7.35)
  addKiosk(-15.85)

  // Red Korean fire hydrant cabinet (소화전함) + stainless recycling bin + waiting bench
  const hydrantFace=label(256,384,c=>{
    c.fillStyle='#c62018'; c.fillRect(0,0,256,384)
    c.fillStyle='#ffffff'; c.fillRect(12,12,232,360)
    c.fillStyle='#c62018'; c.fillRect(20,20,216,344)
    c.fillStyle='#ffffff'; c.fillRect(36,48,184,74)
    c.fillStyle='#c62018'; c.textAlign='center'; c.font='900 44px '+ko
    c.fillText('소 화 전',128,100)
    c.fillStyle='#ffcf10'; c.fillRect(52,164,152,10)
    c.fillStyle='#ffffff'; c.font='900 38px Arial,sans-serif'
    c.fillText('119',128,262)
  },.12)
  box(g,paint(0xc62018,.38,.22),-3.4,y+.72,74.74,.52,1.44,.32)
  box(g,hydrantFace,-3.4,y+.72,74.57,.44,1.32,.02)

  // Recycling bin near north wall
  box(g,paint(0x555b59,.48,.52),-8.6,y+.50,74.66,.66,1.0,.46)
  box(g,paint(0x0b7cb2,.42,.22),-8.76,y+.88,74.66,.26,.16,.38)
  box(g,paint(0x1f804c,.42,.22),-8.44,y+.88,74.66,.26,.16,.38)

  // Waiting bench against the south wall between both stair landings
  box(g,brushed,-6.04,y+.43,69.52,2.4,.08,.50)
  for(const bx of [-7.0,-5.08]) box(g,darkMetal,bx,y+.21,69.52,.10,.42,.42)
  box(g,paint(0x1f7a4a,.44,.22),-6.04,y+.76,69.30,2.4,.32,.08)

  // Add 1F Achasan-ro sidewalk exit stairs descending z=75.0 (y=-4.85) -> z=86.5 (y=-11.2)
  const addEndExit=(ex:number,title:string,sub:string)=>{
    const eg=new T.Group()
    eg.position.set(ex,0,0)
    g.add(eg)
    const steps=32, run=11.5, drop=6.35
    const dz=run/steps, dy=drop/steps
    for(let i=0;i<steps;i++){
      const sy=y-dy*(i+1), sz=75.0+dz*(i+.5)
      box(eg,paint(0x79766c),0,sy-.12,sz,2.04,.24,dz+.02)
      box(eg,steel,0,sy,sz+dz*.42,2.02,.009,.045)
      box(eg,caution,0,sy+.004,sz+dz*.26,2.02,.008,.032)
    }
    const strShape=new T.Shape()
    strShape.moveTo(74.9,y+.95)
    strShape.lineTo(86.6,-11.2+.95)
    strShape.lineTo(86.6,-11.2-.25)
    strShape.lineTo(74.9,y-.25)
    strShape.closePath()
    const strGeo=new T.ExtrudeGeometry(strShape,{depth:.14,bevelEnabled:false})
    strGeo.translate(0,0,-.07)
    strGeo.rotateY(-Math.PI/2)
    for(const s of [-1,1]){
      const sw=new T.Mesh(strGeo,railMat)
      sw.position.set(s*1.08,0,0)
      eg.add(sw)
      rod(eg,steel,s*.92,y+.92,75.0,s*.92,-11.2+.92,86.5,.034,14)
    }
    // Concourse doorway header sign
    const innerSign=label(768,180,c=>{
      c.fillStyle='#ffcf10'; c.fillRect(0,0,768,180)
      c.fillStyle='#181815'; c.textAlign='center'
      c.font='900 58px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
      c.fillText('↓ '+title,384,88)
      c.font='700 34px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
      c.fillText(sub,384,148)
    },.38)
    box(eg,black,0,y+2.3,74.92,2.2,.48,.14)
    box(eg,innerSign,0,y+2.3,74.84,2.14,.43,.015)
    // Street-level exit portal canopy at z=86.5
    const portalY=-11.2
    for(const s of [-1,1]) rod(eg,steel,s*1.12,portalY,86.5,s*1.12,portalY+2.9,86.5,.055,10)
    box(eg,paint(0x28322c,.52,.35),0,portalY+2.95,86.0,2.6,.14,2.2)
    const streetSign=label(768,180,c=>{
      c.fillStyle='#00a84d'; c.fillRect(0,0,768,180)
      c.fillStyle='#182420'; c.fillRect(0,0,768,18)
      c.fillStyle='#ffffff'; c.textAlign='center'
      c.font='900 62px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
      c.fillText('② '+title,384,96)
      c.font='600 30px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
      c.fillText('성수역 올라가는 길 · '+sub,384,150)
    },.35)
    box(eg,black,0,portalY+2.6,87.12,2.4,.52,.1)
    box(eg,streetSign,0,portalY+2.6,87.18,2.34,.46,.015)
  }
  addEndExit(9.5,'성수역 (북측 출구)','연무장길 · 3·4번 출구 방면')
  addEndExit(-17.2,'성수역 (북측 출구)','성수2가 · 1·2번 출구 방면')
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
    const z=s*89.72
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
    m.position.set(x,.003,rnd()*176-88)
    m.scale.setScalar(.32+rnd()*.95)
    root.add(m)
  }
  const modernTickets = new T.Group()
  modernTickets.userData.eraTag = '2026'
  root.add(modernTickets)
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
    box(modernTickets,ticket,x,.002,z,.086,.046,.001,-Math.PI/2,0,-.57)
    ball(modernTickets,black,x+.019,.003,z+.002,.0016,.0007,.0016)
  }
  // 1980 vintage punched paper ticket stubs (종이 승차권)
  const oldTickets = new T.Group()
  oldTickets.userData.eraTag = '1980'
  root.add(oldTickets)
  const paperTicket=label(320,170,c=>{
    c.fillStyle='#e6dac2'
    c.fillRect(0,0,320,170)
    c.strokeStyle='#6c5840'; c.lineWidth=8; c.strokeRect(6,6,308,158)
    c.fillStyle='#2a241e'
    c.font='bold 32px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('성수 → 80원',42,72)
    c.font='20px "Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    c.fillText('서울지하철공사 2호선 보통권',22,122)
  })
  for(const [x,z] of [[.51,6.78],[-1.196,-14.6],[2.81,25.6]]) {
    box(oldTickets,paperTicket,x,.002,z,.078,.040,.001,-Math.PI/2,0,-.42)
  }
}

export function buildDeck(root:T.Group) {
  const base=concrete('concrete_floor',0x747b84,.92,.8)
  const deck=concrete('concrete_floor',0xbcd8ff,.68,.6,'floor')
  const edge=concrete('concrete_floor_worn_001',0xffffff,1.18,.74,'edge')
  edge.color.multiplyScalar(2.35)
  for(const [x,w,z,d] of [
    [0,8.5,-55.5,69.0],[2.625,3.25,-16.5,9.0],[-2.625,3.25,-16.5,9.0],
    [0,8.5,24.0,72.0],[2.625,3.25,64.5,9.0],[-2.625,3.25,64.5,9.0],[0,8.5,79.5,21.0],
  ]) {
    box(root,base,x,-.892,z,w,1.754,d)
    const side=Math.sign(x)
    paving(root,deck,x?side*1.985:0,z,x?1.97:5.94,d,3.54)
  }
  for(const s of [-1,1]) {
    paving(root,edge,s*3.61,0,1.28,180,2.32)
    for(const z of [-76,-58,-41.25,-28,-11.97,3.8,18.01,38.4,49,68,82]) {
      box(root,oxide,s*2.01,.0008,z,1.91,.001,.013)
    }
    box(root,black,s*3.58,.001,0,.052,.002,180)
    // Korean platform edge safety warning stripe (연단 안전선)
    box(root,paint(0xf5c400,.52,.06),s*3.45,.003,0,.14,.004,180)
    box(root,black,s*3.36,.003,0,.03,.004,180)
    box(root,paint(0xf5c400,.52,.06),s*4.127,.003,0,.11,.005,180)
    box(root,steel,s*4.22,.002,0,.047,.005,180)
    for(let i=-89;i<90;i++) {
      for(const d of [-.017,.017]) box(root,steel,s*3.58+d,.003,i+.5,.009,.007,.998)
      for(let j=0;j<16;j++) box(root,oxide,s*3.58,.004,i+j/16,.046,.006,.01)
    }
  }
  tactile(root)
  markings(root)
  stairwell(root, 0, true)
  stairwell(root, -12.075, false)
  stairwellFar(root, 0)
  stairwellFar(root, -12.075)
  transferConcourse2(root)
  ends(root)
  traces(root)
}
