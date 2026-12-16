import { waterSSR } from './waterline'
import { isMobile } from './device'
import { transit } from './transit'

const messages={
  ko:{
    controls:{reflectionTitle:'수면 반사 · Reflections',planar:'평면 반사'},
    touch:{crouch:'앉기',mute:'음소거',restart:'초기화',perf:'성능'},
    canvas:'서울 2호선 성수역 고가 승강장. 클릭하여 시작하고 마우스로 둘러보세요. WASD 이동, Shift 빠르게 걷기, C 앉기, T 2026/2126 전환, R 초기화, M 음소거, P 성능 표시, H 조작 안내, Esc 마우스 해제. 2126년 모드에서는 F로 수면 반사를 전환할 수 있습니다.',
    nowTitle:'성수역 17:24 | Seongsu Station',futureTitle:'성수역 2126년 여름 | Seongsu Station 2126',
    now:'2026 현재 · Present',past:'2000 공단 시절 · Industrial',opening:'1980 개통 초기 · Line 2 Opening',future:'2126 침수 · 100 Years Later',station:'성수역 · Seongsu',
    to2126:'2126년 폐허로 · Go to 2126',to1980:'1980년 개통 초기로 · Go to 1980',to2000:'2000년 공단 시절로 · Go to 2000',to2026:'2026년 현재로 · Back to 2026',
    webgpu:'WebGPU를 시작할 수 없습니다. WebGPU 지원 브라우저와 하드웨어 가속을 활성화해 주세요.',
    hdr:'이 장면은 HDR 렌더링을 지원하는 GPU가 필요합니다.',
    lost:'초기화 중 GPU 연결이 끊어졌습니다. 페이지를 새로고침해 주세요.',
    compression:'압축 텍스처를 표시하려면 다음 GPU 기능이 필요합니다.',
    load:'성수역 데이터를 불러오지 못했습니다. 페이지를 새로고침해 주세요.'
  },
  en:{
    controls:{reflectionTitle:'Water reflections',planar:'Planar'},
    touch:{crouch:'Crouch',mute:'Mute',restart:'Restart',perf:'Stats'},
    canvas:'Seongsu Station Line 2 platform. Click to start. Look around with the mouse. Use WASD to move, Shift to walk faster, C to crouch, T to switch years, R to restart, M to mute, P to toggle stats, H to show controls, and Esc to release the mouse. In 2126, press F to switch water reflections.',
    nowTitle:'성수역 17:24 | Seongsu Station',futureTitle:'성수역 2126 | Seongsu Station 2126',
    now:'Present day',past:'2000 Industrial',opening:'1980 Opening',future:'100 years later',station:'Seongsu',
    to2126:'Travel to 2126',to1980:'Travel to 1980',to2000:'Travel to 2000',to2026:'Back to 2026',
    webgpu:'WebGPU could not start. Use a WebGPU-capable browser with hardware acceleration enabled.',
    hdr:'This scene requires a GPU that supports HDR rendering.',
    lost:'The graphics context was lost during startup. Reload the page to try again.',
    compression:'Your GPU needs this feature to display compressed textures.',
    load:'Could not load Seongsu Station. Reload the page to try again.'
  }
}

export class StartupError extends Error {
  constructor(readonly reason:'webgpu'|'hdr'|'compression'|'lost',readonly detail='',cause?:unknown){
    super(reason+' '+detail,{cause})
  }
}

export function stationUI(startInFuture:boolean){
  if(isMobile)document.body.classList.add('mobile')
  const reflections=document.getElementById('reflections')!
  const ssr=document.getElementById('ssr')!
  const planar=document.getElementById('planar')!
  const year=document.getElementById('year')!
  const era=document.getElementById('era')!
  const next=document.getElementById('destination')!
  const mobileCross=document.getElementById('mobileCross')!
  const touchUI=document.getElementById('touchUI')!
  const btnCrouch=document.getElementById('btnCrouch')!
  const btnMute=document.getElementById('btnMute')!
  const btnRestart=document.getElementById('btnRestart')!
  const btnPerf=document.getElementById('btnPerf')!
  const cross=document.querySelector<HTMLButtonElement>('#cross')!
  const returnHint=document.getElementById('returnHint')!
  const loading=document.getElementById('loading')!
  const line=loading.querySelector<HTMLElement>('.line')!
  let text=messages.ko
  let age=startInFuture?1:0, future=startInFuture, lastEra=transit.era, finish=0
  let crossed=startInFuture
  let failure:StartupError | 'load' | undefined
  let peekTimer=0
  let onPerfToggle:(()=>boolean)|undefined
  const travelKey='seongsu.travelUsed'
  let travelUsed=false
  try { travelUsed=localStorage.getItem(travelKey)==='1' } catch { /* Storage may be blocked. */ }

  function setSSR(enabled:boolean){
    waterSSR.value=enabled
    ssr.setAttribute('aria-pressed',String(enabled))
    planar.setAttribute('aria-pressed',String(!enabled))
  }
  ssr.onclick=()=>setSSR(true)
  planar.onclick=()=>setSSR(false)
  setSSR(waterSSR.value)

  function updateTime(){
    reflections.hidden=transit.crossPresent || age===0
    if(!transit.crossPresent && age===1)crossed=true
    mobileCross.hidden=!crossed
    const curEra=transit.era
    let dispYear:number=curEra
    if(transit.crossPresent){
      dispYear=Math.round(transit.fromEra+age*(curEra-transit.fromEra))
    } else if(age>.01 && age<.99){
      const base=curEra===1980?1980:curEra===2000?2000:2026
      dispYear=base+Math.round(age*(2126-base))
    } else if(age>=.99){
      dispYear=2126
    }
    year.textContent=String(dispYear)
    const crossingNow=transit.crossPresent || (age>0 && age<1)
    era.textContent=crossingNow?text.station:(!transit.crossPresent && age===1)?text.future:(curEra===1980?text.opening:curEra===2000?text.past:text.now)
    const dest=curEra===2026?text.to2126:curEra===2126?text.to1980:curEra===1980?text.to2000:text.to2026
    next.textContent=dest
    mobileCross.textContent=dest
  }

  function localize(){
    text=document.documentElement.lang==='ko'?messages.ko:messages.en
    for(const [id,label] of Object.entries(text.controls))document.getElementById(id)!.textContent=label
    btnCrouch.setAttribute('aria-label',text.touch.crouch)
    btnMute.setAttribute('aria-label',text.touch.mute)
    btnRestart.setAttribute('aria-label',text.touch.restart)
    btnPerf.setAttribute('aria-label',text.touch.perf)
    document.querySelector('canvas')!.setAttribute('aria-label',text.canvas)
    updateTime()
    if(failure){
      document.getElementById('status')!.textContent=failure==='load'?text.load:
        [text[failure.reason],failure.detail].filter(Boolean).join(' ')
    }
  }
  localize()
  window.addEventListener('languagechange',localize)

  return {
    ready(){
      cross.disabled=false
      touchUI.setAttribute('aria-hidden',String(!isMobile))
      document.body.classList.add('ready')
    },
    resetCrossing(){
      crossed=false
      mobileCross.hidden=true
    },
    acknowledgeTravel(){
      if(travelUsed)return
      travelUsed=true
      returnHint.classList.remove('show')
      try { localStorage.setItem(travelKey,'1') } catch { /* Remember for this page only. */ }
    },
    bindPerf(handler:()=>boolean){
      onPerfToggle=handler
      btnPerf.onclick=()=>{
        const on=handler()
        btnPerf.setAttribute('aria-pressed',String(on))
      }
    },
    syncPerf(on:boolean){
      btnPerf.setAttribute('aria-pressed',String(on))
    },
    togglePerf(){
      const on=onPerfToggle?.()
      if(typeof on==='boolean')btnPerf.setAttribute('aria-pressed',String(on))
    },
    toggleReflections(){
      if(reflections.hidden)return
      setSSR(!waterSSR.value)
      if(!document.body.classList.contains('help')){
        reflections.classList.add('peek')
        clearTimeout(peekTimer)
        peekTimer=window.setTimeout(()=>reflections.classList.remove('peek'),1600)
      }
    },
    progress(percent:number){
      line.style.setProperty('--progress',String(percent/100))
      line.setAttribute('aria-valuenow',String(Math.round(percent)))
    },
    display(t:number,value:number,target:boolean){
      if(age!==value||future!==target||lastEra!==transit.era){
        // Only a completed crossing can prompt. Loading directly in 2126 doesn't count.
        returnHint.classList.toggle('show',value===1 && target && !travelUsed)
        finish=t+2.15
        age=value
        future=target
        lastEra=transit.era
        updateTime()
      }
      document.body.classList.toggle('travel',t<finish)
    },
    fail(error:unknown){
      if(failure instanceof StartupError&&failure.reason==='lost')return
      failure=error instanceof StartupError?error:'load'
      loading.classList.add('failed')
      localize()
    }
  }
}
