import { label, random } from './parts'
import { rect, txt, white, mincho } from './stationArt'

export function coffee() {
  return label(680,816,c=>{
    const bg=c.createRadialGradient(390,242,43,523,291,810)
    bg.addColorStop(0,'#d95123')
    bg.addColorStop(.69,'#801a11')
    bg.addColorStop(1,'#310f10')
    c.fillStyle=bg
    c.fillRect(0,0,680,816)
    const rand=random(321)
    for(let i=0;i<270;i++) {
      const x=rand()*680, y=rand()*790
      const r=1+rand()**5*25
      rect(c,'#ffd3771a',x,y,r,r,r/2)
    }
    c.save()
    c.translate(431,396)
    c.rotate(.205)
    function cylinder(y:number,w:number,h:number,shades:string[]) {
      const gradient=c.createLinearGradient(-w*.5,0,w*.5,0)
      shades.forEach((s,i)=>gradient.addColorStop(i/(shades.length-1),s))
      c.fillStyle=gradient
      c.beginPath()
      c.roundRect(-w/2,y,w,h,13)
      c.fill()
    }
    const gold=['#55382c','#f0d5a7','#fff4d7','#ddb571','#c99853','#ffdfa9','#755433']
    cylinder(-234,247,479,gold)
    cylinder(-207,274,439,['#100e14','#3c3936','#211e1f','#11101a','#0b0b0d','#2b2825','#111015'])
    cylinder(-221,262,27,gold)
    cylinder(202,264,24,gold)
    const ko='"Apple SD Gothic Neo","Malgun Gothic",sans-serif'
    txt(c,'커 피',0,-89,78,'#eae4d3',900,ko)
    txt(c,'성 수 로 스 팅',0,-13,30,'#f3ba65',700,ko)
    txt(c,'BLACK',0,60,66,white,900,'Georgia')
    txt(c,'무  당',0,132,44,'#ead39c',700,ko)
    for(let i=0;i<430;i++){
      const x=rand()*250-125,y=rand()*402-200,r=rand()**3*6+.6
      rect(c,'#00000073',x,y,r,r,r*.5)
      rect(c,'#ffffff92',x+1,y-.5,r*.6,r*.4,r*.2)
    }
    c.restore()
    Array.from('잠시, 쉬어가다.').forEach((s,i)=>txt(c,s,108,72+i*82,74,white,700,ko))
    rect(c,'#110e11',0,698,680,118)
    txt(c,'SEONGSU  COFFEE',340,763,58,'#e9d8ba',700,'Georgia')
  },.063)
}

export function recyclingMark(){
  return label(400,410,c=>{
    rect(c,'#f3f5e9',0,0,400,410)
    rect(c,'#226854',10,10,380,390)
    txt(c,'재 활 용',200,72,56,white,800,'"Apple SD Gothic Neo","Malgun Gothic",sans-serif')
    for(let i=0;i<3;i++){
      c.save()
      c.translate(200,205)
      c.rotate(2.094395*i)
      c.translate(0,-57)
      c.fillStyle=white
      c.beginPath()
      for(const [x,y] of [[-62,-14],[25,-14],[25,-34],[64,0],[25,34],[25,14],[-80,14]])c.lineTo(x,y)
      c.fill()
      c.restore()
    }
    txt(c,'캔 · 페트병 전용',200,349,44,white,800,'"Apple SD Gothic Neo","Malgun Gothic",sans-serif')
  },.058)
}
