import { MathUtils, Vector4 } from 'three'
import { renderGroup, uniform } from 'three/tsl'
import { nose, trainSpeed } from './daylight'

// One crossing per playthrough. The clock for the train can stop while the
// camera, player's footfalls, and objects caught in the tide keep moving.
const {smoothstep}=MathUtils
export const reveal=2.05
export const collapse=12.25
export const duration=14.65

export type EraYear = 1980 | 2000 | 2026 | 2126

export const transit={
  running:false,
  // Auto-disaster eclipse disabled by default; switch eras manually with T key.
  triggered:true,
  railSeconds:0,
  seconds:-1,
  impactZ:0,
  future:false,
  era:2026 as EraYear,
  fromEra:2026 as EraYear,
  crossPresent:false,
  manual:true,
  age:uniform(0),
  setEra(next:EraYear, instant=false){
    const prev=this.era
    this.fromEra=prev
    this.era=next
    this.future=next===2126
    this.triggered=true
    this.manual=true
    if(instant){
      this.crossPresent=false
      this.age.value=next===2126?1:0
      return
    }
    if(prev!==2126 && next!==2126 && prev!==next){
      this.crossPresent=true
      this.age.value=0.001
    } else {
      this.crossPresent=false
    }
  },
  // 4-era circular loop: 1980 (Opening) -> 2000 (Industrial) -> 2026 (Present) -> 2126 (Ruins) -> 1980
  travel(){
    const next:EraYear=this.era===2026?2126:this.era===2126?1980:this.era===1980?2000:2026
    this.setEra(next)
  },
  // Uniform shared by the station, sky, particles and lens.
  // x: seconds from crossing, y: loss of daylight, z: disk size, w: crossing Z.
  field:uniform(new Vector4(-1,0,0,0)).setGroup(renderGroup),
  velocity:uniform(trainSpeed),
  restart(){
    this.era=2026
    this.fromEra=2026
    this.crossPresent=false
    this.future=false
    this.manual=true
    this.age.value=0
    this.railSeconds=0
    this.triggered=true
    this.seconds=-1
    this.running=true
  },
  advance(dt:number,z:number) {
    if(!this.triggered && this.running && nose.value>=z+6 && this.railSeconds>0) {
      this.seconds=0
      this.impactZ=z
      this.triggered=true
    } else if(this.seconds>=0) {
      if(!this.manual && this.seconds<collapse-.1 && this.seconds+dt>=collapse-.1)this.future=true
      this.seconds+=dt
      if(this.seconds>duration)this.seconds=-1
    }
    if(this.crossPresent){
      this.age.value=MathUtils.clamp(this.age.value+dt/3.35,0,1)
      if(this.age.value>=1){
        this.crossPresent=false
        this.age.value=0
      }
    } else {
      this.age.value=MathUtils.clamp(this.age.value+(this.future?1:-1)*dt/3.35,0,1)
    }
    // When T is pressed under the dark sky, let the eclipse continue behind
    // the advancing ruins. Cancel it only when it has completely disappeared.
    if(this.age.value===1)this.seconds=-1
    const t=this.seconds
    const rate=1-smoothstep(t,.05,1.12)+smoothstep(t,collapse,collapse+.66)
    if(this.running)this.railSeconds+=dt*rate
    this.velocity.value=this.running?trainSpeed*rate:0
    const night=smoothstep(t,.47,1.3)*(1-smoothstep(t,collapse-.08,collapse+.74))
    const size=smoothstep(t,reveal,reveal+.9)*(1-smoothstep(t,10.94,collapse))
    const ring=Math.max(0,t-reveal-.89)
    this.field.value.set(t,night,size*(1+.12*Math.sin(ring*4.6)*Math.exp(-ring*1.57)),this.impactZ)
  }
}

export function tremor(t:number,hit:number){
  const u=t-hit
  return u>=0?Math.exp(-4.1*u)*Math.sin(22*u):0
}
