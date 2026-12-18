import * as T from 'three'
import { PMREMGenerator, WebGPURenderer } from 'three/webgpu'
import { buildModel, futureModel } from './model'
import { batchScene, setMaxAtlasSize } from './batch'
import { isMobile } from './device'
import { sectionStation } from './visibility'
import { ageMaps, breeze } from './patina'
import { stationUI, StartupError } from './ui'
import { illuminate } from './illumination'
import { trainSpeed } from './daylight'
import { checkTextureSupport, readTexture } from './ktx'
import { loadSurfaces, scuffMap, setScuffMap } from './surface'
import { compressCanvases, prewarmCompression, releaseCompression, releaseUploadedCpuMemory } from './compress'
import { perfMonitor } from './perf'
import { lightMaterials, loadProbes } from './materials'
import { optics } from './optics'
import { walker } from './walk'
import { passingTrain } from './train'
import { dust } from './dust'
import { windfall } from './windfall'
import { pondPlants } from './pond'
import { riverGrass } from './rivergrass'
import { shoals } from './fish'
import { transit } from './transit'
import { suspendedDebris } from './lift'
import { yieldPage } from './startup'
import { createWeatherSystem } from './weather'
import { createTimeOfDay } from './timeOfDay'
import { createQualityController } from './quality'
import { createInteractions } from './interactions'
import { createNpcSystem } from './npcSystem'
import { createPlayerAvatar } from './playerAvatar'
import { createScenarioSystem } from './scenario'
import { createCafeSystem } from './cafe'
import { createMysterySystem } from './mystery'

const params=new URLSearchParams(location.search)
const startYear=params.get('year')
const startInFuture=startYear==='2126'
const startIn2000=startYear==='2000'
const startIn1980=startYear==='1980'
const showPerf=params.get('perf')==='1'
const ui=stationUI(startInFuture)

async function boot() {
  const canvas=document.querySelector('canvas')!
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(61,innerWidth/innerHeight,.045,420)
  camera.coordinateSystem=T.WebGPUCoordinateSystem
  ;(camera as unknown as {_reversedDepth:boolean})._reversedDepth=true
  let renderer:WebGPURenderer
  try {
    renderer=new WebGPURenderer({canvas,powerPreference:'high-performance',reversedDepthBuffer:true,trackTimestamp:true})
    await renderer.init()
  } catch(firstError) {
    try {
      // Fallback for browsers with hardware acceleration disabled or no WebGPU support.
      renderer=new WebGPURenderer({canvas,antialias:false,forceWebGL:true})
      await renderer.init()
    } catch(error) {
      throw new StartupError('webgpu', '', error ?? firstError)
    }
  }
  const isWebGPU=Boolean((renderer.backend as {isWebGPUBackend?:boolean}).isWebGPUBackend)
  if(!isWebGPU){
    (camera as unknown as {_reversedDepth:boolean})._reversedDepth=false
    console.warn('하드웨어 가속(WebGPU)이 비활성화되어 WebGL 2 호환 모드로 실행합니다.')
  }
  // Post-processing film/crossing passes perform display sRGB encoding and
  // sRGB-space grain themselves, so write directly to the swapchain.
  renderer.outputColorSpace=T.LinearSRGBColorSpace
  // A lost WebGPU device can leave pending startup work unanswered.
  let lost=false
  const onLost=()=>{
    lost=true
    ui.fail(new StartupError('lost'))
  }
  renderer.onDeviceLost=onLost
  checkTextureSupport(renderer)
  const maxTexDim=(renderer.backend as unknown as {device?:{limits?:{maxTextureDimension2D?:number}}}).device?.limits?.maxTextureDimension2D??4096
  setMaxAtlasSize(isMobile?Math.min(4096,maxTexDim):maxTexDim)
  const compressionReady=prewarmCompression(renderer)
  ui.progress(2)
  let loaded=0
  function loadedAsset<A extends T.Texture>(asset:A){
    loaded++
    ui.progress(2+2*loaded)
    return asset
  }
  const texture=(name:string)=>readTexture(name).then(loadedAsset)
  const [sky,summer,probes,afterlight,weather]=await Promise.all([
    texture('sunrise'),texture('summer'),loadProbes().then(loadedAsset),loadProbes(true).then(loadedAsset),
    ageMaps(loadSurfaces(texture))
  ])
  ui.progress(39)
  await yieldPage()
  const raw=await buildModel()
  ui.progress(45)
  await yieldPage()
  const model=await batchScene(raw)
  ui.progress(48)
  await yieldPage()
  const ruins=await futureModel(raw)
  ui.progress(55)
  await yieldPage()
  pondPlants(ruins)
  await yieldPage()
  await riverGrass(ruins)
  const fish=shoals(ruins)
  fish(0)
  const leaves=windfall(ruins)
  leaves(0)
  await compressionReady
  const scuffs=scuffMap()
  await compressCanvases(
    [model,ruins],
    scuffs instanceof T.CanvasTexture
      ? [{texture:scuffs,hint:'singleChannel',colorSpace:'linear',apply:setScuffMap}]
      : []
  )
  await yieldPage()
  lightMaterials(model,probes)
  lightMaterials(ruins,afterlight,false,weather)
  scene.add(model)
  const later=new T.Scene()
  later.add(ruins)
  ui.progress(58)
  await yieldPage()
  const filter=new PMREMGenerator(renderer)
  const sun=await illuminate(scene,renderer,sky,await sectionStation(model),filter,i=>ui.progress(62+4*i))
  ui.progress(72)
  await yieldPage()
  const futureSun=await illuminate(later,renderer,summer,await sectionStation(ruins),filter,i=>ui.progress(76+4*i),true)
  filter.dispose()
  ui.progress(86)
  await yieldPage()
  const train=await passingTrain(scene,probes)
  await releaseCompression()
  const particles=dust(scene,sun)
  const pollen=dust(later,futureSun)
  const lift=suspendedDebris(scene)
  ui.progress(88)
  await yieldPage()
  const era2026Group=model.getObjectByName('era-2026-only')
  const era2000Group=model.getObjectByName('era-2000-only')
  const era1980Group=model.getObjectByName('era-1980-only')
  const eraPost1980Group=model.getObjectByName('era-post1980-only')
  const setPresentEra=(era:1980|2000|2026)=>{
    if(era2026Group) era2026Group.visible=era===2026
    if(era2000Group) era2000Group.visible=era===2000
    if(era1980Group) era1980Group.visible=era===1980
    if(eraPost1980Group) eraPost1980Group.visible=era!==1980
  }
  const film=optics(renderer,camera,{scene,sun},{scene:later,sun:futureSun},weather,setPresentEra)
  const quality=createQualityController((_,profile)=>film.setQuality(profile))
  film.setQuality(quality.profile)
  const perf=perfMonitor(renderer,showPerf)
  ui.bindPerf(()=>perf.toggle())
  ui.syncPerf(showPerf)
  const walk=walker(canvas,camera,ui)
  const hero=createPlayerAvatar(scene)
  const interactions=createInteractions(camera,scene)
  const scenario=createScenarioSystem(camera,scene)
  const cafe=createCafeSystem(scene)
  const mystery=createMysterySystem(scene,later)
  const npcs=createNpcSystem(scene,camera,canvas)
  const timeSys=createTimeOfDay({scene,sun},{scene:later,sun:futureSun})
  const weatherSys=createWeatherSystem({scene,sun},{scene:later,sun:futureSun},camera,timeSys.getNightFactor)
  window.addEventListener('seongsu-mute',e=>{
    weatherSys.setMuted(Boolean((e as CustomEvent<boolean>).detail))
  })
  ;(window as unknown as {__setEra?:(y:1980|2000|2026|2126, instant?:boolean)=>void}).__setEra=(y, instant=true)=>{
    transit.setEra(y, instant)
  }
  if(startInFuture){
    transit.setEra(2126, true)
  } else if(startIn2000){
    transit.setEra(2000, true)
  } else if(startIn1980){
    transit.setEra(1980, true)
  }
  function layout() {
    const vw=window.visualViewport?.width??innerWidth
    const vh=window.visualViewport?.height??innerHeight
    camera.aspect=vw/vh
    camera.fov=camera.aspect<1
      ? T.MathUtils.clamp(64+(1-camera.aspect)*26,63,80)
      : T.MathUtils.clamp(60-(camera.aspect-1)*8,48,59)
    camera.updateProjectionMatrix()
    film.resize(vw,vh)
  }
  const width=innerWidth,height=innerHeight,dpr=devicePixelRatio
  layout()
  // Compile both sets of shaders and allocate the transition targets before
  // the first crossing, while the loading sign still covers the canvas.
  walk(0,0)
  ui.progress(90)
  await film.prepare(i=>ui.progress(91+2*i))
  releaseUploadedCpuMemory(
    renderer,
    [scene,later],
    [sky,summer,probes,afterlight,weather.erosion,weather.bank,weather.waves]
  )
  renderer.onDeviceLost=()=>{}
  if(lost)return
  if(width!==innerWidth||height!==innerHeight||dpr!==devicePixelRatio)layout()
  window.addEventListener('resize',layout)
  window.visualViewport?.addEventListener('resize',layout)
  let prev=performance.now(),elapsed=0,dustTime=0
  function frame(now:number) {
    requestAnimationFrame(frame)
    const dt=Math.max(0,Math.min((now-prev)*.001,.072))
    prev=now
    if(document.hidden) return
    elapsed+=dt
    transit.advance(dt,camera.position.z)
    breeze.value=elapsed
    ui.display(elapsed,transit.age.value,transit.future)
    dustTime+=dt*(transit.running?transit.velocity.value/trainSpeed:1)
    if(transit.age.value<1){
      train(transit.railSeconds)
      lift()
      particles(dustTime)
    }
    if(transit.age.value>0){
      pollen(elapsed)
      leaves(elapsed)
      fish(elapsed)
    }
    const speed=walk(dt,elapsed)
    try {
      hero.update(dt,walk.avatar)
    } catch (heroErr) {
      console.error('[Player] update failed', heroErr)
    }
    interactions.update(dt)
    cafe.update(dt,elapsed,walk.avatar.x,walk.avatar.y,walk.avatar.z)
    mystery.update(dt,walk.avatar.x,walk.avatar.y,walk.avatar.z)
    scenario.update(dt,walk.avatar.x,walk.avatar.y,walk.avatar.z,walk.avatar.yaw,npcs.getNpcPosition)
    try {
      npcs.update(dt,elapsed,walk.avatar,scenario.getDialogueNpcId())
    } catch (npcErr) {
      console.error('[NPC] update failed, keeping movement/render alive', npcErr)
    }
    timeSys.update(dt)
    weatherSys.update(dt,elapsed)
    quality.sample(dt)
    perf.setFuture(transit.age.value>=.5)
    perf.begin(now)
    film.draw(elapsed,speed)
    perf.end(now)
  }
  frame(prev)
  ui.progress(100)
  ui.ready()
}
boot().catch(error=>{
  void releaseCompression()
  console.error(error)
  ui.fail(error)
})
