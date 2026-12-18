import * as T from 'three'
import { obstacles } from './parts'
import { Soundscape } from './audio'
import { waterMargin, splash } from './waterline'
import { transit, tremor, reveal, collapse } from './transit'
import type { stationUI } from './ui'

const {damp,clamp}=T.MathUtils
type Zone='platform'|'stair1'|'concourse'|'westCorridor'|'stair2'|'oppositePlatform'|'stair3'|'concourse2'|'stair4'|'exitEast2'|'exitWest2'|'exit1'|'exit2'|'exit4'|'exit3'|'skybridge'|'street'
const start={x:2.15,z:11.4,yaw:.075,pitch:-.028}
// Seamless 3-level quick-jump presets (keys 1-6)
const spots:{zone:Zone,x:number,z:number,yaw:number,pitch:number,fov:number}[]=[
  {zone:'platform',x:2.15,z:11.4,yaw:.075,pitch:-.028,fov:54},    // 1: 3F Platform central walkway
  {zone:'concourse',x:-1.8,z:-24.0,yaw:-1.57,pitch:-.04,fov:66},  // 2: 2F Concourse & ticket gates
  {zone:'platform',x:-2.35,z:-44.0,yaw:-.18,pitch:-.02,fov:56},   // 3: 3F Platform end track view
  {zone:'street',x:14.8,z:13.6,yaw:-.04,pitch:.11,fov:74},        // 4: 1F Exit 3 red-brick alley
  {zone:'street',x:10.6,z:10.4,yaw:-.34,pitch:.44,fov:80},        // 5: 1F Exit 4 & Musinsa Terrace skybridge + crown
  {zone:'street',x:-1.8,z:24.0,yaw:0,pitch:.06,fov:76},           // 6: 1F Underpass 4-lane Achasan-ro
]

function floorY(zone:Zone, x:number, z:number, flooded:boolean){
  if(zone==='platform'||zone==='oppositePlatform') return 0
  if(zone==='stair1'||zone==='stair2') return clamp((-12.0-z)/9.0,0,1)*-4.85
  if(zone==='stair3'||zone==='stair4') return clamp((z-60.0)/9.0,0,1)*-4.85
  if(zone==='concourse'||zone==='westCorridor'||zone==='concourse2') return -4.85
  if(zone==='exit4'||zone==='exit1') return -4.85+clamp((z+22.5)/11.5,0,1)*-6.35
  if(zone==='exit3'||zone==='exit2') return -4.85+clamp((-26.5-z)/11.5,0,1)*-6.35
  if(zone==='exitEast2'||zone==='exitWest2') return -4.85+clamp((z-75.0)/11.5,0,1)*-6.35
  if(zone==='skybridge') return -4.85+clamp((z+24.5)/18.7,0,1)*-.6
  // On 1F street in 2126, raise eye baseline slightly above floodwater (-9.95) for clean wading view
  return flooded ? -10.65 : -11.2
}

function pushBoxes(p:T.Vector2, r:number, boxes:readonly {x:number,z:number,w:number,d:number}[]){
  for(const o of boxes){
    const dx=p.x-clamp(p.x,o.x-o.w,o.x+o.w)
    const dz=p.y-clamp(p.y,o.z-o.d,o.z+o.d)
    const dist=dx*dx+dz*dz
    if(dist>=r*r || dist===0) continue
    const push=r/Math.sqrt(dist)-1
    p.x+=dx*push
    p.y+=dz*push
  }
}

const concourseObstacles:{x:number,z:number,w:number,d:number}[]=[
  // Aluminum-clad ad pillars
  {x:3.6,z:-24.0,w:.52,d:.52},
  {x:-2.2,z:-26.8,w:.52,d:.52},
  // Guard fences at ends of turnstile row
  {x:3.6,z:-28.4,w:.18,d:.65},
  {x:3.6,z:-19.16,w:.18,d:.28},
  {x:3.6,z:-22.8,w:.18,d:.58},
]

const streetObstacles:{x:number,z:number,w:number,d:number}[]=(()=>{
  const list:{x:number,z:number,w:number,d:number}[]=[]
  // Viaduct concrete piers
  for(let z=-90;z<=90;z+=18){
    for(const px of [8.1,-3.75,-15.5]) list.push({x:px,z,w:.68,d:.78})
  }
  // Exit 3 red-brick planters
  for(const pz of [7.5,1.5,-5.0]) list.push({x:13.0,z:pz,w:.58,d:1.85})
  return list
})()

const oppPlatformObstacles:{x:number,z:number,w:number,d:number}[]=(()=>{
  const list:{x:number,z:number,w:number,d:number}[]=[
    {x:-12.075-1.06,z:-16.5,w:.08,d:4.5},
    {x:-12.075+1.06,z:-16.5,w:.08,d:4.5},
    {x:-12.075,z:-21.05,w:1.06,d:.11},
    {x:-12.075-1.06,z:64.5,w:.08,d:4.5},
    {x:-12.075+1.06,z:64.5,w:.08,d:4.5},
    {x:-12.075,z:69.05,w:1.06,d:.11},
  ]
  for(let z=-88;z<=88;z+=8){
    if(z===-16 || z===64) continue
    list.push({x:-12.075,z,w:.32,d:.32})
  }
  return list
})()

function stepZone(p:T.Vector2, zone:Zone):Zone {
  const x=p.x, z=p.y
  if(zone==='platform'){
    if(Math.abs(x)<.98 && z<-12.0 && z>-14.5) return 'stair1'
    if(Math.abs(x)<.98 && z>60.0 && z<62.5) return 'stair3'
    const r=.248
    p.x=clamp(p.x,-3.433,3.433)
    p.y=clamp(p.y,-89.3,89.3)
    pushBoxes(p,r,obstacles)
    return 'platform'
  }
  if(zone==='stair1'){
    if(z>-11.75) return 'platform'
    if(z<-21.05) return 'concourse'
    p.x=clamp(p.x,-.78,.78)
    p.y=clamp(p.y,-21.2,-11.6)
    return 'stair1'
  }
  if(zone==='concourse'){
    if(Math.abs(x)<.86 && z>-20.6) return 'stair1'
    if(x<-4.85 && z>-25.7 && z<-22.3) return 'westCorridor'
    if(x>8.55 && x<10.45 && z>-22.35 && z<-21.1) return 'exit4'
    if(x>8.55 && x<10.45 && z<-26.65 && z>-28.4) return 'exit3'
    if(x>10.3 && z>-25.8 && z<-23.2){
      p.x=Math.max(p.x,10.6)
      return 'skybridge'
    }
    const minX=(z>-25.8 && z<-22.2)?-5.1:-4.7
    const maxX=(z>-25.8 && z<-23.2)?10.65:10.35
    p.x=clamp(p.x,minX,maxX)
    p.y=clamp(p.y,-28.7,-19.2)
    pushBoxes(p,.26,concourseObstacles)
    return 'concourse'
  }
  if(zone==='westCorridor'){
    if(x>-4.55) return 'concourse'
    if(Math.abs(x+12.075)<.92 && z>-21.95) return 'stair2'
    if(x<-16.25 && x>-18.15 && z>-22.35) return 'exit1'
    if(x<-16.25 && x>-18.15 && z<-26.65) return 'exit2'
    p.x=clamp(p.x,-18.05,-4.45)
    const minZ=p.x<-15.7?-27.0:-25.75
    const maxZ=Math.abs(p.x+12.075)<.95?-21.2:(p.x<-15.7?-21.8:-22.25)
    p.y=clamp(p.y,minZ,maxZ)
    return 'westCorridor'
  }
  if(zone==='stair2'){
    if(z>-11.75) return 'oppositePlatform'
    if(z<-21.85) return 'westCorridor'
    p.x=clamp(p.x,-12.075-.78,-12.075+.78)
    p.y=clamp(p.y,-22.0,-11.6)
    return 'stair2'
  }
  if(zone==='oppositePlatform'){
    if(Math.abs(x+12.075)<.98 && z<-12.0 && z>-14.5) return 'stair2'
    if(Math.abs(x+12.075)<.98 && z>60.0 && z<62.5) return 'stair4'
    p.x=clamp(p.x,-15.2,-8.95)
    p.y=clamp(p.y,-89.0,89.0)
    pushBoxes(p,.248,oppPlatformObstacles)
    return 'oppositePlatform'
  }
  if(zone==='stair3'){
    if(z<59.75) return 'platform'
    if(z>69.05) return 'concourse2'
    p.x=clamp(p.x,-.78,.78)
    p.y=clamp(p.y,59.6,69.2)
    return 'stair3'
  }
  if(zone==='stair4'){
    if(z<59.75) return 'oppositePlatform'
    if(z>69.05) return 'concourse2'
    p.x=clamp(p.x,-12.075-.78,-12.075+.78)
    p.y=clamp(p.y,59.6,69.2)
    return 'stair4'
  }
  if(zone==='concourse2'){
    if(Math.abs(x)<.86 && z<69.35) return 'stair3'
    if(Math.abs(x+12.075)<.86 && z<69.35) return 'stair4'
    if(x>8.55 && x<10.45 && z>74.35) return 'exitEast2'
    if(x>-18.15 && x<-16.25 && z>74.35) return 'exitWest2'
    p.x=clamp(p.x,-18.0,10.35)
    p.y=clamp(p.y,69.3,74.6)
    return 'concourse2'
  }
  if(zone==='exitEast2'){
    if(z<74.85) return 'concourse2'
    if(z>86.65) return 'street'
    p.x=clamp(p.x,8.65,10.35)
    p.y=clamp(p.y,74.7,86.8)
    return 'exitEast2'
  }
  if(zone==='exitWest2'){
    if(z<74.85) return 'concourse2'
    if(z>86.65) return 'street'
    p.x=clamp(p.x,-18.05,-16.35)
    p.y=clamp(p.y,74.7,86.8)
    return 'exitWest2'
  }
  if(zone==='exit1'){
    if(z<-22.65) return 'westCorridor'
    if(z>-10.85) return 'street'
    p.x=clamp(p.x,-18.05,-16.35)
    p.y=clamp(p.y,-22.8,-10.7)
    return 'exit1'
  }
  if(zone==='exit2'){
    if(z>-26.35) return 'westCorridor'
    if(z<-38.15) return 'street'
    p.x=clamp(p.x,-18.05,-16.35)
    p.y=clamp(p.y,-38.3,-26.2)
    return 'exit2'
  }
  if(zone==='exit4'){
    if(z<-22.65) return 'concourse'
    if(z>-10.85) return 'street'
    p.x=clamp(p.x,8.65,10.35)
    p.y=clamp(p.y,-22.8,-10.7)
    return 'exit4'
  }
  if(zone==='exit3'){
    if(z>-26.35) return 'concourse'
    if(z<-38.15) return 'street'
    p.x=clamp(p.x,8.65,10.35)
    p.y=clamp(p.y,-38.3,-26.2)
    return 'exit3'
  }
  if(zone==='skybridge'){
    if(x<10.3 && z<-23.0){
      p.x=Math.min(p.x,10.0)
      return 'concourse'
    }
    const t=clamp((z+24.5)/18.7,0,1)
    const cx=10.8+t*11.1
    p.x=clamp(p.x,cx-1.15,cx+1.15)
    p.y=clamp(p.y,-24.8,-5.8)
    return 'skybridge'
  }
  // 1F street: can walk straight into Exits 1~4 to climb back up!
  if(x>8.55 && x<10.45 && z<-11.15 && z>-12.8) return 'exit4'
  if(x>8.55 && x<10.45 && z>-37.85 && z<-36.2) return 'exit3'
  if(x>-18.15 && x<-16.25 && z<-11.15 && z>-12.8) return 'exit1'
  if(x>-18.15 && x<-16.25 && z>-37.85 && z<-36.2) return 'exit2'
  if(x>8.55 && x<10.45 && z>85.2 && z<86.9) return 'exitEast2'
  if(x>-18.15 && x<-16.25 && z>85.2 && z<86.9) return 'exitWest2'
  // Allow walking straight inside the 1F walk-in cafe ("성수 로스터리": x 16.6..23.6, z 14.8..23.2)
  const inCafeDoor = p.y > 17.5 && p.y < 20.5
  const inCafeInterior = p.x > 16.4 && p.y > 14.8 && p.y < 23.2
  if (inCafeInterior) {
    p.x = clamp(p.x, -21.5, 21.05) // Stop neatly in front of espresso bar counter (x=21.25)
    p.y = clamp(p.y, 14.95, 23.05)
  } else {
    const maxX = inCafeDoor ? 21.05 : 16.25
    const outsideCafeZ = p.y < 14.2 || p.y > 23.8
    p.x = clamp(p.x, -21.5, outsideCafeZ ? 21.5 : maxX)
    p.y = clamp(p.y, -85, 92)
  }
  pushBoxes(p,.32,streetObstacles)
  return 'street'
}

export function walker(canvas:HTMLCanvasElement, camera:T.PerspectiveCamera, ui:ReturnType<typeof stationUI>) {
  const pos=new T.Vector2(start.x,start.z)
  const velocity=new T.Vector2()
  const target=new T.Vector2()
  const last=new T.Vector2()
  const keys=new Set<string>()
  const audio=new Soundscape()
  const help=(show:boolean)=>document.body.classList.toggle('help',show)
  let pitch=start.pitch,yaw=start.yaw,height=1.564,roll=0
  let zone:Zone='platform'
  let aim=yaw,tilt=pitch,cycle=0,weight=0,crouch=0
  let dragging=false, crouchToggle=false
  let lookPointerId:number|null=null, lookX=0, lookY=0
  let stickPointerId:number|null=null, stickX=0, stickY=0
  let turnFrom:number|undefined
  let tiltFrom=0, manual=false
  const stick=document.getElementById('stick')
  const stickKnob=document.getElementById('stickKnob')
  const btnCrouch=document.getElementById('btnCrouch')
  const btnMute=document.getElementById('btnMute')
  const btnRestart=document.getElementById('btnRestart')
  const bobHud=document.getElementById('bobHud')
  const bobState=document.getElementById('bobState')
  const bobKey='seongsu.headBob'
  let headBob=true
  try { if(localStorage.getItem(bobKey)==='0')headBob=false } catch { /* Storage may be blocked. */ }
  function syncBobHud(){
    bobHud?.setAttribute('aria-pressed',String(headBob))
    if(bobState)bobState.textContent=headBob?'🚶 울렁거림 ON':'🚶 울렁거림 OFF'
  }
  function toggleHeadBob(){
    headBob=!headBob
    syncBobHud()
    try { localStorage.setItem(bobKey,headBob?'1':'0') } catch { /* Remember for this page only. */ }
  }
  syncBobHud()
  bobHud?.addEventListener('click',()=>{
    toggleHeadBob()
    canvas.focus()
  })
  function resetStick(){
    stickPointerId=null
    stickX=0; stickY=0
    stick?.classList.remove('active')
    if(stickKnob)stickKnob.style.transform=''
  }
  function updateStick(clientX:number,clientY:number){
    if(!stick||!stickKnob)return
    const rect=stick.getBoundingClientRect()
    const radius=rect.width*.34
    const dx=clientX-(rect.left+rect.width*.5)
    const dy=clientY-(rect.top+rect.height*.5)
    const dist=Math.hypot(dx,dy)
    const clamped=Math.min(dist,radius)
    const nx=dist>0?dx/dist:0, ny=dist>0?dy/dist:0
    const mag=clamped/radius
    stickKnob.style.transform=`translate(${(nx*clamped).toFixed(1)}px,${(ny*clamped).toFixed(1)}px)`
    if(mag<.08){stickX=0;stickY=0}
    else{
      const scaled=(mag-.08)/.92
      stickX=nx*scaled
      stickY=-ny*scaled
    }
  }
  function move(dx:number,dy:number) {
    if(transit.seconds>=0 && (dx||dy))manual=true
    aim-=clamp(dx,-350,350)*.00192
    tilt=clamp(tilt-clamp(dy,-350,350)*.00192,-1.42,1.42)
  }
  const locked=()=>document.pointerLockElement===canvas
  function begin(){
    transit.running=true
    audio.start()
    help(false)
  }
  const clear=()=>{
    keys.clear()
    dragging=false
    lookPointerId=null
    resetStick()
    velocity.set(0,0)
  }
  function goSpot(index:number){
    const s=spots[index]
    if(!s)return
    zone=s.zone
    pos.set(s.x,s.z)
    aim=yaw=s.yaw
    tilt=pitch=s.pitch
    height=floorY(zone,s.x,s.z,transit.age.value>.5)+1.564
    velocity.set(0,0)
    camera.fov=camera.aspect<1?Math.min(84,s.fov+10):s.fov
    camera.updateProjectionMatrix()
    begin()
    canvas.focus()
  }
  function applyFov(){
    const aspect=camera.aspect
    camera.fov=zone==='street'||zone==='skybridge'
      ? (aspect<1 ? 82 : 74)
      : zone==='concourse'
      ? (aspect<1 ? 76 : 66)
      : (aspect<1 ? clamp(64+(1-aspect)*26,63,80) : clamp(60-(aspect-1)*8,48,59))
    camera.updateProjectionMatrix()
  }
  let thirdPerson=false
  let camOffsetX=0, camOffsetZ=2.45, charYaw=start.yaw
  const avatarState={thirdPerson:false,x:start.x,y:0,z:start.z,yaw:start.yaw,speed:0}
  function toggleView(){
    thirdPerson=!thirdPerson
    avatarState.thirdPerson=thirdPerson
    if(thirdPerson){
      const s=Math.sin(yaw), c=Math.cos(yaw)
      camOffsetX=s*2.45+c*0.30
      camOffsetZ=c*2.45-s*0.30
      charYaw=yaw
    }
    const btn=document.getElementById('viewToggle')
    if(btn){
      const ko=btn.querySelector('[lang=ko]')
      const en=btn.querySelector('[lang=en]')
      if(ko)ko.textContent=thirdPerson?'1인칭 보기':'3인칭 보기'
      if(en)en.textContent=thirdPerson?'1st Person':'3rd Person'
    }
    const mobileView=document.getElementById('btnView')
    if(mobileView){
      mobileView.setAttribute('aria-pressed',String(thirdPerson))
      mobileView.textContent=thirdPerson?'1인칭':'3인칭'
    }
    begin()
    canvas.focus()
  }
  function restart(){
    zone='platform'
    pos.set(start.x,start.z)
    aim=yaw=start.yaw
    tilt=pitch=start.pitch
    height=1.564
    roll=cycle=weight=crouch=0
    crouchToggle=false
    btnCrouch?.setAttribute('aria-pressed','false')
    applyFov()
    transit.restart()
    ui.resetCrossing()
    begin()
    clear()
  }
  document.addEventListener('pointerlockchange',()=>{
    clear()
    help(!locked())
  })
  window.addEventListener('blur',()=>{clear();audio.pause()})
  window.addEventListener('focus',()=>{if(transit.running)audio.start()})
  canvas.addEventListener('pointerdown',event=>{
    if(!document.body.classList.contains('ready'))return
    if(event.pointerType==='touch'){
      begin()
      if(lookPointerId===null){
        lookPointerId=event.pointerId
        lookX=event.clientX
        lookY=event.clientY
        try { canvas.setPointerCapture(event.pointerId) } catch { /* ignore */ }
      }
      return
    }
    if(event.button!==0)return
    dragging=true
    begin()
    canvas.focus()
    if(!locked()) {
      // Drag and arrow-key look remain usable in embedded browser windows.
      try {void canvas.requestPointerLock?.()?.catch(()=>{})} catch { /* drag */ }
    }
  })
  canvas.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch' && event.pointerId===lookPointerId){
      const dx=event.clientX-lookX, dy=event.clientY-lookY
      lookX=event.clientX; lookY=event.clientY
      move(dx*1.45,dy*1.45)
    }
  })
  const endLook=(event:PointerEvent)=>{
    if(event.pointerId===lookPointerId)lookPointerId=null
  }
  canvas.addEventListener('pointerup',endLook)
  canvas.addEventListener('pointercancel',endLook)
  // iOS Safari reliably unlocks AudioContext on touchend as well as pointerdown.
  canvas.addEventListener('touchend',()=>{if(transit.running)audio.start()},{passive:true})

  if(stick){
    stick.addEventListener('pointerdown',event=>{
      if(!document.body.classList.contains('ready') || stickPointerId!==null)return
      event.stopPropagation()
      begin()
      stickPointerId=event.pointerId
      stick.classList.add('active')
      try { stick.setPointerCapture(event.pointerId) } catch { /* ignore */ }
      updateStick(event.clientX,event.clientY)
    })
    stick.addEventListener('pointermove',event=>{
      if(event.pointerId!==stickPointerId)return
      event.stopPropagation()
      updateStick(event.clientX,event.clientY)
    })
    const endStick=(event:PointerEvent)=>{
      if(event.pointerId===stickPointerId)resetStick()
    }
    stick.addEventListener('pointerup',endStick)
    stick.addEventListener('pointercancel',endStick)
  }

  window.addEventListener('pointerup',()=>{dragging=false})
  window.addEventListener('mousemove',e=>{
    if(locked()||dragging)move(e.movementX,e.movementY)
  })
  function cross(){
    ui.acknowledgeTravel()
    begin()
    transit.travel()
    canvas.focus()
  }
  document.querySelectorAll('#cross,#mobileCross,#returnHint').forEach(button=>button.addEventListener('click',cross))
  document.getElementById('viewToggle')?.addEventListener('click',toggleView)
  document.getElementById('btnView')?.addEventListener('click',toggleView)
  btnCrouch?.addEventListener('click',()=>{
    begin()
    crouchToggle=!crouchToggle
    btnCrouch.setAttribute('aria-pressed',String(crouchToggle))
  })
  btnMute?.addEventListener('click',()=>{
    begin()
    const muted=audio.toggle()
    btnMute.setAttribute('aria-pressed',String(muted))
    window.dispatchEvent(new CustomEvent('seongsu-mute',{detail:muted}))
  })
  btnRestart?.addEventListener('click',restart)
  window.addEventListener('keydown',e=>{
    const el=document.activeElement as HTMLElement|null
    if(el && (el.tagName==='INPUT'||el.tagName==='TEXTAREA'||el.tagName==='SELECT'||el.isContentEditable))return
    if(e.metaKey||e.ctrlKey||e.altKey||e.repeat||!document.body.classList.contains('ready'))return
    if(e.code==='KeyF'){ui.toggleReflections();return}
    if(e.code==='Slash'){document.body.classList.toggle('help'); return}
    if(e.code==='KeyM'){const muted=audio.toggle();btnMute?.setAttribute('aria-pressed',String(muted));window.dispatchEvent(new CustomEvent('seongsu-mute',{detail:muted}));return}
    if(e.code==='KeyP'){ui.togglePerf();return}
    if(e.code==='KeyB'){toggleHeadBob();return}
    if(e.code==='KeyT'){e.preventDefault();cross();return}
    if(e.code==='KeyV'){e.preventDefault();toggleView();return}
    if(e.code==='Digit1'){e.preventDefault();goSpot(0);return}
    if(e.code==='Digit2'){e.preventDefault();goSpot(1);return}
    if(e.code==='Digit3'){e.preventDefault();goSpot(2);return}
    if(e.code==='Digit4'){e.preventDefault();goSpot(3);return}
    if(e.code==='Digit5'){e.preventDefault();goSpot(4);return}
    if(e.code==='Digit6'){e.preventDefault();goSpot(5);return}
    if(e.code==='Escape'){clear();help(true);return}
    if(e.code==='KeyR'){restart();return}
    if(!/^(Key[WASDC]|ShiftLeft|ShiftRight|Arrow(Up|Down|Left|Right))$/.test(e.code))return
    e.preventDefault()
    keys.add(e.code)
    begin()
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  const down=(code:string)=>Number(keys.has(code))
  ;(window as unknown as {__seongsuNav?:()=>Record<string,unknown>}).__seongsuNav=()=>({
    zone,x:Number(pos.x.toFixed(3)),y:Number(height.toFixed(3)),z:Number(pos.y.toFixed(3)),
    yaw:Number(yaw.toFixed(3)),pitch:Number(pitch.toFixed(3)),
    year:transit.age.value>.5?2126:2026
  })
  const stepWalk=(dt:number,t:number)=>{
    const time=transit.seconds
    if(time<0){
      manual=false
      turnFrom=undefined
    }
    move(857*dt*(down('ArrowRight')-down('ArrowLeft')),631*dt*(down('ArrowDown')-down('ArrowUp')))
    const strafe=clamp(down('KeyD')-down('KeyA')+stickX,-1,1)
    const forward=clamp(down('KeyW')-down('KeyS')+stickY,-1,1)
    const stickMag=Math.hypot(stickX,stickY)
    // Keep camera strictly under user control (no automatic opening glance or auto-turn)
    if (strafe || forward) manual = true
    yaw=damp(yaw,aim,26,dt)
    pitch=damp(pitch,tilt,25,dt)
    crouch=damp(crouch,Math.max(down('KeyC'),crouchToggle?1:0),10,dt)
    const fast=down('ShiftLeft')||down('ShiftRight')||stickMag>.85
    const pace=(fast?3.12:1.69)*(1-crouch*.58)
    const moveScale=Math.min(1,Math.hypot(strafe,forward))
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    target.set(strafe*cos-forward*sin,-forward*cos-strafe*sin)
    if(target.lengthSq()>0)target.normalize().multiplyScalar(pace*moveScale)
    velocity.lerp(target,1-Math.exp(-dt*(target.lengthSq()?10:14)))
    last.copy(pos)
    pos.addScaledVector(velocity,dt)
    const prevZone=zone
    zone=stepZone(pos,zone)
    if(zone!==prevZone && (zone==='street'||zone==='platform'||zone==='concourse')) applyFov()
    const traveled=pos.distanceTo(last)
    const speed=traveled/Math.max(.0001,dt)
    const stride=.632+.086*speed
    const old=Math.floor(cycle/Math.PI)
    cycle+=traveled*Math.PI/stride
    if(Math.floor(cycle/Math.PI)!==old){
      const side=old%2?.111:-.111
      const x=pos.x+side*cos-.17*sin,z=pos.y-side*sin-.17*cos
      const wet=transit.age.value>.5?T.MathUtils.smoothstep(waterMargin(x,z),0,.21):0
      if(wet>0)splash(x,z,t)
      audio.step(speed,Math.abs(pos.x)>2.95,wet,side)
    }
    audio.position(pos.x,pos.y,yaw)
    weight=damp(weight,clamp(speed/1.67,0,1.39),12,dt)
    const bobOn=headBob && !thirdPerson
    const shift=Math.sin(cycle)
    const bob=-Math.cos(cycle*2)
    const sway=bobOn?(weight*.04*shift+.002*Math.sin(t*1.4)):0
    const breath=bobOn?.0039*Math.sin(t*1.74):0
    const floorBase=floorY(zone,pos.x,pos.y,transit.age.value>.5)
    const baseY=floorBase+1.563
    const y=baseY-.603*crouch+(bobOn?weight*(bob*.026+Math.sin(cycle*4)*.004)+breath:0)
    height=damp(height,y,39,dt)
    roll=damp(roll,bobOn?clamp((yaw-aim)*.087,-.048,.048)-.013*strafe-.014*weight*shift:0,12,dt)
    camera.rotation.set(
      pitch+(bobOn?weight*(bob*.005+.0037*Math.sin(cycle*4))+breath*.41:0),
      yaw+(bobOn?.007*shift*weight+.0014*Math.sin(t*1.22):0),
      roll+(bobOn?.0018*Math.cos(t*.84):0),
      'YXZ'
    )
    if(thirdPerson){
      // Camera keeps its user-set world offset (never swings automatically behind character)
      let camX=pos.x+camOffsetX
      let camZ=pos.y+camOffsetZ
      const camY=floorBase+1.68-Math.sin(pitch)*0.45
      if(zone==='platform') camX=clamp(camX,-3.22,3.22)
      else if(zone==='oppositePlatform') camX=clamp(camX,-15.0,-9.1)
      else if(zone==='stair1') camX=clamp(camX,-0.82,0.82)
      camera.position.set(camX,Math.max(floorBase+0.45,camY),camZ)
      if(velocity.lengthSq()>0.015){
        charYaw=Math.atan2(-velocity.x,-velocity.y)
      }
    } else {
      camera.position.set(pos.x+cos*sway,height,pos.y-sin*sway)
    }
    if(time>=0) {
      const kick=.51*tremor(time,.68)+tremor(time,reveal)+1.26*tremor(time,collapse)
      const tide=transit.field.value.z
      camera.rotation.x+=.032*kick+.0026*tide*Math.sin(1.9*time)
      camera.rotation.y+=.009*kick*Math.cos(63*time)
      camera.rotation.z+=.019*kick+.014*tide*Math.cos(.79*time)
      camera.position.y+=.058*kick
    }
    avatarState.thirdPerson=thirdPerson
    avatarState.x=pos.x
    avatarState.y=floorBase
    avatarState.z=pos.y
    avatarState.yaw=thirdPerson?charYaw:yaw
    avatarState.speed=speed
    return weight
  }
  return Object.assign(stepWalk,{avatar:avatarState})
}
