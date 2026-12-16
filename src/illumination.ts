import * as T from 'three'
import { CubeRenderTarget, NodeMaterial, PMREMGenerator, type WebGPURenderer } from 'three/webgpu'
import {
  Fn, cameraProjectionMatrix, cameraViewMatrix, distance, exp, float, mat3, max,
  min, mix, normalize, positionGeometry, shadow as createShadowNode, smoothstep, uniform, varying, vec3, vec4
} from 'three/tsl'
import { solarPower, skyRadianceTSL, sunDir, summerSun, summerPower } from './daylight'
import { createEclipseSky, turbulence } from './singularity'
import { transit } from './transit'
import { gpuReady, uploadCanvases } from './startup'
import { isMobile } from './device'

// Directional shadows here are opaque depth-only (PCFShadowMap, no transmitted color),
// so omit the unused 8192x4096 RGBA8 color attachment (128 MiB per scene).
function depthOnlyShadowNode(light:T.DirectionalLight, lightShadow:T.DirectionalLightShadow) {
  const node=createShadowNode(light,lightShadow) as unknown as {
    setupRenderTarget:(s:T.LightShadow,b:any)=>{shadowMap:T.RenderTarget,depthTexture:T.DepthTexture}
  }
  node.setupRenderTarget=(s,builder)=>{
    const depthTexture=new T.DepthTexture(s.mapSize.width,s.mapSize.height)
    depthTexture.name='ShadowDepthTexture'
    depthTexture.compareFunction=builder.renderer.reversedDepthBuffer
      ? T.GreaterEqualCompare : T.LessEqualCompare
    const shadowMap=builder.createRenderTarget(s.mapSize.width,s.mapSize.height,{count:0})
    shadowMap.depthTexture=depthTexture
    return {shadowMap,depthTexture}
  }
  return node
}

export const timeAtmosphere = {
  presentSunDir: uniform(sunDir.clone()),
  futureSunDir: uniform(summerSun.clone()),
  // (dayMix, sunsetMix, nightMix, sunElev)
  skyMix: uniform(new T.Vector4(0, 1, 0, 0.195)),
  giTint: uniform(new T.Vector3(1, 1, 1)),
  sunFlareScale: uniform(1.0),
  presentFogColor: new T.Color(.72, .52, .39),
  presentFogDensity: .0076,
  futureFogColor: new T.Color(.255, .529, .83),
  futureFogDensity: .0079,
  weatherFogColor: new T.Color(.42, .48, .54),
  weatherFogBlend: 0,
  weatherFogDensity: 0,
}

function skyDome(panorama:T.Texture,future:boolean) {
  const sunVec=future?summerSun:sunDir
  const sunNode=future?timeAtmosphere.futureSunDir:timeAtmosphere.presentSunDir
  const skyMix=timeAtmosphere.skyMix
  const transitNode=uniform(future?new T.Vector4(-1,0,0,0):transit.field.value)
  const dir=varying(positionGeometry,'vSkyDir')
  const material=new NodeMaterial()
  material.side=T.BackSide
  material.depthWrite=false
  material.fog=false
  material.vertexNode=Fn(()=>{
    const viewDir=mat3(cameraViewMatrix).mul(positionGeometry)
    const p=cameraProjectionMatrix.mul(vec4(viewDir,1))
    return vec4(p.xy,0,p.w)
  })()
  const eclipseSky=future?null:createEclipseSky(turbulence(),sunNode,transitNode)
  material.fragmentNode=Fn(()=>{
    const ray=normalize(dir)
    const d=distance(ray,sunNode)
    const hdr=max(skyRadianceTSL(panorama,sunVec,ray,future),vec3(0))
    const dayW=skyMix.x
    const nightW=skyMix.z
    const horizonGrad=smoothstep(-0.04,0.48,ray.y)
    if(future){
      // Separate the neutral scattering in cumulus clouds from blue sky.
      const clouds=smoothstep(.46,.93,hdr.r.div(max(.001,hdr.b)))
      const clear=mix(vec3(.097,.41,1.04),vec3(.012,.146,.69),smoothstep(.02,.75,ray.y))
      const blue=clear.mul(float(.67).add(min(2,hdr.b).mul(1.34)))
      const sunDisc=vec3(1,.94,.82).mul(float(.006).div(d.mul(d).add(.002)).add(smoothstep(.005,.008,d).oneMinus().mul(35)))
      const daySky=mix(blue,hdr.mul(vec3(1.83,2.02,2.26)),clouds).add(sunDisc.mul(nightW.oneMinus()))
      const nightHorizon=mix(vec3(.018,.032,.056),vec3(.005,.010,.024),horizonGrad)
      const moonHalo=vec3(.55,.68,.92).mul(float(.004).div(d.mul(d).add(.003)).add(smoothstep(.010,.014,d).oneMinus().mul(4.5)))
      const sky=mix(daySky,nightHorizon.add(moonHalo),nightW)
      return vec4(min(sky,vec3(42)),1)
    }
    // 17:24 sunset baseline
    const zenith=vec3(.19,.4,.78)
    const high=mix(zenith,hdr.mul(vec3(.38,.46,.65)),.71)
    const horizon=mix(vec3(.89,.485,.232),vec3(.27,.51,.85),smoothstep(.015,.52,ray.y))
    const baseSunset=mix(horizon,high,smoothstep(.23,.57,ray.y))
    const sunHalo=vec3(1,.465,.091).mul(float(.047).div(d.mul(d).add(.014)).add(smoothstep(.007,.009,d).oneMinus().mul(38)))
    const glow=vec3(1,.53,.19).mul(min(vec3(.53),hdr.mul(.049))).mul(exp(d.mul(-2.9)))
    const sunsetSky=baseSunset.add(sunHalo).add(glow)

    // Crisp daytime blue sky (08:30 ~ 15:30)
    const dayHoriz=mix(vec3(.52,.72,.94),vec3(.09,.33,.82),smoothstep(0.0,.62,ray.y))
    const dayCloud=hdr.mul(vec3(.42,.48,.58))
    const daySun=vec3(1.0,.97,.88).mul(float(.012).div(d.mul(d).add(.004)).add(smoothstep(.006,.009,d).oneMinus().mul(34)))
    const daySky=mix(dayHoriz,dayCloud,.22).add(daySun)

    // Deep starry night sky + warm Seongsu city horizon glow (19:00 ~ 05:30)
    const cityGlow=mix(vec3(.095,.072,.082),vec3(.007,.013,.036),smoothstep(-0.02,.42,ray.y))
    const moonDisc=vec3(.65,.76,.96).mul(float(.004).div(d.mul(d).add(.003)).add(smoothstep(.010,.014,d).oneMinus().mul(5.0)))
    const nightSky=cityGlow.add(moonDisc)

    const blended=mix(mix(sunsetSky,daySky,dayW),nightSky,nightW)
    return vec4(eclipseSky!(ray,blended),1)
  })()
  const sky=new T.Mesh(new T.SphereGeometry(1,48,24),material)
  sky.frustumCulled=false
  sky.renderOrder=1000
  return sky
}

// Use the final reflection shader during the probe capture too. The empty
// target contributes no light until the station has been filtered into it.
// Three r187 filters the 384px faces to a 256px PMREM ending at 8px.
function reflectionTarget() {
  const target=new CubeRenderTarget(256,{
    type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,
    colorSpace:T.LinearSRGBColorSpace,depthBuffer:false,generateMipmaps:false
  })
  target.texture.isPMREMTexture=true
  target.texture.mipmapsAutoUpdate=false
  const levels:T.CompressedTextureMipmap[]=[]
  for(let size=target.width;size>=8;size>>=1){
    levels.push({width:size,height:size} as T.CompressedTextureMipmap)
  }
  target.texture.mipmaps=levels
  return target
}

export async function illuminate(scene:T.Scene, renderer:WebGPURenderer, panorama:T.Texture,
                           select:(camera:T.Camera,target:T.RenderTarget|null)=>void,
                           filter:PMREMGenerator,progress:(step:number)=>void,future=false) {
  const dusk=new T.Color(.72,.52,.39), night=new T.Color(.037,.082,.106)
  if(future)dusk.setRGB(.255,.529,.83)
  const fog=scene.fog=new T.FogExp2(dusk,.0076)
  let captured=false
  scene.onBeforeRender=(_renderer,_scene,camera)=>{
    if(captured)select(camera,renderer.getRenderTarget())
    const fade=future?0:transit.field.value.y
    const baseCol=future?timeAtmosphere.futureFogColor:timeAtmosphere.presentFogColor
    const baseDens=future?timeAtmosphere.futureFogDensity:timeAtmosphere.presentFogDensity
    fog.color.lerpColors(baseCol,night,fade)
    if(timeAtmosphere.weatherFogBlend>.005){
      fog.color.lerp(timeAtmosphere.weatherFogColor,timeAtmosphere.weatherFogBlend)
    }
    fog.density=Math.max(baseDens+.003*fade,timeAtmosphere.weatherFogDensity)
  }
  const sun=new T.DirectionalLight(future?summerPower:solarPower,1)
  sun.position.copy(future?summerSun:sunDir).multiplyScalar(128)
  sun.castShadow=true
  const {shadow}=sun
  const backend=renderer.backend as unknown as {device?:{limits:{maxTextureDimension2D:number}}}
  const max=backend.device?.limits.maxTextureDimension2D??8192
  const w=Math.min(isMobile?4096:8192,max)
  shadow.mapSize.set(w,w/2)
  Object.assign(shadow.camera,{left:-46,right:46,bottom:-22,top:24,near:2,far:223})
  if(future)Object.assign(shadow.camera,{left:-54,right:54,bottom:-38,top:38})
  shadow.camera.updateProjectionMatrix()
  shadow.normalBias=.008
  shadow.bias=-.000013
  shadow.radius=1.58
  shadow.autoUpdate=false
  shadow.needsUpdate=true
  ;(shadow as unknown as {shadowNode?:unknown}).shadowNode=depthOnlyShadowNode(sun,shadow)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  scene.add(sun,sun.target,skyDome(panorama,future))
  // Real 2026 indoor architectural lighting for the 2F Concourse (below the 3F GI probe volume)
  // — omitted in 2126 (`future = true`) so the ruined concourse stays realistically unpowered.
  if(!future){
    const cLight1=new T.PointLight(0xf6faff,15,18,1.45)
    cLight1.position.set(-0.6,-2.55,-24.0)
    const cLight2=new T.PointLight(0xf6faff,15,18,1.45)
    cLight2.position.set(5.8,-2.55,-24.0)
    const cLight3=new T.PointLight(0xf8fbff,12,16,1.5)
    cLight3.position.set(2.4,-2.50,-23.8)
    const adGlow=new T.PointLight(0xff384c,2.4,8.5,1.8)
    adGlow.position.set(2.8,-3.55,-24.0)
    const exitLight=new T.PointLight(0xfff4e0,4.2,14,1.7)
    exitLight.position.set(9.5,-6.2,-17.0)
    const westLight=new T.PointLight(0xf6faff,11,16,1.5)
    westLight.position.set(-11.5,-2.55,-24.0)
    const exit1Light=new T.PointLight(0xfff4e0,4.2,14,1.7)
    exit1Light.position.set(-17.2,-6.2,-17.0)
    const bridgeLight=new T.PointLight(0xfff2dc,9,15,1.5)
    bridgeLight.position.set(16.4,-3.1,-14.8)
    scene.add(cLight1,cLight2,cLight3,adGlow,exitLight,westLight,exit1Light,bridgeLight)
  }

  // Pre-filter the sunlit station itself, including emission and baked bounce,
  // for the view-dependent reflections in glass and brushed metal.
  const cube=new CubeRenderTarget(384,{type:T.HalfFloatType})
  const capture=new T.CubeCamera(.05,385,cube)
  capture.position.set(2,1.57,8.4)
  const radiance=reflectionTarget()
  renderer.initRenderTarget(radiance)
  scene.environment=radiance.texture
  scene.environmentIntensity=0
  renderer.setRenderTarget(cube)
  progress(0)
  await filter.compileCubemapShader()
  const compiled=renderer.compileAsync(scene,capture.children[0] as T.Camera)
  renderer.setRenderTarget(null)
  await Promise.all([compiled,uploadCanvases(renderer,scene)])
  progress(1)
  capture.update(renderer,scene)
  captured=true
  await gpuReady(renderer)
  progress(2)
  filter.fromCubemap(cube.texture,radiance)
  scene.environmentIntensity=.88
  await gpuReady(renderer)
  cube.dispose()
  return sun
}
